"""fitbridge's engine inside HA: the 5 min scoring cycle, the 60 s folder scan and webhook uploads, in the executor,
never overlapping."""
import asyncio
import logging
import secrets
import shutil
import time
from datetime import timedelta
from pathlib import Path

from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import issue_registry as ir
from homeassistant.helpers.dispatcher import async_dispatcher_send
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.helpers.start import async_at_started
from homeassistant.util import dt as dt_util

from . import people
from .const import DATA_DIR, DOMAIN, OPENGYM_TOKEN, OPT_FOLDERS, OPT_INVITES, OPT_OPENGYM_UIDS, OPT_OPENGYM_URL, SIGNAL_SCORES
from .core import find_workout
from .engine import manual
from .engine.cycle import ConfigHolder, Inputs, score_cycle, workout_details
from .engine.ingest import ingest_body, scan_folder
from .engine.opengym import OpenGym
from .engine.store import Store

_LOGGER = logging.getLogger(__name__)
SCORE_EVERY = timedelta(minutes=5)
SCAN_EVERY = timedelta(minutes=1)
PAUSE_CALENDAR = "calendar.training_pause"
ISSUE_TOKEN = "opengym_token"
DEFAULT_CONFIG = Path(__file__).parent / "engine" / "scoring.toml"


def received_key(person: str) -> str:
    """The store's kv key for when an upload or folder file of person last arrived."""
    return f"last_received:{person}"


class Runner:
    """After each cycle SIGNAL_SCORES carries the Cycle; handlers must be @callback, as commit() follows them."""

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry, custom_plans: dict | None = None) -> None:
        self.hass, self.entry = hass, entry
        self.custom_plans = custom_plans or {}
        self.dir = Path(hass.config.path(DATA_DIR))
        self.folders: dict[str, Path] = {p: Path(f) for p, f in entry.options.get(OPT_FOLDERS, {}).items()}  # scanned every minute
        self.store: Store | None = None
        self.holder: ConfigHolder | None = None
        self.scores: dict | None = None
        self._lock = asyncio.Lock()
        self._scoring = 0  # cycles running or waiting for the lock
        self._queued = False  # a cycle waits for the lock
        self.stopping = False  # set when the unload starts: its signal handlers are going
        self._unsubs: list = []

    async def async_start(self) -> None:
        self.store = await self.hass.async_add_executor_job(self._open)
        self._unsubs = [
            async_track_time_interval(self.hass, self._score_tick, SCORE_EVERY, name="fitbridge score"),
            async_track_time_interval(self.hass, self._scan_tick, SCAN_EVERY, name="fitbridge scan"),
            async_at_started(self.hass, self._score_tick),  # once HA runs: the pause calendar is there by then
        ]

    async def async_stop(self) -> None:
        self.stopping = True
        for unsub in self._unsubs:
            unsub()
        async with self._lock:  # a cycle still running finishes first
            store, self.store = self.store, None
            if store is not None:
                await self.hass.async_add_executor_job(store.db.close)
        for person in self.folders:  # the next runner raises them again if still missing, not for a folder dropped
            ir.async_delete_issue(self.hass, DOMAIN, f"folder_missing_{person}")

    async def async_score_now(self) -> None:
        """One cycle now, after the one still running. While another already waits for the lock, that one is this
        cycle too: it starts later, so it scores whatever the caller stored (a burst of uploads, one cycle)."""
        if self._queued:
            return
        self._queued = True  # a call cancelled while waiting (unload) leaves it set: that runner is done
        self._scoring += 1
        try:
            async with self._lock:
                self._queued = False
                await self._score()
        finally:
            self._scoring -= 1

    async def async_people(self) -> dict:
        """The people (the entry's options, or scoring.toml's until they are migrated; the last good config): webhooks, watch
        folders and openGym users go by them."""
        config, _ = await self.hass.async_add_executor_job(self.holder.get)  # a cycle's get() meanwhile: the holder's lock lets this one wait for it
        return config["people"] if config else {}

    async def async_plans(self) -> dict:
        """The plans of the last good config: scoring.toml's, the shipped ones and the custom ones."""
        config, _ = await self.hass.async_add_executor_job(self.holder.get)
        return config["plans"] if config else {}

    async def async_reconfigure(self, custom_plans: dict | None = None) -> None:
        """New people options, and new custom plans when given, without a reload: the config reloads with them, then a cycle."""
        if custom_plans is not None:
            self.custom_plans = custom_plans
        if self.holder is not None:
            self.holder.set_overlay(people.overlay(self.entry.options, self.hass.config.time_zone, self.custom_plans))
        await self.async_score_now()

    async def async_types(self) -> dict:
        """scoring.toml's type table (its last good config), for the shoe changes that must tell a run."""
        config, _ = await self.hass.async_add_executor_job(self.holder.get)
        return config["types"] if config else {}

    async def async_ingest(self, person: str, body: bytes) -> dict | None:
        """A webhook body stored (engine.ingest.ingest_body's reply, Unreadable for junk), then scored when it brought
        something new; None when stopped."""
        async with self._lock:
            if self.store is None:
                return None
            reply = await self.hass.async_add_executor_job(self._ingest, person, body)
        if reply["new"]:  # the phone gets its answer without waiting for the cycle
            self.entry.async_create_background_task(self.hass, self.async_score_now(), "fitbridge score")
        return reply

    def last_received(self, person: str) -> str | None:
        """When an accepted upload or a stored folder file of person last arrived (ISO, UTC); reads the store, so call it
        in the executor."""
        return self.store.kv_get(received_key(person)) if self.store else None

    async def async_details(self, person: str, key: str) -> dict | None:
        """What a workout's pop-up shows, read in the executor from the store and the archived GPX; None when the last
        scores (feed or older) have no such workout."""
        scores, store = self.scores, self.store
        item = find_workout(scores, person, key) if store and scores else None
        if item is None:
            return None
        return await self.hass.async_add_executor_job(workout_details, store, scores["people"][person], person, item, dt_util.utcnow())

    async def async_pair(self, token: str) -> None:
        """A new openGym token: after the running cycle, whose renewal of the old token must land first, never after."""
        async with self._lock:
            self._store_token(token)
        ir.async_delete_issue(self.hass, DOMAIN, ISSUE_TOKEN)

    async def async_manual(self, msg: dict) -> None:
        """One remove / restore / add (engine.manual), then a cycle. ValueError (short reason) when it is invalid."""
        await self._change(self._manual, msg)

    async def async_log(self, msg: dict, plan: bool) -> str:
        """Log a workout (person, kind, start, minutes, km?, indoor?) with the owner's plan decision for a run, in one
        change and one cycle; returns its key. ValueError (short reason) when it is invalid."""
        return await self._change(self._log, msg, plan)

    async def async_shoes(self, fn):
        """fn(store) (engine.shoes calls), then a cycle so the next scores carry the new km. ValueError (short reason)
        when invalid; returns what fn returned."""
        return await self._change(fn)

    async def async_review(self, person: str, key: str, decision: str | None, type_match: str | None = None) -> None:
        """The owner's plan decision for a run (None clears it), then a cycle that rescores."""
        await self._change(Store.set_plan_review, person, key, decision, type_match)

    async def async_retype(self, person: str, key: str, activity_type: str) -> None:
        """The owner's type for a workout of an unknown type (Store.set_type: its removal is lifted), then a cycle."""
        await self._change(Store.set_type, person, key, activity_type)

    async def _change(self, fn, *args):
        """fn(store, *args) in the executor, then a cycle; returns what fn returned. ValueError when stopping."""
        async with self._lock:
            if self.store is None or self.stopping:
                raise ValueError("fitness is stopping")
            result = await self.hass.async_add_executor_job(fn, self.store, *args)
            await self._score()
        return result

    async def _score_tick(self, _now=None) -> None:
        if not self._scoring:  # a cycle still running (or queued): this tick is skipped; a scan or upload only delays it
            await self.async_score_now()

    async def _scan_tick(self, _now) -> None:
        if self._lock.locked() or not self.folders:
            return
        async with self._lock:
            if self.store is None:
                return
            try:
                missing = await self.hass.async_add_executor_job(self._scan)
            except Exception as err:  # a failing scan never stops the timer
                _LOGGER.error("Folder scan failed: %s", type(err).__name__)
                return
        for person, folder in self.folders.items():
            issue = f"folder_missing_{person}"
            if person in missing:
                ir.async_create_issue(self.hass, DOMAIN, issue, is_fixable=False, severity=ir.IssueSeverity.WARNING,
                                      translation_key="folder_missing",
                                      translation_placeholders={"person": person, "folder": str(folder)})
            else:
                ir.async_delete_issue(self.hass, DOMAIN, issue)

    async def _score(self) -> None:
        data = self.hass.data.get(DOMAIN)
        if self.store is None or data is None:  # stopped, or unloading (the entry's Data goes before the runner stops)
            return
        og = self._opengym()
        invites = dict(self.entry.options.get(OPT_INVITES, {}))
        inputs = Inputs(await self._pauses(), data.steps.snapshot() if data.steps else None,
                        {"history": data.settings_history, "profiles": data.settings_profiles}
                        if data.settings_history or data.settings_profiles else None,
                        dict(self.entry.options.get(OPT_OPENGYM_UIDS, {})),
                        invites)
        try:
            cycle = await self.hass.async_add_executor_job(self._cycle, og, inputs)
        except Exception as err:  # one bad cycle never stops the timers
            _LOGGER.error("Scoring cycle failed: %s", type(err).__name__)
            return
        self._token_issue(og, cycle.gym_error)
        if cycle.gym_links and not self.stopping:
            self._link(cycle.gym_links, invites)
        if isinstance(cycle.scores.get("people"), dict):  # no valid scoring config: the page keeps the last
            self.scores = cycle.scores
        if self.stopping:  # stopping: no handler would get it, so nothing is recorded; the next runner announces
            return
        async_dispatcher_send(self.hass, SIGNAL_SCORES, cycle)
        try:  # only after the handlers ran: a restart in between repeats an announcement, never loses one
            await self.hass.async_add_executor_job(cycle.commit)
        except Exception as err:
            _LOGGER.error("Recording the announcements failed: %s", type(err).__name__)

    async def _pauses(self) -> list | None:
        """The pause calendar's events from 400 days back to 14 ahead, as the old automation published them."""
        if self.hass.states.get(PAUSE_CALENDAR) is None:
            return None  # no pause calendar: nothing to pause, nothing to warn about
        now = dt_util.now()
        try:
            response = await self.hass.services.async_call(
                "calendar", "get_events",
                {"entity_id": PAUSE_CALENDAR, "start_date_time": now - timedelta(days=400),
                 "end_date_time": now + timedelta(days=14)},
                blocking=True, return_response=True)
            return response[PAUSE_CALENDAR]["events"]
        except Exception as err:  # a failing calendar: the engine keeps its cached pauses
            _LOGGER.warning("%s unavailable, using the cached pauses: %s", PAUSE_CALENDAR, type(err).__name__)
            return None

    def _opengym(self) -> OpenGym | None:
        url = self.entry.options.get(OPT_OPENGYM_URL)
        if not url or not self.entry.data.get(OPENGYM_TOKEN):
            return None
        renewed: list[str] = []  # this cycle's renewal: its next calls must not send the old token

        def save_token(token: str) -> None:  # called by OpenGym in the executor: the entry is updated on the loop
            renewed.append(token)
            self.hass.add_job(self._store_token, token)
        return OpenGym(url, lambda: renewed[-1] if renewed else self.entry.data[OPENGYM_TOKEN], save_token)

    @callback
    def _store_token(self, token: str) -> None:
        self.hass.config_entries.async_update_entry(self.entry, data={**self.entry.data, OPENGYM_TOKEN: token})

    @callback
    def _link(self, links: dict[str, str], asked: dict[str, str]) -> None:
        """Invited accounts that joined: their uids join the options and the invites are used up (no reload: the next cycle reads them).
        `asked`: the invites the cycle ran with. The options may have changed meanwhile, so each link is checked against them again."""
        options = self.entry.options
        uids, invites = options.get(OPT_OPENGYM_UIDS, {}), options.get(OPT_INVITES, {})
        links = {p: u for p, u in links.items() if p not in uids and u not in uids.values() and invites.get(p) == asked.get(p)}
        if not links:
            return
        self.hass.config_entries.async_update_entry(self.entry, options={
            **options, OPT_OPENGYM_UIDS: {**uids, **links}, OPT_INVITES: {p: c for p, c in invites.items() if p not in links}})
        for person in links:
            _LOGGER.info("openGym account linked for %s", person)

    @callback
    def _token_issue(self, og: OpenGym | None, gym_error: str | None) -> None:
        if gym_error == "OpenGymAuthError":
            if ir.async_get(self.hass).async_get_issue(DOMAIN, ISSUE_TOKEN) is None:  # once, not every cycle
                ir.async_create_issue(self.hass, DOMAIN, ISSUE_TOKEN, is_fixable=False,
                                      severity=ir.IssueSeverity.ERROR, translation_key=ISSUE_TOKEN)
        elif og is not None and gym_error is None:  # the gym answered
            ir.async_delete_issue(self.hass, DOMAIN, ISSUE_TOKEN)

    # ---------- executor ----------

    def _open(self) -> Store:
        (self.dir / "archive").mkdir(parents=True, exist_ok=True)
        config = self.dir / "scoring.toml"
        if not config.exists():  # the user's copy is never overwritten
            shutil.copyfile(DEFAULT_CONFIG, config)
        self.holder = ConfigHolder(config, people.overlay(self.entry.options, self.hass.config.time_zone, self.custom_plans))
        return Store(self.dir / "fitbridge.db")

    def _cycle(self, og, inputs):
        return score_cycle(self.store, self.holder, og, inputs, dt_util.utcnow())

    def _ingest(self, person: str, body: bytes) -> dict:
        reply = ingest_body(self.store, self.dir / "archive", person, body)
        self._received(person)  # accepted, new or not: the phone gets through
        return reply

    def _received(self, person: str) -> None:
        self.store.kv_set(received_key(person), dt_util.utcnow().isoformat(timespec="seconds"))

    def _scan(self) -> set[str]:
        """Scans each person's folder; returns the people whose folder is not there."""
        missing = {p for p, folder in self.folders.items() if not Path(folder).is_dir()}
        for person, folder in self.folders.items():
            if person not in missing:
                if scan_folder(self.store, self.dir / "archive", person, Path(folder)):
                    self._received(person)
        return missing

    def _log(self, store: Store, msg: dict, plan: bool) -> str:
        key = self._manual(store, {**msg, "action": "add"})
        if msg["kind"] == "run":
            store.set_plan_review(msg["person"], key, "plan" if plan else "run")
        return key

    def _manual(self, store: Store, msg: dict) -> str | None:
        config, _ = self.holder.get()
        if config is None:
            raise ValueError("no valid scoring config")
        msg_id = f"{time.time_ns() // 1_000_000:013d}-{secrets.token_hex(3)}"  # ms, zero-padded: ids sort in time order
        return manual.apply(store, msg, msg_id, dt_util.utcnow(), tuple(config["people"]))
