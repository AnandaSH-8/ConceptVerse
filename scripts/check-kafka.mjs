// Node 22.18+ supports direct imports of erasable TypeScript.
import assert from "node:assert/strict";
import { labs, advance, initial, walkthrough } from "../src/data/kafka-simulation.ts";

const outcomes = {
  introduction: { orders: 3, analytics: 3, paused: 0 },
  event: { paid: 1, shipped: 1 },
  topics: { orders: 1, payments: 1 },
  producers: { pending: 0, end: 3, read: 2 },
  partitions: { p0: 2, p1: 0, p2: 1 },
  keys: { p0: 2, p1: 1, p2: 1 },
  offsets: { next: 4, saved: 3 },
  replay: { next: 5, stock: 5 },
  groups: { stock: 2, report: 2 },
  assignment: { members: 3, replaced: 1 },
  rebalancing: { saved: 8, taken: 1 },
  lag: { end: 13, saved: 13 },
  replication: { a: 1, b: 1, c: 1 },
  isr: { a: 3, c: 3, out: 0 },
  election: { elected: 1, restored: 2, retry: 1 },
  kraft: { down: 1, leader: 1, meta: 1 },
  acks: { isr: 1, end: 3, receipt: 4 },
  idempotence: { enabled: 1, end: 4 },
  delivery: { shipped: 1, safe: 1 },
  transactions: { attempts: 2, committed: 1 },
  retention: { removed: 1, next: 3 },
  compaction: { clean: 1, expired: 1 },
  connect: { source: 2, sink: 2 },
  streams: { total: 2, offline: 0 },
};
const guides = {};
assert.deepEqual(
  labs.map((l) => l.id),
  Object.keys(outcomes).map((k) => "kafka-" + k),
);
for (const lab of labs) {
  const key = lab.id.slice(6);
  Object.freeze(lab.start);
  const frames = walkthrough(lab);
  guides[key] = frames.map((f) => f.state);
  for (const [field, value] of Object.entries(outcomes[key])) {
    assert.equal(frames.at(-1).state[field], value, lab.id + " " + field);
  }
  for (const frame of frames) {
    const nodes = lab.view(frame.state);
    assert.ok(nodes.length >= 2 && nodes.length <= 4);
    const edges = lab.links?.(frame.state) ?? [];
    assert.ok(
      [...frame.route, ...edges.flat()].every((i) => nodes[i]),
      lab.id,
    );
    assert.ok(nodes.every((n) => n.name && n.info && n.value && Number.isFinite(n.count)));
    for (const [action, result] of Object.entries(lab.actions(frame.state))) {
      const next = advance(lab, frame, action);
      if (!result) assert.equal(next, frame);
      else assert.ok(next.caption && next.route.every((i) => nodes[i]), action);
    }
  }
  assert.deepEqual(initial(lab), frames[0]);
}
function run(key, ...actions) {
  const lab = labs.find((l) => l.id === "kafka-" + key);
  return actions.reduce((frame, name) => {
    const next = advance(lab, frame, name);
    assert.notEqual(next, frame, name);
    return next;
  }, initial(lab)).state;
}
assert.deepEqual(
  guides.lag.map((s) => s.end - s.saved),
  [4, 7, 2, 0],
);
assert.deepEqual(
  guides.delivery.filter((s) => !s.crash).map((s) => s.shipped),
  [0, 0, 2, 1],
);
assert.deepEqual(
  guides.streams.map((s) => s.total),
  [1, 1, 2, 2, 2, 2, 2],
);
assert.equal(guides.transactions[2].committed, 0);
assert.equal(guides.assignment[3].members, 4);
assert.equal(guides.offsets[4].next, 3);
assert.equal(guides.kraft[4].leader, -1);
assert.equal(run("election", "Isolate followers", "Fail A", "Elect leader").elected, 0);
assert.equal(run("isr", "Delay C", "Catch up").out, 0);
assert.equal(run("rebalancing", "Leave cleanly", "Assign C4", "Resume").saved, 9);
assert.equal(run("retention", "Roll segment", "Age 2 hours", "Run cleanup", "Reset latest").next, 5);
console.log(labs.length + " Kafka guides and alternate recovery paths passed.");
