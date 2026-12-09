<script>
  import { act, done, moveRun, pending, retype, reviewRun } from "../actions.svelte.js";
  import { get } from "../api.js";
  import { charts, detailActions, figures, gymRows, header, noteText, paced, speedShown, splitRows, zoneRows } from "../details.js";
  import { checkLine, feedRow, shoePicker } from "../model.js";
  import Modal from "./Modal.svelte";

  // One workout's details (GET workout) in a wide Modal you can swipe down: `open(item)` with a feed row, or `{key}` alone
  // (the fastest 1 km). Header, figures, map, graphs, HR zones, splits, the gym block, then Remove / Restore / Delete and the shoe for
  // who may edit this person. Leaflet and uPlot load on the first open (loadViz); if that fails the rest stays and the map says so.
  // feed: the person's payload feed (a row's live excluded); shoes: the owner's shoe rows when the viewer may move runs, else null.
  // reviewTypes: the payload's {source: [{match, name}]} for a run that is not a run ("Not a run…"); retypeTypes: every type
  // per source, for a workout of an unknown type ("Type").
  let { person, feed, viewer, shoes = null, runShoes, reviewTypes = {}, retypeTypes = {} } = $props();
  const uid = $props.id();
  const loadViz = () => import("../viz.js");
  let modal;
  let snap = $state.raw(null); // the row it opened from
  let d = $state.raw(null), failure = $state.raw(null);
  let viz = $state.raw(null), vizError = $state.raw(null);
  let confirming = $state(false);
  let choosing = $state(false); // "Not a run…" is open
  let seq = 0;

  export async function open(item) {
    const body = modal.show();
    if (!body) return;
    const n = ++seq;
    snap = item;
    d = failure = vizError = null;
    confirming = choosing = false;
    body.scrollTop = 0;
    try {
      const res = await get(`workout?person=${encodeURIComponent(person)}&key=${encodeURIComponent(item.key)}`);
      if (n !== seq) return; // closed (and maybe reopened) meanwhile
      d = res;
      if ((res.route?.length || res.series) && !viz) loadViz().then((m) => (viz = m), (e) => n === seq && (vizError = e));
    } catch (e) {
      if (n === seq) failure = e;
    }
  }

  function closed() {
    seq++;
    snap = d = null; // the map and graphs go with it
  }

  // The workout as the feed shows it now: the payload's row, else (an older row, the fastest 1 km) what was done to it here;
  // a sent Remove / Restore first, as FeedRow
  const id = $derived(snap && `${person}/${snap.key}`);
  const entry = $derived(id && pending[id]);
  const item = $derived.by(() => {
    if (!snap) return null;
    const base = feed.find((w) => w.key === snap.key) ?? { ...d?.summary, ...snap, excluded: done[id] ?? snap.excluded ?? false };
    return entry && entry.want !== null ? { ...base, excluded: entry.want } : base;
  });
  const acts = $derived(d && item ? detailActions(viewer, person, item) : { remove: null, shoe: false });
  const picker = $derived(acts.shoe && shoes ? shoePicker(shoes, runShoes?.[snap.key]) : null);
  const h = $derived(d && header(d.summary));
  const figs = $derived(d ? figures(d).filter(([k]) => !(k === "Shoe" && picker?.options.length)) : []);
  const graphs = $derived(d && charts(d));
  const zones = $derived(d && zoneRows(d.zones, d.max_hr));
  const splits = $derived(d ? splitRows(d) : []);
  const gym = $derived(d && gymRows(d.gym));
  const speed = $derived(d && speedShown(d));
  const check = $derived(item?.check ?? null); // the plan check of a run (null: not a plan run, or an older row)
  const review = $derived(item?.review ?? null); // the owner's decision; a "Not a run…" one leaves the row without a check
  const types = $derived(reviewTypes[item?.source] ?? []);
  // the owner may name the type of a workout the type table does not know (it counts nothing until then)
  const retypes = $derived(acts.remove !== null && item?.reason === "type" ? retypeTypes[item.source] ?? [] : []);
  const kmh = $derived(item?.km && item.minutes ? item.km / (item.minutes / 60) : null); // an indoor run's only speed
  const why = (e) => (e.status === 404 ? "Workout not found" : e.status === 503 ? "Waiting for fitbridge" : "Couldn't reach Home Assistant");

  async function pick(e) {
    const select = e.currentTarget;
    if (!(await moveRun(person, snap.key, Number(select.value)))) select.value = String(picker.value); // refused: back to the shoe it is on
  }
  // The owner's call on the plan check (reviewRun); the page reloads after it, which marks the chosen button
  const decide = (decision, type_match = null, name = "") => reviewRun(person, snap.key, decision, type_match, name);
  async function pickType(e) {
    const m = e.currentTarget.value;
    await decide("type", m, types.find((t) => t.match === m)?.name ?? m);
  }
  async function pickRetype(e) {
    const m = e.currentTarget.value;
    await retype(person, snap.key, m, retypes.find((t) => t.match === m)?.name ?? m);
  }
  const label = { remove: "Remove", restore: "Restore", delete: "Delete" };
  function action() {
    if (acts.remove === "delete") confirming = true;
    else act(person, snap.key, acts.remove);
  }
</script>

<Modal bind:this={modal} title={h?.title ?? snap?.name ?? "Workout"} drag wide onclose={closed}>
  {#if failure}
    <p class="msg" role="status">{why(failure)}</p>
  {:else if !d}
    <p class="msg" role="status">Loading…</p>
  {:else}
    <p class="sub">
      {h.date} · {h.time} · {h.duration}
      {#if h.plan}<span class="mini">{h.plan}</span>{/if}
      {#if item && feedRow(item).label}<span class="mini off">{feedRow(item).label}</span>{/if}
    </p>
    {#if figs.length || picker?.options.length}
      <dl>
        {#each figs as [k, v] (k)}<div><dt>{k}</dt><dd>{v}</dd></div>{/each}
        {#if picker?.options.length}
          <div class="shoe"><dt><label for="{uid}-shoe">Shoe</label></dt><dd>
            <select id="{uid}-shoe" value={picker.value} onchange={pick}>
              {#if picker.extra}<option value="" disabled>{picker.extra}</option>{/if}
              {#each picker.options as o (o.id)}<option value={o.id}>{o.label}</option>{/each}
            </select>
          </dd></div>
        {/if}
      </dl>
    {/if}
    {#if noteText(d.note)}<p class="caption note">{noteText(d.note)}</p>{/if}

    {#if retypes.length}
      <h3>Type</h3>
      <p class="check">This type doesn't count. Choose what it was; a removed workout counts again.</p>
      <div class="acts review">
        <select aria-label="Change the type to" value="" onchange={pickRetype}>
          <option value="" disabled>Choose a type</option>
          {#each retypes as t (t.match)}<option value={t.match}>{t.name}</option>{/each}
        </select>
      </div>
    {/if}

    {#if check || review}
      <h3>Programme</h3>
      {#if check}
        <p class="check" class:warn={item.needs_review}>{checkLine(check, kmh, item.km)}</p>
      {:else if review.decision === "type"}
        <p class="check">Changed to {types.find((t) => t.match === review.type_match)?.name ?? review.type_match}</p>
      {/if}
      {#if acts.remove !== null && (item.needs_review || review)}
        <div class="acts review">
          <button type="button" class="btn" class:on={review?.decision === "plan"} aria-pressed={review?.decision === "plan"} onclick={() => decide("plan", null, check?.label ?? "the plan day")}>Counts for the plan day</button>
          <button type="button" class="btn" class:on={review?.decision === "run"} aria-pressed={review?.decision === "run"} onclick={() => decide("run")}>A run, not the programme</button>
          {#if types.length}
            <button type="button" class="btn" class:on={review?.decision === "type"} aria-pressed={review?.decision === "type"} onclick={() => (choosing = !choosing)}>Not a run…</button>
          {/if}
          {#if choosing || review?.decision === "type"}
            <select aria-label="Change the type to" value={review?.decision === "type" ? review.type_match : ""} onchange={pickType}>
              <option value="" disabled>Choose a type</option>
              {#if review?.type_match && !types.some((t) => t.match === review.type_match)}<option value={review.type_match}>{review.type_match}</option>{/if}
              {#each types as t (t.match)}<option value={t.match}>{t.name}</option>{/each}
            </select>
          {/if}
          {#if review}<button type="button" class="link" onclick={() => decide(null)}>Clear decision</button>{/if}
        </div>
      {/if}
    {/if}

    {#if d.route?.length || graphs?.list.length}
      {#if vizError}
        <p class="caption note">Map unavailable</p>
      {:else if !viz}
        <div class="ph" style:height="{d.route?.length ? 220 : 0}px" aria-hidden="true"></div>
      {:else}
        {#if d.route?.length}<viz.MapView route={d.route} kind={paced(d) ? "run" : "gym"} />{/if}
        {#each graphs?.list ?? [] as g (g.label)}
          <h3>{g.label}</h3>
          <viz.Chart x={graphs.x} label={g.label} values={g.values} color={g.color} fmt={g.fmt} />
        {/each}
      {/if}
    {/if}

    {#if zones}
      <h3>Heart-rate zones</h3>
      <ul class="zones">
        {#each zones as z (z.zone)}
          <li>
            <span class="zn">{z.zone} <small>{z.bpm}</small></span>
            <span class="bar"><span style:width="{z.pct}%"></span></span>
            <span class="num">{z.time} · {z.pct}%</span>
          </li>
        {/each}
      </ul>
    {/if}

    {#if splits.length}
      <h3>Splits</h3>
      <table>
        <thead><tr><th>Km</th><th>Time</th><th>{speed ? "km/h" : "Pace"}</th><th>HR</th><th>Climb</th></tr></thead>
        <tbody>
          {#each splits as s, i (i)}<tr><td>{s.km}</td><td>{s.time}</td><td>{s.pace}</td><td>{s.hr}</td><td>{s.climb}</td></tr>{/each}
        </tbody>
      </table>
    {/if}

    {#if gym}
      <h3>Exercises</h3>
      <ul class="gym">
        {#each gym.exercises as e, i (i)}
          <li>{e.name} · <b>{e.set}</b>{#if e.record} <span role="img" aria-label="Record">🏆</span>{/if}</li>
        {/each}
        <li class="vol">Total volume · <b>{gym.volume}</b></li>
      </ul>
    {/if}

    {#if acts.remove && entry?.want !== null}
      <div class="acts">
        {#if confirming}
          <span class="ask">Delete manual entry?</span>
          <button type="button" class="btn" onclick={() => (confirming = false)}>Cancel</button>
          <button type="button" class="btn danger" onclick={() => (act(person, snap.key, "remove"), modal.close())}>Delete</button>
        {:else}
          <button type="button" class="btn" class:danger={acts.remove !== "restore"} onclick={action}>{label[acts.remove]}</button>
        {/if}
      </div>
    {/if}
  {/if}
</Modal>

<style>
  .sub { display: flex; flex-wrap: wrap; align-items: center; gap: 0.375rem; margin: 0 0 0.75rem; color: var(--muted); font-size: 0.875rem; }
  .mini {
    padding: 0.0625rem 0.4375rem; border-radius: var(--radius-chip); font-size: 0.6875rem; font-weight: 700;
    background: color-mix(in srgb, var(--bonus) 18%, transparent); color: var(--fg);
  }
  .mini.off { background: var(--fill); }
  dl { display: grid; grid-template-columns: repeat(auto-fill, minmax(7.5rem, 1fr)); gap: 0.5rem 1rem; margin: 0 0 0.75rem; }
  dt { color: var(--muted); font-size: 0.75rem; font-weight: 600; }
  dd { margin: 0; font-weight: 600; font-variant-numeric: tabular-nums; }
  .shoe { grid-column: 1 / -1; }
  select {
    min-height: 2.75rem; max-width: 100%; padding: 0 0.5rem; border: 1px solid var(--line); border-radius: var(--radius-ctl);
    background: var(--card); color: var(--fg); font: inherit; font-size: 1rem; /* 16 px: iOS does not zoom into it */
  }
  select:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
  .note { margin: 0 0 0.75rem; }
  .ph { border-radius: var(--radius-card); background: var(--fill); }
  h3 { margin: 1rem 0 0.375rem; font-size: 0.8125rem; font-weight: 600; color: var(--muted); text-transform: uppercase; letter-spacing: 0.04em; }
  ul { margin: 0; padding: 0; list-style: none; }
  .zones li { display: grid; grid-template-columns: 7rem 1fr auto; align-items: center; gap: 0.625rem; padding: 0.25rem 0; font-size: 0.875rem; }
  .zn { font-weight: 600; }
  small { color: var(--muted); font-weight: 500; }
  .bar { height: 0.5rem; border-radius: var(--radius-chip); background: var(--fill); overflow: hidden; }
  .bar span { display: block; height: 100%; background: var(--warn-text); }
  .num { font-variant-numeric: tabular-nums; color: var(--muted); }
  table { width: 100%; border-collapse: collapse; font-size: 0.875rem; font-variant-numeric: tabular-nums; }
  th { color: var(--muted); font-size: 0.75rem; font-weight: 600; text-align: start; padding: 0.25rem 0; }
  td { padding: 0.375rem 0; border-top: 1px solid var(--line); }
  .gym li { padding: 0.625rem 0; }
  .gym li + li { border-top: 1px solid var(--line); }
  b { font-weight: 600; font-variant-numeric: tabular-nums; color: var(--soon-text); } /* the workouts orange, as in Progress */
  .vol { color: var(--muted); }
  .acts { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; margin-top: 1rem; }
  .check { margin: 0; font-variant-numeric: tabular-nums; }
  .check.warn { color: var(--warn-text); font-weight: 600; }
  .acts.review { margin-top: 0.5rem; }
  .btn.on { background: color-mix(in srgb, var(--accent) 18%, transparent); }
  .link { min-height: 2.75rem; padding: 0 0.5rem; border: 0; background: none; color: var(--accent-text); font: inherit; font-size: 0.875rem; }
  .danger { color: var(--warn-text); }
  .ask { flex-basis: 100%; font-weight: 600; }
</style>
