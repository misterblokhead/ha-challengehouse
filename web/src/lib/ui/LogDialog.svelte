<script>
  import { logWorkout } from "../actions.svelte.js";
  import { km1, localDay, logBody, logDistanceKm, logPlanLabel } from "../model.js";
  import Modal from "./Modal.svelte";

  // Log a workout the person did without tracking it, in a Modal: `open()` shows it. A run can count for the plan's next session at once
  // (ticked by default; unticked it is kept as a run), so it never waits in plan review. Saved by POST workouts (logWorkout), which reloads.
  let { person, plan } = $props(); // plan: the person's plan block, or null
  const uid = $props.id();
  const KINDS = [["run", "Run"], ["walk", "Walk"], ["gym", "Gym"], ["home", "Home"]];
  const label = $derived(logPlanLabel(plan));
  const plannedKm = $derived(logDistanceKm(plan));
  let modal;
  let kind = $state("run");
  let date = $state(""), time = $state("");
  let minutes = $state(null), km = $state(null); // a number input is a number, or null when empty
  let indoor = $state(false);
  let counts = $state(true);
  // A distance session counts only with a distance: the box ticked, a run must log its km
  const needKm = $derived(kind === "run" && !!label && counts && plannedKm != null);
  let today = $state(""); // the latest day to pick
  let error = $state(null);
  let busy = $state(false);

  export function open() {
    const now = new Date();
    today = date = localDay(now);
    time = now.toTimeString().slice(0, 5);
    kind = "run";
    minutes = km = null;
    indoor = false;
    counts = true;
    error = null;
    modal.show();
  }

  // Indoors follows the kind until it is touched again: on for gym and home, off for run and walk
  function choose(k) {
    kind = k;
    indoor = k === "gym" || k === "home";
  }

  async function submit(e) {
    e.preventDefault();
    busy = true;
    const plan = kind === "run" && label ? counts : null;
    const r = await logWorkout(logBody(person, { kind, date, time, minutes, km, indoor, plan }), plan ? label : null);
    busy = false;
    if (r.error) error = r.error;
    else modal.close();
  }
</script>

<Modal bind:this={modal} title="Log a workout">
  <form onsubmit={submit}>
    <div class="seg" role="radiogroup" aria-label="Kind">
      {#each KINDS as [k, name] (k)}
        <label class:on={kind === k}>
          <input class="sr" type="radio" name="{uid}-kind" value={k} checked={kind === k} onchange={() => choose(k)} />{name}
        </label>
      {/each}
    </div>
    <div class="row">
      <label class="col">When
        <input class="field" type="date" max={today} required bind:value={date} />
      </label>
      <label class="col">Start time
        <input class="field" type="time" required bind:value={time} />
      </label>
    </div>
    <div class="row">
      <label class="col">Minutes
        <input class="field" type="number" inputmode="numeric" min="1" max="600" step="1" bind:value={minutes} />
      </label>
      {#if kind === "run" || kind === "walk"}
        <label class="col">Km{needKm ? ` (planned ${km1(plannedKm)})` : ""}
          <input class="field" type="number" inputmode="decimal" min="0.1" max="1000" step="0.01" placeholder={needKm ? "" : "optional"}
            required={needKm} bind:value={km} />
        </label>
      {/if}
    </div>
    <label class="line toggle">Indoors <input type="checkbox" bind:checked={indoor} /></label>
    {#if kind === "run" && label}
      <label class="line toggle">Counts for {label} <input type="checkbox" bind:checked={counts} /></label>
    {/if}
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    <button type="submit" class="btn primary" disabled={busy || !minutes || !date || !time || (needKm && !(km > 0))}>Log it</button>
  </form>
</Modal>

<style>
  form { display: flex; flex-direction: column; gap: 0.75rem; }
  .row { display: flex; gap: 0.75rem; }
  .col { display: flex; flex: 1; flex-direction: column; gap: 0.25rem; min-width: 0; font-weight: 600; }
  .col .field { width: 100%; min-width: 0; }
  .line { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; min-height: 3rem; font-weight: 600; }
  .toggle input { width: 1.5rem; height: 1.5rem; accent-color: var(--accent); }
  .error { margin: 0; color: var(--warn-text); font-weight: 600; overflow-wrap: anywhere; }

  /* segmented control: native radios (arrow keys move the choice), the labels are the segments */
  .seg { display: flex; padding: 0.125rem; border-radius: var(--radius-ctl); background: var(--fill); }
  .seg label {
    position: relative; display: grid; place-items: center; flex: 1; min-height: 2.75rem; border-radius: 8px;
    font-weight: 600; cursor: pointer; transition: background var(--fade);
  }
  .seg label.on { background: var(--card); box-shadow: 0 1px 4px rgba(0, 0, 0, 0.12); }
  .seg label:has(:focus-visible) { outline: 2px solid var(--accent); outline-offset: 2px; }
</style>
