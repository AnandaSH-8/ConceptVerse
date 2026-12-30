import type { Scenario } from "./architecture-lab";
export const systemsScenarios: Scenario[] = [
  {
    id: "system-url-shortener",
    section: "Real-World Systems",
    group: "Links, files and search",
    title: "URL shortener",
    challenge:
      "Make one link popular and change its destination. Clear the stale entry and compare correct redirects with database reads.",
    definition:
      "A URL shortener saves a long destination under a compact code. Opening the code returns a redirect to the saved address.",
    analogy:
      "A directory maps a short extension to a full phone number. A copied directory can be out of date.",
    mechanism:
      "A unique constraint protects the short code. The first read populates a cache. This app uses a temporary 302 redirect and disables browser caching so the experiment isolates the server cache.",
    example: "POST /links → /go/q7\nGET /go/q7 → 302 Location /sale\nPATCH q7 → /new",
    devices: [
      ["client", "Visitor", "Shares code q7 and later follows it."],
      ["broker", "Link API", "Reserves a unique code and issues a 302."],
      ["store", "Link DB", "Stores the editable destination."],
      ["broker", "Cache", "Maps the short code to a recent destination."],
    ],
    settings: {
      phase: ["Link", "Create", "Open", "Edit target", "Clear cache"],
      hot: ["Traffic", "One visit", "100 visits"],
    },
    steps: [
      ["Reserve q7", { phase: 0, hot: 0 }],
      ["Read and cache", { phase: 1, hot: 0 }],
      ["Share the link", { phase: 1, hot: 1 }],
      ["Change the target", { phase: 2, hot: 1 }],
      ["Refresh the mapping", { phase: 3, hot: 1 }],
    ],
    related: ["aws-elasticache", "design-cdn", "design-stampede"],
    observe: ({ phase, hot }) => {
      const n = hot ? 100 : 1,
        miss = phase === 1 || phase === 3;
      return [
        !phase
          ? "The API reserves q7 and stores /sale. No one has followed the link yet."
          : phase === 2
            ? "The database now says /new. All " +
              n +
              " visits still redirect to /sale from the stale cache."
            : (phase === 3 ? "Invalidation removes /sale. " : "The first lookup misses. ") +
              "One database read serves " +
              n +
              " visits. " +
              (n - 1) +
              " use the refilled entry.",
        !phase ? [0, 1, 2] : miss ? [0, 1, 3, 2, 3, 0] : [0, 1, 3, 0],
        phase ? n + " visits" : "Create",
        phase ? "302" : "201",
        phase >= 2 ? "/new" : "/sale",
        phase ? (phase === 3 ? "/new" : "/sale") : "Empty",
      ];
    },
  },
  {
    id: "system-file-sync",
    section: "Real-World Systems",
    group: "Links, files and search",
    title: "File storage and sync",
    challenge:
      "Interrupt one part, resume the upload and edit from two devices. Verify the completed file and inspect a version conflict.",
    definition:
      "File sync transfers a document between devices. Uploading in parts lets a device retry just the missing pieces.",
    analogy:
      "A publisher waits for every chapter before releasing a book. Two edits to one edition need a review.",
    mechanism:
      "Each part has an ID and checksum. Completion verifies all parts before publishing metadata. A conditional version check detects simultaneous edits to the same base document.",
    example: "document 7 = [A, B, C]\nupload missing part B\npublish if baseVersion = 1",
    devices: [
      ["client", "Laptop", "Splits a document into three parts."],
      ["log", "Parts", "Stores confirmed uploads for reuse."],
      ["bucket", "Storage", "Publishes only complete versions."],
      ["client", "Phone", "Downloads the latest committed version."],
    ],
    settings: {
      phase: ["Transfer", "Split", "Interrupt", "Resume", "Publish"],
      race: ["Edits", "One device", "Two devices"],
    },
    steps: [
      ["Split the document", { phase: 0, race: 0 }],
      ["Lose part B", { phase: 1, race: 0 }],
      ["Resume just B", { phase: 2, race: 0 }],
      ["Publish version 2", { phase: 3, race: 0 }],
      ["Edit on both devices", { phase: 3, race: 1 }],
    ],
    related: ["aws-s3", "design-isolation", "backend-file-upload"],
    observe: ({ phase, race }) => {
      const n = [0, 2, 3, 3][phase];
      return [
        !phase
          ? "The laptop creates parts A, B and C with independent checksums."
          : phase === 1
            ? "A and C arrive. Missing B prevents publication and the phone keeps version 1."
            : phase === 2
              ? "Only B is retried. All three checksums now pass."
              : race
                ? "The laptop publishes v2. The phone’s edit based on v1 conflicts and stays available for review."
                : "The complete manifest becomes version 2. The phone downloads the new document.",
        phase < 2 ? [0, 1] : phase === 2 ? [0, 1, 2] : race ? [0, 2, 3, 2] : [1, 2, 3],
        "3 parts",
        [n + " of 3", n],
        phase === 3 ? "v2" : "v1",
        phase === 3 ? (race ? "Conflict" : "v2") : "v1",
      ];
    },
  },
  {
    id: "system-photos",
    section: "Real-World Systems",
    group: "Links, files and search",
    title: "Photo processing",
    challenge:
      "Stop the worker and repeat the notification. Recover the job and verify one current thumbnail per original version.",
    definition:
      "A photo service saves an original and processes it in the background so the uploader can leave before the thumbnail is ready.",
    analogy:
      "A photo lab files the negative first. Repeat print requests can reuse the same labeled envelope.",
    mechanism:
      "The job key combines the object and version. A worker writes to a deterministic output key before acknowledging SQS. CloudFront fetches the finished variant from storage on a miss.",
    example: "input = originals/7@v2\njob = resize:7:v2\noutput = thumbs/7-v2.jpg",
    devices: [
      ["bucket", "S3", "Stores original 7 version 2."],
      ["log", "SQS", "Buffers notifications until acknowledged."],
      ["fleet", "Worker", "Creates the thumbnail for this version."],
      ["broker", "CloudFront", "Serves the finished file to viewers."],
    ],
    settings: {
      phase: ["Processing", "Upload", "Stop worker", "Recover", "View"],
      repeat: ["Notification", "Once", "Duplicate"],
    },
    steps: [
      ["Save original", { phase: 0, repeat: 0 }],
      ["Queue while offline", { phase: 1, repeat: 0 }],
      ["Repeat notification", { phase: 1, repeat: 1 }],
      ["Recover worker", { phase: 2, repeat: 1 }],
      ["Deliver the image", { phase: 3, repeat: 1 }],
    ],
    related: ["aws-s3", "aws-sqs", "aws-cloudfront", "design-idempotency"],
    observe: ({ phase, repeat }) => {
      const n = 1 + repeat;
      return [
        !phase
          ? "S3 stores the full image. Its upload notification starts background processing."
          : phase === 1
            ? n + " jobs wait without a running worker. No thumbnail is ready yet."
            : phase === 2
              ? "The worker drains " +
                n +
                " jobs. The same output key leaves exactly one current thumbnail for v2."
              : "CloudFront retrieves the versioned thumbnail and serves it. Further hits can reuse that copy.",
        !phase ? [0, 1] : phase === 1 ? [0, 1] : phase === 2 ? [1, 2, 0] : [0, 3],
        "7 · v2",
        [phase < 2 ? n + " waiting" : "Empty", phase < 2 ? n : 0],
        [phase === 1 ? "Stopped" : phase ? "1 output" : "Idle", phase === 1 ? 0 : 1],
        phase === 3 ? "1 image" : "Cold",
      ];
    },
  },
  {
    id: "system-search",
    section: "Real-World Systems",
    group: "Links, files and search",
    title: "Search engine",
    challenge:
      "Change a page and delay indexing. Rebuild its index entries and see when the new words become searchable.",
    definition:
      "A search engine builds a lookup from words to documents so it can rank matching pages without scanning the web on every search.",
    analogy: "A book index can point to several pages. New words appear only after the index is updated.",
    mechanism:
      "An inverted index maps terms to document IDs. The example ranks exact matches by term count. Updated postings replace old ones when a new index version becomes searchable.",
    example: "page A = red red\npage B = red blue\nedit A = blue blue\nquery blue",
    devices: [
      ["broker", "Crawler", "Fetches the latest page text."],
      ["store", "Index", "Stores word-to-page lists."],
      ["broker", "Ranker", "Scores hits using word frequency."],
      ["client", "Results", "Displays matching pages in order."],
    ],
    settings: {
      phase: ["Index", "Crawl", "Build", "Delay edit", "Rebuild"],
      term: ["Search", "Red", "Blue"],
    },
    steps: [
      ["Collect pages", { phase: 0, term: 0 }],
      ["Rank red pages", { phase: 1, term: 0 }],
      ["Search for blue", { phase: 1, term: 1 }],
      ["Edit A while indexing waits", { phase: 2, term: 1 }],
      ["Publish new entries", { phase: 3, term: 1 }],
    ],
    related: ["design-cqrs", "aws-sqs", "design-sharding"],
    observe: ({ phase, term }) => {
      const result = !phase ? "Pending" : phase === 3 ? (term ? "A, B" : "B") : term ? "B" : "A, B";
      return [
        !phase
          ? "The crawler fetches A and B and sends their words to the indexer."
          : (phase === 2
              ? "A now says blue twice but the old index still answers. "
              : phase === 3
                ? "The new index drops red from A and adds two blue matches. "
                : "The ranker counts matching words. ") +
            "Results in order — " +
            result +
            ".",
        !phase ? [0, 1] : phase === 2 ? [3, 1, 2, 3] : [0, 1, 2, 3],
        phase >= 2 ? "A edited" : "A and B",
        [!phase ? "Building" : phase === 3 ? "v2" : "v1", phase ? 2 : 0],
        term ? "Blue" : "Red",
        result,
      ];
    },
  },
  {
    id: "system-chat",
    section: "Real-World Systems",
    group: "Messaging and media",
    title: "Real-time chat",
    challenge:
      "Disconnect one user and restart a gateway. Resume from the last confirmed message and check for duplicates.",
    definition:
      "A chat app saves messages before delivering them over a live connection. A returning device can ask for what it missed.",
    analogy:
      "A mailbox keeps letters when the recipient is away. A numbered receipt shows which ones have been read.",
    mechanism:
      "Conversation sequences establish order. The receiver stores a last-read cursor and merges by message ID. A restarted gateway can recover from durable storage even after losing its socket state.",
    example: "conversation = 7\nlastRead = 41\nGET /messages?after=41\nACK 42",
    devices: [
      ["client", "Sender", "Sends message 42."],
      ["broker", "Gateway", "Routes live traffic when connected."],
      ["store", "History", "Stores messages and confirmed progress."],
      ["client", "Receiver", "Displays one copy per message ID."],
    ],
    settings: {
      phase: ["Session", "Connect", "Send", "Restart gateway", "Resume", "Acknowledge"],
      offline: ["Recipient", "Online", "Disconnect"],
    },
    steps: [
      ["Connect both users", { phase: 0, offline: 0 }],
      ["Deliver live", { phase: 1, offline: 0 }],
      ["Miss live delivery", { phase: 1, offline: 1 }],
      ["Restart the gateway", { phase: 2, offline: 1 }],
      ["Replay from 41", { phase: 3, offline: 1 }],
      ["Confirm read", { phase: 4, offline: 1 }],
    ],
    related: ["websocket", "design-realtime", "design-idempotency"],
    observe: ({ phase, offline }) => {
      const seen = phase >= 3 || (phase > 0 && !offline);
      return [
        !phase
          ? "The sender opens a socket. The last confirmed message is 41."
          : phase === 1
            ? "The app persists 42 first. " +
              (offline
                ? "Live delivery waits for reconnection."
                : "The receiver displays 42 before acknowledging it.")
            : phase === 2
              ? "The gateway loses live sockets. History still holds 42 and the confirmed cursor stays at 41."
              : phase === 3
                ? "The receiver reconnects and fetches 42. Merging by ID prevents a second visible copy."
                : "The read receipt moves the cursor to 42. Future sync starts after this message.",
        !phase
          ? [0, 1]
          : phase === 1
            ? offline
              ? [0, 1, 2]
              : [0, 1, 2, 1, 3]
            : phase === 2
              ? [1, 2]
              : phase === 3
                ? [3, 1, 2, 3]
                : [3, 1, 2],
        phase ? "Sent 42" : "Ready",
        [phase === 2 ? "Restart" : "Live", 0, phase === 2 ? "down" : "normal"],
        phase ? "Saved 42" : "Saved 41",
        phase === 4 ? "Read 42" : seen ? "Shown 42" : "Read 41",
      ];
    },
  },
  {
    id: "system-notifications",
    section: "Real-World Systems",
    group: "Messaging and media",
    title: "Notification service",
    challenge:
      "Disable one provider and retry. Respect opt-outs, isolate failed jobs and count successful deliveries per channel.",
    definition:
      "A notification service checks preferences and dispatches updates to independent delivery channels such as email and push.",
    analogy: "A delivery desk uses your preferred contact methods and retries only the failed deliveries.",
    mechanism:
      "Workers check opt-outs before sending. A delivery record is keyed by event, recipient and channel. After two simulated provider failures the email job moves to a review queue.",
    example: "shipment 12 → check preferences\npush:12 and email:12\nmax attempts = 2",
    devices: [
      ["document", "Shipment", "Order 12 leaves the warehouse."],
      ["gate", "Preferences", "Consent is checked for each channel."],
      ["log", "Email", "Retries after a provider outage."],
      ["broker", "Push", "Processes an independent job."],
    ],
    settings: {
      off: ["Email", "Opted in", "Opt out"],
      stage: ["Delivery", "Send", "Provider down", "Retry offline", "Recover and retry"],
    },
    steps: [
      ["Check preferences", { off: 0, stage: 0 }],
      ["Lose email provider", { off: 0, stage: 1 }],
      ["Exhaust attempts", { off: 0, stage: 2 }],
      ["Redrive email", { off: 0, stage: 3 }],
      ["Respect opt-out", { off: 1, stage: 3 }],
    ],
    related: ["aws-sns", "aws-sqs", "design-pubsub"],
    observe: ({ off, stage }) => {
      const failed = stage === 1 || stage === 2;
      return [
        off
          ? "Email is suppressed by preference. Push succeeds once."
          : stage === 1
            ? "Email fails and waits for retry. Push has already succeeded."
            : stage === 2
              ? "The second email attempt fails. The job moves to review without repeating push."
              : stage
                ? "A recovered provider accepts the isolated job. Push stays at one delivery."
                : "The shipping event matches both channels. Each sends one notification.",
        off ? [0, 1, 3] : [0, 1, 2, 1, 3],
        "Event 12",
        off ? "Push only" : "Both",
        [off ? "Opted out" : failed ? (stage === 1 ? "Retry" : "Isolated") : "1 sent", 1 - off],
        "1 sent",
      ];
    },
  },
  {
    id: "system-feed",
    section: "Real-World Systems",
    group: "Messaging and media",
    title: "Social media feed",
    challenge:
      "Change follower count and read frequency. Compare write volume, freshness and time to open the feed.",
    definition:
      "A feed ranks recent posts from followed accounts. The app can prepare timelines when posts arrive or build them when readers visit.",
    analogy:
      "A newsletter can be delivered to every mailbox in advance or assembled when someone asks for a copy.",
    mechanism:
      "The write model copies references at 100 per second. The read model merges followed authors on demand. Costs are illustrative and exclude the shared post write. A hybrid can treat large accounts differently.",
    example: "publish 1 post\ncopy rate = 100 timelines/s\nread cost = 5 or 40 ms",
    devices: [
      ["client", "Author", "Publishes one post."],
      ["log", "Fan-out", "Copies the post ID to timelines."],
      ["store", "Timelines", "Stores precomputed references or the author feed."],
      ["client", "Readers", "Open the feed once per visit."],
    ],
    settings: {
      mode: ["Assemble", "On publish", "On read"],
      large: ["Followers", "100", "10,000"],
      busy: ["Opens", "10", "100"],
    },
    steps: [
      ["Precompute feeds", { mode: 0, large: 0, busy: 0 }],
      ["Publish to a large audience", { mode: 0, large: 1, busy: 0 }],
      ["Merge on read", { mode: 1, large: 1, busy: 0 }],
      ["Increase reads", { mode: 1, large: 1, busy: 1 }],
    ],
    related: ["design-queues", "design-cache", "aws-elasticache"],
    observe: ({ mode, large, busy }) => {
      const n = large ? 10000 : 100,
        reads = busy ? 100 : 10;
      return [
        mode
          ? "No timeline copies are needed. Readers merge the latest posts in 40 ms per visit, " +
            reads * 40 +
            " ms total work."
          : n +
            " timeline writes take " +
            n / 100 +
            " seconds to finish. Earlier visits may be stale. Reads cost 5 ms each, " +
            reads * 5 +
            " ms total.",
        mode ? [0, 2, 3] : [0, 1, 2, 3],
        n + " fans",
        [mode ? "No copies" : n + " writes", mode ? 0 : large ? 7 : 1],
        mode ? "Merge" : n / 100 + " s",
        reads + " visits",
      ];
    },
  },
  {
    id: "system-video",
    section: "Real-World Systems",
    group: "Messaging and media",
    title: "Video streaming",
    challenge:
      "Reduce bandwidth and change the player’s buffer. Watch quality changes, stalls and recovery.",
    definition:
      "Video streaming delivers short segments. A player can switch quality between segments to keep playback smooth as bandwidth changes.",
    analogy: "Water stored in a tank keeps a tap flowing through short interruptions.",
    mechanism:
      "The encoder produces 2 and 6 megabit per second variants. A two-second segment at 6 Mbps contains 12 megabits. Download time is size divided by bandwidth. The next selection uses the previous transfer estimate.",
    example: "segment = 2 s\nvariants = [2, 6] Mbps\nstall = max(0, download − buffer)",
    devices: [
      ["bucket", "Original", "Stores the source video."],
      ["broker", "Encoder", "Creates aligned quality levels and segments."],
      ["broker", "Edge", "Delivers the selected segment."],
      ["client", "Player", "Consumes buffered content during download."],
    ],
    settings: {
      phase: ["Stream", "Encode", "Play", "Slow link", "Adapt", "Recover"],
      buffer: ["Buffer", "2 seconds", "8 seconds"],
    },
    steps: [
      ["Prepare segments", { phase: 0, buffer: 0 }],
      ["Stream in HD", { phase: 1, buffer: 0 }],
      ["Drop bandwidth", { phase: 2, buffer: 0 }],
      ["Select a smaller segment", { phase: 3, buffer: 0 }],
      ["Restore bandwidth", { phase: 4, buffer: 0 }],
    ],
    related: ["aws-cloudfront", "aws-s3", "design-cdn"],
    observe: ({ phase, buffer }) => {
      const bw = phase === 2 || phase === 3 ? 2 : 12,
        rate = phase === 3 ? 2 : 6,
        sec = (rate * 2) / bw,
        stall = Math.max(0, sec - (buffer ? 8 : 2));
      return [
        !phase
          ? "Upload the video, encode two quality levels and split each into aligned two-second segments."
          : (phase === 3
              ? "The player selects 2 Mbps for the next segment. "
              : "The player requests 6 Mbps. ") +
            "Download takes " +
            sec +
            " s. " +
            (stall ? "Playback stalls for " + stall + " s." : "The buffer covers the transfer."),
        phase ? [1, 2, 3] : [0, 1, 2],
        "Uploaded",
        ["2 levels", 2],
        phase ? bw + " Mbps" : "Ready",
        [!phase ? "Waiting" : stall ? stall + " s stall" : rate + " Mbps", 1, stall ? "down" : "normal"],
      ];
    },
  },
  {
    id: "system-online-store",
    section: "Real-World Systems",
    group: "Commerce and coordination",
    title: "Online store",
    challenge:
      "Start a traffic surge and lose a zone. Add capacity and track completed orders, rejected requests and queued work.",
    definition:
      "An online store turns a shopping cart into a paid order. Separate fulfillment workers can prepare shipments after checkout responds.",
    analogy: "A store can take orders at several tills while the stockroom packs them at its own pace.",
    mechanism:
      "Two zones each serve 50 orders per second initially. Scaling doubles per-zone capacity. Each accepted checkout reserves stock, records payment and saves an order with an outbox event. Shipping processes 60 per second.",
    example: "order 7 → reserve → pay → commit\noutbox → SQS → pack\nworkers = 60 orders/s",
    devices: [
      ["client", "Cart", "Item 7 moves from the product page to checkout."],
      ["fleet", "Checkout", "Healthy zones handle reservations and payment."],
      ["store", "Orders", "Committed orders await fulfillment events."],
      ["log", "Shipping", "Workers drain up to 60 jobs this second."],
    ],
    settings: {
      stage: ["Order", "Browse", "Add to cart", "Pay", "Fulfill"],
      rush: ["Traffic", "40 per s", "140 per s"],
      zone: ["Capacity", "Two zones", "Lose A", "Scale B", "Restore both scaled"],
    },
    steps: [
      ["Browse item 7", { stage: 0, rush: 0, zone: 0 }],
      ["Build a cart", { stage: 1, rush: 0, zone: 0 }],
      ["Reserve and pay", { stage: 2, rush: 0, zone: 0 }],
      ["Queue shipping", { stage: 3, rush: 0, zone: 0 }],
      ["Hit a surge", { stage: 3, rush: 1, zone: 0 }],
      ["Lose one zone", { stage: 3, rush: 1, zone: 1 }],
      ["Scale the survivor", { stage: 3, rush: 1, zone: 2 }],
      ["Restore both", { stage: 3, rush: 1, zone: 3 }],
    ],
    related: ["aws-regions", "aws-scaling", "aws-sqs", "design-queues", "design-sagas"],
    observe: ({ stage, rush, zone }) => {
      const n = rush ? 140 : 40,
        cap = [100, 50, 100, 200][zone],
        paid = Math.min(n, cap),
        q = Math.max(0, paid - 60);
      return [
        !stage
          ? "The browser loads product 7 and its current price."
          : stage === 1
            ? "The cart holds one item. Stock is checked again at checkout."
            : stage === 2
              ? "Checkout reserves stock and confirms payment for order 7. The order and its pending event commit together."
              : paid +
                " paid, " +
                (n - paid) +
                " rejected before checkout. Workers pack " +
                (paid - q) +
                " and " +
                q +
                " wait in the shipping queue.",
        stage < 2 ? [0, 1, 0] : stage === 2 ? [0, 1, 2] : [0, 1, 2, 3],
        stage ? n + "/s" : "Item 7",
        [cap + "/s", zone === 0 || zone === 3 ? 2 : 1],
        stage >= 2 ? paid + " paid" : "No orders",
        [stage === 3 ? q + " queued" : "Idle", stage === 3 ? q / 10 : 0],
      ];
    },
  },
  {
    id: "system-payments",
    section: "Real-World Systems",
    group: "Commerce and coordination",
    title: "Payment processing",
    challenge:
      "Lose the reply and replay the callback. Use a stable request key and event history to confirm a single simulated charge.",
    definition:
      "A payment flow reserves funds, captures the payment and updates the order when confirmation arrives. All amounts here are simulated.",
    analogy:
      "A hotel can reserve a deposit before collecting it. A duplicate receipt should never collect it again.",
    mechanism:
      "The processor stores a capture result under a stable operation key. After a lost response the app queries or retries with that key. A verified callback has its own event ID, recorded with the order transition.",
    example: "payment = p7\ncapture key = p7-capture\nconfirmation event = e9",
    devices: [
      ["client", "Customer", "Confirms a simulated purchase."],
      ["broker", "Order", "Waits for a verified payment result."],
      ["gate", "Processor", "Reserves funds and accepts one capture."],
      ["store", "Ledger", "Records a single capture and event receipt."],
    ],
    settings: {
      phase: ["Payment", "Create", "Authorize", "Capture", "Retry", "Confirm"],
      lost: ["Reply", "Received", "Lost"],
      repeat: ["Callback", "Once", "Replay event"],
    },
    steps: [
      ["Create payment", { phase: 0, lost: 0, repeat: 0 }],
      ["Reserve funds", { phase: 1, lost: 0, repeat: 0 }],
      ["Lose the capture reply", { phase: 2, lost: 1, repeat: 0 }],
      ["Reuse the capture key", { phase: 3, lost: 1, repeat: 0 }],
      ["Confirm by callback", { phase: 4, lost: 1, repeat: 0 }],
      ["Replay confirmation", { phase: 4, lost: 1, repeat: 1 }],
    ],
    related: ["design-idempotency", "design-webhooks", "design-outbox"],
    observe: ({ phase, lost, repeat }) => {
      return [
        !phase
          ? "Order 7 creates a payment record. No money has moved."
          : phase === 1
            ? "Authorization reserves the amount. Capture has not happened yet."
            : phase === 2
              ? lost
                ? "The simulated capture succeeds, but the response is lost. The order stays pending."
                : "One capture succeeds. The order awaits its callback."
              : phase === 3
                ? "Retrying p7-capture retrieves the prior result. The ledger still has one charge."
                : repeat
                  ? "Event e9 is already recorded. The second callback leaves one paid order and one charge."
                  : "The verified confirmation records e9 and marks the order paid once.",
        phase === 4 ? [2, 1, 3, 0] : phase >= 2 ? [0, 1, 2, 3] : phase ? [1, 2] : [0, 1],
        "Order 7",
        phase === 4 ? "Paid" : "Pending",
        phase > 1 ? "Captured" : phase ? "Held" : "Created",
        [phase > 1 ? "1 charge" : "0 charges", +(phase > 1)],
      ];
    },
  },
  {
    id: "system-tickets",
    section: "Real-World Systems",
    group: "Commerce and coordination",
    title: "Ticket booking",
    challenge:
      "Race the buyers, expire a hold and delay confirmation. Verify one final owner and release or reverse unsuccessful attempts.",
    definition:
      "A booking service holds a seat briefly while a buyer checks out. Only the current holder can finalize the sale.",
    analogy:
      "A ticket clerk puts a timed reservation slip on a seat and checks the name again before printing a ticket.",
    mechanism:
      "An atomic update checks seat, hold ID and deadline. Expiry lets another buyer acquire the seat. A payment authorization that arrives after losing the hold must be released.",
    example: "seat = B7\nhold = 120 s\nconfirm if currentHold == requestHold and now < expiry",
    devices: [
      ["client", "Buyer A", "Acquires the first hold."],
      ["seat", "Seat B7", "Has just one active holder."],
      ["client", "Buyer B", "Competes for the same seat."],
      ["gate", "Payment", "Voids a late authorization after ownership changes."],
    ],
    settings: {
      race: ["Buyers", "A only", "Race A and B"],
      late: ["Hold", "Active", "Expire"],
      finish: ["Payment", "Pending", "Confirm"],
    },
    steps: [
      ["Hold B7", { race: 0, late: 0, finish: 0 }],
      ["Race for the seat", { race: 1, late: 0, finish: 0 }],
      ["Confirm on time", { race: 1, late: 0, finish: 1 }],
      ["Expire before paying", { race: 1, late: 1, finish: 0 }],
      ["Handle a late reply", { race: 1, late: 1, finish: 1 }],
    ],
    related: ["aws-dynamodb", "design-isolation", "design-sagas"],
    observe: ({ race, late, finish }) => {
      const owner = late ? (race ? "B" : "None") : "A";
      return [
        !late
          ? finish
            ? "A confirms while its hold is valid. B7 has one owner."
            : race
              ? "A wins the atomic hold. B cannot reserve the same seat."
              : "A holds B7 for two minutes. No ticket has been issued."
          : (race ? "B acquires a fresh hold after A expires. " : "The expired seat is released. ") +
            (finish
              ? "A’s late authorization is voided. " + (race ? "Only B confirms." : "No ticket is issued.")
              : "A can no longer confirm."),
        late && race ? [0, 1, 2, 3, 1] : finish ? [0, 3, 1] : race ? [0, 1, 2, 1] : [0, 1],
        late ? "Expired" : finish ? "Booked" : "Holding",
        [owner === "None" ? "Free" : owner + (finish ? " owns" : " holds"), +(owner !== "None")],
        race ? (late ? "Won" : "Waiting") : "Idle",
        finish ? (late ? "Void A" : "Paid A") : "Pending",
      ];
    },
  },
  {
    id: "system-rides",
    section: "Real-World Systems",
    group: "Commerce and coordination",
    title: "Ride booking",
    challenge:
      "Have two riders request the same driver. Delay acceptance and reassign the waiting rider without double-booking.",
    definition:
      "A ride service matches nearby drivers with riders. A time-limited offer prevents two riders from booking the same driver.",
    analogy: "A dispatcher offers a trip to one driver and moves on when an offer times out.",
    mechanism:
      "Location updates feed a spatial index. Each acceptance conditionally claims a driver and checks the offer version. This example has two available drivers and redirects stale offers to a new match.",
    example: "nearby = [D1, D2]\noffer expiry = 15 s\naccept only current offer",
    devices: [
      ["client", "Riders", "Submit requests near the station."],
      ["gate", "Matcher", "Chooses the nearest available driver."],
      ["car", "Driver 1", "Can accept one current offer."],
      ["car", "Driver 2", "Can take the waiting rider."],
    ],
    settings: {
      two: ["Requests", "One rider", "Two riders"],
      phase: ["Trip", "Locate", "Offer", "Accept", "Pickup"],
      timeout: ["First reply", "On time", "Delayed"],
    },
    steps: [
      ["Find drivers", { two: 0, phase: 0, timeout: 0 }],
      ["Compete for D1", { two: 1, phase: 1, timeout: 0 }],
      ["Assign both", { two: 1, phase: 2, timeout: 0 }],
      ["Expire the first offer", { two: 1, phase: 2, timeout: 1 }],
      ["Track pickup", { two: 1, phase: 3, timeout: 1 }],
    ],
    related: ["design-fencing", "design-isolation", "aws-dynamodb"],
    observe: ({ two, phase, timeout }) => {
      const first = timeout ? "B" : "A",
        second = timeout ? "A" : "B";
      return [
        !phase
          ? "Position updates place D1 closest to the pickup. D2 is also available."
          : phase === 1
            ? "D1 receives an exclusive offer for A. " +
              (two ? "B waits for another assignment." : "A waits for a response.")
            : (timeout
                ? "The stale reply is rejected. A gets D2. " + (two ? "B gets a fresh offer for D1." : "")
                : "D1 accepts A. " + (two ? "D2 takes B." : "")) +
              (phase === 3 ? " Assigned drivers move to pickup." : ""),
        !phase ? [2, 1, 3] : phase === 1 ? [0, 1, 2] : two ? [2, 1, 3, 1, 0] : [0, 1, timeout ? 3 : 2],
        two ? "A and B" : "A",
        phase === 3 ? "Pickup" : "Dispatch",
        phase < 2 ? (phase ? "Offer A" : "Nearest") : timeout && !two ? "Free" : "Rider " + first,
        phase >= 2 && (two || timeout) ? "Rider " + second : "Free",
      ];
    },
  },
];
