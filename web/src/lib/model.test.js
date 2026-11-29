import { test } from "node:test";
import assert from "node:assert/strict";
import { counts, goals, ringFractions, stepsLine, togetherLine, rewardLine, levelProgress, weekLabel, staleSince, feedRow, planBar, layout, shortDate, pendingDone, PENDING_MS, serial, shoeRow, goalsDraft, maxHrText, clampGoal, isoWeek, goalsDone, withPendingGoals, weekBars, localDay, stepsSummary, liftSet, liftLine, GROUPS, groupRows, groupedLifts, paceText, recordKeys, SHOE_LIMITS, SHOE_DEFAULT_KM, shoesManageable, shoeForm, shoePicker, mergeOlder, minusDays, olderState, connectOnTop, connectSteps, connectStatus, connectIds, gymCaption, programmeText, checkLine, logPlanLabel, logBody, logDistanceKm, logToast } from "./model.js";

const week = { runs: 1, workouts: 2, active_days: 3, bonus: 1, goal: { runs: 2, workouts: 2, active_days: 4, steps: 10000 }, days_left: 3, week: "2026-W44" };

test("ringFractions: runs, workouts, active days against their goals, clamped to 0..1", () => {
  assert.deepEqual(ringFractions(week), [0.5, 1, 0.75]);
  assert.deepEqual(ringFractions({ ...week, runs: 5, active_days: 9 }), [1, 1, 1]);
  assert.deepEqual(ringFractions({ ...week, runs: 0, workouts: 1, active_days: 0 }), [0, 0.5, 0]);
});

test("ringFractions: goal 0 is always full", () => {
  const zero = { runs: 0, workouts: 0, active_days: 0, bonus: 0, goal: { runs: 0, workouts: 0, active_days: 0 } };
  assert.deepEqual(ringFractions(zero), [1, 1, 1]);
  assert.deepEqual(ringFractions({ ...zero, goal: { runs: 0, workouts: 2, active_days: 4 }, workouts: 1, active_days: 1 }), [1, 0.5, 0.25]);
});

test("ringFractions: an older payload (gym, no active_days) still reads", () => {
  const old = { runs: 1, gym: 1, bonus: 1, goal: { runs: 2, gym: 2 } };
  assert.deepEqual(ringFractions(old), [0.5, 0.5, 1]);
  assert.deepEqual(ringFractions({ ...old, goal: { runs: 2, gym: 2, active_days: 3 } }), [0.5, 0.5, 0]);
  assert.deepEqual(ringFractions({ ...old, workouts: 2, goal: { ...old.goal, workouts: 4 } }), [0.5, 0.5, 1]); // workouts wins over gym
});

test("stepsLine: steps so far and what is left, Active day once reached, nothing without a sensor", () => {
  assert.equal(stepsLine(8412, 10000), "👟 8,412 steps today · 1,588 to go");
  assert.equal(stepsLine(10000, 10000), "👟 10,000 steps today · Active day ✓");
  assert.equal(stepsLine(12034, 10000), "👟 12,034 steps today · Active day ✓");
  assert.equal(stepsLine(0, 10000), "👟 0 steps today · 10,000 to go");
  assert.equal(stepsLine(null, 10000), null);
  assert.equal(stepsLine(undefined, 10000), null);
  assert.equal(stepsLine(500, undefined), "👟 500 steps today"); // an older payload without a steps goal
});

const person1 = { name: "Person1", week: { ...week, goal_met: true } };
const person2 = { name: "Person2", week: { runs: 1, workouts: 1, active_days: 1, goal_met: false, goal: { runs: 1, workouts: 1, active_days: 3, steps: 8000 } } };
const people = { person1, person2 };
const gw = (over) => ({ mode: "own", met: false, reward: "Pizza night", together: { done: 0, target: 1 }, team: { done: 0, target: 8 }, members_met: { person1: true, person2: false }, ...over });

test("togetherLine: each member's goals, then the mode's own count", () => {
  assert.equal(togetherLine(gw(), people), "Person1 ✓ · Person2 2 of 3");
  assert.equal(togetherLine(gw({ mode: "together" }), people), "Person1 ✓ · Person2 2 of 3 · 0 of 1 together");
  assert.equal(togetherLine(gw({ mode: "together", together: { done: 1, target: 1 } }), people), "Person1 ✓ · Person2 2 of 3 · 1 of 1 together ✓");
  assert.equal(togetherLine(gw({ mode: "team", team: { done: 5, target: 8 } }), people), "5 of 8 team points");
  assert.equal(togetherLine(gw({ mode: "team", met: true, team: { done: 9, target: 8 } }), people), "9 of 8 team points ✓");
});

test("togetherLine: a member with no goal to count shows a tick, an unknown id its id, an older week its gym", () => {
  const none = { name: "Person2", week: { runs: 0, workouts: 0, active_days: 0, goal: { runs: 0, workouts: 0, active_days: 0 } } };
  assert.equal(togetherLine(gw({ members_met: { person2: true } }), { person2: none }), "Person2 ✓");
  assert.equal(togetherLine(gw({ members_met: { ghost: false } }), people), "ghost 0 of 0");
  const old = { name: "Old", week: { runs: 1, gym: 1, goal: { runs: 1, gym: 1 } } };
  assert.equal(togetherLine(gw({ members_met: { old: false } }), { old }), "Old 2 of 2");
});

test("counts and goals: an older payload's gym and missing fields read as workouts and 0", () => {
  const w = { runs: 1, gym: 2, goal: { runs: 2, gym: 3 } };
  assert.deepEqual([counts(w), goals(w)], [[1, 2, 0], [2, 3, 0]]);
  assert.deepEqual(counts({ runs: 0, goal: {} }), [0, 0, 0]);
});

test("rewardLine: what unlocks it, then unlocked, nothing without a reward", () => {
  assert.equal(rewardLine(gw()), "Pizza night: unlocks when you both make your goals");
  assert.equal(rewardLine(gw({ mode: "together", together: { done: 0, target: 2 } })), "Pizza night: unlocks when you both make your goals and do 2 together");
  assert.equal(rewardLine(gw({ mode: "team", team: { done: 0, target: 8 } })), "Pizza night: unlocks when you reach 8 team points");
  assert.equal(rewardLine(gw({ met: true })), "Pizza night unlocked!");
  assert.equal(rewardLine(gw({ reward: "" })), null);
  assert.equal(rewardLine(gw({ reward: "", met: true })), null);
});

test("levelProgress: xp inside the current level", () => {
  assert.deepEqual(levelProgress({ level: 3, xp: 250, level_floor: 200, next_level_xp: 400 }), { level: 3, into: 50, span: 200, frac: 0.25 });
  assert.deepEqual(levelProgress({ level: 1, xp: 0, level_floor: 0, next_level_xp: 100 }), { level: 1, into: 0, span: 100, frac: 0 });
  assert.equal(levelProgress({ level: 2, xp: 500, level_floor: 200, next_level_xp: 400 }).frac, 1);
});

test("weekLabel: week number and days left, singular at 1", () => {
  assert.equal(weekLabel({ week: "2026-W44", days_left: 3 }), "Week 44 · 3 days left");
  assert.equal(weekLabel({ week: "2026-W44", days_left: 1 }), "Week 44 · 1 day left");
  assert.equal(weekLabel({ week: "2027-W01", days_left: 0 }), "Week 1 · 0 days left");
  assert.equal(weekLabel({ week: "2026-W05", days_left: 2 }), "Week 5 · 2 days left");
});

test("staleSince: local HH:MM once older than the limit, else null", () => {
  const at = new Date(2026, 9, 26, 22, 10);
  const at8 = at.toISOString();
  assert.equal(staleSince(at8, new Date(2026, 9, 26, 22, 24)), null);
  assert.equal(staleSince(at8, new Date(2026, 9, 26, 22, 25)), null);
  assert.equal(staleSince(at8, new Date(2026, 9, 26, 22, 26)), "Updated 22:10");
  assert.equal(staleSince(new Date(2026, 9, 26, 7, 5).toISOString(), new Date(2026, 9, 26, 9, 0)), "Updated 07:05");
  assert.equal(staleSince(at8, new Date(2026, 9, 26, 22, 20), 5), "Updated 22:10");
});

const run = { key: "endurain:1", kind: "run", name: "Morning Run", start: "2026-10-26T07:30:00+01:00", minutes: 28, km: 3.1, avg_hr: 150.6552059052059, plan: "W1D2", xp: 24, excluded: false, url: "https://e/1" };

test("feedRow: a counted run", () => {
  assert.deepEqual(feedRow({ ...run, counts: true, reason: null }), {
    title: "Morning Run", when: "Mon 26 Oct, 07:30", duration: "28 min", xp: "+24", label: null, removable: "remove", plan: "W1D2", chip: null,
  });
});

test("feedRow: an uncounted workout says why", () => {
  assert.equal(feedRow({ ...run, counts: false, reason: "short", xp: 0 }).label, "Too short");
  assert.equal(feedRow({ ...run, counts: false, reason: "easy", xp: 0 }).label, "Too easy");
  assert.equal(feedRow({ ...run, counts: false, reason: "type", xp: 0 }).label, "Type not counted");
  assert.equal(feedRow({ ...run, counts: false, reason: "no_gps", xp: 0 }).label, "No GPS");
  assert.equal(feedRow(run).label, null); // an older payload without `counts`
});

test("feedRow: long durations in hours, no xp when 0", () => {
  const gym = { key: "opengym:9", kind: "gym", name: "Gym", start: "2026-10-25T18:05:00+01:00", minutes: 65, km: null, avg_hr: null, plan: null, xp: 0, excluded: false, url: null };
  assert.deepEqual(feedRow(gym), {
    title: "Gym", when: "Sun 25 Oct, 18:05", duration: "1 h 05 min", xp: "", label: null, removable: "remove", plan: null, chip: null,
  });
  assert.equal(feedRow({ ...gym, minutes: 60 }).duration, "1 h");
});

test("feedRow: an active day shows its steps, has no Remove", () => {
  const day = { key: "steps:person1:2026-10-26", kind: "active_day", name: "Active day", start: "2026-10-26T00:00:00+01:00", minutes: 0, km: null, avg_hr: null, plan: null, xp: 15, steps: 12034, excluded: false, url: null };
  assert.deepEqual(feedRow(day), {
    title: "Active day", when: "Mon 26 Oct", duration: "12,034 steps", xp: "+15", label: null, removable: null, plan: null, chip: null,
  });
});

test("feedRow: a malformed start gives an empty date, not a throw", () => {
  assert.equal(feedRow({ ...run, start: "yesterday" }).when, "");
});

test("feedRow: removable is restore when excluded, delete for manual keys, else remove", () => {
  assert.equal(feedRow({ ...run, excluded: true }).removable, "restore");
  assert.equal(feedRow({ ...run, key: "manual:12-ab" }).removable, "delete");
  assert.equal(feedRow({ ...run, key: "manual:12-ab", excluded: true }).removable, "restore");
  assert.equal(feedRow(run).removable, "remove");
});

test("planBar: warm-up walk then intervals as fractions of the total", () => {
  const plan = { state: "W1D2", plan: "c25k", completed: 1, week: 1, day: 2, target: "5 km", due_today: true, warmup_s: 300, intervals: [["run", 60], ["walk", 90], ["run", 60], ["walk", 90]] };
  assert.deepEqual(planBar(plan), [
    { kind: "walk", frac: 0.5 }, { kind: "run", frac: 0.1 }, { kind: "walk", frac: 0.15 }, { kind: "run", frac: 0.1 }, { kind: "walk", frac: 0.15 },
  ]);
  assert.deepEqual(planBar({ state: "W1D2", warmup_s: 0, intervals: [["run", 30], ["walk", 30]] }), [{ kind: "run", frac: 0.5 }, { kind: "walk", frac: 0.5 }]);
});

test("planBar: graduated plan has no bar", () => {
  assert.deepEqual(planBar({ state: "Graduated", plan: "c25k", completed: 27, week: null, day: null, target: null, due_today: false, warmup_s: null, intervals: [] }), []);
});

test("planBar: the cool-down walk comes last", () => {
  assert.deepEqual(planBar({ warmup_s: 0, cooldown_s: 300, intervals: [["run", 300], ["walk", 600]] }), [
    { kind: "run", frac: 0.25 }, { kind: "walk", frac: 0.5 }, { kind: "walk", frac: 0.25 },
  ]);
});

const w1 = { warmup_s: 300, cooldown_s: 300, times: 8, steps: [["run", 60], ["walk", 90]] };

test("programmeText: W1, a repeated pair", () => {
  assert.equal(programmeText(w1), "5 min warm-up walk · 8 × (1 min run + 1.5 min walk) · 5 min cool-down walk");
});

test("programmeText: W3, a repeated four-step block", () => {
  const w3 = { ...w1, times: 2, steps: [["run", 90], ["walk", 90], ["run", 180], ["walk", 180]] };
  assert.equal(programmeText(w3), "5 min warm-up walk · 2 × (1.5 min run + 1.5 min walk + 3 min run + 3 min walk) · 5 min cool-down walk");
});

test("programmeText: W4, once through, steps joined with arrows", () => {
  const w4 = { ...w1, times: 1, steps: [["run", 180], ["walk", 90], ["run", 300], ["walk", 150], ["run", 180], ["walk", 90], ["run", 300]] };
  assert.equal(programmeText(w4), "5 min warm-up walk · 3 min run → 1.5 min walk → 5 min run → 2.5 min walk → 3 min run → 1.5 min walk → 5 min run · 5 min cool-down walk");
});

test("programmeText: no warm-up or cool-down leaves those parts out; graduated or no plan is empty", () => {
  assert.equal(programmeText({ ...w1, warmup_s: 0, cooldown_s: 0, times: 1, steps: [["run", 60]] }), "1 min run");
  assert.equal(programmeText({ ...w1, warmup_s: 0, cooldown_s: 0 }), "8 × (1 min run + 1.5 min walk)");
  assert.equal(programmeText({ ...w1, steps: [] }), "");
  assert.equal(programmeText(null), "");
});

test("feedRow: chips for a match, a review, an indoor run, and none", () => {
  const check = { state: "match", found: 8, planned: 8, run_s: 570, planned_run_s: 480, label: "W1D2" };
  assert.deepEqual(feedRow({ ...run, check }).chip, { text: "8/8 blocks", tone: "plain" });
  assert.deepEqual(feedRow({ ...run, check: { ...check, state: "review", found: 5 }, needs_review: true }).chip, { text: "Review", tone: "warn" });
  assert.equal(feedRow({ ...run, check: { ...check, state: "review" }, needs_review: false }).chip, null); // decided
  assert.deepEqual(feedRow({ ...run, check: { ...check, state: "indoor" } }).chip, { text: "indoor", tone: "plain" });
  assert.equal(feedRow({ ...run, check: { ...check, state: "none" } }).chip, null);
  assert.equal(feedRow({ ...run, check: null }).chip, null);
  assert.equal(feedRow(run).chip, null); // an older payload
});

test("feedRow: a caught-up run says so after its plan day", () => {
  assert.equal(feedRow({ ...run, plan: "W1D3", caught_up: true }).plan, "W1D3 · caught up");
  assert.equal(feedRow({ ...run, plan: "W1D3", caught_up: false }).plan, "W1D3");
});

test("checkLine: a match, a review, an indoor run", () => {
  const c = { state: "match", found: 8, planned: 8, run_s: 570, planned_run_s: 480, label: "W1D2" };
  assert.equal(checkLine(c), "8 of 8 run blocks · 9.5 of 8 min running · matches W1D2");
  assert.equal(checkLine({ ...c, state: "review", found: 5, run_s: 300 }), "5 of 8 run blocks · 5 of 8 min running · doesn't match W1D2");
  assert.equal(checkLine({ ...c, state: "indoor", found: 0, run_s: 0 }, 6), "Indoor: 6.0 km/h average");
  assert.equal(checkLine({ ...c, state: "indoor", found: 0, run_s: 0 }), "Indoor run"); // no distance to average
  assert.equal(checkLine({ ...c, state: "none", found: 0, run_s: 0 }), "No track to check · counts by duration");
});

test("layout: the viewer's own tile first, the rest after", () => {
  const people = { alex: {}, sam: {} };
  assert.deepEqual(layout({ person: "sam", can_edit: ["sam"] }, people), { self: "sam", others: ["alex"] });
  assert.deepEqual(layout({ person: null, can_edit: [] }, people), { self: null, others: ["alex", "sam"] });
  assert.deepEqual(layout({ person: "gone", can_edit: [] }, people), { self: null, others: ["alex", "sam"] });
});

test("shortDate: day and month", () => {
  assert.equal(shortDate("2026-10-23"), "23 Oct");
  assert.equal(shortDate("2027-01-05"), "5 Jan");
});

test("pendingDone: settles when the payload shows the asked state, the workout is gone, or 10 min pass", () => {
  const feed = [{ key: "e:1", excluded: false }, { key: "manual:2", excluded: false }];
  const at = 1_000_000;
  const remove = { key: "e:1", want: true, at };
  assert.equal(pendingDone(remove, feed, at + 60000), false);
  assert.equal(pendingDone(remove, [{ key: "e:1", excluded: true }], at + 60000), true);
  assert.equal(pendingDone(remove, feed, at + 7 * 60000), false); // a scoring cycle (~5-6 min) plus a poll can pass first
  assert.equal(pendingDone(remove, feed, at + PENDING_MS + 1), true);
  assert.equal(pendingDone({ key: "e:1", want: false, at }, feed, at), true); // an Undo before fitbridge applied the remove
  const del = { key: "manual:2", want: null, at };
  assert.equal(pendingDone(del, feed, at + 60000), false);
  assert.equal(pendingDone(del, feed.slice(0, 1), at + 60000), true);
  assert.equal(pendingDone(remove, [], at), true);
});

test("serial: a call for the same id waits until the previous one settled, even a failed one", async () => {
  const tails = {}, log = [];
  let release;
  const first = serial(tails, "p/k", () => new Promise((_, reject) => (release = () => reject(new Error("503")))).finally(() => log.push("remove")));
  const second = serial(tails, "p/k", async () => log.push("restore"));
  const other = serial(tails, "p/x", async () => log.push("other"));
  await other;
  assert.deepEqual(log, ["other"]); // another workout does not wait; the Undo waits for its Remove
  release();
  await assert.rejects(first);
  await second;
  assert.deepEqual(log, ["other", "remove", "restore"]);
  await new Promise((r) => setTimeout(r));
  assert.deepEqual(tails, {}); // nothing kept once idle
});

test("shoeRow: km toward the limit, Replace soon from 90 %, Replace from 100 %", () => {
  const shoe = { name: "Hoka", km: 412.4, limit: 700, runs: 40, last_run: "2026-10-26T12:00:00Z" };
  assert.deepEqual(shoeRow(shoe), { name: "Hoka", km: "412 / 700 km", frac: 412.4 / 700, state: "ok", label: null, detail: "40 runs · last run 26 Oct" });
  assert.equal(shoeRow({ ...shoe, km: 4.13 }).km, "4.1 / 700 km");
  assert.deepEqual([629.9, 630, 699.9].map((km) => shoeRow({ ...shoe, km }).state), ["ok", "soon", "soon"]);
  assert.equal(shoeRow({ ...shoe, km: 630 }).label, "Replace soon");
  const worn = shoeRow({ ...shoe, km: 812 });
  assert.equal(worn.state, "replace");
  assert.equal(worn.label, "Replace");
  assert.equal(worn.frac, 1);
});

test("shoeRow: unknown km, one run, no runs yet", () => {
  const gone = shoeRow({ name: "sensor.gone", km: null, limit: 500, runs: null, last_run: null });
  assert.deepEqual(gone, { name: "sensor.gone", km: "—", frac: 0, state: "unknown", label: null, detail: "" });
  assert.equal(shoeRow({ name: "Nike", km: 3, limit: 700, runs: 1, last_run: "2026-10-05T12:00:00Z" }).detail, "1 run · last run 5 Oct");
  assert.equal(shoeRow({ name: "Nike", km: 0, limit: 700, runs: 0, last_run: null }).detail, "No runs yet");
});

const twoPeople = { person1: { name: "Person1" }, person2: { name: "Person2" } };
const defaults = { person1: { runs: 2, workouts: 1, active_days: 3, steps: 10000 }, person2: { runs: 1, workouts: 1, active_days: 0, steps: 8000 } };

test("goalsDraft: the current entry wins, without its from", () => {
  const current = { from: "2026-10-26", people: { person1: { runs: 3, workouts: 2, active_days: 4, steps: 12000 }, person2: { runs: 1, workouts: 2, active_days: 3, steps: 9000 } },
    couple: { mode: "team", together: 2, team: 10, reward: "Pizza night" } };
  const { from, ...entry } = current;
  assert.deepEqual(goalsDraft({ current, defaults }, twoPeople), { ...entry, profiles: { person1: { birth_year: null }, person2: { birth_year: null } } });
});

test("goalsDraft: defaults (and couple own/1/8/\"\") without a current entry; a person missing from it uses the defaults", () => {
  assert.deepEqual(goalsDraft({ current: null, defaults }, twoPeople), { people: defaults, couple: { mode: "own", together: 1, team: 8, reward: "" }, profiles: { person1: { birth_year: null }, person2: { birth_year: null } } });
  const current = { from: "2026-10-26", people: { person1: { runs: 3, workouts: 2, active_days: 4, steps: 12000 } }, couple: { mode: "own", together: 1, team: 8, reward: "" } };
  assert.deepEqual(goalsDraft({ current, defaults }, twoPeople).people.person2, defaults.person2);
  // an older payload's defaults may lack a field: scoring.toml's defaults, inside the limits
  assert.deepEqual(goalsDraft({ current: null, defaults: { person1: { runs: 2, workouts: 1, active_days: null, steps: null } } }, { person1: {} }).people.person1,
    { runs: 2, workouts: 1, active_days: 0, steps: 10000 });
});

test("goalsDraft: a change waiting for next Monday wins over the current entry", () => {
  const current = { from: "2026-10-26", people: { person1: { runs: 3, workouts: 2, active_days: 4, steps: 12000 }, person2: { runs: 1, workouts: 2, active_days: 3, steps: 9000 } },
    couple: { mode: "team", together: 2, team: 10, reward: "" } };
  const pending = { ...current, from: "2026-11-09", couple: { ...current.couple, mode: "own" }, people: { ...current.people, person1: { ...current.people.person1, runs: 1 } } };
  const d = goalsDraft({ current, pending, defaults }, twoPeople);
  assert.equal(d.people.person1.runs, 1);
  assert.equal(d.couple.mode, "own");
});

test("goalsDraft: the stored birth years are the field's values, none is null (what the POST body sends to clear)", () => {
  const draft = goalsDraft({ current: null, defaults, profiles: { person1: { birth_year: 1900 } } }, twoPeople);
  assert.deepEqual(draft.profiles, { person1: { birth_year: 1900 }, person2: { birth_year: null } });
  assert.equal(goalsDraft({ current: null, defaults }, twoPeople).profiles.person1.birth_year, null); // an older integration sends no profiles
});

test("maxHrText: estimate, measured with its day, none", () => {
  assert.equal(maxHrText({ bpm: 180, source: "estimate", date: null }), "Max HR 180 · estimate");
  assert.equal(maxHrText({ bpm: 186, source: "measured", date: "2026-10-26" }), "Max HR 186 · measured 26 Oct");
  assert.equal(maxHrText(null), "—");
  assert.equal(maxHrText(undefined), "—");
});

test("clampGoal: the settings limits; steps snap to 1000", () => {
  assert.equal(clampGoal("runs", 8), 7);
  assert.equal(clampGoal("runs", -1), 0);
  assert.equal(clampGoal("workouts", 3), 3);
  assert.equal(clampGoal("active_days", 9), 7);
  assert.equal(clampGoal("steps", 10499), 10000);
  assert.equal(clampGoal("steps", 31000), 30000);
  assert.equal(clampGoal("steps", 1000), 2000);
  assert.equal(clampGoal("together", 0), 1);
  assert.equal(clampGoal("together", 4), 3);
  assert.equal(clampGoal("team", 50), 42);
  assert.equal(clampGoal("team", 0), 1);
});

test("isoWeek: the ISO week number of a date", () => {
  assert.equal(isoWeek("2026-10-26"), 44);
  assert.equal(isoWeek("2026-01-01"), 1);
  assert.equal(isoWeek("2027-01-01"), 53); // a Friday in 2026's last week
  assert.equal(isoWeek("2024-12-30"), 1);
});

test("goalsDone: pending new goals settle once every person's week.goal matches, or 10 min pass", () => {
  const at = 1_000_000;
  const entry = { people: { person1: { runs: 3, workouts: 2, active_days: 4, steps: 12000 } }, couple: { mode: "own", together: 1, team: 8, reward: "" } };
  const pend = { entry, at };
  const p = (goal) => ({ person1: { week: { goal } } });
  assert.equal(goalsDone(pend, p({ runs: 2, workouts: 2, active_days: 4, steps: 12000 }), at + 60000), false);
  assert.equal(goalsDone(pend, p({ runs: 3, workouts: 2, active_days: 4, steps: 12000 }), at + 60000), true);
  assert.equal(goalsDone(pend, p({ runs: 3, gym: 2, active_days: 4, steps: 12000 }), at + 60000), true); // older payload
  assert.equal(goalsDone(pend, p({ runs: 2, workouts: 2, active_days: 4, steps: 12000 }), at + PENDING_MS + 1), true);
  assert.equal(goalsDone(pend, {}, at), true); // nobody left to show it
});

test("withPendingGoals: the people with their pending goals shown, flagged; unchanged without any", () => {
  const people = { person1: { name: "Person1", week: { runs: 1, goal: { runs: 2, gym: 1, active_days: 0, steps: 10000 } } }, sam: { name: "Sam", week: { runs: 0, goal: { runs: 1 } } } };
  assert.equal(withPendingGoals(people, null), people);
  const shown = withPendingGoals(people, { people: { person1: { runs: 3, workouts: 2, active_days: 4, steps: 12000 } } });
  assert.deepEqual(shown.person1.week, { runs: 1, goal: { runs: 3, gym: 1, workouts: 2, active_days: 4, steps: 12000 }, goal_pending: true });
  assert.equal(shown.sam, people.sam);
  assert.equal(people.person1.week.goal.runs, 2); // the payload itself is untouched
});

const wed = { "2026-10-26": 8412, "2026-10-27": 12034, "2026-10-28": 3000 };

test("weekBars: Monday to Sunday of today's week, the days after today future", () => {
  const { bars, goalFrac } = weekBars(wed, 10000, "2026-10-28");
  assert.deepEqual(bars.map((b) => b.label), ["M", "T", "W", "T", "F", "S", "S"]);
  assert.deepEqual(bars.map((b) => b.date), ["2026-10-26", "2026-10-27", "2026-10-28", "2026-10-29", "2026-10-30", "2026-10-31", "2026-11-01"]);
  assert.deepEqual(bars.map((b) => b.future), [false, false, false, true, true, true, true]);
  assert.deepEqual(bars.map((b) => b.isToday), [false, false, true, false, false, false, false]);
  assert.deepEqual(bars.map((b) => b.active), [false, true, false, false, false, false, false]);
  assert.deepEqual(bars.map((b) => b.steps), [8412, 12034, 3000, null, null, null, null]);
  assert.equal(bars[0].frac, 8412 / 12034); // the tallest bar fills the chart when it passes the goal
  assert.equal(bars[3].frac, 0);
  assert.equal(goalFrac, 10000 / 12034); // the goal line sits at the same scale as the bars
});

test("weekBars: the goal sets the scale, a missing past day is 0 steps, goal 0 activates nothing", () => {
  const { bars, goalFrac } = weekBars({ "2026-10-28": 2500 }, 10000, "2026-10-28");
  assert.equal(goalFrac, 1);
  assert.equal(bars[2].frac, 0.25);
  assert.equal(bars[0].steps, 0);
  assert.equal(bars[0].future, false);
  assert.ok(weekBars(wed, 0, "2026-10-28").bars.every((b) => !b.active));
  assert.ok(weekBars({}, 0, "2026-10-28").bars.every((b) => b.frac === 0));
  assert.equal(weekBars(wed, 0, "2026-10-28").goalFrac, null); // no goal, no line
});

test("weekBars: Sunday closes the week, Monday opens a new one; no step sensor or an older payload gives null", () => {
  assert.equal(weekBars({}, 10000, "2026-11-01").bars[6].isToday, true);
  assert.equal(weekBars({}, 10000, "2026-11-01").bars[0].date, "2026-10-26");
  assert.equal(weekBars({}, 10000, "2026-11-02").bars[0].isToday, true);
  assert.equal(weekBars(null, 10000, "2026-10-28"), null);
  assert.equal(weekBars(undefined, 10000, "2026-10-28"), null);
});

test("localDay: YYYY-MM-DD from the local date parts, zero-padded, whatever the locale", () => {
  assert.equal(localDay(new Date(2026, 9, 28, 23, 59)), "2026-10-28");
  assert.equal(localDay(new Date(2026, 0, 5, 0, 1)), "2026-01-05");
});

test("stepsSummary: active days and the week's steps, singular for one", () => {
  assert.equal(stepsSummary(weekBars(wed, 10000, "2026-10-28").bars), "1 active day · 23,446 steps");
  assert.equal(stepsSummary(weekBars({ ...wed, "2026-10-28": 11000 }, 10000, "2026-10-28").bars), "2 active days · 31,446 steps");
  assert.equal(stepsSummary(weekBars({}, 10000, "2026-10-28").bars), "0 active days · 0 steps");
});

const lifts = [
  { id: "1", name: "Barbell row", w: 40, r: 8, unit: "kg", date: "2026-10-12", key: "lift:1" },
  { id: "2", name: "Goblet squat", w: 22.5, r: 5, unit: "lb", date: "2026-10-05", key: "lift:2" },
  { id: "3", name: "Bench press", w: 50, r: 5, unit: "kg", date: "2026-09-30", key: "lift:3" },
  { id: "4", name: "Deadlift", w: 80, r: 3, unit: "kg", date: "2026-09-20", key: "lift:4" },
  { id: "5", name: "Curl", w: 12.5, r: 10, unit: "kg", date: "2026-09-10", key: "lift:5" },
  { id: "6", name: "Overhead press", w: 30, r: 6, unit: "kg", date: "2026-09-01", key: "lift:6" },
];

test("liftSet: weight, unit and reps, the part the page sets in bold", () => {
  assert.equal(liftSet(lifts[0]), "40 kg × 8");
  assert.equal(liftSet(lifts[1]), "22.5 lb × 5");
});

test("liftLine: name, weight without a trailing .0, reps, day and short month", () => {
  assert.equal(liftLine(lifts[0]), "Barbell row · 40 kg × 8 · 12 Oct");
  assert.equal(liftLine(lifts[1]), "Goblet squat · 22.5 lb × 5 · 5 Oct");
  assert.equal(liftLine({ ...lifts[0], w: 40.0, date: "2026-09-03" }), "Barbell row · 40 kg × 8 · 3 Sep");
});

const grouped = [
  { id: "1", name: "Barbell row", group: "Back", sessions: 4, date: "2026-10-12" },
  { id: "2", name: "Lat pulldown", group: "Back", sessions: 9, date: "2026-09-01" },
  { id: "3", name: "Bench press", group: "Chest", sessions: 5, date: "2026-10-01" },
  { id: "4", name: "Incline press", group: "Chest", sessions: 5, date: "2026-10-20" },
  { id: "5", name: "Fly", group: "Chest", sessions: 5, date: "2026-10-20" },
  { id: "6", name: "Squat", group: "Legs", sessions: 2, date: "2026-10-05" },
  { id: "7", name: "Mystery", date: "2026-10-06" },
];

test("GROUPS: the seven groups, Other last", () => {
  assert.deepEqual(GROUPS, ["Chest", "Back", "Shoulders", "Arms", "Legs", "Core", "Other"]);
});

test("groupRows: one row per group with lifts in GROUPS order; its most-done lift (tie: most recent, then A-Z); the count", () => {
  assert.deepEqual(groupRows(grouped).map((r) => [r.group, r.lift.name, r.count]),
    [["Chest", "Fly", 3], ["Back", "Lat pulldown", 2], ["Legs", "Squat", 1], ["Other", "Mystery", 1]]);
});

test("groupRows: a lift without group counts as Other, without sessions as 0; no lifts, no rows", () => {
  assert.deepEqual(groupRows([{ id: "a", name: "A", date: "2026-10-01" }, { id: "b", name: "B", group: "Core", date: "2026-10-01" }]).map((r) => [r.group, r.lift.id]),
    [["Core", "b"], ["Other", "a"]]);
  assert.deepEqual(groupRows([]), []);
  assert.deepEqual(groupRows(undefined), []);
});

test("groupedLifts: groups in GROUPS order, lifts A-Z by name, input untouched", () => {
  assert.deepEqual(groupedLifts(grouped).map((g) => [g.group, g.lifts.map((l) => l.name)]),
    [["Chest", ["Bench press", "Fly", "Incline press"]], ["Back", ["Barbell row", "Lat pulldown"]], ["Legs", ["Squat"]], ["Other", ["Mystery"]]]);
  assert.equal(grouped[0].id, "1");
  assert.deepEqual(groupedLifts(undefined), []);
});

test("paceText: m:ss", () => {
  assert.equal(paceText(372), "6:12");
  assert.equal(paceText(600), "10:00");
  assert.equal(paceText(245), "4:05");
});

test("recordKeys: the keys of the lift records and the fastest 1 km", () => {
  const pbs = { lifts: lifts.slice(0, 2), fastest_1k: { seconds: 372, date: "2026-10-20", key: "endurain:7", url: null } };
  assert.deepEqual([...recordKeys(pbs)].sort(), ["endurain:7", "lift:1", "lift:2"]);
  assert.deepEqual([...recordKeys({ lifts: [], fastest_1k: null })], []);
});

test("an older payload without steps_week, pbs.lifts or pbs.fastest_1k never throws", () => {
  assert.equal(weekBars(undefined, undefined, "2026-10-28"), null);
  const old = { longest_session_km: 6.2, prs: 2, gym_tonnes: 0 };
  assert.deepEqual([...recordKeys(old)], []);
  assert.deepEqual([...recordKeys({ ...old, lifts: lifts.slice(0, 1) })], ["lift:1"]);
  assert.deepEqual([...recordKeys(undefined)], []);
});

test("one session holding two lift records: both lifts stay, the key is shared", () => {
  const two = [lifts[0], { ...lifts[2], key: lifts[0].key }];
  assert.deepEqual(groupedLifts(two)[0].lifts.map((l) => l.id), ["1", "3"]);
  assert.deepEqual([...recordKeys({ lifts: two })], ["lift:1"]);
  assert.equal(new Set(two.map((l) => l.id)).size, 2); // the each-key
});

// ---------- manage shoes, move a run ----------

const live = [
  { id: 4, name: "Trail", km: 12, limit: 700, runs: 2, last_run: "2026-10-20", current: false },
  { id: 7, name: "Road", km: 3, limit: 600, runs: 1, last_run: "2026-10-26", current: true },
];

test("shoesManageable: only live data (shoe ids, or run_shoes for a person without shoes yet) and only for who may edit", () => {
  assert.equal(shoesManageable({ shoes: live, run_shoes: {} }, true), true);
  assert.equal(shoesManageable({ shoes: [], run_shoes: {} }, true), true); // live, no shoes yet: the first one is added in Manage
  assert.equal(shoesManageable({ shoes: live }, true), true);
  assert.equal(shoesManageable({ shoes: live, run_shoes: {} }, false), false);
  assert.equal(shoesManageable({ shoes: [] }, true), false);
  assert.equal(shoesManageable({}, true), false);
});

test("shoeForm: trimmed name 1-40 characters, replace-at km 100-3000", () => {
  assert.deepEqual(SHOE_LIMITS, { name: [1, 40], replace_at_km: [100, 3000, 10] });
  assert.equal(SHOE_DEFAULT_KM, 700);
  assert.deepEqual(shoeForm("  Trail ", "700"), { name: "Trail", replace_at_km: 700 });
  assert.deepEqual(shoeForm("x".repeat(40), 3000), { name: "x".repeat(40), replace_at_km: 3000 });
  assert.deepEqual(shoeForm("A", 100), { name: "A", replace_at_km: 100 });
  assert.deepEqual(shoeForm("A", "650.5"), { name: "A", replace_at_km: 650.5 });
  assert.equal(shoeForm("   ", 700).error, "Give the shoe a name");
  assert.equal(shoeForm("x".repeat(41), 700).error, "A name of at most 40 characters");
  for (const km of [99, 3001, "", "abc", null, NaN, Infinity]) assert.equal(shoeForm("A", km).error, "Replace at: 100 to 3000 km", String(km));
  assert.deepEqual(shoeForm(undefined, 700), { error: "Give the shoe a name" });
});

test("shoeForm: a field left out (an update of only one) is skipped", () => {
  assert.deepEqual(shoeForm(undefined, 650, { partial: true }), { replace_at_km: 650 });
  assert.deepEqual(shoeForm("Road", undefined, { partial: true }), { name: "Road" });
  assert.equal(shoeForm("Road", 50, { partial: true }).error, "Replace at: 100 to 3000 km");
});

test("shoePicker: the owner's active shoes with the current one marked, the run's shoe selected", () => {
  assert.deepEqual(shoePicker(live, 4), {
    value: 4, options: [{ id: 4, label: "Trail" }, { id: 7, label: "Road (current)" }], extra: null,
  });
  assert.equal(shoePicker(live, 7).value, 7);
});

test("shoePicker: a run on no shoe or on a retired one gets a placeholder, never a wrong selection", () => {
  assert.deepEqual(shoePicker(live, undefined), { value: "", options: shoePicker(live, 4).options, extra: "No shoe" });
  assert.equal(shoePicker(live, 99).extra, "Retired shoe");
  assert.equal(shoePicker(live, 99).value, "");
  assert.deepEqual(shoePicker([], undefined), { value: "", options: [], extra: "No shoe" });
});

test("mergeOlder: the older items go after the feed, none twice, the feed's own row wins", () => {
  const feed = [{ key: "a", xp: 1 }, { key: "b", xp: 2 }];
  const merged = mergeOlder(feed, [{ key: "b", xp: 99 }, { key: "c", xp: 3 }, { key: "d", xp: 4 }]);
  assert.deepEqual(merged, [{ key: "a", xp: 1 }, { key: "b", xp: 2 }, { key: "c", xp: 3 }, { key: "d", xp: 4 }]);
  assert.deepEqual(mergeOlder(feed, []), feed);
  assert.deepEqual(mergeOlder([], [{ key: "c" }]), [{ key: "c" }]);
  assert.equal(feed.length, 2); // the feed itself is not changed
});

test("minusDays: calendar days back across a month and a year end", () => {
  assert.equal(minusDays("2027-03-01", 90), "2026-12-01");
  assert.equal(minusDays("2027-01-05", 10), "2026-12-26");
  assert.equal(minusDays("2026-11-01", 0), "2026-11-01");
});

test("olderState: a Remove/Restore/Delete the integration took shows on the loaded older rows, and only on those", () => {
  const older = [{ key: "a", excluded: false }, { key: "b", excluded: true }, { key: "manual:c", excluded: false }, { key: "d", excluded: false }];
  const done = { "p1/a": true, "p1/b": false, "p1/manual:c": null, "p2/d": true };
  assert.deepEqual(olderState(older, "p1", done), [{ key: "a", excluded: true }, { key: "b", excluded: false }, { key: "d", excluded: false }]);
  assert.deepEqual(olderState(older, "p1", {}), older);
});

test("planBar: no plan (a fresh person) gives no bar; the layout copes with a person without a plan", () => {
  assert.deepEqual(planBar(null), []);
  assert.deepEqual(layout({ person: "sam", can_edit: [] }, { sam: { plan: null, feed: [] } }), { self: "sam", others: [] });
});

test("connectOnTop: only a fresh person with no workout received and no feed", () => {
  const info = { url: "https://example.test/hook", last_received: null };
  assert.equal(connectOnTop({ feed: [] }, info), true);
  assert.equal(connectOnTop({ feed: [{ key: "a" }] }, info), false); // migrated, has history
  assert.equal(connectOnTop({ feed: [] }, { ...info, last_received: "2026-10-29T10:00:00+00:00" }), false);
  assert.equal(connectOnTop({ feed: [] }, undefined), false); // not allowed or not loaded
  assert.equal(connectOnTop({ feed: [] }, null), false);
});

test("connectSteps: per phone; none yet asks for a choice", () => {
  const ios = connectSteps("iphone"), droid = connectSteps("android");
  assert.match(ios.steps.join(" "), /Health Exporter/);
  assert.match(ios.steps.join(" "), /social app/);
  assert.match(ios.steps.join(" "), /Apple Watch workout/);
  assert.match(droid.steps.join(" "), /OpenTracks/);
  assert.match(droid.steps.join(" "), /Automate/);
  assert.match(droid.steps.join(" "), /phone\//);
  assert.deepEqual(connectSteps(null), { title: "Which phone do you have?", steps: [] });
});

test("connectSteps: a token adds the header step for that phone", () => {
  assert.equal(connectSteps("iphone", true).steps.length, connectSteps("iphone").steps.length + 1);
  assert.match(connectSteps("iphone", true).steps.at(-1), /Authorization/);
  assert.match(connectSteps("android", true).steps.at(-1), /Request headers/);
  assert.deepEqual(connectSteps(null, true), { title: "Which phone do you have?", steps: [] });
});

test("connectStatus: waiting, or connected with the local time of the last workout (the day when not today)", () => {
  const at = new Date(2026, 9, 29, 7, 5), now = new Date(2026, 9, 29, 20, 0);
  assert.deepEqual(connectStatus({ last_received: null }, now), { state: "waiting", text: "Waiting for the first workout" });
  assert.deepEqual(connectStatus({ last_received: at.toISOString() }, now), { state: "connected", text: "Connected · last workout received today, 07:05" });
  assert.equal(connectStatus({ last_received: at.toISOString() }, new Date(2026, 10, 2)).text, "Connected · last workout received 29 Oct, 07:05");
  assert.deepEqual(connectStatus({ last_received: null }, now, { feed: [] }), { state: "waiting", text: "Waiting for the first workout" });
});

test("connectStatus: a migrated person (workouts, but nothing received since the update) is not waiting for a first workout", () => {
  assert.deepEqual(connectStatus({ last_received: null }, new Date(2026, 9, 29), { feed: [{ key: "a" }] }),
    { state: "waiting", text: "No upload since this update" });
});

test("connectIds: whoever the integration says the viewer may connect, own person first, once, only people on the page", () => {
  const people = { a: {}, b: {}, c: {} };
  assert.deepEqual(connectIds({ person: "a", can_connect: ["a"] }, people), ["a"]);
  assert.deepEqual(connectIds({ person: "b", can_connect: ["a", "b", "c"] }, people), ["b", "a", "c"]); // own person first
  assert.deepEqual(connectIds({ person: null, can_connect: ["b", "gone"] }, people), ["b"]); // an admin who is no person
  assert.deepEqual(connectIds({ person: null, can_connect: [] }, people), []);
  assert.deepEqual(connectIds({ person: null }, people), []); // an older payload without can_connect
  assert.deepEqual(connectIds({ person: "a", can_edit: ["a", "b"] }, people), ["a"]); // can_edit is not the connect rule
});

test("gymCaption: the invite sentence in parts (the code is rendered bold); from the Home Assistant sidebar when in_ha", () => {
  const own = gymCaption({ url: "https://gym.example.test", invite: "AB-12", in_ha: false });
  assert.deepEqual(own, { before: "Open openGym at https://gym.example.test, choose Create new profile, enter code ", code: "AB-12", after: ", then Add to Home Screen. Does openGym show someone else? Sign out there first." });
  const app = gymCaption({ url: "https://ha.example.test/opengym", invite: "AB-12", in_ha: true });
  assert.deepEqual(app, { before: "Open openGym from the Home Assistant sidebar in Chrome, not in the Home Assistant app (https://ha.example.test/opengym). Choose Create new profile, enter code ", code: "AB-12", after: ", then Add to Home Screen. Does openGym show someone else? Sign out there first." });
  assert.equal(gymCaption({ url: "u", invite: "c" }).before.startsWith("Open openGym at u"), true); // an older payload without in_ha
  assert.equal(gymCaption(null), null); // no openGym, or no invite yet
  assert.equal(gymCaption({ url: "u", invite: null, in_ha: true }), null);
});

// More plans: distance sessions, notes, the plan list and the builder.
import { planSummary, expandWeeks, planMinutes, sessionPlan } from "./model.js";

const dist = { state: "W1D3", warmup_s: 0, cooldown_s: 0, intervals: [], steps: [], times: 1, target: { type: "distance", km: 4.8, fraction: 0.9 }, note: null };

test("programmeText: a distance session is its km, with warm-up and cool-down as for intervals", () => {
  assert.equal(programmeText(dist), "4.8 km run");
  assert.equal(programmeText({ ...dist, warmup_s: 300, cooldown_s: 300 }), "5 min warm-up walk · 4.8 km run · 5 min cool-down walk");
  assert.equal(programmeText({ ...dist, target: { type: "distance", km: 10 } }), "10 km run");
});

test("programmeText: the session's note comes last", () => {
  assert.equal(programmeText({ ...w1, warmup_s: 0, cooldown_s: 0, times: 1, steps: [["run", 2400]], note: "40 min steady" }), "40 min run · 40 min steady");
  assert.equal(programmeText({ ...dist, note: "easy pace" }), "4.8 km run · easy pace");
  assert.equal(programmeText({ state: "Graduated", steps: [], target: null, note: null }), "");
});

test("an any-run session: its text, no chip, a check line without blocks", () => {
  const any = { ...dist, target: { type: "none" } };
  assert.equal(programmeText(any), "Any run");
  assert.equal(programmeText({ ...any, warmup_s: 300, note: "easy pace" }), "5 min warm-up walk · Any run · easy pace");
  const check = { state: "match", found: 0, planned: 0, run_s: 1800, planned_run_s: 0, label: "W1D1", planned_km: null };
  assert.equal(feedRow({ ...run, check }).chip, null);
  assert.equal(checkLine(check), "Any run · matches W1D1");
  assert.equal(checkLine({ ...check, state: "none", run_s: 0 }), "No track to check · any run counts");
});

test("checkLine: a distance session without a track counts by distance", () => {
  const check = { state: "none", found: 0, planned: 0, run_s: 0, planned_run_s: 0, label: "W1D3", planned_km: 4.8 };
  assert.equal(checkLine(check), "No track to check · counts by distance");
  assert.equal(checkLine({ ...check, state: "match" }, null, 4.87), "4.9 of 4.8 km · matches W1D3");
});

test("feedRow: a distance session's chip is the km run of the km planned", () => {
  const check = { state: "match", found: 0, planned: 0, run_s: 1800, planned_run_s: 0, label: "W1D3", planned_km: 4.8 };
  assert.deepEqual(feedRow({ ...run, km: 4.87, check }).chip, { text: "4.9 of 4.8 km", tone: "plain" });
  assert.deepEqual(feedRow({ ...run, km: null, check }).chip, { text: "0 of 4.8 km", tone: "plain" });
  assert.deepEqual(feedRow({ ...run, km: 4.87, check, needs_review: true }).chip, { text: "Review", tone: "warn" });
});

const wk = (n, extra = {}) => ({ sessions: Array.from({ length: n }, () => ({ warmup_s: 0, target: { type: "distance", km: 5 } })), ...extra });

test("planSummary: weeks × runs, a range when weeks differ, and a loop repeats", () => {
  assert.equal(planSummary({ weeks: Array.from({ length: 8 }, () => wk(3)), loop: false }), "8 weeks × 3 runs");
  assert.equal(planSummary({ weeks: [wk(3), wk(4), wk(3), wk(3), wk(4), wk(3)], loop: false }), "6 weeks · 3-4 runs a week");
  assert.equal(planSummary({ weeks: [wk(3)], loop: true }), "1 week × 3 runs · repeats");
  assert.equal(planSummary({ weeks: [wk(1, { repeat: 3 }), wk(3)] }), "2 weeks × 3 runs"); // repeat = 3 is three runs that week
  assert.equal(planSummary({ weeks: [wk(1)] }), "1 week × 1 run");
});

test("expandWeeks: a repeat week becomes its sessions in full, as copies; others unchanged", () => {
  const w = [wk(1, { repeat: 3 }), wk(2)];
  const out = expandWeeks(w);
  assert.deepEqual(out, [{ sessions: [w[0].sessions[0], w[0].sessions[0], w[0].sessions[0]] }, { sessions: w[1].sessions }]);
  assert.equal("repeat" in out[0], false);
  out[0].sessions[0].warmup_s = 60; // the builder edits one session: not its siblings, not the plan it copied
  assert.equal(out[0].sessions[1].warmup_s, 0);
  assert.equal(w[0].sessions[0].warmup_s, 0);
});

test("planMinutes: a plan block's warm-up, intervals and cool-down in minutes; a stored session through sessionPlan", () => {
  assert.equal(planMinutes(sessionPlan({ warmup_s: 300, cooldown_s: 300, intervals: [["run", 60], ["walk", 90]], times: 8 })), 30);
  assert.equal(planMinutes(sessionPlan({ warmup_s: 300, intervals: [["run", 1200]] })), 25);
  assert.equal(planMinutes(sessionPlan({ warmup_s: 0, target: { type: "distance", km: 5 } })), 0);
  assert.equal(planMinutes({ warmup_s: null, cooldown_s: null, intervals: [] }), 0); // a graduated block
});

test("sessionPlan: a stored session as the plan block planBar and programmeText read", () => {
  const s = { warmup_s: 300, cooldown_s: 300, intervals: [["run", 60], ["walk", 90]], times: 2, target: { type: "duration" }, note: "" };
  const p = sessionPlan(s);
  assert.deepEqual(p.intervals, [["run", 60], ["walk", 90], ["run", 60], ["walk", 90]]);
  assert.equal(programmeText(p), "5 min warm-up walk · 2 × (1 min run + 1.5 min walk) · 5 min cool-down walk");
  assert.equal(planBar(p).length, 6);
  assert.equal(programmeText(sessionPlan({ warmup_s: 0, target: { type: "distance", km: 4.8 } })), "4.8 km run");
});

import { sessionDraft, sessionBody } from "./model.js";

test("sessionDraft: a stored session with every field the builder edits; target without its fraction", () => {
  assert.deepEqual(sessionDraft({ warmup_s: 300, intervals: [["run", 60]], target: { type: "duration", fraction: 0.8 } }),
    { warmup_s: 300, cooldown_s: 0, intervals: [["run", 60]], times: 1, target: { type: "duration", km: 5 }, note: "" });
  assert.deepEqual(sessionDraft({ warmup_s: 0, target: { type: "distance", km: 4.8, fraction: 0.9 }, note: "easy" }),
    { warmup_s: 0, cooldown_s: 0, intervals: [], times: 1, target: { type: "distance", km: 4.8 }, note: "easy" });
});

test("sessionBody: what POST plans takes; a distance session has no intervals, an empty note is left out", () => {
  const s = { warmup_s: 300, cooldown_s: 300, intervals: [["run", 60], ["walk", 90]], times: 8, target: { type: "duration", km: 5 }, note: " " };
  assert.deepEqual(sessionBody(s), { warmup_s: 300, cooldown_s: 300, intervals: [["run", 60], ["walk", 90]], times: 8, target: { type: "duration" } });
  assert.deepEqual(sessionBody({ ...s, target: { type: "distance", km: 4.8 }, note: " steady " }), { warmup_s: 300, cooldown_s: 300, target: { type: "distance", km: 4.8 }, note: "steady" });
  assert.deepEqual(sessionBody({ ...s, intervals: [], target: { type: "none", km: 5 } }), { warmup_s: 300, cooldown_s: 300, target: { type: "none" } });
});

test("expandWeeks: copies a plan the page holds in $state (a Proxy, which structuredClone refuses)", () => {
  const weeks = [wk(1, { repeat: 2 })];
  const out = expandWeeks(new Proxy(weeks, {}));
  assert.deepEqual(out, [{ sessions: [weeks[0].sessions[0], weeks[0].sessions[0]] }]);
  assert.deepEqual(sessionDraft(new Proxy({ warmup_s: 0, intervals: new Proxy([["run", 60]], {}), target: { type: "duration" } }, {})).intervals, [["run", 60]]);
});

test("checkLine: a distance session is the km run of the km planned", () => {
  const c = { state: "match", found: 0, planned: 0, run_s: 1680, planned_run_s: 0, label: "W1D2", planned_km: 3.2 };
  assert.equal(checkLine(c, 7, 3.27), "3.3 of 3.2 km · matches W1D2");
  assert.equal(checkLine({ ...c, state: "review" }, null, null), "0 of 3.2 km · doesn't match W1D2");
});

test("logPlanLabel: the next session while the plan runs, else null", () => {
  assert.equal(logPlanLabel({ state: "W4D1", week: 4, day: 1 }), "W4D1");
  assert.equal(logPlanLabel(null), null);
  assert.equal(logPlanLabel({ state: "done", week: null, day: null }), null);
});

test("logDistanceKm: the km of a distance session, else null", () => {
  assert.equal(logDistanceKm({ state: "W2D1", week: 2, day: 1, target: { type: "distance", fraction: 0.8, km: 4.8 } }), 4.8);
  assert.equal(logDistanceKm({ week: 1, day: 1, target: { type: "duration", fraction: 0.8 } }), null);
  assert.equal(logDistanceKm({ week: 1, day: 1, target: { type: "none" } }), null);
  assert.equal(logDistanceKm(null), null);
});

test("logToast: the plan session it counted for, or that it did not", () => {
  assert.equal(logToast("W4D1", true, "W4D1"), "Logged · counts for W4D1");
  assert.equal(logToast("W3D2", true, "W4D1"), "Logged · counts for W3D2"); // the server's word wins
  assert.equal(logToast(null, true, "W4D1"), "Logged · didn't count for W4D1");
  assert.equal(logToast(null, false, "W4D1"), "Logged"); // unticked: kept as a run
  assert.equal(logToast(null, null, null), "Logged"); // no plan box
  assert.equal(logToast(undefined, true, "W4D1"), "Logged · didn't count for W4D1");
});

test("logBody: the POST body, start as UTC, km and plan only where they apply", () => {
  const run = { kind: "run", date: "2026-11-29", time: "11:43", minutes: 28, km: "", indoor: true, plan: true };
  const start = new Date("2026-11-29T11:43").toISOString(); // the browser's own zone, on that very day
  assert.match(start, /Z$/);
  assert.deepEqual(logBody("alex", run), { action: "log", person: "alex", kind: "run", start, minutes: 28, indoor: true, plan: true });
  assert.equal(logBody("alex", { ...run, date: "2026-07-01" }).start, new Date("2026-07-01T11:43").toISOString()); // not today's offset
  assert.equal(logBody("alex", { ...run, plan: false }).plan, false); // unticked: kept as a run
  assert.equal("plan" in logBody("alex", { ...run, plan: null }), false); // no plan label: nothing to count
  assert.equal(logBody("alex", { ...run, km: 5.2 }).km, 5.2);
  assert.equal("km" in logBody("alex", { ...run, km: 0 }), false);
  const gym = logBody("alex", { ...run, kind: "gym", km: 3, plan: true, indoor: true });
  assert.equal("km" in gym || "plan" in gym, false);
  assert.equal(logBody("alex", { ...run, kind: "walk", km: "2.5", indoor: false }).km, 2.5);
});
