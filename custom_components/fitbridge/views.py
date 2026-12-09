"""The page API through Home Assistant's own HTTP: HA authenticates, the payload in memory answers."""
import json
from datetime import date, timedelta
from http import HTTPStatus

from aiohttp import web
from homeassistant.components.http import HomeAssistantView
from homeassistant.helpers.http import KEY_HASS
from homeassistant.util import dt as dt_util

from . import people, plans
from . import settings
from . import webhooks
from .const import DOMAIN, OPT_INVITES, OPT_OPENGYM_LINK, OPT_OPENGYM_URL, OPT_PEOPLE, OPT_PHONES, OPT_REQUIRE_TOKEN, OPT_START, OPT_STEPS, OPT_VIEWERS, WEBHOOK_TOKENS, WEBHOOKS
from .core import can_connect, can_edit, find_workout, older_feed, shape, viewer_person
from .engine import shoes as shoe_engine
from .steps import parse, week

MAX_UI_BODY = 4 * 1024
MAX_PLAN_BODY = 512 * 1024  # a 52-week plan at every builder limit is about 270 KB of JSON


def _reject_constant(name: str):
    raise ValueError(name)  # NaN / Infinity are not JSON


async def _read_limited(content, limit: int) -> bytes | None:
    """The request body, or None as soon as it exceeds limit instead of buffering it all."""
    chunks, size = [], 0
    while chunk := await content.read(64 * 1024):
        size += len(chunk)
        if size > limit:
            return None
        chunks.append(chunk)
    return b"".join(chunks)


def _detail(view: HomeAssistantView, detail: str, status: HTTPStatus) -> web.Response:
    return view.json({"detail": detail}, status_code=status)


async def _json_body(view: HomeAssistantView, request: web.Request, limit: int = MAX_UI_BODY):
    """(parsed JSON, None), or (None, the error response)."""
    if (request.content_length or 0) > limit or (raw := await _read_limited(request.content, limit)) is None:
        return None, _detail(view, "body too large", HTTPStatus.REQUEST_ENTITY_TOO_LARGE)
    try:
        return json.loads(raw, parse_constant=_reject_constant), None
    except (ValueError, RecursionError):  # bad UTF-8; nesting deeper than the parser goes
        return None, _detail(view, "invalid JSON", HTTPStatus.BAD_REQUEST)


def _defaults(scores: dict) -> dict:
    """Each person's goal for the week as the latest scores report it (scoring.toml unless settings apply)."""
    out = {}
    for p, person in scores["people"].items():
        goal = (person.get("week") or {}).get("goal")
        if isinstance(goal, dict):
            out[p] = {"runs": goal.get("runs"), "workouts": goal.get("workouts", goal.get("gym")),
                      "active_days": goal.get("active_days"), "steps": goal.get("steps")}
    return out


def _start(options: dict) -> date | None:
    """The challenge's start date from the options; None when it is missing or not an ISO date."""
    try:
        return date.fromisoformat(options.get(OPT_START))
    except (TypeError, ValueError):
        return None


def _whole(body: dict, field: str) -> int:
    value = body.get(field)
    if type(value) is not int:  # not a bool
        raise ValueError(f"{field}: a whole number")
    return value


def _shoe_fields(body: dict, *, need_all: bool) -> dict:
    """The shoe's name (trimmed, 1-40 characters) and replace-at km (100-3000) the body carries; ValueError (short reason) if invalid."""
    out = {}
    if need_all or "name" in body:
        name = body.get("name")
        name = name.strip() if isinstance(name, str) else ""
        if not 1 <= len(name) <= 40:
            raise ValueError("name: 1-40 characters")
        out["name"] = name
    if need_all or "replace_at_km" in body:
        km = body.get("replace_at_km")
        if isinstance(km, bool) or not isinstance(km, (int, float)) or not 100 <= km <= 3000:
            raise ValueError("replace_at_km: a number 100-3000")
        out["replace_at_km"] = km
    return out


def _shoe_owner(scores: dict, shoe_id: int) -> str | None:
    return next((p for p, r in scores["people"].items() for s in r.get("shoes", []) if s.get("id") == shoe_id), None)


def _steps_today(state) -> int | None:
    """The phone's count, or 0 while its last report is from before today: a phone resets only when it reports."""
    n = parse(state.state) if state else None
    if n is None:
        return None
    reported = getattr(state, "last_reported", None) or state.last_updated
    return n if dt_util.as_local(reported).date() == dt_util.now().date() else 0


class UiView(HomeAssistantView):
    url = "/api/fitbridge/ui/{path:.*}"
    name = "api:fitbridge:ui"
    requires_auth = True

    async def get(self, request: web.Request, path: str) -> web.Response:
        if path not in ("scores", "settings", "shoes", "feed", "workout", "connect", "plans"):
            return _detail(self, "not found", HTTPStatus.NOT_FOUND)
        data = request.app[KEY_HASS].data.get(DOMAIN)
        if data is None or data.scores is None:
            return _detail(self, "waiting", HTTPStatus.SERVICE_UNAVAILABLE)
        if path == "feed":
            if request.query.get("person") not in data.scores["people"]:
                return _detail(self, "unknown person", HTTPStatus.NOT_FOUND)
            try:
                before = date.fromisoformat(request.query.get("before", ""))
                if before.year < 1900:  # paging 90 days back must not overflow date.min
                    raise ValueError
            except ValueError:
                return _detail(self, "before: a date, YYYY-MM-DD", HTTPStatus.BAD_REQUEST)
            return self.json(older_feed(data.scores, request.query["person"], before))
        if path == "connect":
            return await self._connect(request, data)
        if path == "workout":
            person = request.query.get("person")
            if person not in data.scores["people"]:
                return _detail(self, "unknown person", HTTPStatus.NOT_FOUND)
            if (body := await data.runner.async_details(person, request.query.get("key", ""))) is None:
                return _detail(self, "not found", HTTPStatus.NOT_FOUND)
            return self.json(body)
        if path == "plans":
            return await self._get_plans(data)
        if path == "settings":
            today = dt_util.now().date()
            monday, history = settings.monday_of(today), data.settings_history
            return self.json({"history": history, "profiles": data.settings_profiles, "current": settings.current(history, monday),
                              "pending": settings.pending(history, monday), "week_start": monday.isoformat(),
                              "applies_from": settings.applies_from(history, today, _start(data.entry.options)).isoformat(),
                              "defaults": _defaults(data.scores)})
        shaped = self._scores(request, data)
        return self.json({p: r["shoes"] for p, r in shaped["people"].items()} if path == "shoes" else shaped)

    async def _connect(self, request: web.Request, data) -> web.Response:
        """A person's webhook URL (and token, when the webhooks want one), phone, last upload and openGym address and invite for the Connect card: the person's own
        (or an admin's)."""
        person, user, hass = request.query.get("person"), request["hass_user"], request.app[KEY_HASS]
        if person not in data.scores["people"]:
            return _detail(self, "unknown person", HTTPStatus.NOT_FOUND)
        options = data.entry.options
        if not can_connect(viewer_person(user.id, options.get(OPT_VIEWERS, {}), data.scores), user.is_admin, person):
            return _detail(self, "not allowed", HTTPStatus.FORBIDDEN)
        hook = data.entry.data.get(WEBHOOKS, {}).get(person)
        link = options.get(OPT_OPENGYM_LINK)  # set only when openGym runs as a Home Assistant app
        gym = link or options.get(OPT_OPENGYM_URL)
        return self.json({
            "url": webhooks.async_url(hass, hook) if hook else None, "external": webhooks.async_external(hass),
            "token": data.entry.data.get(WEBHOOK_TOKENS, {}).get(person) if options.get(OPT_REQUIRE_TOKEN) else None,
            "phone": options.get(OPT_PHONES, {}).get(person),
            "last_received": await hass.async_add_executor_job(data.runner.last_received, person),
            "opengym": {"url": gym, "invite": options.get(OPT_INVITES, {}).get(person), "in_ha": bool(link)} if gym else None})

    async def _get_plans(self, data) -> web.Response:
        """Every plan of the config: scoring.toml's and the shipped ones in config order, then the custom ones by name."""
        in_use = plans.used(data.entry.options)
        out = [{"id": pid, "name": p["name"], "source": p.get("source"), "by": p.get("by"), "loop": p.get("loop", False),
                "custom": pid in data.runner.custom_plans, "used": pid in in_use, "weeks": p["weeks"]}
               for pid, p in (await data.runner.async_plans()).items()]
        return self.json({"plans": sorted(out, key=lambda p: (p["custom"], p["name"].casefold() if p["custom"] else ""))})

    def _scores(self, request: web.Request, data) -> dict:
        user, hass = request["hass_user"], request.app[KEY_HASS]
        person = viewer_person(user.id, data.entry.options.get(OPT_VIEWERS, {}), data.scores)
        steps = {p: _steps_today(hass.states.get(eid)) for p, eid in data.entry.options.get(OPT_STEPS, {}).items()}
        today = dt_util.now().date()
        weeks = {p: week(data.steps.days(p) if data.steps else {}, today) for p in steps}
        for p, n in steps.items():
            if n is not None:  # the live count leads the collector, which only files a phone's own reports
                weeks[p][today.isoformat()] = max(weeks[p].get(today.isoformat(), 0), n)
        return shape(data.scores, person, user.is_admin, steps, weeks)

    async def post(self, request: web.Request, path: str) -> web.Response:
        if path not in ("workouts", "settings", "shoes", "plans"):
            return _detail(self, "not found", HTTPStatus.NOT_FOUND)
        body, error = await _json_body(self, request, MAX_PLAN_BODY if path == "plans" else MAX_UI_BODY)
        if error is not None:
            return error
        if path == "plans":
            return await self._post_plans(request, body)
        if path == "settings":
            return await self._post_settings(request, body)
        if path == "shoes":
            return await self._post_shoes(request, body)
        if isinstance(body, dict) and body.get("action") == "shoe":
            return await self._post_run_shoe(request, body)
        if isinstance(body, dict) and body.get("action") == "review":
            return await self._post_review(request, body)
        if isinstance(body, dict) and body.get("action") == "retype":
            return await self._post_retype(request, body)
        if isinstance(body, dict) and body.get("action") == "log":
            return await self._post_log(request, body)
        if not (isinstance(body, dict) and body.get("action") in ("remove", "restore")
                and isinstance(body.get("person"), str) and isinstance(body.get("key"), str)):
            return _detail(self, "expected person, key and action remove or restore", HTTPStatus.BAD_REQUEST)
        if body["key"].startswith("steps:"):  # an active day comes from steps: there is nothing to remove
            return _detail(self, "active days cannot be removed", HTTPStatus.BAD_REQUEST)
        data = request.app[KEY_HASS].data.get(DOMAIN)
        if data is None or data.scores is None:
            return _detail(self, "waiting", HTTPStatus.SERVICE_UNAVAILABLE)
        user, person, key = request["hass_user"], body["person"], body["key"]
        viewer = viewer_person(user.id, data.entry.options.get(OPT_VIEWERS, {}), data.scores)
        if not can_edit(viewer, user.is_admin, person):
            return _detail(self, "not allowed", HTTPStatus.FORBIDDEN)
        if find_workout(data.scores, person, key) is None:
            return _detail(self, "not found", HTTPStatus.NOT_FOUND)
        try:
            await data.runner.async_manual({"action": body["action"], "person": person, "key": key})
        except ValueError as err:
            return _detail(self, str(err), HTTPStatus.BAD_REQUEST)
        return self.json({"ok": True}, status_code=HTTPStatus.ACCEPTED)

    async def _post_settings(self, request: web.Request, body) -> web.Response:
        data = request.app[KEY_HASS].data.get(DOMAIN)
        if data is None or data.scores is None:
            return _detail(self, "waiting", HTTPStatus.SERVICE_UNAVAILABLE)
        user = request["hass_user"]
        if viewer_person(user.id, data.entry.options.get(OPT_VIEWERS, {}), data.scores) is None:
            return _detail(self, "not allowed", HTTPStatus.FORBIDDEN)
        today = dt_util.now().date()
        this_monday = settings.monday_of(today)
        if isinstance(body, dict) and body.get("action") == "cancel":
            history = settings.cancel(data.settings_history, this_monday)
            cancelled = len(history) != len(data.settings_history)  # false: already in force (past midnight Sunday) or cancelled elsewhere
            await data.settings_store.async_save({"history": history, "profiles": data.settings_profiles})
            data.settings_history = history
            return self.json({"ok": True, "cancelled": cancelled}, status_code=HTTPStatus.ACCEPTED)
        try:
            entry = settings.validate(body, data.scores["people"])
            profiles = settings.merge_profiles(data.settings_profiles, body.get("profiles"), data.scores["people"])
        except ValueError as err:
            return _detail(self, str(err), HTTPStatus.BAD_REQUEST)
        cur = settings.current(data.settings_history, this_monday)
        if cur is not None and {k: v for k, v in cur.items() if k != "from"} == entry:  # no goal change (a birth year only): nothing waits
            monday, history = this_monday, settings.cancel(data.settings_history, this_monday)
        else:  # a change already waiting is replaced, or dropped when this one applies sooner
            monday = settings.applies_from(data.settings_history, today, _start(data.entry.options))
            history = settings.put(settings.cancel(data.settings_history, monday), entry, monday)
        await data.settings_store.async_save({"history": history, "profiles": profiles})
        data.settings_history, data.settings_profiles = history, profiles  # only once stored: a failed save leaves GET on the old goals
        return self.json({"ok": True, "from": monday.isoformat()}, status_code=HTTPStatus.ACCEPTED)

    async def _post_plans(self, request: web.Request, body) -> web.Response:
        """{"op": "save", "id"?, "plan"} | {"op": "delete", "id"}: custom plans, by any viewer with a person, an existing one
        only while no plan_history names it. {"op": "start", "person", "plan", "start_week"?} | {"op": "stop", "person"}:
        a new plan_history entry from today, rights as Remove. The options change without a reload."""
        data = request.app[KEY_HASS].data.get(DOMAIN)
        if data is None or data.scores is None:
            return _detail(self, "waiting", HTTPStatus.SERVICE_UNAVAILABLE)
        async with data.plans_lock:  # one op's checks, store save and options update never interleave with another's
            return await self._plan_op(request.app[KEY_HASS], data, request["hass_user"], body)

    async def _plan_op(self, hass, data, user, body) -> web.Response:
        viewer = viewer_person(user.id, data.entry.options.get(OPT_VIEWERS, {}), data.scores)
        op = body.get("op") if isinstance(body, dict) else None
        if op in ("start", "stop"):
            return await self._switch_plan(hass, data, viewer, user.is_admin, body)
        if op not in ("save", "delete"):
            return _detail(self, "op: save, delete, start or stop", HTTPStatus.BAD_REQUEST)
        if viewer is None:
            return _detail(self, "not allowed", HTTPStatus.FORBIDDEN)
        pid, mine = body.get("id"), data.runner.custom_plans
        if (op == "delete" or "id" in body) and not (isinstance(pid, str) and pid in mine):
            return _detail(self, "no such plan", HTTPStatus.NOT_FOUND)
        if pid in plans.used(data.entry.options):
            return _detail(self, "plan: in use, make a copy", HTTPStatus.CONFLICT)
        custom = {k: v for k, v in mine.items() if k != pid}
        if op == "save":
            try:
                plan = plans.validate(body.get("plan"))
            except ValueError as err:
                return _detail(self, str(err), HTTPStatus.BAD_REQUEST)
            if pid is None:  # scoring.toml's own plans are taken too: a custom one would replace it by id
                pid, by = plans.new_id(plan["name"], {*custom, *data.skipped_plans, *await data.runner.async_plans()}), viewer
            else:
                by = mine[pid].get("by")
            custom[pid] = {**plan, "by": by}
        await data.plans_store.async_save({"plans": {**data.skipped_plans, **custom}})  # a skipped plan stays as it was
        await data.runner.async_reconfigure(custom)  # only once stored: a failed save leaves the old plans
        return self.json({"ok": True, **({"id": pid} if op == "save" else {})})

    async def _switch_plan(self, hass, data, viewer: str | None, is_admin: bool, body: dict) -> web.Response:
        """A new plan_history entry from today; from tomorrow when a run of today already completed a session of the current
        plan, which would otherwise move to the new entry (history goes by date) and lose its progress and badges."""
        person, start_week = body.get("person"), body.get("start_week", 1)
        if not (isinstance(person, str) and person in data.entry.options.get(OPT_PEOPLE, {})):
            return _detail(self, "person: not a person", HTTPStatus.BAD_REQUEST)
        if not can_edit(viewer, is_admin, person):
            return _detail(self, "not allowed", HTTPStatus.FORBIDDEN)
        if body["op"] == "stop":
            if "start_week" in body:
                return _detail(self, "start_week: not with stop", HTTPStatus.BAD_REQUEST)
            pick = None
        else:
            if not isinstance(pick := body.get("plan"), str):
                return _detail(self, "plan: a plan id", HTTPStatus.BAD_REQUEST)
            if (plan := (await data.runner.async_plans()).get(pick)) is None:
                return _detail(self, "no such plan", HTTPStatus.NOT_FOUND)
            if type(start_week) is not int or not 1 <= start_week <= len(plan["weeks"]):  # with_plan compares it; a bool is no week
                return _detail(self, f"start_week: a whole number 1-{len(plan['weeks'])}", HTTPStatus.BAD_REQUEST)
        options = data.entry.options  # read after the await: another change meanwhile is kept
        if person not in options.get(OPT_PEOPLE, {}):  # removed in Configure meanwhile
            return _detail(self, "unknown person", HTTPStatus.NOT_FOUND)
        today = dt_util.now().date()
        feed = data.scores["people"].get(person, {}).get("feed", [])  # a person added meanwhile has no scores yet
        counted = any(i.get("plan") and not i.get("excluded") and i["start"][:10] == today.isoformat() for i in feed)  # local date
        day = today + timedelta(days=1) if counted else today
        record = people.with_plan(options[OPT_PEOPLE][person], pick, day, start_week)
        hass.config_entries.async_update_entry(data.entry, options={**options, OPT_PEOPLE: {**options[OPT_PEOPLE], person: record}})
        await data.runner.async_reconfigure()
        return self.json({"ok": True, "from": day.isoformat()}, status_code=HTTPStatus.ACCEPTED)

    def _edit_gate(self, request: web.Request):
        """(data, may_edit(person), None) for a change the owner may make, or (None, None, the refusing response)."""
        data = request.app[KEY_HASS].data.get(DOMAIN)
        if data is None or data.scores is None:
            return None, None, _detail(self, "waiting", HTTPStatus.SERVICE_UNAVAILABLE)
        user = request["hass_user"]
        viewer = viewer_person(user.id, data.entry.options.get(OPT_VIEWERS, {}), data.scores)
        return data, lambda target: can_edit(viewer, user.is_admin, target), None

    async def _post_shoes(self, request: web.Request, body) -> web.Response:
        """{"op": "add", person, name, replace_at_km} | {"op": "update", id, name?, replace_at_km?} | {"op": "current", person, id}
        | {"op": "retire", id}. Rights as Remove; update and retire go by the shoe's owner."""
        data, allowed, refused = self._edit_gate(request)
        if refused is not None:
            return refused
        if not isinstance(body, dict):
            return _detail(self, "expected an object", HTTPStatus.BAD_REQUEST)
        op, shoe_id, fields = body.get("op"), None, {}
        try:
            if op in ("add", "current"):
                person = body.get("person")
                if not isinstance(person, str) or person not in data.scores["people"]:
                    raise ValueError("person: not a person")
                if op == "add":
                    fields = _shoe_fields(body, need_all=True)
                else:
                    shoe_id = _whole(body, "id")
            elif op in ("update", "retire"):
                shoe_id = _whole(body, "id")
                if op == "update" and not (fields := _shoe_fields(body, need_all=False)):
                    raise ValueError("update: name or replace_at_km")
                if (person := _shoe_owner(data.scores, shoe_id)) is None:
                    return _detail(self, "no such shoe", HTTPStatus.NOT_FOUND)
            else:
                raise ValueError("op: add, update, current or retire")
        except ValueError as err:
            return _detail(self, str(err), HTTPStatus.BAD_REQUEST)
        if not allowed(person):
            return _detail(self, "not allowed", HTTPStatus.FORBIDDEN)
        change = {"add": lambda st: shoe_engine.add(st, person, **fields, current_if_none=True),
                  "update": lambda st: shoe_engine.update(st, shoe_id, **fields),
                  "current": lambda st: shoe_engine.set_current(st, person, shoe_id),
                  "retire": lambda st: shoe_engine.update(st, shoe_id, retired=True)}[op]
        try:
            result = await data.runner.async_shoes(change)
        except ValueError as err:
            return _detail(self, str(err), HTTPStatus.BAD_REQUEST)
        return self.json({"ok": True, **({"id": result} if op == "add" else {})}, status_code=HTTPStatus.ACCEPTED)

    async def _post_review(self, request: web.Request, body: dict) -> web.Response:
        """{"action": "review", person, key, decision: "plan" | "run" | "type" | null (clears), type_match}: the owner's call on a
        run that does not fit its plan day. type_match: a non-run type of the workout's source."""
        person, key, decision, match = body.get("person"), body.get("key"), body.get("decision"), body.get("type_match")
        if not (isinstance(person, str) and isinstance(key, str) and "decision" in body and decision in (None, "plan", "run", "type")):
            return _detail(self, "expected person, key and decision plan, run, type or null", HTTPStatus.BAD_REQUEST)
        data, allowed, refused = self._edit_gate(request)
        if refused is not None:
            return refused
        if not allowed(person):
            return _detail(self, "not allowed", HTTPStatus.FORBIDDEN)
        if (item := find_workout(data.scores, person, key)) is None:
            return _detail(self, "not found", HTTPStatus.NOT_FOUND)
        if decision == "type":
            types = (await data.runner.async_types()).get(item.get("source"), [])
            if not isinstance(match, str) or match not in {e["match"] for e in types if e["kind"] != "run"}:
                return _detail(self, "type_match: not a type of this workout's source", HTTPStatus.BAD_REQUEST)
        try:
            await data.runner.async_review(person, key, decision, match if decision == "type" else None)
        except ValueError as err:
            return _detail(self, str(err), HTTPStatus.BAD_REQUEST)
        return self.json({"ok": True}, status_code=HTTPStatus.ACCEPTED)

    async def _post_retype(self, request: web.Request, body: dict) -> web.Response:
        """{"action": "retype", person, key, type_match}: the owner's type for a workout whose type the table does not know
        (reason "type"), any type of its source, a run included; a removed one counts again. Rights as Remove."""
        person, key, match = body.get("person"), body.get("key"), body.get("type_match")
        if not (isinstance(person, str) and isinstance(key, str) and isinstance(match, str)):
            return _detail(self, "expected person, key and type_match", HTTPStatus.BAD_REQUEST)
        data, allowed, refused = self._edit_gate(request)
        if refused is not None:
            return refused
        if not allowed(person):
            return _detail(self, "not allowed", HTTPStatus.FORBIDDEN)
        if (item := find_workout(data.scores, person, key)) is None:
            return _detail(self, "not found", HTTPStatus.NOT_FOUND)
        if item.get("kind") is not None or item.get("reason") != "type":
            return _detail(self, "only a workout of an unknown type can change its type", HTTPStatus.BAD_REQUEST)
        types = (await data.runner.async_types()).get(item.get("source"), [])
        if match not in {e["match"] for e in types}:
            return _detail(self, "type_match: not a type of this workout's source", HTTPStatus.BAD_REQUEST)
        try:
            await data.runner.async_retype(person, key, match)
        except ValueError as err:
            return _detail(self, str(err), HTTPStatus.BAD_REQUEST)
        return self.json({"ok": True}, status_code=HTTPStatus.ACCEPTED)

    async def _post_log(self, request: web.Request, body: dict) -> web.Response:
        """{"action": "log", person, kind, start, minutes, km?, indoor?, plan?}: a workout the person did, logged by hand. The runner
        checks the values and the reply says which plan session it counted for (plan, or null); plan (default false) is the owner's decision for a run."""
        person, plan = body.get("person"), body.get("plan", False)
        if not (isinstance(person, str) and isinstance(body.get("kind"), str) and isinstance(plan, bool)):
            return _detail(self, "expected person and kind as text; plan true or false", HTTPStatus.BAD_REQUEST)
        data, allowed, refused = self._edit_gate(request)
        if refused is not None:
            return refused
        if not allowed(person):
            return _detail(self, "not allowed", HTTPStatus.FORBIDDEN)
        msg = {k: body[k] for k in ("person", "kind", "start", "minutes", "km", "indoor") if k in body}  # only what the runner reads
        try:
            key = await data.runner.async_log(msg, plan)
        except ValueError as err:
            return _detail(self, str(err), HTTPStatus.BAD_REQUEST)
        row = find_workout(data.scores, person, key)  # the fresh scores: the plan session may not have counted (too short, no km)
        return self.json({"ok": True, "key": key, "plan": row.get("plan") if row else None}, status_code=HTTPStatus.ACCEPTED)

    async def _post_run_shoe(self, request: web.Request, body: dict) -> web.Response:
        """{"action": "shoe", person, key, shoe_id}: a run moves to another of its owner's shoes."""
        if not (isinstance(body.get("person"), str) and isinstance(body.get("key"), str)):
            return _detail(self, "expected person, key and shoe_id", HTTPStatus.BAD_REQUEST)
        try:
            shoe_id = _whole(body, "shoe_id")
        except ValueError as err:
            return _detail(self, str(err), HTTPStatus.BAD_REQUEST)
        data, allowed, refused = self._edit_gate(request)
        if refused is not None:
            return refused
        person, key = body["person"], body["key"]
        if not allowed(person):
            return _detail(self, "not allowed", HTTPStatus.FORBIDDEN)
        if find_workout(data.scores, person, key) is None:
            return _detail(self, "not found", HTTPStatus.NOT_FOUND)
        try:
            types = await data.runner.async_types()
            await data.runner.async_shoes(lambda st: shoe_engine.move_run(st, person, key, shoe_id, types))
        except ValueError as err:
            return _detail(self, str(err), HTTPStatus.BAD_REQUEST)
        return self.json({"ok": True}, status_code=HTTPStatus.ACCEPTED)
