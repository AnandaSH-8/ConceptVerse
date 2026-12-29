export const introTitle = "How a Web Application Works";

export const components = {
  browser: { label: "Browser", description: "The browser resolves the site name, loads the app and sends requests when you interact with it." },
  dns: { label: "DNS", description: "The resolver finds the IP address for a hostname. The browser then connects to that address." },
  edge: { label: "Web firewall", description: "This edge server terminates TLS and runs a web application firewall (WAF). It checks incoming HTTP requests against security rules." },
  cdn: { label: "CDN", description: "A content delivery network keeps copies of static files near visitors. Each cached file has rules for when to refresh it." },
  balancer: { label: "Load balancer", description: "An external load balancer checks gateway health and directs each request to an available instance." },
  gateway: { label: "API gateway", description: "The API gateway validates the login token and chooses the service responsible for the requested URL." },
  app: { label: "Notes API", description: "The notes microservice validates edits and owns the note data. It asks the permissions service who may change each note." },
  auth: { label: "Permissions", description: "The authorization service checks the user, action and resource together. A valid login alone cannot grant access to another person’s note." },
  cache: { label: "Cache", description: "A fast store such as Redis can hold a recent policy. The service must invalidate stale entries when access changes." },
  pool: { label: "Pool", description: "The notes service keeps a limited set of open database connections. A request borrows one and releases it when finished." },
  db: { label: "Database", description: "The database commits both the note and a record of the change together. A rollback discards both writes." },
  publisher: { label: "Publisher", description: "A background process reads committed changes from the outbox and sends them to a message broker. It can retry if the broker is unavailable." },
  queue: { label: "Queue", description: "The broker buffers messages until a consumer can process them. A message can be delivered again after a failure." },
  worker: { label: "Worker", description: "A separate process takes jobs from the queue. It checks the note version so a repeated event cannot overwrite a newer edit." },
  search: { label: "Search index", description: "The search service maintains a lookup table of words and note IDs. It can briefly lag behind the saved note." },
};

export type Id = keyof typeof components;
export const phases = ["Open the app", "Save an edit", "Update search"] as const;
export type Step = {
  phase: 0 | 1 | 2;
  title: string;
  detail: string;
  explanation: string;
  nodes: Id[];
  path: Id[];
  action?: "type" | "render" | "save";
  reply?: boolean;
  confirmsSave?: boolean;
};

const entrance: Id[] = ["browser", "balancer", "gateway", "app"];
const permissions: Id[] = ["app", "auth", "cache"];
const storage: Id[] = ["app", "pool", "db"];
const background: Id[] = ["db", "publisher", "queue"];
const indexing: Id[] = ["queue", "worker", "search"];

export const steps: Step[] = [
  {
    phase: 0, title: "Enter a URL", action: "type",
    detail: "You open https://app.example.com/notes. The browser reads the address to find the site and the page you want.",
    explanation: "The browser separates the protocol (HTTPS), hostname (app.example.com) and path (/notes). Only the hostname is needed for the address lookup.",
    nodes: ["browser", "dns"], path: ["browser"],
  },
  {
    phase: 0, title: "Find the site with DNS",
    detail: "The browser needs an IP address. A DNS resolver looks up the hostname and returns an address for the site.",
    explanation: "Here the device has no cached address, so it asks a resolver. Once it receives the answer, the browser connects directly to the site’s edge server.",
    nodes: ["browser", "dns"], path: ["browser", "dns", "browser"],
  },
  {
    phase: 0, title: "Establish HTTPS",
    detail: "The browser opens a TCP connection and uses TLS to verify the site and establish encryption.",
    explanation: "This example uses HTTP/2 over TCP. During the TLS handshake the browser checks the certificate and both sides derive keys to protect the conversation.",
    nodes: ["browser", "edge"], path: ["browser", "edge", "browser"],
  },
  {
    phase: 0, title: "Check the request and serve files",
    detail: "The web firewall checks the request. A nearby CDN location returns the page and its static files.",
    explanation: "The edge checks the request against firewall rules. This example shows a cache hit for the app shell and bundles. On a miss, the CDN would fetch them from the origin.",
    nodes: ["browser", "edge", "cdn"], path: ["browser", "edge", "cdn", "edge", "browser"],
  },
  {
    phase: 0, title: "Render the React interface", action: "render",
    detail: "The browser runs the app’s JavaScript. React builds the editor, and the browser draws it on screen.",
    explanation: "React commits changes to the DOM. The browser calculates styles and layout, then paints the page. The visitor already has a valid session and a note ready to edit.",
    nodes: ["browser", "edge", "cdn"], path: ["browser"],
  },
  {
    phase: 1, title: "Click Save", action: "save",
    detail: "You change a note and click Save. The editor marks the change as pending while it prepares a request.",
    explanation: "The click handler reads the note ID and the edited text. The browser can keep responding to input while it waits for the asynchronous request.",
    nodes: entrance, path: ["browser"],
  },
  {
    phase: 1, title: "Send the HTTPS request",
    detail: "The browser sends PUT /notes/7 with the new text and a sign-in token to the API endpoint.",
    explanation: "This app uses a separate API endpoint behind a load balancer. HTTPS protects the request in transit. The message includes a JSON body and an authorization header.",
    nodes: entrance, path: ["browser", "balancer"],
  },
  {
    phase: 1, title: "Balance incoming traffic",
    detail: "The load balancer chooses a healthy API gateway instance and forwards the edit to it.",
    explanation: "Several copies of the same gateway can share traffic. Health checks help the balancer avoid unavailable copies. The scene follows the one selected for this request.",
    nodes: entrance, path: ["balancer", "gateway"],
  },
  {
    phase: 1, title: "Authenticate and route",
    detail: "The API gateway verifies the token, identifies the visitor and routes the request to the notes service.",
    explanation: "The gateway checks the token’s signature, issuer, audience and expiry. It passes the verified identity to the service responsible for the /notes route.",
    nodes: entrance, path: ["gateway", "app"],
  },
  {
    phase: 1, title: "Check editing permission",
    detail: "The notes service validates the text. It asks the permissions service whether this visitor may edit note 7.",
    explanation: "The notes service owns the edit. The permissions service owns access rules. These microservices communicate through a defined API and can be deployed separately.",
    nodes: permissions, path: ["app", "auth"],
  },
  {
    phase: 1, title: "Look up the access policy",
    detail: "The permissions service finds a valid cached policy and returns an allow decision to the notes service.",
    explanation: "A cache hit saves a trip to the policy store. On a miss the service would read the current policy there. A denied edit would stop before the write.",
    nodes: permissions, path: ["auth", "cache", "auth", "app"],
  },
  {
    phase: 1, title: "Borrow a database connection",
    detail: "The notes service checks out an available connection from its pool and starts a transaction.",
    explanation: "Reusing a connection avoids opening a new one for every save. The pool limits concurrent connections. If all are busy, the request may wait or time out.",
    nodes: storage, path: ["app", "pool", "db"],
  },
  {
    phase: 1, title: "Commit the edit",
    detail: "The database saves the new text and a change event together. It confirms the commit to the notes service.",
    explanation: "The event goes into an outbox table in the same transaction as the edit. Both writes succeed together. The service releases the connection back to the pool.",
    nodes: storage, path: ["db", "pool", "app"], reply: true,
  },
  {
    phase: 1, title: "Confirm the save",
    detail: "The service replies with HTTP 204. The browser shows Saved when the success response reaches it.",
    explanation: "The response returns through the gateway and load balancer. HTTP 204 indicates success with an empty body. Updating search can proceed independently after the commit.",
    nodes: entrance, path: ["app", "gateway", "balancer", "browser"], reply: true, confirmsSave: true,
  },
  {
    phase: 2, title: "Publish the change",
    detail: "While you continue editing, a background publisher reads the committed event from the database.",
    explanation: "We now follow the other branch of the commit. The publisher can start as soon as the transaction commits, even before the browser receives its reply.",
    nodes: background, path: ["db", "publisher"],
  },
  {
    phase: 2, title: "Queue the event",
    detail: "The publisher sends the note ID and version to a message queue. The queue holds the job until a worker is ready.",
    explanation: "Once the broker confirms receipt, the publisher can mark the outbox entry as sent. Retries can produce duplicates, so the worker needs to handle repeated events safely.",
    nodes: background, path: ["publisher", "queue"],
  },
  {
    phase: 2, title: "Process the update",
    detail: "A worker takes the event from the queue and prepares the updated text for search.",
    explanation: "The worker checks the version and retrieves the latest text through the notes service. Separating this work keeps a slow search update from delaying the save.",
    nodes: indexing, path: ["queue", "worker"],
  },
  {
    phase: 2, title: "Refresh the search index",
    detail: "The worker updates the search index. Once the index refreshes, the new words can appear in search results.",
    explanation: "The worker acknowledges the job after the index accepts the update. A short delay between saving and finding the edit in search is an example of eventual consistency.",
    nodes: indexing, path: ["worker", "search"],
  },
];
