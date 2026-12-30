import type { Scenario } from "./architecture-lab";
export const designScenarios: Scenario[] = [
  {
    id: "design-capacity",
    section: "System Design",
    group: "Performance and scale",
    title: "Capacity, latency & throughput",
    challenge:
      "Raise arrivals above capacity. Change processing time and see where the queue begins to grow.",
    definition:
      "Throughput counts completed requests per second. Latency measures how long a request takes, including time spent waiting.",
    analogy: "A busy checkout line grows when shoppers arrive faster than cashiers can serve them.",
    mechanism:
      "Two identical slots operate continuously. The backlog after one second divided by service rate estimates how long a new arrival waits behind queued work.",
    example: "capacity = slots × 1000 / service_ms\nbacklog = max(0, arrivals − capacity)",
    devices: [
      ["client", "Demand", "Requests arrive evenly over one second."],
      ["log", "Queue", "Jobs waiting for a free slot."],
      ["fleet", "Slots", "Two workers run in parallel."],
      ["clock", "Next wait", "Time to drain the backlog."],
    ],
    settings: { rush: ["Arrivals", "10 / s", "30 / s"], slow: ["Service", "100 ms", "200 ms"] },
    steps: [
      ["Measure throughput", { rush: 0, slow: 0 }],
      ["Overload the slots", { rush: 1, slow: 0 }],
      ["Double service time", { rush: 1, slow: 1 }],
      ["Ease demand", { rush: 0, slow: 1 }],
    ],
    observe: ({ rush, slow }) => {
      const n = rush ? 30 : 10,
        cap = slow ? 10 : 20,
        q = Math.max(n - cap, 0);
      return [
        Math.min(n, cap) +
          " requests finish in one second. " +
          q +
          " remain, adding about " +
          q / cap +
          " seconds before service for a new arrival.",
        [0, 1, 2, 3],
        n + "/s",
        [q + " waiting", q],
        [cap + "/s max", 2],
        [q / cap + " s", (q / cap) * 4],
      ];
    },
  },
  {
    id: "design-scaling",
    section: "System Design",
    group: "Performance and scale",
    title: "Vertical and horizontal scaling",
    challenge:
      "Give both layouts the same resource budget and remove one machine. Compare surviving throughput.",
    definition:
      "Vertical scaling gives a machine more resources. Horizontal scaling distributes work across more machines.",
    analogy:
      "Four small ovens and one large oven have equal total space, but one broken oven affects them differently.",
    mechanism:
      "Both layouts have eight CPU cores at ten requests per second per core. This idealized comparison assumes independent requests with no coordination overhead.",
    example: "vertical = 1 × 8 cores\nhorizontal = 4 × 2 cores",
    devices: [
      ["client", "Workload", "Offers 80 requests each second."],
      ["broker", "Large VM", "All eight cores share a failure boundary."],
      ["fleet", "Small VMs", "Each machine has two cores."],
      ["document", "Served", "Compares successful requests each second."],
    ],
    settings: { pool: ["Route", "Large machine", "Small pool"], loss: ["Failure", "Healthy", "Lose one"] },
    steps: [
      ["Use eight cores", { pool: 0, loss: 0 }],
      ["Split the workload", { pool: 1, loss: 0 }],
      ["Lose one worker", { pool: 1, loss: 1 }],
      ["Lose the large VM", { pool: 0, loss: 1 }],
    ],
    observe: ({ pool, loss }) => {
      const n = loss ? (pool ? 60 : 0) : 80;
      return [
        n +
          " of 80 requests/s can run. " +
          (loss
            ? pool
              ? "Three smaller machines survive."
              : "All eight cores were on the failed host."
            : "The total CPU budget is the same in both designs."),
        [0, pool ? 2 : 1, 3],
        "80/s",
        [loss ? "Offline" : "80/s", 1, loss ? "down" : "normal"],
        [4 - loss + " hosts", 4 - loss],
        [n + "/s", n / 20],
      ];
    },
  },
  {
    id: "design-sessions",
    section: "System Design",
    group: "Performance and scale",
    title: "Stateless services & sessions",
    challenge:
      "Move session data into a shared store. Repeat the request after replacing the first server and check sign-in status.",
    definition:
      "A stateless server can handle a returning visitor without remembering their previous request locally.",
    analogy: "Any hotel desk can find your booking if it uses a shared register.",
    mechanism:
      "The browser carries an opaque session ID. Shared storage maps that ID to login state until expiry. In this model replacement discards local memory.",
    example: "cookie = session-7\nlookup session-7 → user 42",
    devices: [
      ["client", "Browser", "Keeps the session ID."],
      ["broker", "Server A", "Handles sign-in."],
      ["store", "Session DB", "Can store sessions outside the process."],
      ["broker", "Server B", "Can look up shared sessions."],
    ],
    settings: {
      share: ["Session", "Local", "Shared"],
      move: ["Next visit", "Same server", "Server B", "Replace A"],
    },
    steps: [
      ["Sign in", { share: 0, move: 0 }],
      ["Switch servers", { share: 0, move: 1 }],
      ["Share the session", { share: 1, move: 1 }],
      ["Replace A", { share: 1, move: 2 }],
    ],
    observe: ({ share, move }) => {
      const ok = share || !move;
      return [
        ok
          ? share
            ? "The server reads session 7 from shared storage and recognizes the visitor."
            : "Server A recognizes its own in-memory session."
          : "The next process lacks A’s local session. The visitor must sign in again.",
        [0, 1, ...(share ? [2] : []), move === 1 ? 3 : 1, 0],
        ok ? "Signed in" : "Sign in",
        move === 2 ? "Replaced" : "Login",
        share ? "Session 7" : "Unused",
        move === 1 ? (ok ? "Found" : "Missing") : "Idle",
      ];
    },
  },
  {
    id: "design-lb",
    section: "System Design",
    group: "Performance and scale",
    title: "Load balancing",
    challenge:
      "Switch between round robin and least connections, then take one server offline. Compare busy servers and waiting time.",
    definition: "A load balancer chooses which healthy server gets each new request.",
    analogy: "A host can seat diners in rotation or pick the table with the fewest people waiting.",
    mechanism:
      "Three servers process one request at a time in 100, 50 and 20 ms. Their active queues contain 3, 1 and 0 requests. Round robin starts at A. Least connections uses queue length as a proxy for load.",
    example: "active = [3,1,0]\nservice_ms = [100,50,20]",
    devices: [
      ["gate", "Balancer", "Picks a target for the next request."],
      ["broker", "Server A", "Three requests occupy the slow server."],
      ["broker", "Server B", "One 50 ms request is ahead."],
      ["broker", "Server C", "The fastest server starts idle."],
    ],
    settings: {
      least: ["Policy", "Round robin", "Least connections"],
      off: ["Server C", "Online", "Offline"],
    },
    steps: [
      ["Take the next turn", { least: 0, off: 0 }],
      ["Choose the shortest line", { least: 1, off: 0 }],
      ["Remove C", { least: 1, off: 1 }],
    ],
    observe: ({ least, off }) => {
      const k = least ? (off ? 2 : 3) : 1;
      return [
        "Server " +
          ["", "A", "B", "C"][k] +
          " receives the next request. Estimated queue wait is " +
          [0, 300, 50, 0][k] +
          " ms before service.",
        [0, k],
        least ? "Least busy" : "Next turn",
        [k === 1 ? "4 active" : "3 active", 3 + +(k === 1)],
        [k === 2 ? "2 active" : "1 active", 1 + +(k === 2)],
        [off ? "Down" : k === 3 ? "1 active" : "Idle", +(k === 3), off ? "down" : "normal"],
      ];
    },
  },
  {
    id: "design-gateways",
    section: "System Design",
    group: "Performance and scale",
    title: "Proxies & API gateways",
    challenge:
      "Split an endpoint across two services and delay one. Compare total response time and partial responses.",
    definition:
      "A reverse proxy forwards a request to a service. An API gateway can combine results from several services into one response.",
    analogy: "A concierge can forward your call or collect answers from two departments for you.",
    mechanism:
      "This gateway starts both calls in parallel. A partial response uses a 100 ms deadline for optional reviews. The product itself takes 40 ms.",
    example: "GET /product/7\nparallel(item, reviews)\noptional timeout = 100 ms",
    devices: [
      ["client", "Browser", "Needs product details."],
      ["gate", "Front door", "Routes or combines replies."],
      ["broker", "Product", "Returns the item after 40 ms."],
      ["broker", "Reviews", "May respond slowly."],
    ],
    settings: {
      split: ["Mode", "Proxy", "Aggregate"],
      slow: ["Reviews", "60 ms", "400 ms"],
      partial: ["Response", "Wait for both", "Allow partial"],
    },
    steps: [
      ["Forward one call", { split: 0, slow: 0, partial: 0 }],
      ["Join two answers", { split: 1, slow: 0, partial: 0 }],
      ["Delay reviews", { split: 1, slow: 1, partial: 0 }],
      ["Return partial data", { split: 1, slow: 1, partial: 1 }],
    ],
    observe: ({ split, slow, partial }) => {
      const omit = split && slow && partial,
        t = split ? (slow ? (partial ? 100 : 400) : 60) : 40;
      return [
        t +
          " ms to respond. " +
          (!split
            ? "The proxy forwards one call."
            : omit
              ? "The gateway returns product details when the review deadline expires."
              : "The gateway waits for the slower parallel result."),
        split ? [0, 1, 2, 1, 3, 1, 0] : [0, 1, 2, 1, 0],
        t + " ms",
        split ? "Join" : "Forward",
        "40 ms",
        !split ? "Idle" : omit ? "Timed out" : slow ? "400 ms" : "60 ms",
      ];
    },
  },
  {
    id: "design-discovery",
    section: "System Design",
    group: "Performance and scale",
    title: "Service discovery & health checks",
    challenge:
      "Stop one instance and vary the health check interval. Observe stale addresses and eventual removal.",
    definition:
      "Service discovery translates a service name into a list of reachable instances. Health checks help remove failed instances.",
    analogy: "A taxi dispatcher updates a list of available cars after checking who still answers.",
    mechanism:
      "The registry probes on a fixed interval. This caller refreshes at the same time and removes an instance after one failed check. Other cache policies add delay.",
    example: "probe interval = 5 or 30 s\nremove after 1 missed probe",
    devices: [
      ["client", "Caller", "Uses a local copy of the list."],
      ["document", "Registry", "Refreshes after a check."],
      ["broker", "Node A", "Always responds."],
      ["broker", "Node B", "May fail just after a probe."],
    ],
    settings: {
      down: ["Node B", "Healthy", "Stop"],
      fast: ["Checks", "30 s", "5 s"],
      elapsed: ["Elapsed", "6 s", "31 s"],
    },
    steps: [
      ["Register both", { down: 0, fast: 0, elapsed: 0 }],
      ["Keep a stale address", { down: 1, fast: 0, elapsed: 0 }],
      ["Run faster probes", { down: 1, fast: 1, elapsed: 0 }],
      ["Refresh after 30 seconds", { down: 1, fast: 0, elapsed: 1 }],
    ],
    observe: ({ down, fast, elapsed }) => {
      const stale = down && !fast && !elapsed,
        n = down && !stale ? 1 : 2;
      return [
        stale
          ? "The caller can still select failed B until the next probe."
          : down
            ? "A failed probe removes B. New calls use A."
            : "Both nodes pass checks and are available.",
        stale ? [1, 0, 3] : [1, 0, 2],
        stale ? "Stale" : "Current",
        [n + " listed", n],
        "Online",
        [down ? "Down" : "Online", 0, down ? "down" : "normal"],
      ];
    },
  },
  {
    id: "design-services",
    section: "System Design",
    group: "Application communication",
    title: "Monoliths & microservices",
    challenge:
      "Slow the inventory call and scale the busy component. Compare network calls, failure points and capacity.",
    definition:
      "A monolith runs features in one application. Microservices let teams run and scale those features separately.",
    analogy: "A bakery can expand the entire shop or open a separate kitchen for its busiest product.",
    mechanism:
      "Checkout handles 80 orders per second. Inventory handles 80 normally or 20 under load. Doubling inventory inside this monolith means duplicating the whole app.",
    example: "capacity = min(checkout, inventory)\ndemand = 80 orders/s",
    devices: [
      ["client", "Shop", "Submits 80 orders per second."],
      ["fleet", "Checkout", "Validates each order."],
      ["fleet", "Inventory", "Reserves the products."],
      ["log", "Waiting", "Collects orders beyond capacity."],
    ],
    settings: {
      split: ["Deployment", "One app", "Services"],
      slow: ["Inventory", "Normal", "Slow"],
      scale: ["Copies", "Single", "Double"],
    },
    steps: [
      ["Run locally", { split: 0, slow: 0, scale: 0 }],
      ["Separate the services", { split: 1, slow: 0, scale: 0 }],
      ["Find the bottleneck", { split: 1, slow: 1, scale: 0 }],
      ["Scale inventory", { split: 1, slow: 1, scale: 1 }],
      ["Compare whole app", { split: 0, slow: 1, scale: 1 }],
    ],
    observe: ({ split, slow, scale }) => {
      const n = Math.min(80, (slow ? 20 : 80) * (1 + scale));
      return [
        n +
          " orders/s finish. " +
          (split
            ? "Inventory uses a network call and can scale separately."
            : "Both modules run together and scale as one deployment."),
        [0, 1, 2, 3],
        "80/s",
        [split ? "1 service" : "In app", 1 + scale * (1 - split)],
        [split ? "Remote" : "Local", 1 + scale],
        [80 - n + " queued", (80 - n) / 10],
      ];
    },
  },
  {
    id: "design-rest-graphql",
    section: "System Design",
    group: "Application communication",
    title: "REST & GraphQL",
    challenge:
      "Change the fields and number of list items. Count client requests, bytes and backend lookups for these two implementations.",
    definition:
      "REST APIs expose resources through URLs. GraphQL lets a client select fields from a graph in a single query.",
    analogy: "Choose a fixed meal from a menu or request individual ingredients from one order form.",
    mechanism:
      "Here REST loads a 500 byte profile and optionally a list of 200 byte items. GraphQL selects 100 bytes per record but resolves each item separately. Batching would change the lookup count.",
    example: "GET /users/7 and /users/7/posts\nquery { user(id:7) { name posts { title } } }",
    devices: [
      ["client", "Client", "Counts browser requests."],
      ["gate", "API", "Serializes the selected data."],
      ["store", "Database", "Performs backend lookups."],
      ["document", "Payload", "Counts example response body bytes."],
    ],
    settings: {
      graph: ["API", "REST", "GraphQL"],
      posts: ["Fields", "Name", "Add posts"],
      many: ["List size", "Two", "Six"],
    },
    steps: [
      ["Fetch a profile", { graph: 0, posts: 0, many: 0 }],
      ["Include posts", { graph: 0, posts: 1, many: 0 }],
      ["Select fields", { graph: 1, posts: 1, many: 0 }],
      ["Grow the list", { graph: 1, posts: 1, many: 1 }],
    ],
    observe: ({ graph, posts, many }) => {
      const n = posts * (many ? 6 : 2),
        calls = graph ? 1 : 1 + posts,
        reads = graph ? 1 + n : calls,
        bytes = graph ? 100 + 100 * n : 500 + 200 * n;
      return [
        calls +
          " client requests transfer " +
          bytes +
          " bytes. " +
          reads +
          " backend lookups are needed with " +
          (graph ? "these unbatched resolvers." : "these resource endpoints."),
        [0, 1, 2, 1, 3, 0],
        [calls + " calls", calls],
        graph ? "GraphQL" : "REST",
        [reads + " reads", reads],
        bytes + " B",
      ];
    },
  },
  {
    id: "design-grpc",
    section: "System Design",
    group: "Application communication",
    title: "Remote calls & gRPC streaming",
    challenge: "Change batch size and receiver speed. Watch time to first result and pending updates.",
    definition:
      "A remote procedure call asks another process to run an operation. A gRPC stream carries multiple messages in one call.",
    analogy: "One phone conversation can carry several updates without redialing.",
    mechanism:
      "Six updates arrive 10 ms apart starting at 10 ms. Unary calls send whole batches. A stream sends each available update. Transmission adds 10 ms. Here the receiver can process two or six updates per cycle.",
    example: "rpc Watch(Request) returns (stream Update)\nupdates = 6",
    devices: [
      ["broker", "Sender", "Produces one update every 10 ms."],
      ["gate", "RPC", "Groups payloads or streams messages."],
      ["log", "Pending", "Waits for the reader."],
      ["client", "Receiver", "Limits work per cycle."],
    ],
    settings: {
      stream: ["Call", "Unary", "Stream"],
      big: ["Batch", "Two", "Six"],
      slow: ["Receiver", "Fast", "Slow"],
    },
    steps: [
      ["Send batches", { stream: 0, big: 0, slow: 0 }],
      ["Wait for six", { stream: 0, big: 1, slow: 0 }],
      ["Stream early", { stream: 1, big: 1, slow: 0 }],
      ["Slow the reader", { stream: 1, big: 1, slow: 1 }],
    ],
    observe: ({ stream, big, slow }) => {
      const t = stream ? 20 : big ? 70 : 30;
      return [
        "First delivery at " +
          t +
          " ms across " +
          (stream || big ? 1 : 3) +
          " calls. " +
          (slow
            ? "Four updates still need processing. Flow control can slow further sends."
            : "The reader handles all six in this cycle."),
        [0, 1, 2, 3],
        "6 updates",
        t + " ms",
        [slow ? "4 waiting" : "Empty", slow ? 4 : 0],
        slow ? "2 read" : "6 read",
      ];
    },
  },
  {
    id: "design-realtime",
    section: "System Design",
    group: "Application communication",
    title: "Polling, server-sent events & WebSockets",
    challenge:
      "Change the update rate and add chat messages. Compare idle traffic, delivery delay and how replies travel.",
    definition:
      "Polling asks for changes on a schedule. Server-sent events push data toward the browser. WebSockets carry messages both ways.",
    analogy: "Ask for the score repeatedly, listen to a radio broadcast or join a two-way call.",
    mechanism:
      "Count ten seconds of activity with one poll every two seconds. Push traffic omits connection setup and heartbeats. A separate POST sends a chat reply with polling or SSE.",
    example: "poll interval = 2 s\nSSE = EventSource\nWebSocket = duplex",
    devices: [
      ["broker", "Scores", "Publishes game updates."],
      ["gate", "Channel", "Carries score changes."],
      ["client", "Viewer", "Displays scores and can send chat."],
    ],
    settings: {
      mode: ["Channel", "Poll", "SSE", "WebSocket"],
      busy: ["Scores", "One", "Five"],
      chat: ["Chat", "Read only", "Send reply"],
    },
    steps: [
      ["Poll a quiet game", { mode: 0, busy: 0, chat: 0 }],
      ["Push the score", { mode: 1, busy: 0, chat: 0 }],
      ["Post a reply", { mode: 1, busy: 1, chat: 1 }],
      ["Reuse the socket", { mode: 2, busy: 1, chat: 1 }],
    ],
    observe: ({ mode, busy, chat }) => {
      const n = busy ? 5 : 1;
      return [
        (mode
          ? "Push delivers each change immediately in this model."
          : "Five polls add up to 2 s delay and " + (5 - n) + " empty responses.") +
          (chat ? (mode === 2 ? " Chat uses the open socket." : " Chat needs an extra POST.") : ""),
        chat ? [0, 1, 2, ...(mode === 2 ? [1] : []), 0] : [0, 1, 2],
        [n + " updates", n],
        mode ? (mode === 1 ? "SSE" : "Socket") : "5 polls",
        chat ? (mode === 2 ? "Duplex" : "POST") : "View",
      ];
    },
  },
  {
    id: "design-webhooks",
    section: "System Design",
    group: "Application communication",
    title: "Webhooks & event delivery",
    challenge: "Lose the reply and retry the delivery. Track event IDs and prevent a repeated update.",
    definition:
      "A webhook is an HTTP request one service sends another when an event occurs. The sender may retry if the reply is lost.",
    analogy: "A courier who missed the signature may bring a second copy of the same letter.",
    mechanism:
      "Use a stable event ID and record it atomically with the effect. Otherwise concurrent retries can both pass a separate existence check.",
    example: 'POST /events {id: "evt-7"}\nunique key = event_id',
    devices: [
      ["broker", "Sender", "Waits for a successful HTTP response."],
      ["gate", "Webhook", "Receives each delivery."],
      ["store", "Inbox", "Stores processed IDs."],
      ["document", "Receipts", "Counts side effects."],
    ],
    settings: {
      lost: ["Response", "Delivered", "Lost", "Retry"],
      dedup: ["Handling", "Always apply", "Check ID"],
    },
    steps: [
      ["Deliver the event", { lost: 0, dedup: 0 }],
      ["Lose the reply", { lost: 1, dedup: 0 }],
      ["Repeat delivery", { lost: 2, dedup: 0 }],
      ["Guard the effect", { lost: 2, dedup: 1 }],
    ],
    observe: ({ lost, dedup }) => {
      const repeat = lost === 2,
        n = 1 + +(repeat && !dedup);
      return [
        repeat
          ? dedup
            ? "The inbox recognizes evt-7. The retry returns the stored result with one receipt."
            : "The retry repeats the update, producing two receipts."
          : lost
            ? "The receipt exists but the sender has no confirmation."
            : "The receiver saves the event, creates one receipt and acknowledges delivery.",
        lost === 1 ? [0, 1, 2, 3] : [0, 1, 2, 3, 0],
        lost === 1 ? "No ACK" : "Confirmed",
        [repeat ? "2 calls" : "1 call", repeat ? 2 : 1],
        dedup ? "evt-7" : "Off",
        [n + " issued", n],
      ];
    },
  },
  {
    id: "design-limits",
    section: "System Design",
    group: "Application communication",
    title: "Rate limiting algorithms",
    challenge:
      "Send bursts across a window boundary and change refill speed. Compare allowed, delayed and rejected requests.",
    definition:
      "A fixed window resets a request allowance on a schedule. A token bucket restores permission gradually up to a maximum.",
    analogy:
      "A daily coupon book resets at midnight. A refillable dispenser releases new tickets steadily.",
    mechanism:
      "Four requests arrive just before a window resets and four one second later. A full four-token bucket gains one or two tokens in that second. Excess requests here receive 429.",
    example: "window = 4 calls / 10 s\nbucket capacity = 4\nbursts at 9.5 s and 10.5 s",
    devices: [
      ["client", "Requests", "Sends two bursts of four."],
      ["clock", "Timer", "Tracks refill time across the boundary."],
      ["gate", "Limiter", "Checks the available allowance."],
      ["broker", "Service", "Receives admitted requests."],
    ],
    settings: {
      bucket: ["Policy", "Window", "Bucket"],
      fast: ["Refill", "1 per s", "2 per s"],
      wait: ["Overflow", "Reject", "Wait"],
    },
    steps: [
      ["Cross the boundary", { bucket: 0, fast: 0, wait: 0 }],
      ["Use tokens", { bucket: 1, fast: 0, wait: 0 }],
      ["Increase refill", { bucket: 1, fast: 1, wait: 0 }],
      ["Queue excess", { bucket: 1, fast: 1, wait: 1 }],
    ],
    observe: ({ bucket, fast, wait }) => {
      const n = bucket ? 5 + fast : 8;
      return [
        n +
          " calls pass immediately. " +
          (8 - n) +
          (wait ? " wait for refill." : " get 429.") +
          (bucket
            ? " Only newly earned tokens fund the second burst."
            : " The window reset allows a full second burst."),
        [0, 1, 2, 3],
        "8 calls",
        ["1 s gap", 1],
        bucket ? "Refill" : "Reset",
        [n + " passed", n],
      ];
    },
  },
  {
    id: "design-cdn",
    section: "System Design",
    group: "Caching and storage",
    title: "Edge caching & CDNs",
    challenge:
      "Change the image, expiry time and invalidation policy. Check which visitors still see the previous version.",
    definition:
      "A content delivery network keeps copies close to visitors. Different locations can hold different versions of the same file.",
    analogy: "Two branches may replace their posters at different times.",
    mechanism:
      "This example has a warm west edge and a cold east edge. A fresh copy remains reusable until its TTL expires or a purge reaches that edge.",
    example: "GET /shoe.jpg\nwest age = 30 s\neast = cold",
    devices: [
      ["client", "Visitors", "Two visitors request the same image."],
      ["broker", "West", "Has an earlier cached version."],
      ["bucket", "Origin", "Stores the current image."],
      ["broker", "East", "Starts without the file."],
    ],
    settings: {
      edit: ["Image", "Original", "Publish v2"],
      short: ["Lifetime", "60 s", "10 s"],
      purge: ["Purge", "None", "Invalidate"],
    },
    steps: [
      ["Warm the west", { edit: 0, short: 0, purge: 0 }],
      ["Change the origin", { edit: 1, short: 0, purge: 0 }],
      ["Expire the entry", { edit: 1, short: 1, purge: 0 }],
      ["Purge immediately", { edit: 1, short: 0, purge: 1 }],
    ],
    observe: ({ edit, short, purge }) => {
      const miss = short || purge;
      return [
        edit && !miss
          ? "West still serves v1. East fetches v2 because it has no copy."
          : miss
            ? "Both locations fetch the current file. Refreshing costs two origin reads."
            : "West hits its cache. East makes one origin request.",
        miss ? [1, 2, 3, 0] : [1, 0, 3, 2],
        "2 visits",
        "v" + (1 + (miss ? edit : 0)),
        [miss ? "2 reads" : "1 read", miss ? 2 : 1],
        "v" + (1 + edit),
      ];
    },
  },
  {
    id: "design-cache",
    section: "System Design",
    group: "Caching and storage",
    title: "Cache-aside, write-through & write-back",
    challenge:
      "Stop the cache after acknowledgement. Compare what survives and when the database sees the update.",
    definition:
      "Cache policies decide when the database receives a change and which copy the next reader uses.",
    analogy: "A clerk can update the ledger first, update two books together or record a note for later.",
    mechanism:
      "Here cache-aside writes the database and invalidates the cache. Write-through waits for both. Write-back acknowledges in memory before an asynchronous flush.",
    example: "price v1 → v2\nacknowledge → optional flush → read",
    devices: [
      ["client", "Client", "Writes a new price."],
      ["broker", "Cache", "May hold the only updated copy."],
      ["store", "Database", "Keeps durable data."],
      ["document", "Next read", "Uses the surviving copy."],
    ],
    settings: {
      policy: ["Policy", "Cache-aside", "Through", "Back"],
      crash: ["Cache", "Running", "Stop after ACK"],
      flush: ["Persistence", "Before flush", "Flush before stop"],
    },
    steps: [
      ["Invalidate on write", { policy: 0, crash: 0, flush: 0 }],
      ["Wait for storage", { policy: 1, crash: 0, flush: 0 }],
      ["Acknowledge early", { policy: 2, crash: 0, flush: 0 }],
      ["Lose the cache", { policy: 2, crash: 1, flush: 0 }],
      ["Flush first", { policy: 2, crash: 1, flush: 1 }],
    ],
    observe: ({ policy, crash, flush }) => {
      const pending = policy === 2 && !flush;
      return [
        pending
          ? crash
            ? "The cache loses the only v2 copy. The database returns v1."
            : "The reader sees v2 in memory. The durable store still has v1."
          : policy
            ? "The database has v2 and can serve it even after cache loss."
            : "The database commits v2 and the old cache entry is invalidated. A miss reads v2.",
        [0, ...(policy ? [1] : []), ...(pending && !crash ? [] : [2]), 3],
        "ACK",
        [crash ? "Down" : policy ? "v2" : "Invalid", 0, crash ? "down" : "normal"],
        pending ? "v1" : "v2",
        pending && crash ? "v1" : "v2",
      ];
    },
  },
  {
    id: "design-stampede",
    section: "System Design",
    group: "Caching and storage",
    title: "Cache invalidation & stampedes",
    challenge:
      "Group simultaneous refreshes and stagger expiry. Count database calls and waiting requests.",
    definition: "A cache stampede happens when many callers try to refill missing data at once.",
    analogy: "A single person can check the storeroom while the rest wait for the same answer.",
    mechanism:
      "Three keys have four simultaneous readers each. Staggering expires one key this tick. Request coalescing shares one refresh per expired key.",
    example: "keys = 3\nreaders per key = 4\nsingleflight(key, fetch)",
    devices: [
      ["client", "Callers", "Twelve readers arrive."],
      ["log", "Misses", "Readers with expired data."],
      ["gate", "Coalescer", "Groups concurrent work by key."],
      ["store", "Database", "Performs distinct refreshes."],
    ],
    settings: {
      join: ["Refresh", "Independent", "Share per key"],
      stagger: ["Expiry", "Together", "Stagger"],
    },
    steps: [
      ["Expire together", { join: 0, stagger: 0 }],
      ["Share refills", { join: 1, stagger: 0 }],
      ["Spread expiry", { join: 1, stagger: 1 }],
    ],
    observe: ({ join, stagger }) => {
      const keys = stagger ? 1 : 3,
        reads = join ? keys : 4 * keys;
      return [
        reads +
          " database reads this tick. " +
          (keys * 4 - reads) +
          " callers wait on a shared result and " +
          (12 - keys * 4) +
          " still hit fresh entries.",
        [0, 1, 2, 3],
        "12 reads",
        [4 * keys + " misses", 4 * keys],
        join ? "Grouped" : "Separate",
        [reads + " calls", reads],
      ];
    },
  },
  {
    id: "design-sharding",
    section: "System Design",
    group: "Caching and storage",
    title: "Sharding",
    challenge:
      "Introduce a very busy customer and switch shard keys. Compare load and the cost of finding one customer’s orders.",
    definition:
      "Sharding divides records across servers. The shard key affects both write balance and lookup cost.",
    analogy:
      "Filing by customer keeps one account together. Filing by order number spreads a busy customer’s paperwork.",
    mechanism:
      "Nine orders hash evenly by order ID. A busy customer places seven, the others one each. Without a secondary directory a customer lookup by order-sharded data must query all shards.",
    example: "shard = key % 3\ncustomer lookup → 1 or 3 shards",
    devices: [
      ["gate", "Router", "Maps each order to one shard."],
      ["store", "Shard A", "Owns the busy customer in customer mode."],
      ["store", "Shard B", "Receives its own key range."],
      ["store", "Shard C", "Receives its own key range."],
    ],
    settings: {
      hot: ["Traffic", "Balanced", "Busy customer"],
      order: ["Shard key", "Customer ID", "Order ID"],
    },
    steps: [
      ["Balance nine writes", { hot: 0, order: 0 }],
      ["Concentrate demand", { hot: 1, order: 0 }],
      ["Change the key", { hot: 1, order: 1 }],
    ],
    observe: ({ hot, order }) => {
      const skew = hot && !order;
      return [
        (skew ? "Seven orders hit A. " : "Each shard receives three orders. ") +
          (order
            ? "Finding all orders for one customer now requires three lookups."
            : "One customer lookup touches a single shard."),
        [1, 0, 2, 0, 3],
        order ? "3 lookups" : "1 lookup",
        ...[skew ? 7 : 3, skew ? 1 : 3, skew ? 1 : 3].map((n): [string, number] => [n + " orders", n]),
      ];
    },
  },
  {
    id: "design-hashing",
    section: "System Design",
    group: "Caching and storage",
    title: "Consistent hashing",
    challenge:
      "Add a node and compare moved keys with simple remainder-based routing. Change the number of virtual nodes.",
    definition:
      "Consistent hashing places keys and servers on a ring. A key belongs to the next server clockwise.",
    analogy:
      "Adding a stop to a circular delivery route transfers only part of the previous stop’s territory.",
    mechanism:
      "Keys 0 through 11 start on A at 5 and B at 11. Adding C at 8 moves keys 6 to 8. With virtual nodes A owns 2 and 8, B owns 5 and 11, C joins at 0 and 6.",
    example: "owner = first clockwise node\nalternative = key % nodeCount",
    devices: [
      ["document", "Keys", "Twelve keys have fixed positions."],
      ["broker", "Node A", "Owns part of the ring."],
      ["broker", "Node B", "Starts with half the keys."],
      ["fleet", "Node C", "Joins at new positions."],
    ],
    settings: { add: ["Members", "Two", "Add C"], mode: ["Routing", "Ring", "Two positions", "Modulo"] },
    steps: [
      ["Assign the keys", { add: 0, mode: 0 }],
      ["Add a node", { add: 1, mode: 0 }],
      ["Use virtual nodes", { add: 1, mode: 1 }],
      ["Compare modulo", { add: 1, mode: 2 }],
    ],
    observe: ({ add, mode }) => {
      const counts = !add ? [6, 6, 0] : mode === 0 ? [6, 3, 3] : mode === 1 ? [4, 6, 2] : [4, 4, 4],
        moved = add ? [3, 2, 8][mode] : 0;
      return [
        moved +
          " of 12 keys move. " +
          (mode === 2
            ? "Changing the divisor can move keys between old servers too."
            : "Only intervals claimed by the new positions change owner."),
        add ? [1, 2, 3, 1] : [0, 1, 2],
        moved + " moved",
        [counts[0] + " keys", counts[0]],
        [counts[1] + " keys", counts[1]],
        [counts[2] + " keys", add],
      ];
    },
  },
  {
    id: "design-replication",
    section: "System Design",
    group: "Caching and storage",
    title: "Replication & read consistency",
    challenge: "Choose a replica, primary or wait-for-version read. Compare freshness with delay.",
    definition:
      "Replication copies writes to other machines. A quick read from a replica can miss a recent change.",
    analogy: "A branch office may show yesterday’s balance while today’s update travels from headquarters.",
    mechanism:
      "The primary commits version 2. Replica delay is zero or 200 ms. A session can remember the committed version and wait for the replica to reach it.",
    example: "write → version 2\nread requires version ≥ 2",
    devices: [
      ["client", "Writer", "Saves a profile and immediately reads it."],
      ["store", "Primary", "Stores the committed version."],
      ["store", "Replica", "Applies changes later."],
      ["clock", "Extra wait", "Measures only time waiting for the version."],
    ],
    settings: { lag: ["Lag", "None", "200 ms"], mode: ["Read", "Replica", "Primary", "Wait for v2"] },
    steps: [
      ["Commit the edit", { lag: 0, mode: 0 }],
      ["Read too early", { lag: 1, mode: 0 }],
      ["Read primary", { lag: 1, mode: 1 }],
      ["Wait for replica", { lag: 1, mode: 2 }],
    ],
    observe: ({ lag, mode }) => {
      const stale = lag && !mode,
        wait = lag && mode === 2;
      return [
        stale
          ? "The writer reads v1 before replication catches up."
          : wait
            ? "Waiting 200 ms lets the replica serve v2."
            : mode === 1
              ? "The primary already has v2. The read avoids replication lag."
              : "The replica has caught up and returns v2.",
        mode === 1 ? [0, 1, 0] : wait ? [0, 1, 3, 2, 0] : [0, 1, 2, 0],
        stale ? "Read v1" : "Read v2",
        "v2",
        lag && !wait ? "v1" : "v2",
        [wait ? "200 ms" : "0 ms", wait ? 8 : 0],
      ];
    },
  },
  {
    id: "design-isolation",
    section: "System Design",
    group: "Distributed decisions",
    title: "Concurrent writes & isolation",
    challenge:
      "Interleave their updates. Switch to an atomic check and confirm that only one reservation succeeds.",
    definition:
      "Isolation controls what simultaneous transactions can observe. An atomic stock check prevents two buyers from claiming one item.",
    analogy: "Two clerks can read the same paper count before either crosses it out.",
    mechanism:
      "Both clients can read stock 1 before writing. An atomic conditional update rechecks stock when changing it. Only the caller that updates one row should confirm.",
    example: "UPDATE stock SET qty=qty-1\nWHERE id=7 AND qty>0",
    devices: [
      ["client", "Buyer A", "Reads the last item first."],
      ["store", "Stock", "Starts with quantity one."],
      ["client", "Buyer B", "Can read before A finishes."],
      ["document", "Bookings", "Counts confirmed orders."],
    ],
    settings: {
      race: ["Order", "Sequential", "Interleave"],
      guard: ["Check", "Read then write", "Atomic update"],
    },
    steps: [
      ["Buy in sequence", { race: 0, guard: 0 }],
      ["Race both buyers", { race: 1, guard: 0 }],
      ["Guard the write", { race: 1, guard: 1 }],
    ],
    observe: ({ race, guard }) => {
      const both = race && !guard;
      return [
        both
          ? "Both readers saw one item and independently confirmed it. The stock row says zero but two orders exist."
          : guard
            ? "Only A changes the row. B finds zero stock at update time and cannot confirm."
            : "A reserves first. B reads zero after A finishes.",
        race ? [0, 1, 2, 1, 0, 3] : [0, 1, 3, 2, 1],
        "Won",
        "0 left",
        both ? "Won" : "Rejected",
        [both ? "2 orders" : "1 order", both ? 2 : 1],
      ];
    },
  },
  {
    id: "design-cap",
    section: "System Design",
    group: "Distributed decisions",
    title: "Network partitions & CAP",
    challenge:
      "Favor immediate local responses or require coordinated writes. Compare conflicting versions and refused requests during the split.",
    definition:
      "A network partition prevents replicas from communicating. During the split, keeping one consistent view can mean refusing requests.",
    analogy:
      "Two disconnected box offices must coordinate before promising the same seat or risk conflicting sales.",
    mechanism:
      "CAP consistency means linearizability. Availability requires responses to requests at nonfailed nodes under the model. This example requires both replicas for coordinated writes.",
    example: "A proposes red\nB proposes blue\ncoordination = both replicas",
    devices: [
      ["client", "Client A", "Chooses red."],
      ["store", "Replica A", "Keeps the first copy."],
      ["store", "Replica B", "Keeps the second copy."],
      ["client", "Client B", "Chooses blue."],
    ],
    settings: {
      split: ["Link", "Connected", "Partition"],
      local: ["Writes", "Require both", "Local replies"],
    },
    steps: [
      ["Order the changes", { split: 0, local: 0 }],
      ["Break communication", { split: 1, local: 0 }],
      ["Allow local changes", { split: 1, local: 1 }],
    ],
    observe: ({ split, local }) => {
      return [
        !split
          ? "Both replicas process red and then blue in the same order."
          : local
            ? "Each side confirms its own change. The two values conflict and need reconciliation."
            : "Neither side can reach both replicas. Writes fail rather than produce different confirmed values.",
        split ? (local ? [3, 2] : [0, 1]) : [0, 1, 2, 3],
        split && !local ? "Refused" : "Saved",
        split ? (local ? "Red" : "Old") : "Blue",
        split ? (local ? "Blue" : "Old") : "Blue",
        split && !local ? "Refused" : "Saved",
      ];
    },
  },
  {
    id: "design-quorum",
    section: "System Design",
    group: "Distributed decisions",
    title: "Quorum reads & writes",
    challenge:
      "Vary the required responses and disconnect one replica. Inspect which sets overlap and when a read may miss a write.",
    definition: "A quorum is the number of copies that must respond before an operation can finish.",
    analogy: "If two of three clerks record a change, asking any two clerks reaches at least one witness.",
    mechanism:
      "Writes start at A and reads start at C or the last online node. With stable membership and version comparisons, R + W greater than N forces overlap. Overlap alone cannot order concurrent writes.",
    example: "N = 3\nwrite set = first W\nread set = last R",
    devices: [
      ["gate", "Coordinator", "Uses the newest version among replies."],
      ["store", "Copy A", "First writer target."],
      ["store", "Copy B", "Can be in both sets."],
      ["store", "Copy C", "First reader target when online."],
    ],
    settings: {
      write: ["Write replies", "One", "Two", "Three"],
      read: ["Read replies", "One", "Two", "Three"],
      off: ["Copy C", "Online", "Offline"],
    },
    steps: [
      ["Miss a write", { write: 0, read: 0, off: 0 }],
      ["Overlap majorities", { write: 1, read: 1, off: 0 }],
      ["Lose one replica", { write: 1, read: 1, off: 1 }],
      ["Require all writes", { write: 2, read: 1, off: 1 }],
    ],
    observe: ({ write, read, off }) => {
      const n = 3 - off,
        w = write + 1,
        r = read + 1,
        fail = w > n || r > n,
        hit = w + r > n;
      return [
        fail
          ? "There are only " + n + " live copies. The requested quorum cannot complete."
          : hit
            ? "The read set includes a copy with v2, so the coordinator chooses v2."
            : "These sets are disjoint. The read sees only v1 even after the write was acknowledged.",
        [0, 1, ...(w > 1 ? [0, 2] : []), ...(off ? [0, 2] : [0, 3]), 0],
        fail ? "Blocked" : hit ? "v2" : "v1",
        "v2",
        w >= 2 ? "v2" : "v1",
        [off ? "Offline" : w === 3 ? "v2" : "v1", 0, off ? "down" : "normal"],
      ];
    },
  },
  {
    id: "design-consensus",
    section: "System Design",
    group: "Distributed decisions",
    title: "Leader election & consensus",
    challenge:
      "Isolate the leader. Show which side can commit and how the old leader catches up after reconnection.",
    definition:
      "Consensus lets several machines agree on a sequence of changes. Raft elects a leader that replicates entries to a majority.",
    analogy: "A committee can approve a decision only when enough members are present.",
    mechanism:
      "In a three-voter Raft group, B and C can elect B in a higher term when A is isolated. A new entry from B’s term commits on two replicas. A steps down on learning the newer term.",
    example: "voters = A B C\nmajority = 2\nterm 2 leader = B",
    devices: [
      ["broker", "Node A", "The original leader may be isolated."],
      ["broker", "Node B", "Can win with C’s vote."],
      ["broker", "Node C", "Follows the elected leader."],
      ["log", "Log", "Shows the last committed entry."],
    ],
    settings: {
      stage: ["Network", "Connected", "Isolate A", "Rejoin"],
      write: ["Request", "Send to A", "Send to B"],
    },
    steps: [
      ["Elect A", { stage: 0, write: 0 }],
      ["Lose the majority", { stage: 1, write: 0 }],
      ["Commit through B", { stage: 1, write: 1 }],
      ["Catch A up", { stage: 2, write: 1 }],
    ],
    observe: ({ stage, write }) => {
      const ok = !stage || write || stage === 2;
      return [
        !stage
          ? "A wins two votes. A current-term entry reaches a majority and commits."
          : stage === 2
            ? "A learns the higher term and follows B. Its log catches up."
            : write
              ? "B wins C’s vote. B and C replicate the new entry and form a majority."
              : "Isolated A cannot commit alone. B and C elect B while the request to A stalls.",
        !stage ? [0, 1, 3] : stage === 2 ? [1, 0, 3] : write ? [1, 2, 3] : [2, 1],
        stage === 1 ? "Isolated" : stage ? "Follower" : "Leader",
        stage ? "Leader" : "Follower",
        "Follower",
        [ok ? "Committed" : "Waiting", +!!ok],
      ];
    },
  },
  {
    id: "design-fencing",
    section: "System Design",
    group: "Distributed decisions",
    title: "Distributed locks & fencing",
    challenge:
      "Pause it until the lease expires. Let another worker take over and see storage reject an older token when checks are enabled.",
    definition:
      "A lease gives temporary ownership. A fencing token lets storage reject writes from a former owner.",
    analogy: "An old numbered key stops working once the lock has seen a newer key.",
    mechanism:
      "The lock service issues increasing tokens. Storage must atomically compare them to the highest token it has accepted. Expiry by itself cannot stop a paused client from resuming.",
    example: "A receives 7\nB receives 8\naccept only token ≥ highestSeen",
    devices: [
      ["broker", "Worker A", "Holds token 7 before pausing."],
      ["clock", "Lease", "Can expire while A sleeps."],
      ["broker", "Worker B", "Takes over with token 8."],
      ["store", "Storage", "Can enforce the highest accepted token."],
    ],
    settings: {
      resume: ["Timeline", "Before expiry", "B takes over", "A resumes"],
      guard: ["Storage", "Unchecked", "Fence"],
    },
    steps: [
      ["Lease to A", { resume: 0, guard: 0 }],
      ["Grant token 8", { resume: 1, guard: 0 }],
      ["Resume old work", { resume: 2, guard: 0 }],
      ["Reject stale token", { resume: 2, guard: 1 }],
    ],
    observe: ({ resume, guard }) => {
      return [
        !resume
          ? "A writes with token 7 while it owns the lease."
          : resume === 1
            ? "A pauses. Its lease expires and B writes with token 8."
            : guard
              ? "Storage already accepted 8, so A’s delayed write with token 7 is rejected."
              : "A resumes after expiry and overwrites B because storage ignores the token.",
        !resume ? [1, 0, 3] : resume === 1 ? [1, 2, 3] : [0, 3],
        "Token 7",
        [resume ? "Expired" : "Active", resume ? 12 : 1],
        resume ? "Token 8" : "Waiting",
        resume === 1 || (resume && guard) ? "B wins" : "A wins",
      ];
    },
  },
  {
    id: "design-ids",
    section: "System Design",
    group: "Distributed decisions",
    title: "Unique identifiers & clocks",
    challenge:
      "Generate IDs concurrently and move one clock backward. Compare waiting, refusal and duplicate risk in the example.",
    definition:
      "Unique identifiers distinguish records. A central counter orders allocations, while distributed generators combine time, machine identity and a sequence.",
    analogy: "Ticket machines can print their own station code beside a local number.",
    mechanism:
      "A time-based generator must avoid reusing a timestamp, worker ID and sequence combination. This example revisits a previously used millisecond with the counter reset. Real systems need clock rollback handling.",
    example: "id = (millisecond, worker, sequence)\nprevious = (9, A, 0)",
    devices: [
      ["broker", "Worker A", "Its clock can move backwards."],
      ["clock", "Clock", "Tracks the local timestamp."],
      ["broker", "Worker B", "Has a distinct worker ID."],
      ["store", "IDs", "Checks generated values for reuse."],
    ],
    settings: {
      mode: ["Generator", "Sequence", "Time based"],
      back: ["Clock", "Normal", "Roll back"],
      safe: ["Guard", "None", "Wait", "Refuse"],
    },
    steps: [
      ["Allocate centrally", { mode: 0, back: 0, safe: 0 }],
      ["Generate in parallel", { mode: 1, back: 0, safe: 0 }],
      ["Repeat a timestamp", { mode: 1, back: 1, safe: 0 }],
      ["Wait for recovery", { mode: 1, back: 1, safe: 1 }],
      ["Refuse the request", { mode: 1, back: 1, safe: 2 }],
    ],
    observe: ({ mode, back, safe }) => {
      const issue = mode && back;
      return [
        !mode
          ? "A central sequence hands out 41 and 42 even when a client clock moves back."
          : !back
            ? "A and B can use the same timestamp and counter because their worker IDs differ."
            : safe
              ? "Worker A " +
                (safe === 1 ? "waits until time advances." : "refuses this allocation.") +
                " B continues independently."
              : "Worker A repeats (9, A, 0). Without a guard the ID collides with an earlier record.",
        mode ? [1, 0, 3, 2] : [0, 3, 2],
        issue && safe ? (safe === 1 ? "Waiting" : "Refused") : "Allocated",
        [back ? "9 ms" : "10 ms", back ? 9 : 10],
        "Allocated",
        [issue && !safe ? "Collision" : "Unique", 2, issue && !safe ? "down" : "normal"],
      ];
    },
  },
  {
    id: "design-queues",
    section: "System Design",
    group: "Workflows and messaging",
    title: "Queues, backpressure & load shedding",
    challenge:
      "Add workers, slow the sender or reject overflow. Compare backlog, completed jobs and rejected requests.",
    definition:
      "A queue stores work until workers can handle it. Backpressure slows the sender, while load shedding rejects some arrivals.",
    analogy: "A restaurant can build a waiting list, pause reservations or turn new guests away.",
    mechanism:
      "One second begins with an empty FIFO queue. Each worker finishes 20 jobs. Under steady uniform arrivals, backlog divided by arrival rate estimates the age of the oldest waiting job.",
    example: "offered = 100 jobs/s\ncapacity = workers × 20 jobs/s",
    devices: [
      ["client", "Sender", "Offers a hundred jobs."],
      ["log", "Backlog", "Each block represents ten waiting jobs."],
      ["fleet", "Workers", "Three or five workers process jobs."],
      ["clock", "Oldest", "Estimates age at the end of the second."],
    ],
    settings: {
      more: ["Workers", "Three", "Five"],
      mode: ["Overload", "Queue", "Slow sender", "Reject excess"],
    },
    steps: [
      ["Build the queue", { more: 0, mode: 0 }],
      ["Add workers", { more: 1, mode: 0 }],
      ["Apply backpressure", { more: 0, mode: 1 }],
      ["Shed load", { more: 0, mode: 2 }],
    ],
    observe: ({ more, mode }) => {
      const n = more ? 100 : 60,
        q = mode ? 0 : 100 - n;
      return [
        n +
          " completed, " +
          q +
          " queued, " +
          (mode === 2 ? 100 - n : 0) +
          " rejected and " +
          (mode === 1 ? 100 - n : 0) +
          " held at the sender. " +
          (q ? "The queue grows each second." : "Backlog stays flat."),
        [0, 1, 2, 3],
        mode === 1 ? n + "/s" : "100/s",
        [q + " jobs", q / 10],
        [n + " done", more ? 5 : 3],
        [q * 10 + " ms", q / 5],
      ];
    },
  },
  {
    id: "design-pubsub",
    section: "System Design",
    group: "Workflows and messaging",
    title: "Publish-subscribe & event-driven services",
    challenge:
      "Pause one subscriber and introduce a duplicate event. Compare independent progress and duplicate handling.",
    definition: "Publish-subscribe gives each interested service its own delivery of the same event.",
    analogy: "A school announcement reaches every classroom, even when one teacher checks messages late.",
    mechanism:
      "Here each subscriber has a durable queue. A slow analytics worker builds its own backlog. A stable event ID lets a consumer ignore a repeated notification.",
    example: "OrderPaid #42 → shipping, analytics, receipts\ndeduplication key = event ID",
    devices: [
      ["log", "Topic", "Receives order 42."],
      ["broker", "Shipping", "Uses the order ID to avoid repeat dispatch."],
      ["log", "Analytics", "Can pause independently."],
      ["broker", "Receipts", "May see duplicate deliveries."],
    ],
    settings: {
      pause: ["Analytics", "Running", "Pause"],
      repeat: ["Delivery", "Once", "Duplicate"],
      guard: ["Receipt", "Always send", "Deduplicate"],
    },
    steps: [
      ["Fan out one event", { pause: 0, repeat: 0, guard: 0 }],
      ["Pause analytics", { pause: 1, repeat: 0, guard: 0 }],
      ["Repeat delivery", { pause: 1, repeat: 1, guard: 0 }],
      ["Filter duplicates", { pause: 1, repeat: 1, guard: 1 }],
    ],
    observe: ({ pause, repeat, guard }) => {
      const n = repeat + 1,
        r = guard ? 1 : n;
      return [
        "Shipping dispatches once. Analytics " +
          (pause ? "queues " + n + " deliveries." : "processes its deliveries.") +
          " The receipt service sends " +
          r +
          " email" +
          (r === 1 ? "." : "s for one order."),
        [1, 0, 2, 0, 3],
        "Order 42",
        "1 sent",
        [pause ? n + " pending" : "Caught up", pause * n],
        [r + " sent", r],
      ];
    },
  },
  {
    id: "design-idempotency",
    section: "System Design",
    group: "Workflows and messaging",
    title: "Idempotency & retries",
    challenge:
      "Resubmit with the same key, then a different key. Compare completed orders and stored responses.",
    definition:
      "Idempotency lets callers repeat an operation without creating another result. A request key identifies one intended action.",
    analogy: "Showing the same collection slip twice should retrieve the same parcel.",
    mechanism:
      "Scope the key to a caller and operation. Save the request fingerprint and result atomically with the order. A changed payload under the same key should fail validation.",
    example: "POST /orders\nIdempotency-Key = order-42",
    devices: [
      ["client", "Buyer", "May miss a success response."],
      ["gate", "Order API", "Checks the request key."],
      ["store", "Key store", "Remembers completed results."],
      ["document", "Orders", "Counts created orders."],
    ],
    settings: { lost: ["Response", "Received", "Lost"], retry: ["Retry", "None", "Same key", "New key"] },
    steps: [
      ["Place the order", { lost: 0, retry: 0 }],
      ["Lose success", { lost: 1, retry: 0 }],
      ["Repeat safely", { lost: 1, retry: 1 }],
      ["Use another key", { lost: 1, retry: 2 }],
    ],
    observe: ({ lost, retry }) => {
      const n = retry === 2 ? 2 : 1;
      return [
        retry === 1
          ? "The saved response for the first key is returned. Only one order exists."
          : retry
            ? "A new key describes a new operation, so a second order is created."
            : lost
              ? "The order commits but the buyer never receives confirmation."
              : "The order and its key are saved together. The buyer gets confirmation.",
        retry === 1 ? [0, 1, 2, 1, 0] : lost && !retry ? [0, 1, 2, 3] : [0, 1, 2, 3, 0],
        lost && !retry ? "Unsure" : "Confirmed",
        retry === 1 ? "Reuse" : "Create",
        [n + " keys", n],
        [n + " orders", n],
      ];
    },
  },
  {
    id: "design-outbox",
    section: "System Design",
    group: "Workflows and messaging",
    title: "Transactional outbox",
    challenge:
      "Crash before publishing and after sending. Compare missing events, duplicates and recovery with a separate write.",
    definition:
      "A transactional outbox stores a business change and an event in one database transaction. A publisher delivers the event later.",
    analogy: "Packing the delivery slip with the parcel keeps the request to dispatch from getting lost.",
    mechanism:
      "A relay reads committed records and marks them delivered after a successful publish. A crash between sending and marking can repeat the delivery. Consumers still need deduplication.",
    example: "BEGIN\nINSERT order\nINSERT outbox_event\nCOMMIT",
    devices: [
      ["store", "Order DB", "Commits the order."],
      ["log", "Outbox", "Stores an event in the same transaction."],
      ["broker", "Publisher", "Forwards the event and records progress."],
      ["log", "Broker", "Counts event deliveries."],
    ],
    settings: {
      box: ["Pattern", "Separate", "Outbox"],
      crash: ["Failure", "None", "Before send", "After send"],
      resume: ["Relay", "Stopped", "Recover"],
    },
    steps: [
      ["Lose a separate event", { box: 0, crash: 1, resume: 0 }],
      ["Commit together", { box: 1, crash: 1, resume: 0 }],
      ["Recover the relay", { box: 1, crash: 1, resume: 1 }],
      ["Crash after publish", { box: 1, crash: 2, resume: 1 }],
    ],
    observe: ({ box, crash, resume }) => {
      const n = crash === 1 ? box * resume : 1 + +(!!box && crash === 2 && !!resume),
        pending = box && crash && !resume;
      return [
        !n
          ? box
            ? "The pending event survives alongside the order."
            : "The order commits before a crash. No durable event exists to retry."
          : n === 2
            ? "The first send succeeded but was never marked. Recovery publishes the event twice."
            : pending
              ? "The broker received the event, but a crash left it unmarked."
              : "The broker receives one order event.",
        !n ? (box ? [0, 1] : [0]) : box ? [0, 1, 2, 3] : [0, 2, 3],
        "Saved",
        [box ? (pending ? "Pending" : "Sent") : "Unused", +!!pending],
        crash && !resume ? "Stopped" : "Sent",
        [n + " events", n],
      ];
    },
  },
  {
    id: "design-sagas",
    section: "System Design",
    group: "Workflows and messaging",
    title: "Sagas & compensation",
    challenge:
      "Fail each step and trace the compensating actions. Check stock, payment and shipment status.",
    definition:
      "A saga coordinates local changes across services. When a later step fails, earlier services perform compensating work.",
    analogy: "If a trip falls through, cancel the hotel and release the rental car separately.",
    mechanism:
      "Each local step commits independently. Compensation is a new operation that can fail and need retries. Here a failed shipment voids the authorization before returning stock.",
    example: "reserve → authorize → ship\ncompensate = void → release",
    devices: [
      ["gate", "Coordinator", "Records the last successful step."],
      ["store", "Stock", "Reserves one unit."],
      ["broker", "Payment", "Authorizes funds before shipping."],
      ["broker", "Shipping", "Confirms the final dispatch."],
    ],
    settings: {
      fail: ["Fail at", "None", "Stock", "Payment", "Shipping"],
      undo: ["Recovery", "Before cleanup", "Compensate"],
    },
    steps: [
      ["Complete the order", { fail: 0, undo: 0 }],
      ["Reject reservation", { fail: 1, undo: 1 }],
      ["Release after payment fails", { fail: 2, undo: 1 }],
      ["Fail shipping", { fail: 3, undo: 0 }],
      ["Void and release", { fail: 3, undo: 1 }],
    ],
    observe: ({ fail, undo }) => {
      const stock = !fail || (fail > 1 && !undo),
        pay = !fail || (fail === 3 && !undo);
      return [
        !fail
          ? "Stock is reserved, payment authorized and shipment confirmed."
          : fail === 1
            ? "The reservation fails before any other work."
            : !undo
              ? "A later step fails. Earlier local changes remain until explicit cleanup."
              : fail === 2
                ? "Payment fails. Return the stock without creating a shipment."
                : "Shipping fails. Void the authorization, then release the stock.",
        !fail
          ? [0, 1, 2, 3]
          : fail === 1
            ? [0, 1]
            : fail === 2
              ? undo
                ? [2, 1, 0]
                : [0, 1, 2]
              : undo
                ? [3, 2, 1, 0]
                : [0, 1, 2, 3],
        fail ? "Failed" : "Success",
        stock ? "Reserved" : "Free",
        pay ? "Authorized" : fail === 3 ? "Voided" : "None",
        fail ? "No parcel" : "Sent",
      ];
    },
  },
  {
    id: "design-cqrs",
    section: "System Design",
    group: "Workflows and messaging",
    title: "Event sourcing & CQRS",
    challenge:
      "Pause updates to the read view, then replay the history. Compare the stored events and visible status. Explain that either pattern can be used independently.",
    definition:
      "Event sourcing saves a history of changes. CQRS separates the way an app changes data from the way it reads data.",
    analogy: "A bank statement lists every transaction while a balance display summarizes them.",
    mechanism:
      "A projection processes ordered events and tracks position. Event sourcing and CQRS are independent choices. Here a fresh projection can replay the log without repeating external effects.",
    example: "events = [Placed, Paid, Shipped]\nview = reduce(events)",
    devices: [
      ["broker", "Commands", "Accepts changes to an order."],
      ["log", "History", "Keeps each accepted event."],
      ["broker", "Projector", "Builds a queryable view."],
      ["store", "Order view", "Shows the latest applied status."],
    ],
    settings: { ship: ["Order", "Placed", "Ship"], pause: ["Projection", "Live", "Pause", "Replay"] },
    steps: [
      ["Place an order", { ship: 0, pause: 0 }],
      ["Stop projection", { ship: 1, pause: 1 }],
      ["Rebuild from history", { ship: 1, pause: 2 }],
    ],
    observe: ({ ship, pause }) => {
      const stale = ship && pause === 1;
      return [
        stale
          ? "Payment and shipment are in the history. The paused view still shows Placed."
          : pause === 2
            ? "Replay applies every event in order and rebuilds the visible status."
            : "The projector applies each event to the read view.",
        pause === 1 ? [0, 1] : [0, 1, 2, 3],
        ship ? "Shipped" : "Placed",
        [ship ? "3 events" : "1 event", ship ? 3 : 1],
        pause === 1 ? "Paused" : pause ? "Rebuilt" : "Live",
        stale || !ship ? "Placed" : "Shipped",
      ];
    },
  },
  {
    id: "design-timeouts",
    section: "System Design",
    group: "Reliability and operations",
    title: "Timeouts, backoff & jitter",
    challenge:
      "Stagger retries, cap attempts and change deadlines. Count total calls and successful completions.",
    definition:
      "A timeout limits how long a caller waits. Backoff spaces retries apart, and jitter spreads them across different moments.",
    analogy: "Drivers returning to a blocked road at different times create a smaller rush.",
    mechanism:
      "Three clients retry at 100 ms or at 100, 150 and 200 ms. Recovery starts at 150 ms. A third round adds 200 ms. Each outer attempt can make two downstream calls on failure.",
    example: "clients = 3\nrecovery = 150 ms\nretry only before deadline",
    devices: [
      ["client", "Clients", "Three clients begin together."],
      ["clock", "Retries", "Backoff delays the next attempt."],
      ["gate", "Service", "Checks the shared deadline."],
      ["broker", "Dependency", "Receives nested calls."],
    ],
    settings: {
      jitter: ["Schedule", "Together", "Jitter"],
      cap: ["Attempts", "Two", "Three"],
      deadline: ["Budget", "250 ms", "500 ms"],
    },
    steps: [
      ["Retry together", { jitter: 0, cap: 0, deadline: 0 }],
      ["Stagger attempts", { jitter: 1, cap: 0, deadline: 0 }],
      ["Allow another try", { jitter: 1, cap: 1, deadline: 0 }],
      ["Extend the budget", { jitter: 1, cap: 1, deadline: 1 }],
    ],
    observe: ({ jitter, cap, deadline }) => {
      let calls = 0,
        ok = 0;
      for (let i = 0; i < 3; i++) {
        const t = 100 + jitter * i * 50;
        for (const at of [0, t, ...(cap ? [t + 200] : [])]) {
          if (at > 250 + 250 * deadline) break;
          if (at >= 150) {
            calls++;
            ok++;
            break;
          }
          calls += 2;
        }
      }
      return [
        calls +
          " downstream calls, " +
          ok +
          " of 3 clients succeed. " +
          (jitter
            ? "Two second attempts reach the recovered service."
            : "All three second attempts arrive before recovery."),
        [0, 1, 2, 3],
        "3 clients",
        [jitter ? "Spread" : "Aligned", jitter ? 6 : 3],
        deadline ? "500 ms" : "250 ms",
        calls + " calls",
      ];
    },
  },
  {
    id: "design-failure",
    section: "System Design",
    group: "Reliability and operations",
    title: "Circuit breakers",
    challenge:
      "Set the failure threshold, restore the dependency and watch fallback responses give way to healthy traffic.",
    definition:
      "A circuit breaker temporarily stops sending requests to a failing service. A trial call checks when it can safely resume.",
    analogy: "A closed bridge diverts traffic until a test crossing succeeds.",
    mechanism:
      "The closed circuit passes requests. The open state fails fast. After a cool-down a half-open probe can close the breaker or restart the wait.",
    example: "open after N failures\ncooldown = 10 s\nhalf-open probes = 1",
    devices: [
      ["client", "Caller", "Requests recommendations."],
      ["gate", "Breaker", "Counts consecutive failures."],
      ["broker", "Service", "Can recover during the wait."],
      ["document", "Fallback", "Shows a default list."],
    ],
    settings: {
      limit: ["Threshold", "Two", "Three"],
      n: ["Failures", "Two", "Three"],
      probe: ["Next call", "Before cooldown", "Failed probe", "Healthy probe"],
    },
    steps: [
      ["Trip the breaker", { limit: 0, n: 0, probe: 0 }],
      ["Raise the threshold", { limit: 1, n: 0, probe: 0 }],
      ["Reach the limit", { limit: 1, n: 1, probe: 0 }],
      ["Run a failed probe", { limit: 1, n: 1, probe: 1 }],
      ["Pass a trial", { limit: 1, n: 1, probe: 2 }],
    ],
    observe: ({ limit, n, probe }) => {
      const trip = n >= limit,
        ok = probe === 2,
        open = trip && !ok;
      return [
        ok
          ? "A successful " +
            (trip ? "half-open probe" : "call") +
            " closes the circuit and normal results resume."
          : !trip
            ? "Two failures remain below the threshold. Another call is allowed."
            : probe
              ? "The test call fails. The circuit opens again and restarts its wait."
              : "The threshold is reached. Further calls use fallback during the cool-down.",
        open ? (probe ? [1, 2, 1, 3] : [0, 1, 3]) : [0, 1, 2],
        ok ? "Live" : "Default",
        [open ? "Open" : "Closed", 0, open ? "down" : "normal"],
        ok ? "Healthy" : "Failing",
        [ok ? "Idle" : "In use", +!ok],
      ];
    },
  },
  {
    id: "design-bulkheads",
    section: "System Design",
    group: "Reliability and operations",
    title: "Bulkheads & graceful degradation",
    challenge:
      "Flood recommendations. Split the pool and allow checkout to continue with a simpler page. Compare completed orders.",
    definition:
      "Bulkheads reserve resources for different kinds of work. A degraded page can still handle essential tasks when optional features fail.",
    analogy: "Separate compartments let a ship keep floating after one fills with water.",
    mechanism:
      "Six worker slots serve four checkouts and up to six recommendations. A split reserves four for orders. Optional calls are skipped when they cannot finish in time.",
    example: "pool = 6\nreserved for orders = 4\noptional widgets may be skipped",
    devices: [
      ["log", "Widgets", "Recommendations arrive first."],
      ["gate", "Pool", "Shares or reserves slots."],
      ["fleet", "Checkout", "Needs four slots."],
      ["client", "Page", "Can omit the optional section."],
    ],
    settings: { rush: ["Widgets", "Two", "Flood six"], split: ["Workers", "Shared", "Reserve four"] },
    steps: [
      ["Load the page", { rush: 0, split: 0 }],
      ["Saturate workers", { rush: 1, split: 0 }],
      ["Protect checkout", { rush: 1, split: 1 }],
    ],
    observe: ({ rush, split }) => {
      const n = rush && !split ? 0 : 4;
      return [
        n
          ? "Four orders complete. " +
            (rush ? "Only two recommendations fit. The rest are skipped." : "All widgets also fit.")
          : "Recommendations occupy all six workers. No order can start this round.",
        [0, 1, 2, 3],
        [rush ? "6 jobs" : "2 jobs", rush ? 6 : 2],
        split ? "Isolated" : "Shared",
        [n + " orders", n ? 2 : 0],
        !n ? "Blocked" : rush ? "Simpler" : "Full",
      ];
    },
  },
  {
    id: "design-tracing",
    section: "System Design",
    group: "Reliability and operations",
    title: "Observability & distributed tracing",
    challenge:
      "Slow a database call or lose a trace identifier. Find the bottleneck and see which trace links disappear.",
    definition:
      "A distributed trace connects timed operations across services. Logs describe events and metrics show patterns across requests.",
    analogy: "A parcel number connects scans made at different sorting centers.",
    mechanism:
      "The root span includes the database span. Summing inclusive durations would double count time. Missing context can start a separate trace even though latency is unchanged.",
    example: "trace = T7\nAPI own time = 20 ms\ndatabase span = 10 or 300 ms",
    devices: [
      ["client", "Request", "Starts trace T7."],
      ["broker", "API", "Logs the request ID."],
      ["store", "Database", "Runs the query."],
      ["clock", "Trace", "Correlates spans by trace ID."],
    ],
    settings: { slow: ["Query", "10 ms", "300 ms"], lost: ["Context", "Forward ID", "Drop ID"] },
    steps: [
      ["Join the spans", { slow: 0, lost: 0 }],
      ["Find the slow query", { slow: 1, lost: 0 }],
      ["Lose context", { slow: 1, lost: 1 }],
    ],
    observe: ({ slow, lost }) => {
      const t = slow ? 320 : 30;
      return [
        "The request takes " +
          t +
          " ms. " +
          (lost
            ? "The query has a different trace ID, so its span is missing from T7."
            : slow
              ? "The linked database span accounts for 300 ms."
              : "T7 shows 20 ms of API work plus 10 ms in storage."),
        lost ? [0, 1, 3] : [0, 1, 2, 3],
        "T7",
        t + " ms",
        slow ? "300 ms" : "10 ms",
        [lost ? "1 span" : "2 spans", 2 - lost],
      ];
    },
  },
  {
    id: "design-canary",
    section: "System Design",
    group: "Reliability and operations",
    title: "Canary releases & rollback",
    challenge:
      "Introduce a fault and adjust rollout size. Compare affected users before and after rollback.",
    definition: "A canary release sends a small share of traffic to a new version before a wider rollout.",
    analogy: "A shop tests new packaging on one shelf before changing every aisle.",
    mechanism:
      "Of 100 requests the selected share uses v2. A fault fails one in five v2 requests and raises their latency from 50 to 250 ms. Compare versions before increasing exposure.",
    example: "traffic = 100 requests\ncanary weight = 10%\nrollback → 0%",
    devices: [
      ["gate", "Router", "Splits requests by release weight."],
      ["broker", "Stable", "Serves v1 in 50 ms."],
      ["broker", "Canary", "Handles the trial group."],
      ["document", "Errors", "Counts affected requests."],
    ],
    settings: { bad: ["Release", "Healthy", "Faulty"], share: ["Traffic", "10%", "50%", "Rollback"] },
    steps: [
      ["Test a small share", { bad: 0, share: 0 }],
      ["Introduce a fault", { bad: 1, share: 0 }],
      ["Increase exposure", { bad: 1, share: 1 }],
      ["Roll back", { bad: 1, share: 2 }],
    ],
    observe: ({ bad, share }) => {
      const n = [10, 50, 0][share],
        e = (bad * n) / 5;
      return [
        n +
          " requests reach v2. " +
          e +
          " fail. " +
          (n ? "Trial latency is " + (bad ? 250 : 50) + " ms." : "All new requests return to v1."),
        n ? [1, 0, 2, 3] : [0, 1],
        n + "%",
        100 - n + " calls",
        n + " calls",
        [e + " errors", e, e ? "down" : "normal"],
      ];
    },
  },
  {
    id: "design-recovery",
    section: "System Design",
    group: "Reliability and operations",
    title: "Multi-region recovery",
    challenge:
      "Fail the primary at different replication delays. Compare time to recover and the last available update.",
    definition:
      "Multi-region recovery moves traffic to a second location after an outage. Replication delay affects which updates survive.",
    analogy: "A backup office can reopen with only the records it received before the outage.",
    mechanism:
      "The last write arrives at second 60 and there is one write per second. Recovery takes 10 seconds to detect failure and 20 to switch. RTO and RPO are targets for time and data loss.",
    example: "failure = second 60\ndetect = 10 s\nswitch = 20 s",
    devices: [
      ["gate", "Traffic", "Moves after health checks."],
      ["store", "Region A", "Receives one write per second."],
      ["store", "Region B", "Replicates asynchronously."],
      ["clock", "Recovery", "Includes detection and switching."],
    ],
    settings: { lag: ["Lag", "0 s", "5 s", "20 s"], stage: ["Primary", "Healthy", "Down", "Fail over"] },
    steps: [
      ["Copy the data", { lag: 0, stage: 0 }],
      ["Lag behind", { lag: 1, stage: 0 }],
      ["Lose the primary", { lag: 1, stage: 1 }],
      ["Switch regions", { lag: 1, stage: 2 }],
      ["Compare a longer lag", { lag: 2, stage: 2 }],
    ],
    observe: ({ lag, stage }) => {
      const delay = [0, 5, 20][lag];
      return [
        stage === 2
          ? "Service returns after 30 seconds. The newest available update is " +
            (60 - delay) +
            ", leaving " +
            delay +
            " recent writes unavailable."
          : stage
            ? "The primary is unavailable. Health checks start the recovery process."
            : "A has write 60. B is " + delay + " seconds behind.",
        stage === 2 ? [3, 0, 2] : stage ? [1, 3] : [0, 1, 2],
        stage === 2 ? "B" : stage ? "Waiting" : "A",
        [stage ? "Offline" : "v60", 1, stage ? "down" : "normal"],
        "v" + (60 - delay),
        [stage === 2 ? "30 s" : stage ? "Detect" : "Ready", stage * 3],
      ];
    },
  },
];
