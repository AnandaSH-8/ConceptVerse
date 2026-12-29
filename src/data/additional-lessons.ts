import { components, introTitle, steps, type Id } from "./application-flow";
import type { LearningLesson } from "./learning-lessons";

type Node = [name: string, role: string, detail: string];
type Beat = [from: number, to: number, caption: string, title: string, body: string];

function story(
  id: string, section: LearningLesson["section"], title: string,
  subtitle: string, visual: LearningLesson["visual"],
  nodes: Node[], beats: Beat[], analogy: string,
  internals: LearningLesson["internals"], example: NonNullable<LearningLesson["example"]>,
  summary: LearningLesson["summary"],
): LearningLesson {
  return {
    id, section, title, subtitle, visual, analogy, internals, example, summary,
    actors: nodes.map(([label, role, detail]) => ({ label, role, detail })),
    steps: beats.map(([, , , title, body]) => ({ title, body })),
    cues: beats.map(([from, to, caption]) => [from, to, caption]),
  };
}

const introIds = Object.keys(components) as Id[];

export const additions: LearningLesson[] = [
  story(
    "intro", "Introduction", introTitle, "Follow a web app from its first page load to a saved edit and a searchable update.", "pipeline",
    introIds.map(id => [components[id].label, "Application component", components[id].description]),
    steps.map(step => [
      introIds.indexOf(step.path[0]), introIds.indexOf(step.path[step.path.length - 1]),
      step.title, step.detail, step.explanation,
    ]),
    "A librarian checks your card, records a loan and hands you a receipt. Each handoff in the scene represents communication between programs.",
    [
      ["Request and response","HTTP defines methods and status codes. A 204 response has no body."],
      ["Failure","A lost response can leave the browser unsure whether a write succeeded. Reloading the note can resolve the uncertainty."],
    ],
    ["Save an existing note in a signed-in editor.","const response = await fetch('/notes/7', {\n  method: 'PUT',\n  headers: { 'Content-Type': 'application/json' },\n  body: JSON.stringify({ text: 'Buy milk' })\n})\nif (response.ok) showSaved()","The UI waits for a successful status. A rejected edit should leave the draft available."],
    [
      ["Separate responsibilities","The browser displays, the API checks, the database stores."],
      ["Follow the return trip","A successful response confirms the server accepted this edit."],
    ],
  ),
  story(
    "network-routing", "Networking", "IP routing", "Internet Protocol (IP) routing is how devices called routers decide where to send each small piece of data, called a packet. Each router checks the destination address and chooses the next stop.", "network",
    [
      ["Laptop","Source","The destination lies outside the local subnet."],
      ["Gateway","First hop","A default route names the router for off-link traffic."],
      ["Router B","Next hop","This router has a directly connected destination network."],
      ["Server","Destination","The host passes the payload up to the transport protocol."],
    ],
    [
      [0,1,"TTL 64","Leave the subnet","The laptop addresses a frame to its gateway while keeping the server as the IP destination."],
      [1,2,"TTL 63","Choose a route","The gateway matches the destination prefix, decrements TTL and sends a new frame toward router B."],
      [2,3,"TTL 62","Deliver locally","Router B forwards onto the server network. The server recognizes its destination address."],
    ],
    "Each sorting office reads the same postal address but picks a new truck for the next leg.",
    [
      ["Longest prefix","More specific matching routes win. A default route matches when no more specific entry applies."],
      ["Hop limit","IPv4 routers decrement time to live. A packet that reaches zero is discarded, limiting loops. This example omits NAT."],
    ],
    ["Read a sample routing table for a packet going to 192.0.2.8.","0.0.0.0/0     via 10.0.0.1\n192.0.2.0/24  via 10.0.0.2","The /24 entry matches more destination bits. The router sends this packet to 10.0.0.2."],
    [
      ["One hop at a time","Each router makes a local decision."],
      ["Different layers","Link addresses can change at every hop."],
    ],
  ),
  story(
    "browser-events", "Browser", "Event propagation", "Event propagation is how a browser passes an action, such as a click, through the parts of a page. When you click a button inside a menu, both the button and the menu can respond.", "layers",
    [
      ["Document","Ancestor","A capture listener here observes clicks early."],
      ["Toolbar","Parent","One delegated listener can handle multiple buttons."],
      ["Save button","Target","The deepest clicked element in this example."],
    ],
    [
      [0,1,"Capture","Descend the path","Capture listeners run on ancestors, starting near the top."],
      [1,2,"Target","Reach Save","The button receives the click. Its target listeners can run."],
      [2,1,"Bubble","Return to the toolbar","The click bubbles to the toolbar. Its handler can inspect the original target."],
      [1,0,"Bubble","Reach the document","Propagation continues outward unless a listener stops it."],
    ],
    "A request passes down a chain of supervisors to one desk. Each supervisor can observe the reply on its way back.",
    [
      ["Event path","This trace omits window and intermediate ancestors. Some event types do not bubble."],
      ["Delegation","event.target identifies the target here. currentTarget identifies the listener’s own element."],
    ],
    ["Log the order for a click on a button inside a toolbar.","document.addEventListener('click', () => console.log(1), true)\nbutton.addEventListener('click', () => console.log(2))\ntoolbar.addEventListener('click', () => console.log(3))","The console prints 1, 2, 3. The document has no bubble listener in this code."],
    [
      ["Capture travels inward","Ancestors can observe a click before its target."],
      ["Bubbling travels outward","One parent can handle clicks from many children."],
    ],
  ),
  story(
    "react-hydration", "React", "Server rendering & hydration", "Server rendering creates a page on the server so your browser can show it quickly. Hydration is when React connects its code to that existing page so buttons and forms respond to you.", "network",
    [
      ["Server","Renderer","Creates initial HTML with the current count."],
      ["Browser","Parser","Displays the markup before all client JavaScript is ready."],
      ["Client code","Hydration","React matches existing nodes to the initial client render."],
      ["Cart button","Interactive UI","The hydrated component can respond to clicks."],
    ],
    [
      [0,1,"HTML","Show an early preview","The server sends a button showing Cart 0. The browser parses and displays it."],
      [1,2,"Load JavaScript","Start the client","The browser loads the component code and its initial data."],
      [2,3,"Match nodes","Hydrate","React expects matching output. It reuses the DOM and connects event handling."],
      [3,3,"Cart 1","Handle a click","The hydrated button updates its count after a click."],
    ],
    "A display model arrives already assembled. Connecting the controls lets visitors operate it.",
    [
      ["Server rendering","React can stream HTML. This model groups progressive loading into one handoff."],
      ["Hydration mismatch","Different initial data, clocks or random values can produce mismatched markup. React may regenerate the affected subtree."],
    ],
    ["Attach React to a container holding matching server HTML.","import { hydrateRoot } from 'react-dom/client'\nhydrateRoot(document.getElementById('root'), <Cart count={0} />)","The server must have rendered the same initial Cart. Frameworks such as Next.js usually manage hydration for you."],
    [
      ["Preview first","HTML can appear before client JavaScript runs."],
      ["Match initial output","Hydration reuses server-rendered DOM where possible."],
    ],
  ),
  story(
    "backend-streams", "Backend", "Streams & backpressure", "A stream moves data in small chunks so a server can copy a large file without loading it all into memory. Backpressure is a signal to slow down when the receiving end can’t keep up.", "pipeline",
    [
      ["File reader","Producer","A readable stream yields chunks of the file."],
      ["Buffer","Waiting bytes","The writable queues chunks it cannot flush immediately."],
      ["Disk","Destination","Completed writes free space for more data."],
    ],
    [
      [0,1,"Chunk 1","Start copying","Read a small piece of the export and write it into the destination stream."],
      [1,1,"Pause","Hit the threshold","A write returns false. That chunk was accepted, but the producer should wait before sending another."],
      [1,2,"Flush","Make progress","The destination works through buffered chunks."],
      [1,0,"Drain","Resume reading","The drain event allows the producer to continue. The return signal represents permission, not bytes moving backward."],
    ],
    "A conveyor pauses when the packing bench fills and restarts once the packer catches up.",
    [
      ["High water mark","The threshold signals pressure. It is not a strict memory cap."],
      ["Pipeline","Node coordinates backpressure, error handling and completion across streams."],
    ],
    ["Copy a report using Node streams.","import { pipeline } from 'node:stream/promises'\nimport { createReadStream, createWriteStream } from 'node:fs'\nawait pipeline(createReadStream('report.csv'), createWriteStream('copy.csv'))","The promise resolves when copying finishes and rejects on failure. The entire export need not fit in memory."],
    [
      ["Respect backpressure","Slow down when the receiver falls behind."],
      ["Use pipeline","Let Node coordinate pause and resume."],
    ],
  ),
  story(
    "db-tables", "Databases", "Tables & keys", "A table organizes information into rows and columns. A key identifies a row or links it to another table, so two orders can point to the same customer without copying their name.", "fork",
    [
      ["Customer 7","Primary key","One row identifies Ada by a unique non-null id."],
      ["Order 41","Foreign key","This row points to customer 7."],
      ["Order 42","Foreign key","Different orders can reference the same customer."],
    ],
    [
      [0,0,"Ada","Identify a customer","Give Ada a unique customer ID of 7."],
      [0,1,"7 → 41","Create an order","Order 41 stores 7 in customer_id. The database checks that customer 7 exists."],
      [0,2,"7 → 42","Reuse the reference","Order 42 belongs to the same customer. The branches show ownership, not copies of Ada."],
    ],
    "A library card number connects one member to many loan slips.",
    [
      ["Primary key","A primary key uniquely identifies a row. It can contain multiple columns."],
      ["Foreign key","A constraint checks references. NOT NULL also requires every order to have a customer."],
    ],
    ["Create the two tables in PostgreSQL.","CREATE TABLE customers (id int PRIMARY KEY, name text);\nCREATE TABLE orders (\n  id int PRIMARY KEY,\n  customer_id int NOT NULL REFERENCES customers(id)\n);","Insert customer 7 first. Orders 41 and 42 can both refer to 7. A missing customer causes the insert to fail."],
    [
      ["Keys identify rows","The two order IDs differ."],
      ["References connect rows","Both foreign keys can hold 7."],
    ],
  ),
  story(
    "db-joins", "Databases", "Joining tables", "A join combines rows from different tables by matching a value they share. A shop can match each order’s customer number to a name and address to build a shipping list.", "merge",
    [
      ["Orders","Left input","Orders 41 and 42 both reference customer 7."],
      ["Customers","Right input","Customer 7 has the name Ada."],
      ["Joined rows","Output","Each matching order produces a row containing the name."],
    ],
    [
      [0,0,"41 and 42","Read the orders","Start with two rows whose customer_id is 7."],
      [1,1,"7 = Ada","Find the customer","Match the value 7 to the customer primary key."],
      [0,2,"Order IDs","Keep both matches","The same customer can match several orders."],
      [1,2,"Ada × 2","Project the name","Return each order ID alongside Ada. The source tables stay unchanged."],
    ],
    "Match receipts to a mailing list by membership number.",
    [
      ["Inner join","Only matching pairs appear. A left join also retains unmatched left rows with nulls for missing right columns."],
      ["Query plan","The arrows describe a logical match. PostgreSQL can choose a hash, merge or nested loop join."],
    ],
    ["Print a name beside each order.","SELECT o.id, c.name\nFROM orders o JOIN customers c\n  ON o.customer_id = c.id\nORDER BY o.id;","For Ada’s two orders the result is (41, Ada) and (42, Ada)."],
    [
      ["Join on a shared value","Use the customer ID."],
      ["Expect repeated names","The output has one row per match."],
    ],
  ),
  story(
    "db-index", "Databases", "B-tree indexes", "A database index helps find records without checking every row. A B-tree index keeps values sorted in branches, so the database can narrow its search for order 42 one branch at a time.", "fork",
    [
      ["Root page","Separator","The boundary key 40 divides the child ranges."],
      ["IDs below 40","Leaf","Smaller entries can be skipped for this lookup."],
      ["IDs 40 and up","Leaf","This page includes key 42 and a row reference."],
    ],
    [
      [0,0,"42 ≥ 40","Compare the key","Read the separator on the root page."],
      [0,2,"Right branch","Skip smaller IDs","Follow the pointer to the page covering 42."],
      [2,2,"42 found","Locate the entry","Use the index entry to find the table row if more columns are needed."],
    ],
    "A directory tab takes you straight to a range of surnames.",
    [
      ["Balanced tree","All leaf pages lie at the same depth. Larger indexes add internal pages between root and leaves."],
      ["Tradeoff","Maintaining sorted keys costs space and write work. A small table may be cheaper to scan."],
    ],
    ["Inspect a PostgreSQL lookup on the orders primary key.","EXPLAIN SELECT customer_id FROM orders WHERE id = 42;","Look for Index Scan or Seq Scan. The primary key already has an index. The tiny example can favor a scan."],
    [
      ["Branch by range","Each comparison narrows the search."],
      ["Check the plan","An index does not force its use."],
    ],
  ),
  story(
    "db-transactions", "Databases", "Transactions & rollback", "A transaction groups database changes so they succeed or fail together. A commit saves the changes. A rollback cancels them so a failed order doesn’t leave stock marked as sold.", "network",
    [
      ["Orders","Before","Order 42 belongs to customer 7."],
      ["Transaction","Pending work","A transaction groups changes into one unit."],
      ["Customer 8","Proposed value","Assume this customer exists. Only the current transaction has made this change."],
      ["Rollback","Decision","Discard uncommitted updates."],
    ],
    [
      [0,1,"BEGIN","Start a correction","Open a transaction to change the order owner."],
      [1,2,"UPDATE","Stage customer 8","Inside the transaction a read of order 42 now returns 8."],
      [2,3,"Wrong account","Cancel the correction","A review detects the wrong customer and requests a rollback."],
      [3,0,"Still 7","Read again","With no other writers, a new query sees customer 7."],
    ],
    "Draft a change to a shared record, then discard the draft before publishing.",
    [
      ["Atomicity","A commit makes the transaction’s changes a unit. A rollback abandons them together."],
      ["Visibility","Other sessions cannot see this uncommitted update in PostgreSQL. Snapshots and locks govern concurrent access."],
    ],
    ["Try a reversible update in a test database.","BEGIN;\nUPDATE orders SET customer_id = 8 WHERE id = 42;\nSELECT customer_id FROM orders WHERE id = 42;\nROLLBACK;\nSELECT customer_id FROM orders WHERE id = 42;","With both customers present and initial owner 7, the reads return 8 then 7."],
    [
      ["Pending is provisional","Your session can see its edit."],
      ["Rollback discards it","Commit would keep the change."],
    ],
  ),
  story(
    "db-replication", "Databases", "Replication & lag", "Replication keeps copies of a database on different servers. The delay before a copy receives a change is called replication lag. It can make a new order briefly disappear from a list read from that copy.", "network",
    [
      ["Checkout","Writer","Creates order 43 on the primary."],
      ["Primary","Write database","Records the transaction in a log."],
      ["Replica","Read database","Replays log records asynchronously."],
      ["History page","Reader","May see slightly older data."],
    ],
    [
      [0,1,"INSERT","Create order 43","The primary commits before the asynchronous replica catches up."],
      [3,2,"Read too soon","Refresh history","A read routed to the replica still finds only orders 41 and 42."],
      [1,2,"Replay","Catch up","The replica receives and applies the change log."],
      [2,3,"43 appears","Refresh again","A new read can now see the committed order."],
    ],
    "A branch office updates its copy of a ledger after receiving the latest entries.",
    [
      ["Replication lag","Shipping and applying the write-ahead log take time. Asynchronous commit does not wait for replay."],
      ["Read your writes","Route confirmation reads to the primary or wait until a replica has replayed the relevant position."],
    ],
    ["Choose a read target after checkout. This is routing pseudocode.","confirmation = primary.find(43)\nhistory = replica.listOrders(7)","Confirmation needs the latest commit. A history view may tolerate a delay."],
    [
      ["Copies can lag","A successful write can precede replica visibility."],
      ["Match reads to needs","Use a current source for confirmation."],
    ],
  ),
  story(
    "aws-regions", "AWS", "Regions & Availability Zones", "An Amazon Web Services (AWS) Region is a geographic area with separate groups of data centers called Availability Zones. Running a shop in two zones can keep it online if one zone fails.", "fork",
    [
      ["Region","Geography","A geographic area containing multiple Availability Zones."],
      ["Zone A","First location","Here one instance runs the storefront."],
      ["Zone B","Second location","A second instance can serve traffic independently."],
    ],
    [
      [0,0,"Choose location","Select a Region","Consider users, data residency and available services."],
      [0,1,"First instance","Pick a zone","Place one web instance in a subnet in Zone A."],
      [0,2,"Second instance","Spread the risk","Deploy another copy in Zone B. A configured load balancer can route to healthy instances."],
    ],
    "Two branches in one city can serve the same customers even if one building loses power.",
    [
      ["Availability Zone","An AZ consists of one or more data centers with independent infrastructure and low-latency links to other zones in the Region."],
      ["Resilience","The branches show placement. Application state, traffic routing and spare capacity must also survive an outage."],
    ],
    ["List zones in a Region with the AWS CLI.","aws ec2 describe-availability-zones --region us-east-1 --query 'AvailabilityZones[].ZoneName'","Choose subnets in distinct available zones when planning two web replicas."],
    [
      ["Region chooses geography","A Region contains multiple zones."],
      ["Distribute dependencies","Two instances alone cannot protect a single-zone database."],
    ],
  ),
  story(
    "aws-vpc", "AWS", "VPCs & subnets", "A Virtual Private Cloud (VPC) is a network you control in Amazon Web Services. A subnet is a smaller range of addresses inside it. Separate subnets help you control which parts of an app the internet can reach.", "fork",
    [
      ["VPC","Regional network","The VPC uses 10.0.0.0/16."],
      ["Public subnet","Entry point","Its route table sends internet traffic to an internet gateway."],
      ["Private subnet","Application","Its route table has no direct internet gateway route."],
    ],
    [
      [0,0,"10.0.0.0/16","Allocate addresses","Choose a private IPv4 range for the VPC."],
      [0,1,"10.0.1.0/24","Place the front end","Choose a zone and add an internet gateway route for this subnet."],
      [0,2,"10.0.2.0/24","Place the app","Keep the application in a separate subnet. Allow only necessary traffic from the front end."],
    ],
    "A building has a public reception area and staff rooms behind controlled doors.",
    [
      ["Routing","Each subnet belongs to one zone. Route tables choose destinations. Security groups control traffic at network interfaces."],
      ["Public reachability","Direct inbound IPv4 access also requires a public address and permissive network controls."],
    ],
    ["Compare these illustrative subnet routes.","Both     10.0.0.0/16 → local\nPublic   0.0.0.0/0   → internet gateway\nPrivate  0.0.0.0/0   → NAT gateway","A public NAT gateway in the public subnet can provide outbound IPv4 access for the private app."],
    [
      ["Divide address space","Subnet ranges cannot overlap."],
      ["Read the routes","The internet gateway route distinguishes a public subnet."],
    ],
  ),
  story(
    "aws-ec2", "AWS", "EC2 instances", "Amazon Elastic Compute Cloud (EC2) lets you rent virtual computers called instances. You can start one from a saved setup called an image and use it to run a website.", "pipeline",
    [
      ["AMI","Template","The Amazon Machine Image describes a bootable system."],
      ["EC2 instance","Compute","An instance type determines CPU and memory capacity."],
      ["EBS volume","Block storage","An attached volume supplies durable blocks to the operating system."],
    ],
    [
      [0,1,"Launch","Choose a machine","Select an image, instance type and subnet."],
      [2,1,"Boot","Start the OS","In this EBS-backed example the VM reads its root volume prepared from an image snapshot."],
      [1,2,"Write","Save application data","The app writes files to an attached data volume. Stopping the VM leaves these blocks intact."],
    ],
    "Set up a workstation from a standard installation and plug in a separate drive.",
    [
      ["Lifecycle","Stopping an EBS-backed instance releases compute capacity. Volumes can still incur charges."],
      ["Termination","DeleteOnTermination controls whether an attached volume is deleted when the instance is terminated."],
    ],
    ["Inspect a sample instance with your own ID.","aws ec2 describe-instances --instance-ids i-0123456789abcdef0 --query 'Reservations[].Instances[].State.Name'","The state reports running or stopped. Check the volume settings separately before termination."],
    [
      ["AMI supplies a template","An instance runs the OS."],
      ["Storage has a lifecycle","Check deletion settings."],
    ],
  ),
  story(
    "aws-s3", "AWS", "S3 objects", "Amazon Simple Storage Service (S3) stores files and information about them as objects. Each object has a name called a key inside a collection called a bucket, so an app can find a report later.", "pipeline",
    [
      ["Uploader","Writer","An authorized application supplies the file bytes."],
      ["S3 bucket","Namespace","A general purpose bucket holds objects under unique keys."],
      ["Reader","Consumer","An authorized reader retrieves bytes by key."],
    ],
    [
      [0,1,"PUT","Name the object","Upload the report using reports/may.csv as its key."],
      [1,1,"Store","Keep bytes and metadata","S3 stores the object with its content type and other metadata."],
      [1,2,"GET","Download the report","The reader asks for the same key and receives the object."],
    ],
    "A coat check stores an item under a ticket number. Present the right ticket and permission to retrieve it.",
    [
      ["Prefixes","Slashes group keys for listing. They need no directory creation in a general purpose bucket."],
      ["Versions","With versioning enabled, a new PUT to a key can retain earlier object versions."],
    ],
    ["Retrieve a report from a bucket you can read.","aws s3 cp s3://example-reports/reports/may.csv ./may.csv","Replace the bucket with yours. The key includes reports/ and the file name."],
    [
      ["Address by bucket and key","The key identifies the object within the bucket."],
      ["Authorize each action","Read and write permissions are distinct."],
    ],
  ),
  story(
    "aws-iam", "AWS", "IAM roles & policies", "Identity and Access Management (IAM) controls access to cloud resources. A role is an identity an app can use temporarily. Policies are rules that can let it read reports while preventing changes.", "pipeline",
    [
      ["Workload","Caller","The application runs using a role session."],
      ["IAM role","Identity","A trust policy controls who may assume the role."],
      ["Policy","Rules","The request action and resource are evaluated against applicable policies."],
      ["S3 object","Resource","The requested key falls under reports/."],
    ],
    [
      [0,1,"Assume role","Obtain credentials","A trusted workload receives temporary credentials for a role session."],
      [1,2,"GetObject","Check the request","The workload signs a read request. AWS evaluates the action and object ARN."],
      [2,3,"Allowed","Read the report","The example policy allows this read and no other policy blocks it."],
    ],
    "A temporary staff pass grants access to the archive room for one shift.",
    [
      ["Evaluation","The blocks show decisions, not network hops. An applicable explicit deny overrides an allow. Without an applicable grant access defaults to denied."],
      ["Least privilege","Scope the action and resource. Boundaries, session policies and organization policies may further restrict access."],
    ],
    ["One statement inside a role permissions policy.","{\"Effect\":\"Allow\",\"Action\":\"s3:GetObject\",\n \"Resource\":\"arn:aws:s3:::example-reports/reports/*\"}","This grant covers objects under reports/. It does not grant listing the bucket or writing new reports."],
    [
      ["Trust and access differ","Assuming a role and reading an object are separate checks."],
      ["Limit scope","Grant the actions the workload needs."],
    ],
  ),
  story(
    "aws-lambda", "AWS", "Lambda triggers", "Lambda is an Amazon Web Services (AWS) tool that runs your code when something happens, without requiring you to manage a server. A trigger is what starts that work. For example, uploading a photo can trigger code that creates a thumbnail.", "pipeline",
    [
      ["Input bucket","Source","Object creation emits an event containing bucket and key."],
      ["Lambda","Function","The handler reads the original photo and resizes it."],
      ["Output bucket","Destination","Separate storage prevents output from retriggering this input notification."],
    ],
    [
      [0,1,"ObjectCreated","Invoke the function","A configured S3 notification sends event metadata to Lambda."],
      [1,0,"GetObject","Fetch the original","The handler requests the identified object using its execution role."],
      [1,2,"PutObject","Write a thumbnail","The handler resizes the image and saves a small copy under a predictable key."],
    ],
    "A photo lab receives an order slip, retrieves the original and files a smaller print separately.",
    [
      ["Permissions","The function resource policy permits invocation from the source. Its execution role needs read and write access to the relevant objects."],
      ["Retries","Duplicate delivery is possible. Design for repeated events and account for object versions."],
    ],
    ["Example notification filter in a deployment template.","Event: s3:ObjectCreated:*\nFilter:\n  S3Key:\n    Rules:\n      - Name: prefix\n        Value: uploads/","Only new objects under uploads/ trigger this configured path. A separate output bucket avoids recursive invocations."],
    [
      ["Events carry references","Fetch the bytes in the handler."],
      ["Plan for retries","Handle duplicates safely."],
    ],
  ),
  story(
    "docker-images", "Docker", "Image layers", "A Docker image is a package of files and settings used to start an app. Its files are built up in layers, so changing your code can leave the layer containing shared tools ready to reuse.", "layers",
    [
      ["App files","Top layer","COPY brings application code into the image."],
      ["Dependencies","Install layer","npm ci uses the package manifests."],
      ["Manifests","Inputs","Copy package.json and package-lock.json before source files."],
      ["Node base","Foundation","The base image already includes a runtime and libraries."],
    ],
    [
      [3,3,"FROM","Start with Node","Use an existing image as the base of the build."],
      [3,2,"COPY","Add manifests","Copy the files that define the dependency versions."],
      [2,1,"RUN","Install dependencies","npm ci creates the dependency files during the build."],
      [1,0,"COPY","Add source code","Place frequently edited files last so source changes can reuse earlier cached steps."],
    ],
    "Stack transparent sheets to see a combined drawing. Replace the top sheet while keeping the lower ones.",
    [
      ["Layers","Filesystem changes form read-only layers in the final image. Instructions like CMD configure metadata."],
      ["Build cache","Inputs and instructions determine whether a previous result can be reused. Keep node_modules out of the build context."],
    ],
    ["A Dockerfile for a Node service with a lockfile.","FROM node:22-alpine\nWORKDIR /app\nCOPY package*.json ./\nRUN npm ci\nCOPY src ./src\nCMD [\"node\", \"src/server.js\"]","Editing src/server.js leaves the dependency step eligible for reuse."],
    [
      ["Build from a base","Each filesystem change adds to the result."],
      ["Order affects caching","Copy stable inputs first."],
    ],
  ),
  story(
    "docker-containers", "Docker", "Running containers", "A container is an isolated environment where an app runs. Docker can start two containers from the same package, called an image, so each copy runs with its own processes and files.", "fork",
    [
      ["Image","Shared template","The filesystem layers can be reused across containers."],
      ["Container A","First process","This process writes to its own writable layer."],
      ["Container B","Second process","This process starts with the same image but a different writable layer."],
    ],
    [
      [0,0,"Read only","Select an image","Use a single built version of the application."],
      [0,1,"Start A","Create the first container","Docker starts a process with a writable layer above the image."],
      [0,2,"Start B","Create another container","B uses the same image layers. It cannot see files written only into A’s private layer."],
      [1,1,"Write file","Change A","A writes a temporary file. The image and B remain unchanged."],
    ],
    "Two students mark up their own transparent sheets on top of the same textbook page.",
    [
      ["Isolation","Linux namespaces separate views of resources. Control groups can enforce resource limits. Containers share the host kernel on Linux."],
      ["Lifetime","Stopping preserves the writable layer. Removing the container discards it."],
    ],
    ["Compare two containers using the same image.","docker run --rm alpine sh -c 'echo A > /tmp/note; cat /tmp/note'\ndocker run --rm alpine ls /tmp","The second container has no note from the first. A shared mount would change the result."],
    [
      ["Image is reusable","A container adds process state."],
      ["Writes are private by default","Use explicit storage to share files."],
    ],
  ),
  story(
    "docker-ports", "Docker", "Port publishing", "A port is a numbered place where a program listens for connections. Publishing a port connects a port on your computer to one inside a Docker container so your browser can reach the app.", "pipeline",
    [
      ["Browser","Caller","Connects to the host loopback interface."],
      ["Host 8080","Published port","Docker maps incoming TCP connections to the container."],
      ["App 3000","Listener","The process listens on port 3000 on the container network."],
    ],
    [
      [0,1,"localhost:8080","Connect to the host","The browser requests the published port."],
      [1,2,"Forward","Map to the container","Docker forwards the connection to port 3000."],
      [2,1,"HTTP 200","Reply","The service responds through the mapping."],
      [1,0,"HTML","Display","The browser receives the response."],
    ],
    "A receptionist redirects calls from a public extension to an internal desk.",
    [
      ["Binding","The container application should listen on an accessible interface such as 0.0.0.0 inside the container."],
      ["Publishing","EXPOSE describes an intended port. The run command publishes the mapping."],
    ],
    ["Start a local API image that listens on 3000.","docker run --rm -p 127.0.0.1:8080:3000 my-api","Open http://127.0.0.1:8080 on the host. The loopback binding limits this example to local access."],
    [
      ["Read left to right","Host port comes before container port."],
      ["Check the listener","Forwarding needs a running service."],
    ],
  ),
  story(
    "docker-volumes", "Docker", "Persistent volumes", "A Docker volume stores files separately from a container’s own files. When you replace the container, the new one can use the same volume to recover saved notes.", "merge",
    [
      ["Container A","Writer","Mounts the named volume at /data."],
      ["Container B","Reader","Mounts the same volume after A is removed."],
      ["Volume","Persistent storage","Docker manages the files independently of either container."],
    ],
    [
      [0,2,"Write","Save a note","A writes to /data/note inside the mount."],
      [2,2,"Retain","Remove container A","A’s private layer disappears. The named volume remains."],
      [2,1,"Read","Mount in B","The replacement reads the original note from the same volume."],
    ],
    "Two workstations can use the same external drive at different times.",
    [
      ["Mount point","The mounted files appear at the chosen container path. A mount hides existing image contents at that location while mounted."],
      ["Scope","A local volume belongs to its Docker host. It still needs backups."],
    ],
    ["Use a fresh demo volume for two short-lived containers.","docker run --rm -v cv-notes:/data alpine sh -c 'echo hello > /data/note'\ndocker run --rm -v cv-notes:/data alpine cat /data/note","B prints hello after A has exited. The named volume remains for reuse."],
    [
      ["Separate lifetimes","A volume can outlive a container."],
      ["Mount the right path","Only writes under that path land in the volume."],
    ],
  ),
  story(
    "docker-compose", "Docker", "Compose networking", "Docker Compose starts the different parts of an app together. On a shared Compose network, one part can find another by its service name, so it doesn’t need to know a changing network address.", "network",
    [
      ["API","Client service","Looks up the name cache."],
      ["DNS","Service discovery","The embedded DNS service resolves names on the network."],
      ["Redis","Cache service","Listens on container port 6379."],
      ["Reply","Application result","The API can return cached data to its caller."],
    ],
    [
      [0,1,"cache?","Resolve a name","The API and cache join the same project network."],
      [1,0,"Address","Find the container","The network returns the current address for cache."],
      [0,2,"GET","Connect directly","The API connects using the service name and internal port."],
      [2,3,"Result","Use the value","The cache returns a value to the application."],
    ],
    "An internal directory lets staff contact a department even after it moves offices.",
    [
      ["Discovery","Recreated containers can receive different IPs. Resolve service names again when reconnecting."],
      ["Readiness","Startup order alone does not guarantee readiness. Handle connection failures and use health checks where appropriate."],
    ],
    ["A Compose file with a private cache service.","services:\n  api:\n    image: my-api\n    environment:\n      REDIS_URL: redis://cache:6379\n  cache:\n    image: redis:7-alpine","The API uses cache as the hostname. No host port is required for this internal connection."],
    [
      ["Use service names","Avoid hard-coded container addresses."],
      ["Use internal ports","Publish only where external access is needed."],
    ],
  ),
  story(
    "k8s-pods", "Kubernetes", "Pods & nodes", "A node is a machine that runs applications in Kubernetes. A Pod is a group of one or more containers that run together on a node and share a network address, such as a web server and its helper.", "tree",
    [
      ["Scheduler","Placement","Chooses an eligible node for an unassigned Pod."],
      ["Node A","Worker","Its kubelet asks the runtime to start the Pod’s containers."],
      ["Web","App container","Listens on port 8080 in this Pod."],
      ["Helper","Sidecar","Can reach the application over localhost."],
    ],
    [
      [0,1,"Bind Pod","Choose a node","The scheduler considers resource requests and constraints, then records a binding."],
      [1,2,"Start app","Create the Pod environment","The kubelet works with the container runtime to start the web container."],
      [1,3,"Start helper","Share the network","The helper runs in the same Pod. The two containers share an IP address and port space."],
    ],
    "Two coworkers share one office address and use different phone extensions.",
    [
      ["Pod boundary","The two leaves belong to one Pod. A node can run many Pods. Shared storage requires a mounted volume."],
      ["Lifecycle","A failed container can restart inside a Pod. A replacement Pod has a new identity."],
    ],
    ["A fragment of a Pod spec with two containers.","containers:\n  - name: web\n    image: example/web:v1\n  - name: helper\n    image: example/helper:v1","The helper can call http://localhost:8080 if web listens there. They cannot both bind the same address and port."],
    [
      ["Schedule the Pod","Its containers stay together."],
      ["Share the network","Choose distinct listening ports."],
    ],
  ),
  story(
    "k8s-deployments", "Kubernetes", "Deployments & replicas", "A Kubernetes Deployment describes which version of an app to run and how many copies, called replicas, to keep. If one copy fails, Kubernetes works to replace it.", "tree",
    [
      ["Deployment","Desired state","Specifies a Pod template and a target replica count."],
      ["ReplicaSet","Controller","Compares the number of matching Pods with its target."],
      ["Pod A","First replica","Keeps serving while the second copy is replaced."],
      ["Pod B","Second slot","The replacement has a new identity even though it fills the same role."],
    ],
    [
      [0,1,"Desired 2","Set a target","The Deployment manages a ReplicaSet for the current template."],
      [1,2,"Create A","Create one copy","The ReplicaSet requests a Pod from the template."],
      [1,3,"Create B","Reach two copies","A second matching Pod brings the count to two."],
      [3,3,"B removed","Lose a copy","Pod B is deleted. Only one matching Pod remains."],
      [1,3,"New Pod C","Reconcile","The controller requests a replacement, which still has to start and become ready."],
    ],
    "A shift manager fills a vacant shift to keep two people on duty.",
    [
      ["Control loop","Controllers watch API state and act on differences. The arrows represent API changes."],
      ["Readiness","The number of existing replicas can differ from the number ready to receive requests."],
    ],
    ["Scale an existing Deployment and watch its Pods.","kubectl scale deployment/web --replicas=2\nkubectl get pods -l app=web --watch","Assuming the template has app=web, two Pods should eventually appear if the cluster has capacity."],
    [
      ["Declare a target","Controllers reconcile toward it."],
      ["Replacement has a new identity","Use a Service to reach changing Pods."],
    ],
  ),
  story(
    "k8s-services", "Kubernetes", "Services & discovery", "A Kubernetes Service gives a group of running app copies a stable name and address. Service discovery lets other apps find that name even when Kubernetes replaces individual copies and their addresses change.", "tree",
    [
      ["API Pod","Caller","Uses web in the same namespace."],
      ["Service","Virtual endpoint","Matches Pods by labels and maps port 80 to 8080."],
      ["Pod A","Ready endpoint","Accepts one TCP connection."],
      ["Pod B","Ready endpoint","Can receive another connection."],
    ],
    [
      [0,1,"web:80","Resolve the Service","Cluster DNS returns the ClusterIP for this normal Service."],
      [1,2,"Connection 1","Pick a backend","Cluster networking forwards the connection to ready Pod A on port 8080."],
      [1,3,"Connection 2","Reach another copy","A fresh connection can reach Pod B. The caller still uses the name web."],
    ],
    "A main telephone number connects callers to available agents.",
    [
      ["EndpointSlices","Controllers maintain endpoint information from matching Pods. Readiness normally determines which endpoints receive traffic."],
      ["Forwarding","The Service is a logical endpoint. The data plane implements routing. Persistent connections can stay on one Pod."],
    ],
    ["Service spec fragment for Pods labeled app=web.","selector:\n  app: web\nports:\n  - port: 80\n    targetPort: 8080","A same-namespace caller can use http://web. Both matching Pods must listen on 8080."],
    [
      ["Stable name","Pod addresses can change."],
      ["Match labels and ports","Check readiness if no backend receives traffic."],
    ],
  ),
  story(
    "k8s-rollouts", "Kubernetes", "Rolling updates", "A rolling update replaces an old version of an app a few copies at a time. Kubernetes can wait until new copies are ready before removing old ones, helping the app stay available during the change.", "compare",
    [
      ["Old A","Version 1","One of two original Pods."],
      ["Old B","Version 1","Serves until the next replacement is available."],
      ["New A","Version 2","Starts with the updated template."],
      ["New B","Version 2","Completes the rollout."],
    ],
    [
      [0,2,"Surge +1","Start version 2","With two old replicas running, create one extra Pod using the new image."],
      [2,0,"Ready","Retire old A","Wait for the new Pod to become available before reducing the old ReplicaSet."],
      [1,3,"Next copy","Replace the second replica","Add the second new Pod and wait for availability."],
      [3,1,"Complete","Retire old B","Scale the old set to zero. Two replicas now serve version 2."],
    ],
    "Open a replacement checkout lane and verify it works before closing an old one.",
    [
      ["RollingUpdate","maxSurge permits extra replicas. maxUnavailable bounds how far available capacity may fall during the rollout."],
      ["ReplicaSets","The Deployment scales two sets. Pairing old and new Pods is illustrative. No running Pod transforms into another."],
    ],
    ["Deployment strategy for two replicas.","strategy:\n  type: RollingUpdate\n  rollingUpdate:\n    maxSurge: 1\n    maxUnavailable: 0","If the first replacement never becomes ready, progress stalls. Check probes, image access and spare cluster capacity."],
    [
      ["Add before removing","Reserve capacity for the surge."],
      ["Measure readiness","A started process may still be warming up."],
    ],
  ),
  story(
    "design-lb", "System Design", "Load balancing", "Load balancing spreads incoming requests across several servers. When many people visit a shop at once, a load balancer can share the traffic and steer requests away from unhealthy servers.", "tree",
    [
      ["Clients","Demand","Independent clients request the same site."],
      ["Balancer","Routing","Accepts traffic and selects a healthy upstream."],
      ["Server A","First target","Initially serves traffic and then fails its health check."],
      ["Server B","Healthy target","Can absorb traffic if sufficient capacity is available."],
    ],
    [
      [0,1,"GET /","Enter the pool","A client connects to the public address of the load balancer."],
      [1,2,"Request 1","Choose A","Both targets are healthy. This request goes to A."],
      [1,3,"Request 2","Choose B","Round robin sends the next request to B."],
      [2,2,"Health check fails","Remove A from rotation","Repeated failures mark A unhealthy."],
      [1,3,"Request 3","Route around failure","Subsequent requests can still reach B."],
    ],
    "A host seats diners at open tables and skips tables under repair.",
    [
      ["Algorithms","Round robin alternates among eligible targets. Least connections can help with unequal request durations."],
      ["Failure handling","Health checks take time. In-flight requests may fail. Session data stored only on one server can be lost."],
    ],
    ["Illustrative routing configuration.","targets = [web-a, web-b]\npolicy = round_robin\nhealth_path = /ready\nfailure_threshold = 3","Three consecutive failed probes remove a target in this model. The remaining capacity must handle the demand."],
    [
      ["Distribute work","Select among eligible targets."],
      ["Prepare for failure","Budget capacity and check health."],
    ],
  ),
  story(
    "design-cdn", "System Design", "Edge caching & CDNs", "A content delivery network (CDN) is a group of servers in different locations. Edge caching means saving copies of files near visitors, so a popular image can load without a trip back to the original server.", "pipeline",
    [
      ["Visitors","Clients","Two browsers request the same versioned URL."],
      ["Edge cache","Shared copy","Checks its cache key and freshness policy."],
      ["Origin server","Publisher","Stores the original public image."],
    ],
    [
      [0,1,"First visit","Check the edge","The first visitor requests hero.v3.png. The edge finds no copy."],
      [1,2,"Miss","Fetch the original","The edge forwards a request to the origin."],
      [2,1,"Cacheable response","Store a copy","The edge receives the bytes and their freshness policy."],
      [1,0,"Second visit · hit","Serve locally","After serving the first visitor, the edge can answer a matching second request from its fresh copy."],
    ],
    "A neighborhood library keeps a local copy after ordering a popular book from a central archive.",
    [
      ["Cache key","URL and selected request attributes distinguish variants. Shared caches require careful separation of user-specific content."],
      ["Expiry","Shared freshness can be controlled with s-maxage. Versioned URLs let a publisher deploy new assets independently."],
    ],
    ["Response headers for a public static image.","Cache-Control: public, max-age=300, s-maxage=3600","An honoring shared cache can treat it as fresh for an hour. The browser freshness lifetime is five minutes."],
    [
      ["Move repeated reads closer","A hit skips the origin."],
      ["Plan changes","Fresh copies can outlive a deployment."],
    ],
  ),
  story(
    "design-sharding", "System Design", "Sharding", "Sharding divides a large collection of data across separate databases called shards. A shop might use customer numbers to decide where to store orders, spreading storage and work across machines.", "fork",
    [
      ["Router","Partition rule","Computes a destination from the customer ID."],
      ["Database 0","Even IDs","Contains orders for customer 8."],
      ["Database 1","Odd IDs","Contains orders for customer 7."],
    ],
    [
      [0,0,"customer_id","Pick the key","Orders from one customer should stay together."],
      [0,2,"7 mod 2 = 1","Route Ada","Send customer 7’s orders to shard 1."],
      [0,1,"8 mod 2 = 0","Route Ben","Send customer 8’s orders to shard 0."],
      [0,2,"Read 7","Repeat the rule","A lookup by customer ID can target one database."],
    ],
    "Sort mail into bins by the last digit of the postal code.",
    [
      ["Partitioning","Shards own different rows. A replica copies rows for redundancy. Each shard can have its own replicas."],
      ["Rebalancing","Changing the modulus changes many assignments. Production systems often use movable logical partitions."],
    ],
    ["A teaching router for positive integer IDs.","const shard = databases[customerId % 2]\nreturn shard.ordersFor(customerId)","A query across all customers must combine results from multiple shards. One unusually busy customer can still overload its shard."],
    [
      ["Choose a useful key","Keep common queries local."],
      ["Plan growth","Redistributing data requires coordination."],
    ],
  ),
  story(
    "design-failure", "System Design", "Circuit breakers", "A circuit breaker temporarily stops calls to a service that keeps failing. A shop can keep checkout running without recommendations, then try a few calls later to see whether the service has recovered.", "loop",
    [
      ["Closed","Normal","Calls pass through while their outcomes are measured."],
      ["Open","Fail fast","Calls skip the dependency and use a fallback."],
      ["Half-open","Probe","A limited test call checks for recovery."],
    ],
    [
      [0,0,"Timeouts","Observe failures","Several calls time out. Checkout can still display the cart."],
      [0,1,"Threshold reached","Open the circuit","The caller temporarily stops contacting recommendations and shows a fallback."],
      [1,2,"Cooldown elapsed","Try a probe","After a delay, allow a limited trial request."],
      [2,0,"Healthy probe","Restore calls","A successful trial closes the circuit. A failed probe would open it again."],
    ],
    "A tripped electrical breaker interrupts the flow until it is safe to try again.",
    [
      ["State machine","The arrows are policy transitions within a caller. The dependency can be unhealthy even when this caller has no recent observations."],
      ["Timeouts","Bound each attempt. A breaker limits repeated calls and complements timeouts and concurrency limits."],
    ],
    ["Example policy in pseudocode.","openAfter = 5 consecutive failures\ncooldown = 30 seconds\nhalfOpenProbes = 1\nfallback = []","Checkout omits suggestions during the cooldown. Choose a fallback that preserves the correctness of the primary operation."],
    [
      ["Fail quickly","Skip a failing optional dependency."],
      ["Test recovery","Limit trial calls before restoring traffic."],
    ],
  ),
];
