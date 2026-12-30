// Node 22.18+ can load the scenario data directly.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { awsScenarios } from "../src/data/aws-labs.ts";
import { designScenarios } from "../src/data/system-design-labs.ts";
import { systemsScenarios } from "../src/data/real-world-labs.ts";
import { createLab } from "../src/data/architecture-lab.ts";
import { initial, advance, walkthrough } from "../src/data/kafka-simulation.ts";

assert.deepEqual([awsScenarios.length, designScenarios.length, systemsScenarios.length], [36, 36, 12]);
const catalog = new Set(
  [...readFileSync("LESSON-REVIEW.md", "utf8").matchAll(/^- \[x\] .+ \(\x60([^\x60]+)\x60\)$/gm)].map(
    (m) => m[1],
  ),
);
assert.equal(catalog.size, 170);
const scenarios = [...awsScenarios, ...designScenarios, ...systemsScenarios];
const labs = new Map(scenarios.map((s) => [s.id, createLab(s)]));
assert.equal(labs.size, 84);
let total = 0;
for (const s of scenarios) {
  const lab = labs.get(s.id);
  assert.ok(catalog.has(s.id), s.id);
  if (s.section === "Real-World Systems") assert.ok(s.related.length >= 2);
  for (const id of s.related ?? []) assert.ok(catalog.has(id), id);
  const guide = walkthrough(lab);
  assert.ok(guide.length >= 4, s.id);
  assert.equal(new Set(lab.guide).size, lab.guide.length, s.id);
  let states = [{}];
  for (const { key, choices } of lab.controls) {
    states = states.flatMap((state) => choices.map((_, i) => ({ ...state, [key]: i })));
  }
  const changed = new Set();
  for (const state of states) {
    total++;
    const [caption, route, ...values] = s.observe(state);
    const stations = lab.view(state);
    assert.equal(stations.length, values.length, s.id);
    assert.ok(route.length && route.every((i) => stations[i]), s.id);
    assert.doesNotMatch(caption, /undefined|NaN|Infinity/, s.id);
    for (const item of stations) {
      assert.ok(item.value && Number.isFinite(item.count) && item.count >= 0, s.id);
      assert.doesNotMatch(item.value, /undefined|NaN|Infinity/, s.id);
    }
    let frame = initial(lab);
    for (const { key, label, choices } of lab.controls) {
      frame = advance(lab, frame, label + " · " + choices[state[key]]);
      if (JSON.stringify(s.observe({ ...state, [key]: 0 })) !== JSON.stringify(s.observe(state)))
        changed.add(key);
    }
    assert.deepEqual(frame.state, state, s.id);
    assert.equal(frame.caption, caption, s.id);
    assert.deepEqual(frame.route, route, s.id);
  }
  assert.equal(changed.size, lab.controls.length, s.id + " unused setting");
  assert.deepEqual(walkthrough(lab), guide, s.id);
  for (const frame of guide) {
    for (const { key, choices } of lab.controls) assert.ok(choices[frame.state[key]], s.id);
    assert.deepEqual(s.observe(frame.state).slice(0, 2), [frame.caption, frame.route], s.id);
  }
}
function expect(id, settings, index, value) {
  const lab = labs.get(id);
  assert.equal(lab.view({ ...lab.start, ...settings })[index].value, value, id);
}
expect("aws-regions", { down: 1 }, 0, "0 of 2 live");
expect("aws-regions", { down: 1, split: 1 }, 0, "1 of 2 live");
expect("aws-s3", { version: 1, marker: 1 }, 0, "404");
expect("aws-s3", { version: 1, marker: 2 }, 0, "v2");
expect("aws-iam", { deny: 1 }, 2, "Deny");
expect("aws-sqs", { stop: 1, tick: 1 }, 0, "Available");
expect("aws-sqs", { stop: 1, tick: 4 }, 3, "1 job");
expect("aws-sqs", { tick: 4 }, 0, "Deleted");
expect("design-queues", {}, 1, "40 jobs");
expect("design-queues", { more: 1 }, 1, "0 jobs");
expect("design-quorum", { off: 1, write: 2 }, 0, "Blocked");
expect("design-outbox", { box: 1, crash: 2, resume: 1 }, 3, "2 events");
expect("design-fencing", { resume: 2, guard: 1 }, 3, "B wins");
expect("system-online-store", { stage: 3, zone: 1, rush: 1 }, 2, "50 paid");
expect("system-payments", { phase: 4, lost: 1, repeat: 1 }, 3, "1 charge");
expect("system-tickets", { race: 1, late: 1, finish: 1 }, 1, "B owns");
expect("system-rides", { two: 1, phase: 3, timeout: 1 }, 3, "Rider A");
console.log(
  labs.size + " guides, " + total + " experiment combinations, linked lessons and recovery checks passed.",
);
