// Both modes run the same transitions. The guide is a reproducible sequence
// of the actions offered in Experiment, starting from the same snapshot.
export type Kind = "log" | "broker" | "client" | "store" | "controller" | "card" | "clock" | "fleet" | "gate" | "bucket" | "document" | "car" | "seat";
export type Station = {
  name: string;
  kind: Kind;
  value: string;
  info: string;
  count: number;
  tone: "normal" | "down" | "leader" | "paused";
  slots?: string[];
};
export type State = Record<string, number>;
export type Frame = {
  state: State;
  caption: string;
  route: number[];
  action: string;
};
type Update = [changes: State, caption: string, ...route: number[]];
export type Lab = {
  id: string;
  title: string;
  intro: string;
  start: State;
  guide: string[];
  controls?: { key: string; label: string; choices: string[] }[];
  challenge?: string;
  initialRoute?: number[];
  view: (s: State) => Station[];
  actions: (s: State) => Record<string, Update | false>;
  links?: (s: State) => number[][];
};
function node(
  name: string,
  kind: Kind,
  value: string,
  info: string,
  count = 0,
  tone: Station["tone"] = "normal",
  slots?: string[],
): Station {
  return { name, kind, value, info, count, tone, slots };
}
function log(
  name: string,
  count: number,
  info: string,
  value = String(count) + (count === 1 ? " event" : " events"),
  slots?: string[],
) {
  return node(name, "log", value, info, count, "normal", slots);
}
function reader(name: string, count: number, paused = false) {
  return node(
    name,
    "client",
    paused ? "Paused · " + count : "Read " + count,
    "This reader keeps its own position. Pausing it does not stop the producer.",
    count,
    paused ? "paused" : "normal",
  );
}
function partition(i: number, count: number) {
  return log(
    "P" + i,
    count,
    "Offsets are local to partition " +
      i +
      ". " +
      (count ? "Last appended offset " + (count - 1) + "." : "No offsets assigned yet."),
    count ? "Next " + count : "Empty",
  );
}
function appendTo(i: number, count: number): Update {
  return [
    { ["p" + i]: count + 1 },
    "P" +
      i +
      " assigns offset " +
      count +
      ". Its next offset is " +
      (count + 1) +
      ". Other partitions keep their own counters.",
    i,
  ];
}
function assignment(members: number) {
  return [0, 1, 2].map((i) => "C" + (1 + (i % members)));
}
function membersView(members: number, replaced: number) {
  const owners = replaced ? ["C1", "C4", "C3"] : assignment(members);
  return [
    ...owners.map((owner, i) =>
      node(
        "P" + i,
        "log",
        owner,
        "Consumer " + owner + " reads this partition exclusively in this group.",
        2,
      ),
    ),
    node(
      "Group",
      "client",
      replaced ? "C4 on P1" : members === 4 ? "C4 idle" : members + " active",
      "Each colored line ends at the consumer assigned to that partition. Grey means idle.",
      members,
    ),
  ];
}
function broker(name: string, leader: boolean, n: number, offline = false, behind = false) {
  const role = offline ? "Offline" : leader ? "Leader" : behind ? "Stalled" : "Follower";
  return node(
    name,
    "broker",
    role + " · " + n,
    "P0 replica on " +
      name +
      ". " +
      (leader ? "Handles writes for P0." : "Fetches from the partition leader when connected.") +
      " Log end " +
      n +
      ".",
    n,
    offline ? "down" : leader ? "leader" : behind ? "paused" : "normal",
  );
}
export const labs: Lab[] = [
  {
    id: "kafka-introduction",
    title: "What Kafka Does",
    intro: "A checkout publishes orders. Can two teams read the same events at different speeds?",
    start: { orders: 0, analytics: 0, paused: 0 },
    guide: ["Place order", "Pause analytics", "Place order", "Place order", "Reconnect"],
    view: ({ orders, analytics, paused }) => [
      node(
        "Checkout",
        "client",
        orders + " sent",
        "The producer publishes one OrderPlaced event for each checkout.",
      ),
      log("Orders", orders, "The topic retains each event even after both services read it."),
      reader("Analytics", analytics, !!paused),
      reader("Inventory", orders),
    ],
    links: () => [
      [0, 1],
      [1, 2],
      [1, 3],
    ],
    actions: ({ orders, analytics, paused }) => ({
      "Place order": [
        { orders: orders + 1, analytics: paused ? analytics : analytics + 1 },
        paused
          ? "Inventory reads the next order. Analytics is now " + (orders + 1 - analytics) + " behind."
          : "Both groups read order " + (orders + 1) + ". The record stays in Kafka.",
        0,
        1,
        3,
      ],
      "Pause analytics": !paused && [
        { paused: 1 },
        "Only analytics stops fetching. Its saved position stays at " + analytics + ".",
        2,
      ],
      Reconnect: !!paused && [
        { paused: 0, analytics: orders },
        "Analytics reads " +
          (orders - analytics) +
          (orders - analytics === 1 ? " missed order" : " missed orders") +
          " from the log. Inventory continues independently.",
        1,
        2,
      ],
    }),
  },
  {
    id: "kafka-event",
    title: "Anatomy of an Event",
    intro: "What changes when order 42 goes from paid to shipped?",
    start: { paid: 0, shipped: 0 },
    guide: ["Publish PAID", "Publish SHIPPED", "Inspect original"],
    view: ({ paid, shipped }) => [
      node(
        "Order 42",
        "client",
        shipped ? "SHIPPED" : "PAID",
        "The order ID becomes the record key. The status belongs in the value.",
      ),
      node(
        "Offset 0",
        "card",
        paid ? "42 · PAID" : "Empty",
        paid
          ? "Key 42 · value PAID · timestamp 10:00 · header source=checkout."
          : "Publish the payment to fill this position.",
        paid,
      ),
      node(
        "Offset 1",
        "card",
        shipped ? "42 · SHIPPED" : "Empty",
        shipped
          ? "Key 42 · value SHIPPED · timestamp 10:05 · header source=shipping."
          : "The shipping update will occupy a new position.",
        shipped,
      ),
    ],
    links: () => [
      [0, 1],
      [0, 2],
    ],
    actions: ({ paid, shipped }) => ({
      "Publish PAID": !paid && [
        { paid: 1 },
        "Checkout appends key 42, value PAID at 10:00. A source header names checkout.",
        0,
        1,
      ],
      "Publish SHIPPED": !!paid &&
        !shipped && [
          { shipped: 1 },
          "Shipping appends a second event at 10:05. It keeps the key and changes the value and source header.",
          0,
          2,
        ],
      "Inspect original": !!paid && [
        {},
        "Offset 0 still contains PAID. Publishing another record with the same key does not overwrite this event.",
        1,
      ],
    }),
  },
  {
    id: "kafka-topics",
    title: "Topics and Brokers",
    intro: "Where should a producer send a payment for order 42?",
    start: { ready: 0, orders: 0, payments: 0 },
    guide: ["Discover cluster", "Send order", "Send payment"],
    view: ({ orders, payments, ready }) => [
      node(
        "Producer",
        "client",
        ready ? "Routes ready" : "No routes",
        "Uses a bootstrap address to discover partition leaders.",
      ),
      node(
        "Broker A",
        "broker",
        "Orders · " + orders,
        "Hosts the leader for orders P0 and an unrelated payments replica.",
        orders,
      ),
      node(
        "Broker B",
        "broker",
        "Payments · " + payments,
        "Hosts the leader for payments P0. Only the target leaders are shown.",
        payments,
      ),
    ],
    links: () => [
      [0, 1],
      [0, 2],
    ],
    actions: ({ orders, payments, ready }) => ({
      "Discover cluster": [
        { ready: 1 },
        "Broker A returns cluster metadata. The producer now knows which broker leads each target partition.",
        0,
        1,
        0,
      ],
      "Send order": !!ready && [
        { orders: orders + 1 },
        "An orders record for key 42 goes to broker A. The payments topic is unchanged.",
        0,
        1,
      ],
      "Send payment": !!ready && [
        { payments: payments + 1 },
        "The same key goes to broker B for payments. Each broker can host partitions from several topics.",
        0,
        2,
      ],
    }),
  },
  {
    id: "kafka-producers",
    title: "Producers and Consumers",
    intro: "Compare the batch a checkout sends with the records a worker receives.",
    start: { pending: 0, end: 0, read: 0, paused: 0 },
    guide: ["Pause fetch", "Batch three", "Flush", "Resume fetch", "Poll two"],
    view: ({ pending, end, read, paused }) => [
      log(
        "Buffer",
        pending,
        "A temporary producer buffer in memory. A failed process can lose unsent data.",
        pending + " buffered",
      ),
      log("Orders", end, "A flush waits for previously sent records to complete. Here all three succeed."),
      reader("Worker", read, !!paused),
    ],
    actions: ({ pending, end, read, paused }) => ({
      "Pause fetch": !paused && [
        { paused: 1 },
        "The worker stops requesting records. Checkout can still produce.",
        2,
      ],
      "Batch three": !pending && [{ pending: 3 }, "Three sends share a buffer for the same partition.", 0],
      Flush: !!pending && [
        { pending: 0, end: end + pending },
        "The batch reaches Kafka. The worker has yet to poll these orders.",
        0,
        1,
      ],
      "Resume fetch": !!paused && [{ paused: 0 }, "The worker can request data again.", 2],
      "Poll two": !paused &&
        end > read && [
          { read: Math.min(read + 2, end) },
          "This poll returns " +
            Math.min(2, end - read) +
            ". The client may have prefetched more. All " +
            end +
            " records remain in the log.",
          1,
          2,
        ],
    }),
  },
  {
    id: "kafka-partitions",
    title: "Partitions",
    intro: "Three parallel logs hold orders. Which offset will the next record receive?",
    start: { p0: 0, p1: 0, p2: 0 },
    guide: ["Append P0", "Append P2", "Append P0"],
    view: ({ p0, p1, p2 }) => [partition(0, p0), partition(1, p1), partition(2, p2)],
    links: () => [],
    actions: ({ p0, p1, p2 }) => ({
      "Append P0": appendTo(0, p0),
      "Append P1": appendTo(1, p1),
      "Append P2": appendTo(2, p2),
    }),
  },
  {
    id: "kafka-keys",
    title: "Keys and Ordering",
    intro: "Keep updates together, then see how adding a partition can split a key’s history.",
    start: { p0: 0, p1: 0, p2: 0, expanded: 0, sent: 0 },
    guide: ["Send 42", "Send 73", "Send 42", "Add P2", "Send 42"],
    view: ({ p0, p1, p2, expanded }) => [
      partition(0, p0),
      partition(1, p1),
      expanded
        ? partition(2, p2)
        : node(
            "P2",
            "log",
            "Not created",
            "Add the third partition to change the routing calculation.",
            0,
            "paused",
          ),
    ],
    links: () => [],
    actions: ({ p0, p1, p2, expanded, sent }) => ({
      "Send 42": [
        { sent: sent + 1, ...(expanded ? { p2: p2 + 1 } : { p0: p0 + 1 }) },
        "Order 42 · " +
          (sent === 0 ? "PAID" : sent === 1 ? "SHIPPED" : "UPDATE") +
          " goes to P" +
          (expanded ? 2 : 0) +
          ". Our example hash is 2. Its remainder after division by " +
          (2 + expanded) +
          " selects the track.",
        expanded ? 2 : 0,
      ],
      "Send 73": [
        { p1: p1 + 1 },
        "Order 73 has example hash 1 and goes to P1. Other keys may also share this partition.",
        1,
      ],
      "Add P2": !expanded && [
        { expanded: 1 },
        "Existing records stay put. Future writes use three partitions, so key 42 will move from P0 to P2.",
        2,
      ],
    }),
  },
  {
    id: "kafka-offsets",
    title: "Offsets and Commits",
    intro: "A worker has read an order. Will it see that order again after a restart?",
    start: { next: 0, saved: 0 },
    guide: ["Process three", "Commit", "Process one", "Restart", "Process one"],
    view: ({ next, saved }) => [
      log("P0", 5, "Five retained orders occupy offsets 0 through 4.", "0 – 4"),
      node(
        "Worker",
        "client",
        "Next " + next,
        "The position moves as poll returns records. Here processing finishes immediately.",
        next,
      ),
      node("Group", "store", "Saved " + saved, "The saved next offset survives the worker process.", saved),
    ],
    actions: ({ next, saved }) => ({
      "Process three": next <= 2 && [
        { next: next + 3 },
        "Process offsets " + next + " through " + (next + 2) + ". The saved offset stays at " + saved + ".",
        0,
        1,
      ],
      Commit: next !== saved && [
        { saved: next },
        "Save " + next + " as the next offset for this group and partition.",
        1,
        2,
      ],
      "Process one": next < 5 && [
        { next: next + 1 },
        "Process offset " + next + ". A crash before commit can cause another delivery.",
        0,
        1,
      ],
      Restart: [
        { next: saved },
        "The replacement worker resumes at " + saved + ". Any work beyond that checkpoint can repeat.",
        2,
        1,
      ],
    }),
  },
  {
    id: "kafka-replay",
    title: "Replay and Reset",
    intro: "Rebuild an analytics report while inventory continues from its own bookmark.",
    start: { next: 5, saved: 5, stock: 4 },
    guide: ["Seek to 1", "Read next", "Advance inventory", "Restart"],
    view: ({ next, saved, stock }) => [
      node(
        "Analytics",
        "client",
        "Next " + next,
        "Local analytics cursor. Its committed restart offset is " + saved + ".",
        next,
      ),
      log("Orders", 6, "The six retained records are available to both readers.", "0 – 5"),
      reader("Inventory", stock),
    ],
    actions: ({ next, saved, stock }) => ({
      "Seek to 1": [
        { next: 1 },
        "Move the local cursor to retained offset 1. The saved restart position remains " + saved + ".",
        0,
      ],
      "Read next": next < 6 && [
        { next: next + 1 },
        "Analytics reads offset " + next + " without committing. Inventory stays at " + stock + ".",
        1,
        0,
      ],
      "Advance inventory": stock < 6 && [
        { stock: stock + 1 },
        "Inventory reads offset " + stock + " without changing analytics.",
        1,
        2,
      ],
      Restart: [
        { next: saved },
        "Analytics restarts at its previous commit, " +
          saved +
          ". Seeking alone did not replace that checkpoint.",
        0,
      ],
    }),
  },
  {
    id: "kafka-groups",
    title: "Independent Consumer Groups",
    intro: "Two groups share one orders topic. Who owns each saved position?",
    start: { stock: 0, report: 0, paused: 0 },
    guide: ["Read both", "Stop analytics", "Run inventory", "Resume analytics", "Catch up"],
    view: ({ stock, report, paused }) => [
      node(
        "Inventory",
        "client",
        "Next " + stock,
        "Inventory commits its own next offset for each partition.",
        stock,
      ),
      log(
        "P0 · P1 · P2",
        6,
        "Each partition contains two events. Both groups subscribe to all three.",
        "2 per track",
      ),
      node(
        "Analytics",
        "client",
        paused ? "Stopped" : "Next " + report,
        "This group can process the same records independently of inventory.",
        report,
        paused ? "paused" : "normal",
      ),
    ],
    actions: ({ stock, report, paused }) => ({
      "Read both": !paused &&
        stock < 2 &&
        report < 2 && [
          { stock: stock + 1, report: report + 1 },
          "Each group fetches and commits one order per partition. The six orders remain available.",
          0,
          1,
          2,
        ],
      "Stop analytics": !paused && [
        { paused: 1 },
        "Analytics stops. Its three committed offsets remain at " + report + ".",
        2,
      ],
      "Run inventory": stock < 2 && [
        { stock: stock + 1 },
        "Inventory commits " + (stock + 1) + " for each partition. Analytics retains " + report + ".",
        1,
        0,
      ],
      "Resume analytics": !!paused && [
        { paused: 0 },
        "Analytics resumes at its own saved offset " + report + " on each partition.",
        2,
      ],
      "Catch up": !paused &&
        report < 2 && [
          { report: 2 },
          "Analytics catches up to offset 2 on all three partitions. The inventory group is unaffected.",
          1,
          2,
        ],
    }),
  },
  {
    id: "kafka-assignment",
    title: "Partition Assignment",
    intro: "Can four workers all read from three partitions in the same standard group?",
    start: { members: 1, replaced: 0 },
    guide: ["Add consumer", "Add consumer", "Add consumer", "Remove C2"],
    view: ({ members, replaced }) => membersView(members, replaced),
    links: () => [
      [0, 3],
      [1, 3],
      [2, 3],
    ],
    actions: ({ members, replaced }) => ({
      "Remove C2": members === 4 && [
        { members: 3, replaced: 1 },
        "C2 leaves. The idle member C4 takes over P1. C1 and C3 keep their partitions.",
        1,
        3,
      ],
      "Add consumer": !replaced &&
        members < 4 && [
          { members: members + 1 },
          members === 3
            ? "C4 joins but stays idle. Only three partitions can be assigned."
            : "Owners of P0, P1 and P2 are now " + assignment(members + 1).join(", ") + ".",
          3,
          members,
        ],
      "Remove consumer": !replaced &&
        members > 1 && [
          { members: members - 1 },
          "C" +
            members +
            " leaves. The remaining owners in partition order are " +
            assignment(members - 1).join(", ") +
            ".",
          3,
        ],
    }),
  },
  {
    id: "kafka-rebalancing",
    title: "Rebalancing",
    intro: "C2 processed offset 7 on P1. What happens when another worker takes over?",
    start: { left: 0, saved: 7, detected: 0, taken: 0 },
    guide: ["Crash C2", "Detect timeout", "Assign C4", "Resume"],
    view: ({ left, taken, detected, saved }) => [
      node(
        "C2",
        "client",
        left ? "Offline" : "Read 7",
        "The worker processed offset 7 but has yet to commit 8.",
        0,
        left ? "down" : "normal",
      ),
      log("P1", 3, "P0 and P2 retain their owners in this example.", "Saved " + saved),
      node(
        "C4",
        "client",
        taken ? "Next " + saved : detected ? "Ready" : "Idle",
        "A spare member can pick up the released partition.",
      ),
    ],
    actions: ({ left, taken, detected, saved }) => ({
      "Leave cleanly": !left && [
        { left: 1, saved: 8, detected: 1 },
        "C2 explicitly commits 8 and leaves. The coordinator can reassign P1.",
        0,
        1,
      ],
      "Crash C2": !left && [
        { left: 1 },
        "C2 stops heartbeating before committing 8. The group has not detected the loss yet.",
        0,
      ],
      "Detect timeout": !!left &&
        !detected && [{ detected: 1 }, "After a simulated session timeout the coordinator removes C2.", 1],
      "Assign C4": !!detected &&
        !taken && [
          { taken: 1 },
          "C4 gets P1. The other two partitions keep their owners in this scenario.",
          1,
          2,
        ],
      Resume: !!taken && [
        { saved: saved + 1 },
        "C4 processes " +
          saved +
          (saved === 7 ? " again because C2 never committed 8." : " and commits its next position."),
        1,
        2,
      ],
    }),
  },
  {
    id: "kafka-lag",
    title: "Consumer Lag",
    intro: "Track the distance between the end of an order log and a group’s saved position.",
    start: { end: 10, saved: 6 },
    guide: ["Append three", "Process five", "Drain"],
    view: ({ end, saved }) => [
      log("Orders", end, "End offset is the next append position.", "End " + end),
      log(
        "Lag",
        end - saved,
        "This gapless partition uses end minus committed next offset.",
        String(end - saved) + " behind",
      ),
      node("Group", "client", "Saved " + saved, "The group commits only after processing.", saved),
    ],
    actions: ({ end, saved }) => ({
      "Append three": [
        { end: end + 3 },
        "Three arrivals increase lag from " + (end - saved) + " to " + (end + 3 - saved) + ".",
        0,
        1,
      ],
      "Process five": end - saved >= 5 && [
        { saved: saved + 5 },
        "Processing and committing five reduces lag to " + (end - saved - 5) + ".",
        1,
        2,
      ],
      Drain: end > saved && [
        { saved: end },
        "The committed offset matches the log end. Lag is zero.",
        1,
        2,
      ],
    }),
  },
  {
    id: "kafka-replication",
    title: "Leaders and Followers",
    intro: "Follow one partition across three brokers. How many orders did the customer place?",
    start: { a: 0, b: 0, c: 0 },
    guide: ["Publish", "Fetch B", "Fetch C"],
    view: ({ a, b, c }) => [
      broker("Broker A", true, a),
      broker("Broker B", false, b),
      broker("Broker C", false, c),
    ],
    links: () => [
      [0, 1],
      [0, 2],
    ],
    actions: ({ a, b, c }) => ({
      Publish: [
        { a: a + 1 },
        "The leader appends order " + (a + 1) + " at offset " + a + ". The displayed counts are log ends.",
        0,
      ],
      "Fetch B": b < a && [
        { b: a },
        "Follower B fetches the missing records and reaches log end " + a + ".",
        0,
        1,
      ],
      "Fetch C": c < a && [
        { c: a },
        "Follower C copies through offset " + (a - 1) + ". Replicas do not create extra customer orders.",
        0,
        2,
      ],
    }),
  },
  {
    id: "kafka-isr",
    title: "In-Sync Replicas",
    intro: "Can a replica briefly trail the leader and still count as in sync?",
    start: { a: 2, c: 2, delay: 0, out: 0 },
    guide: ["Delay C", "Wait past limit", "Catch up", "Rejoin ISR"],
    view: ({ a, c, delay, out }) => [
      broker("A · ISR " + (3 - out), true, a),
      broker("Broker B", false, a),
      broker("Broker C", false, c, false, !!delay),
    ],
    links: () => [
      [0, 1],
      [0, 2],
    ],
    actions: ({ a, delay, out }) => ({
      "Delay C": !delay &&
        !out && [
          { a: a + 1, delay: 1 },
          "A and B advance. C briefly trails by one, but all three still belong to the in-sync replica set.",
          0,
          1,
        ],
      "Wait past limit": !!delay &&
        !out && [
          { out: 1 },
          "C fails to catch up within the simulated lag limit. The ISR shrinks to A and B.",
          2,
        ],
      "Catch up": !!delay && [
        { c: a, delay: 0 },
        out
          ? "C fetches the missing record. The leader still has to admit it back into the ISR."
          : "C catches up before removal. The ISR stays at three.",
        0,
        2,
      ],
      "Rejoin ISR": !!out &&
        !delay && [
          { out: 0 },
          "After eligibility checks and a successful membership update, C rejoins the ISR.",
          2,
          0,
        ],
    }),
  },
  {
    id: "kafka-election",
    title: "Partition Leader Election",
    intro: "Take the leader of P0 offline and test whether a safe replacement is available.",
    start: { isolated: 0, failed: 0, elected: 0, restored: 0, retry: 0, checked: 0 },
    guide: ["Fail A", "Elect leader", "Retry write", "Restore A", "Catch up A"],
    view: ({ isolated, failed, elected, restored, retry }) => [
      broker("A", !failed, 3 + Math.max(0, restored - 1) * retry, !!failed && !restored),
      broker("B", !!elected, 3 + retry, false, !!isolated),
      broker("C", false, 3 + retry, false, !!isolated),
      node(
        "Controller",
        "controller",
        elected ? "P0 → B" : failed ? "No leader" : "P0 → A",
        "Chooses a leader for P0. The controller does not store the order payload in its metadata log.",
      ),
    ],
    links: ({ elected }) =>
      elected
        ? [
            [1, 0],
            [1, 2],
            [3, 1],
          ]
        : [
            [0, 1],
            [0, 2],
            [3, 0],
          ],
    actions: ({ isolated, failed, elected, restored, retry, checked }) => ({
      "Isolate followers": !failed &&
        !isolated && [
          { isolated: 1 },
          "B and C lose contact long enough to leave the ISR. Only A remains eligible here.",
          0,
        ],
      "Fail A": !failed && [
        { failed: 1 },
        "A is down. P0 has no leader until the controller finds a safe replacement.",
        0,
        3,
      ],
      "Elect leader": !!failed &&
        !checked && [
          { checked: 1, elected: 1 - isolated },
          isolated
            ? "No eligible online replica. P0 stays unavailable. Reset to try with healthy followers."
            : "The controller selects B from the eligible replicas. C follows B.",
          3,
          ...(isolated ? [] : [1]),
        ],
      "Retry write": !!elected &&
        !retry &&
        !restored && [
          { retry: 1 },
          "The client refreshes metadata and retries against B. C fetches the new record.",
          1,
          2,
        ],
      "Restore A": !!elected &&
        !restored && [{ restored: 1 }, "A returns as a follower. B keeps leadership.", 0],
      "Catch up A": restored === 1 && [
        { restored: 2 },
        "A synchronizes with B. Returning to service does not automatically return leadership.",
        1,
        0,
      ],
    }),
  },
  {
    id: "kafka-kraft",
    title: "KRaft Controller Quorum",
    intro: "Which operations need a majority of three controller voters?",
    start: { down: 0, leader: 0, meta: 0 },
    guide: [
      "Commit metadata",
      "Stop active",
      "Hold election",
      "Stop active",
      "Commit metadata",
      "Restore voter",
      "Hold election",
    ],
    view: ({ down, leader, meta }) =>
      [0, 1, 2]
        .map((i) =>
          node(
            "Voter " + (i + 1),
            "controller",
            i < down ? "Offline" : i === leader ? "Active" : "Standby",
            "This voter replicates cluster metadata. Gold marks the active controller.",
            meta,
            i < down ? "down" : i === leader ? "leader" : "normal",
          ),
        )
        .concat(
          node(
            "Broker",
            "broker",
            "Orders · 3",
            "The data broker stores order events separately. Existing traffic can sometimes continue without metadata changes.",
            3,
          ),
        ),
    links: ({ leader }) => [[0, 1], [1, 2], ...(leader >= 0 ? [[leader, 3]] : [])],
    actions: ({ down, leader, meta }) => ({
      "Commit metadata":
        leader >= 0 && down < 2
          ? [
              { meta: meta + 1 },
              "A majority confirms metadata change " +
                (meta + 1) +
                ". Brokers learn the new configuration. No order was appended.",
              leader,
              2,
            ]
          : [
              {},
              "No active controller with a majority. A new metadata change cannot commit. Existing reads need not stop immediately.",
              2,
            ],
      "Stop active": leader >= 0 && [
        { down: down + 1, leader: -1 },
        down
          ? "One voter remains. A single vote cannot form a majority."
          : "Two voters remain. They can elect a new active controller.",
        leader,
      ],
      "Hold election": leader < 0 && [
        { leader: down < 2 ? down : -1 },
        down < 2
          ? "The remaining voters elect controller " +
            (down + 1) +
            ". Broker partition leaders are separate."
          : "One of three votes cannot elect a controller.",
        2,
        ...(down < 2 ? [down] : []),
      ],
      "Restore voter": down === 2 && [
        { down: 1 },
        "Two voters are online and caught up again. They can now hold an election.",
        1,
      ],
    }),
  },
  {
    id: "kafka-acks",
    title: "Producer Acknowledgements",
    intro: "Compare response timing with three replicas and a minimum ISR of two.",
    start: { isr: 3, end: 0, receipt: 0, replicated: 0 },
    guide: ["acks=0", "acks=1", "acks=all", "Shrink ISR", "acks=all"],
    view: ({ isr, end, receipt, replicated }) => [
      node(
        "Producer",
        "client",
        ["Ready", "No reply", "Leader OK", "ISR OK", "Rejected"][receipt],
        "The receipt describes what the producer waits for. Counts show settled writes in this example.",
      ),
      broker("Leader A", true, end),
      node(
        "Followers",
        "broker",
        "ISR · " + isr,
        "ISR size includes the leader. Both followers fetch in the healthy case.",
        replicated,
        isr === 1 ? "paused" : "normal",
      ),
    ],
    actions: ({ isr, end }) => ({
      "acks=0": [
        { end: end + 1, receipt: 1 },
        "The producer waits for no broker reply. This example delivers the order, but the producer cannot confirm that.",
        0,
        1,
      ],
      "acks=1": [
        { end: end + 1, receipt: 2 },
        "A replies after its local append. Followers might not have copied the record yet.",
        0,
        1,
        0,
      ],
      "acks=all":
        isr < 2
          ? [
              { receipt: 4 },
              "Only A is in sync before the write. The minimum is two, so this append is refused.",
              0,
              1,
              0,
            ]
          : [
              { end: end + 1, replicated: end + 1, receipt: 3 },
              "All three in-sync replicas must receive this write. The minimum of two is an admission threshold.",
              0,
              1,
              2,
              1,
              0,
            ],
      "Shrink ISR": isr === 3 && [{ isr: 1 }, "Both followers drop out of sync. Try acks=all now.", 2],
      "Restore ISR": isr === 1 && [
        { isr: 3, replicated: end },
        "Both followers catch up and rejoin the ISR.",
        1,
        2,
      ],
    }),
  },
  {
    id: "kafka-idempotence",
    title: "Retries and Idempotence",
    intro: "What if Kafka stores an order but the acknowledgement never arrives?",
    start: { enabled: 0, end: 0, lost: 0, seq: 0 },
    guide: ["Lose reply", "Retry", "Enable protection", "Lose reply", "Retry", "New send"],
    view: ({ enabled, end, lost, seq }) => [
      node(
        "Producer",
        "client",
        enabled ? "ID 8 · seq " + seq : "No ID",
        "An idempotent producer uses a producer identity, epoch and partition sequence.",
        0,
      ),
      node(
        "Reply",
        "card",
        lost ? "Lost" : "Ready",
        "Losing a response leaves the producer uncertain about storage.",
        lost,
        lost ? "down" : "normal",
        lost ? ["×"] : [],
      ),
      log("Orders", end, "Count actual appends, including duplicates when protection is off."),
    ],
    actions: ({ enabled, end, lost, seq }) => ({
      "Lose reply": !lost && [
        { end: end + 1, lost: 1 },
        "The broker appended order 42. The acknowledgement disappears on its way back.",
        0,
        2,
        1,
      ],
      Retry: !!lost && [
        { end: end + 1 - enabled, lost: 0, seq: seq + 1 },
        enabled
          ? "Same producer identity and sequence. The broker recognizes the retry and does not append again."
          : "Without idempotence this retry appends a duplicate.",
        0,
        2,
        0,
      ],
      "Enable protection": !lost &&
        !enabled && [
          { enabled: 1, seq: 0 },
          "A new idempotent producer starts with compatible settings. Existing duplicates remain.",
          0,
        ],
      "New send": !lost && [
        { seq: seq + 1, end: end + 1 },
        "A new send is a new operation even for order 42. Producer retries and business duplicates are different.",
        0,
        2,
      ],
    }),
  },
  {
    id: "kafka-delivery",
    title: "Delivery Guarantees",
    intro: "Move a crash between shipping an order and saving progress. Does the shipment repeat?",
    start: { commit: 0, shipped: 0, crash: 0, safe: 0 },
    guide: ["Commit first", "Restart", "Ship first", "Restart", "Use order ID", "Restart"],
    view: ({ commit, shipped, crash, safe }) => [
      node(
        "Worker",
        "client",
        crash ? "Crashed" : "Running",
        "Each crash button starts a fresh run for order 42.",
        0,
        crash ? "down" : "normal",
      ),
      node(
        "Checkpoint",
        "store",
        commit ? "Next 1" : "Next 0",
        "Offset 0 contains the shipping request for order 42.",
        commit,
      ),
      log(
        "Shipments",
        shipped,
        "This external system can reject repeat requests by order ID.",
        safe ? "Unique · " + shipped : "Sent · " + shipped,
      ),
    ],
    links: () => [
      [0, 1],
      [0, 2],
    ],
    actions: ({ crash, commit, safe }) => ({
      "Commit first": !crash && [
        { commit: 1, shipped: 0, crash: 1, safe: 0 },
        "New run. Commit offset 1, then crash before shipping order 42.",
        0,
        1,
      ],
      "Ship first": !crash && [
        { commit: 0, shipped: 1, crash: 1, safe: 0 },
        "New run. Ship order 42, then crash before committing offset 1.",
        0,
        2,
      ],
      "Use order ID": !crash && [
        { commit: 0, shipped: 1, crash: 1, safe: 1 },
        "New run. The shipping system records order ID 42 with the shipment. Crash before committing.",
        0,
        2,
      ],
      Restart: !!crash && [
        { commit: 1, shipped: commit ? 0 : safe ? 1 : 2, crash: 0 },
        commit
          ? "The worker skips offset 0. The shipment is lost."
          : safe
            ? "The retry uses ID 42. The shipping system recognizes it, so only one shipment exists."
            : "The worker retries offset 0 and ships twice before committing.",
        1,
        0,
        ...(commit ? [] : [2, 0, 1]),
      ],
    }),
  },
  {
    id: "kafka-transactions",
    title: "Transactions and Exactly-Once Processing",
    intro: "Publish a packed order and save the input position together, even across a retry.",
    start: { pending: 0, committed: 0, attempts: 0 },
    guide: ["Begin and stage", "Abort", "Begin and stage", "Commit"],
    view: ({ pending, committed, attempts }) => [
      node(
        "Input",
        "store",
        "Saved " + committed,
        "The group’s next input offset advances only on commit.",
        committed,
      ),
      log(
        "Output",
        attempts,
        "The log can contain aborted records and control markers. Only data attempts are counted.",
        pending ? "Pending" : attempts + " attempts",
      ),
      node(
        "Reader",
        "client",
        "Visible " + committed,
        "A read_committed consumer skips aborted records and waits for open transactions to resolve.",
        committed,
      ),
    ],
    actions: ({ pending, committed, attempts }) => ({
      "Begin and stage": !pending &&
        !committed && [
          { pending: 1, attempts: attempts + 1 },
          "Read input 0 and stage both a packed event and next offset 1. Neither change is committed yet.",
          0,
          1,
        ],
      Abort: !!pending && [
        { pending: 0 },
        "Abort. The staged event is invisible to read_committed readers. Input progress stays at 0.",
        1,
        0,
      ],
      Commit: !!pending && [
        { pending: 0, committed: 1 },
        "Commit. The group can resume at 1 and the reader sees exactly one packed event, even after aborted attempts.",
        0,
        1,
        2,
      ],
    }),
  },
  {
    id: "kafka-retention",
    title: "Retention and Segments",
    intro: "What happens to a slow reader when an old log segment expires?",
    start: { age: 0, removed: 0, rolled: 0, next: 0 },
    guide: ["Roll segment", "Age 2 hours", "Run cleanup", "Reset earliest"],
    view: ({ age, removed, rolled, next }) => [
      log(
        "Offsets 0–2",
        removed ? 0 : 3,
        "This segment can be deleted only after it is sealed and eligible.",
        removed ? "Expired" : rolled ? "Sealed · " + age + "h" : "Active",
      ),
      log(
        "Offsets 3–4",
        rolled ? 2 : 0,
        "The current active segment accepts new writes.",
        rolled ? "Active" : "Waiting",
      ),
      node(
        "Reader",
        "client",
        "Next " + next,
        "A commit does not pin records in storage.",
        0,
        removed && next < 3 ? "down" : "normal",
      ),
    ],
    actions: ({ age, removed, rolled, next }) => ({
      "Roll segment": !rolled && [
        { rolled: 1 },
        "Seal offsets 0–2 and append 3 and 4 to a new active segment. Retention is one hour.",
        0,
        1,
      ],
      "Age 2 hours": !!rolled &&
        !age && [
          { age: 2 },
          "Advance simulated time. The sealed segment is old enough, but deletion waits for a cleanup pass.",
          0,
        ],
      "Run cleanup": !removed && [
        { removed: age ? 1 : 0 },
        age
          ? "Cleanup removes the old segment. The reader’s saved 0 is now out of range. The active segment remains."
          : "No eligible sealed segment yet. The log stays intact.",
        0,
      ],
      "Reset earliest": !!removed &&
        !next && [
          { next: 3 },
          "The earliest policy resumes at 3. Offsets 0–2 cannot be replayed here.",
          1,
          2,
        ],
      "Reset latest": !!removed &&
        !next && [{ next: 5 }, "The latest policy resumes at 5 and waits for future writes.", 1, 2],
    }),
  },
  {
    id: "kafka-compaction",
    title: "Log Compaction",
    intro: "Keep the latest status of each order without renumbering the remaining records.",
    start: { updated: 0, deleted: 0, clean: 0, expired: 0 },
    guide: ["Ship A", "Delete B", "Clean segments", "Expire tombstone"],
    view: ({ updated, deleted, clean, expired }) => {
      const slots = [
        clean && updated ? "-" : "A",
        clean && deleted ? "-" : "B",
        updated ? "A" : "-",
        deleted && !expired ? "×" : "-",
      ];
      return [
        node(
          "Order A",
          "client",
          updated ? "SHIPPED" : "PAID",
          "Order A starts at offset 0. Its updated status is at 2.",
        ),
        log(
          "Keyed log",
          4,
          "A starts at 0 and B at 1. Shipping A adds 2. Deleting B adds 3. Gaps preserve offsets.",
          slots.map((s, i) => (s === "-" ? "·" : i)).join(" "),
          slots,
        ),
        node(
          "Order B",
          "client",
          deleted ? "Deleted" : "PAID",
          "The red marker carries key B and a null value. A consumer rebuilding state removes B.",
          0,
          deleted ? "down" : "normal",
        ),
      ];
    },
    actions: ({ updated, deleted, clean, expired }) => ({
      "Ship A": !updated && [
        { updated: 1 },
        "Append SHIPPED for A at offset 2. The earlier PAID record is still present.",
        0,
        1,
      ],
      "Delete B": !!updated &&
        !deleted && [
          { deleted: 1, clean: 0 },
          "Append B with a null value at 3. The red tombstone tells readers to discard B.",
          2,
          1,
        ],
      "Clean segments": !!updated &&
        !clean && [
          { clean: 1 },
          "After a simulated segment roll, the cleaner removes superseded values. The surviving offsets stay fixed.",
          1,
        ],
      "Expire tombstone": !!clean &&
        !!deleted &&
        !expired && [
          { expired: 1 },
          "After the tombstone retention period and another eligible pass, only A at offset 2 remains.",
          1,
        ],
    }),
  },
  {
    id: "kafka-connect",
    title: "Kafka Connect",
    intro: "Keep importing orders while a search index is offline.",
    start: { source: 0, sink: 0, paused: 0 },
    guide: ["Import row", "Sync sink", "Pause sink", "Import row", "Resume sink", "Sync sink"],
    view: ({ source, sink, paused }) => [
      node(
        "Source task",
        "store",
        "Row " + source,
        "A source task running on a Connect worker records its position in an external order table.",
        source,
      ),
      log("Orders", source, "The source writes records here. The sink consumes independently."),
      node(
        "Sink task",
        "broker",
        paused ? "Paused" : "Next " + sink,
        "A sink task runs on a worker and checkpoints its Kafka position.",
        sink,
        paused ? "paused" : "normal",
      ),
      node(
        "Search",
        "store",
        sink + " indexed",
        "Upserts use order IDs as document IDs so a retry can replace the same document.",
        sink,
      ),
    ],
    actions: ({ source, sink, paused }) => ({
      "Import row": [
        { source: source + 1 },
        "A source task reads order " + (source + 1) + " and publishes it. Its source checkpoint advances.",
        0,
        1,
      ],
      "Sync sink": !paused &&
        sink < source && [
          { sink: source },
          "The sink upserts " +
            (source - sink) +
            " pending documents by order ID, then checkpoints its Kafka progress.",
          1,
          2,
          3,
        ],
      "Pause sink": !paused && [
        { paused: 1 },
        "The sink stops reading. The source worker can still publish.",
        2,
      ],
      "Resume sink": !!paused && [
        { paused: 0 },
        "The sink resumes at " + sink + " with " + (source - sink) + " records waiting.",
        2,
      ],
    }),
  },
  {
    id: "kafka-streams",
    title: "Kafka Streams and Windows",
    intro: "Count orders per store in five-minute windows. When is a late event too late?",
    start: { time: 0, total: 1, offline: 0 },
    guide: [
      "Advance to 10:05:30",
      "Send 10:04",
      "Advance to 10:07",
      "Send 10:04",
      "Stop task",
      "Restore state",
    ],
    view: ({ time, total, offline }) => [
      node(
        "Stream time",
        "clock",
        ["10:03", "10:05:30", "10:07"][time],
        "The highest observed timestamp on this single input partition advances stream time.",
        [3, 5.5, 7][time],
      ),
      node(
        "Store 42",
        "store",
        offline ? "Offline" : "Count " + total,
        "Local state for the window from 10:00 inclusive to 10:05 exclusive. The grace period is one minute.",
        offline ? 0 : total,
        offline ? "down" : "normal",
      ),
      log(
        "Changelog",
        total,
        "This simplified trace logs every aggregate change immediately.",
        "Saved " + total,
      ),
    ],
    actions: ({ time, total, offline }) => ({
      "Advance to 10:05:30": !offline &&
        !time && [
          { time: 1 },
          "An event in the next window advances stream time. The 10:00 window still accepts updates during grace.",
          0,
        ],
      "Send 10:04": !offline &&
        time > 0 && [
          { total: time === 1 ? total + 1 : total },
          time === 1
            ? "The order belongs to 10:00–10:05. Stream time is before 10:06, so the count and changelog advance."
            : "The window has closed. The late record cannot change its aggregate.",
          0,
          ...(time === 1 ? [1, 2] : []),
        ],
      "Advance to 10:07": !offline &&
        time < 2 && [
          { time: 2 },
          "A newer input advances stream time past 10:06. The window closes after its one-minute grace period.",
          0,
        ],
      "Stop task": !offline && [
        { offline: 1 },
        "The local store is lost in this simulated failure. Kafka still holds the changelog.",
        1,
      ],
      "Restore state": !!offline && [
        { offline: 0 },
        "The replacement task rebuilds the count of " + total + " from the changelog before continuing.",
        2,
        1,
      ],
    }),
  },
];

export function initial(lab: Lab): Frame {
  return { state: lab.start, caption: lab.intro, route: lab.initialRoute ?? [], action: "Start" };
}
export function advance(lab: Lab, frame: Frame, action: string): Frame {
  const result = lab.actions(frame.state)[action];
  if (!result) return frame;
  const [changes, caption, ...route] = result;
  return { state: { ...frame.state, ...changes }, caption, route, action };
}
export function walkthrough(lab: Lab) {
  const frames = [initial(lab)];
  for (const action of lab.guide) {
    const prior = frames[frames.length - 1];
    const next = advance(lab, prior, action);
    if (next === prior) throw new Error(lab.id + " cannot run " + action);
    frames.push(next);
  }
  return frames;
}
