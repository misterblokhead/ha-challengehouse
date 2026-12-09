import { get, send } from "./api.js";
import { goalsDone, logToast, pendingDone, serial, shortDate } from "./model.js";

// Remove / Restore / Delete from the activity feed. The row changes at once (pending) and settles when a payload shows the change.
// `pending`: by "person/key", {person, key, want, at, n}; see pendingDone. `toast`: the one message at the bottom, with an optional Undo.
export const TOAST_MS = 5000;
export const pending = $state({});
// What the integration took, by "person/key": the `excluded` it set, or null for a delete. Only the loaded older rows read it (olderState).
export const done = $state({});
export const toast = $state({ on: false, text: "", undo: null });
// Goals saved from the Goals sheet: {entry, at} until a payload's week.goal carries them (goalsDone); the tiles show them meanwhile.
export const pendingGoals = $state({ entry: null, at: 0 });

// Shoe changes are counted by the integration: after one the page reloads at once (App.svelte watches `refresh.n`).
export const refresh = $state({ n: 0 });

let hide, seq = 0;
const sending = {}; // by "person/key": the last send, so an Undo is sent only after its Remove
export function say(text, undo = null) {
  clearTimeout(hide);
  Object.assign(toast, { on: true, text, undo });
  hide = setTimeout(() => (toast.on = false), TOAST_MS);
}

// After every payload: drop what it now shows (or what is older than PENDING_MS)
export function settle(people, now = Date.now()) {
  for (const [id, e] of Object.entries(pending)) if (pendingDone(e, people[e.person]?.feed ?? [], now)) delete pending[id];
  if (pendingGoals.entry && goalsDone(pendingGoals, people, now)) pendingGoals.entry = null;
}

const settingsError = (e) => e.detail ?? (e.status === 403 ? "Not allowed" : e.status === 503 ? "Waiting for fitbridge" : "Couldn't reach Home Assistant");

// The Goals sheet's Save; true once the integration took it. `people`: the payload shown now (saving what it already shows leaves nothing pending).
// `weekStart`: this week's Monday; a save the integration files under a later one leaves the tiles on this week's goals.
export async function saveGoals(entry, people, weekStart) {
  let r;
  try {
    r = await send("POST", "settings", entry);
  } catch (e) {
    say(settingsError(e));
    return false;
  }
  if (r.from && r.from > weekStart) {
    say(`Saved · from Monday ${shortDate(r.from)}`);
    return true;
  }
  Object.assign(pendingGoals, { entry, at: Date.now() });
  settle(people);
  say("Saved · updates within 5 min");
  return true;
}

// The Goals sheet's Cancel change: drops the change waiting for next Monday; true once the integration took it.
export async function cancelGoals() {
  let r;
  try {
    r = await send("POST", "settings", { action: "cancel" });
  } catch (e) {
    say(settingsError(e));
    return false;
  }
  say(r.cancelled === false ? "Nothing to cancel · these goals are in force" : "Change cancelled"); // past midnight Sunday, or cancelled elsewhere
  return true;
}

// action "remove" | "restore"; a manual entry's remove deletes it (fitbridge), so it gets no Undo
export async function act(person, key, action) {
  const id = `${person}/${key}`, prev = pending[id], n = ++seq;
  const manual = key.startsWith("manual:");
  const want = manual && action === "remove" ? null : action === "remove";
  pending[id] = { person, key, want, at: Date.now(), n };
  if (action === "remove" && !manual) say("Removed", () => act(person, key, "restore"));
  try {
    await serial(sending, id, () => send("POST", "workouts", { person, key, action }));
    done[id] = want;
  } catch (e) {
    if (pending[id]?.n === n) { // unless a later tap (Undo) already replaced it
      if (prev) pending[id] = prev;
      else delete pending[id];
    }
    say(e.status === 403 ? "Not allowed" : e.status === 404 ? "Already gone" : "Couldn't reach Home Assistant");
  }
}

const why = (e) => e.detail ?? (e.status === 403 ? "Not allowed" : e.status === 404 ? "Already gone" : "Couldn't reach Home Assistant");

// The next 90 days of a person's feed before the day `before`: {items, more}; null (with the page's usual toast) when it fails.
export async function loadOlder(person, before) {
  try {
    return await get(`feed?person=${encodeURIComponent(person)}&before=${before}`);
  } catch (e) {
    say(why(e));
    return null;
  }
}

// A change to a person's shoes (a body for POST shoes: add, update, current, retire); true once the integration took it.
export async function shoeOp(body) {
  try {
    await send("POST", "shoes", body);
  } catch (e) {
    say(why(e));
    return false;
  }
  refresh.n++;
  return true;
}

// The owner's call on a run's plan check: decision "plan" | "run" | "type" (with `type_match`), or null to clear it. `name` is what the
// toast names: the plan day for "plan", the type for "type". True once the integration took it.
export async function reviewRun(person, key, decision, type_match = null, name = "") {
  try {
    await send("POST", "workouts", { action: "review", person, key, decision, ...(decision === "type" && { type_match }) });
  } catch (e) {
    say(why(e));
    return false;
  }
  refresh.n++;
  say({ plan: `Counts for ${name}`, run: "Kept as a run", type: `Changed to ${name}` }[decision] ?? "Decision cleared");
  return true;
}

// A workout of an unknown type gets its type (`type_match`, any type of its source, a run included); a removed one counts
// again. `name` is what the toast names. True once the integration took it.
export async function retype(person, key, type_match, name) {
  try {
    await send("POST", "workouts", { action: "retype", person, key, type_match });
  } catch (e) {
    say(why(e));
    return false;
  }
  refresh.n++;
  say(`Changed to ${name}`);
  return true;
}

// A run moved to another of its owner's shoes; true once the integration took it.
export async function moveRun(person, key, shoe_id) {
  try {
    await send("POST", "workouts", { action: "shoe", person, key, shoe_id });
  } catch (e) {
    say(why(e));
    return false;
  }
  refresh.n++;
  say("Moved to the other shoe");
  return true;
}

// A workout logged by hand (a logBody; `label`: the plan session its "Counts for" box named): {ok, plan} once the integration took it (plan: the
// session it counted for, or null), else {error} with the reason to show. A success scores it and reloads the page.
export async function logWorkout(body, label = null) {
  let r;
  try {
    r = await send("POST", "workouts", body);
  } catch (e) {
    return { error: why(e) };
  }
  refresh.n++;
  say(logToast(r.plan, body.plan === true, label));
  return { ok: true, plan: r.plan ?? null };
}

// A plan change (POST plans: save, delete, start, stop): the integration's answer, or {error} with the reason to show. A success reloads.
export async function planOp(body) {
  try {
    const r = await send("POST", "plans", body);
    refresh.n++;
    return r;
  } catch (e) {
    return { error: why(e) };
  }
}
