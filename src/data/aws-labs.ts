import type { Scenario } from "./architecture-lab";
export const awsScenarios: Scenario[] = [
  {
    id: "aws-regions",
    section: "AWS",
    group: "Cloud foundations",
    title: "Regions & Availability Zones",
    challenge:
      "Move both servers into one zone, then split them. Disable a zone in each setup and compare surviving capacity.",
    definition:
      "An AWS Region is a geographic area. Each Availability Zone in it has separate power and networking so a local outage can leave other zones running.",
    analogy: "Two kitchens on different power grids can keep serving lunch when one loses power.",
    mechanism:
      "An Availability Zone can contain multiple data centers. Placing servers across zones only helps if healthy servers can receive traffic and reach their dependencies.",
    example: "Region = one region\ninstances = 2\nplacement = [zone-a, zone-b]",
    devices: [
      ["gate", "Traffic", "Healthy targets receive new requests."],
      ["fleet", "Zone A", "Servers here share a local fault boundary."],
      ["fleet", "Zone B", "This zone has independent power."],
    ],
    settings: {
      split: ["Placement", "Together", "Split servers"],
      down: ["Zone A", "Online", "Disable zone"],
    },
    steps: [
      ["Place two servers", { split: 0, down: 0 }],
      ["Lose Zone A", { split: 0, down: 1 }],
      ["Spread the servers", { split: 1, down: 0 }],
      ["Repeat the outage", { split: 1, down: 1 }],
    ],
    observe: ({ split, down }) => {
      const a = down ? 0 : 2 - split,
        total = a + split;
      return [
        down
          ? split
            ? "One server in Zone B still receives requests. Half the original capacity survives."
            : "Both servers used Zone A. With its power off, no healthy target remains."
          : split
            ? "Each zone now runs one server. Requests can use either healthy target."
            : "Both servers run in Zone A. An idle zone provides no extra capacity.",
        split ? (down ? [0, 2] : [1, 0, 2]) : [0, 1],
        [total + " of 2 live", total, total ? "normal" : "down"],
        [down ? "Offline" : a + " live", a, down ? "down" : "normal"],
        [split ? "1 live" : "Empty", split],
      ];
    },
  },
  {
    id: "aws-vpc",
    section: "AWS",
    group: "Cloud foundations",
    title: "VPCs & subnets",
    challenge:
      "Place a server in a different subnet and see which local addresses it can reach under the shown rules.",
    definition:
      "A Virtual Private Cloud (VPC) is a private network in AWS. Subnets divide its addresses into smaller ranges.",
    analogy:
      "A building has several floors. An address tells you where to go, and a badge controls which doors open.",
    mechanism:
      "The local VPC route covers both subnets. This database security group accepts connections only from the application range unless the second range is allowed too.",
    example: "VPC 10.0.0.0/16\nallow TCP 5432 from 10.0.1.0/24",
    devices: [
      ["broker", "Storefront", "Its source address comes from its subnet."],
      ["gate", "DB rules", "Inbound rules check the source range."],
      ["store", "Database", "It listens on a private address in subnet 3."],
    ],
    settings: {
      move: ["Server", "Subnet 1", "Subnet 2"],
      allow: ["Allow rule", "Subnet 1 only", "Both ranges"],
    },
    steps: [
      ["Connect locally", { move: 0, allow: 0 }],
      ["Move the server", { move: 1, allow: 0 }],
      ["Extend access", { move: 1, allow: 1 }],
    ],
    observe: ({ move, allow }) => {
      const ok = !move || allow;
      return [
        ok
          ? "The local route reaches 10.0.3.5. The source address matches an allowed range, so the database replies."
          : "A local route exists, but the new source address falls outside the database rule.",
        ok ? [0, 1, 2, 0] : [0, 1],
        "10.0." + (move + 1) + ".8",
        [ok ? "Allowed" : "Blocked", 0, ok ? "normal" : "down"],
        ok ? "Connected" : "Idle",
      ];
    },
  },
  {
    id: "aws-ec2",
    section: "AWS",
    group: "Cloud foundations",
    title: "EC2 instances & machine images",
    challenge:
      "Replace the server from the original image. Compare the original files with changes made after launch.",
    definition:
      "EC2 provides virtual computers. An Amazon Machine Image (AMI) supplies the starting disk contents and launch settings.",
    analogy: "A new notebook printed from a template does not contain notes added to an earlier copy.",
    mechanism:
      "An EBS-backed image references disk snapshots. Replacement launches a different instance with a new root volume. This example deletes the old root volume on termination.",
    example: "image = web-v1\nroot.deleteOnTermination = true",
    devices: [
      ["bucket", "AMI", "The source image supplies the boot snapshot."],
      ["store", "Root disk", "Only this disk receives the local edit."],
      ["broker", "EC2", "An instance boots from the attached root volume."],
    ],
    settings: {
      edit: ["File", "Original", "Edit locally"],
      save: ["Image", "Base AMI", "Capture edits"],
      replace: ["Instance", "First", "Replace"],
    },
    steps: [
      ["Launch from image", { edit: 0, save: 0, replace: 0 }],
      ["Edit the root disk", { edit: 1, save: 0, replace: 0 }],
      ["Replace from base", { edit: 1, save: 0, replace: 1 }],
      ["Use a new image", { edit: 1, save: 1, replace: 1 }],
    ],
    observe: ({ edit, save, replace }) => {
      const changed = edit && (!replace || save);
      return [
        replace
          ? changed
            ? "A new AMI captured the edit before replacement. The new server boots with version 2."
            : "The fresh disk contains version 1 from the image. Local edits outside the image are lost."
          : edit
            ? "Editing a file changes the attached disk. Capturing a separate image can preserve the edit."
            : "The image creates a root disk and the first instance boots version 1.",
        replace || !edit ? [0, 1, 2] : save ? [2, 1, 0] : [2, 1],
        edit && save ? "New v2" : "Base v1",
        ["File v" + (changed ? 2 : 1), changed ? 2 : 1],
        replace ? "New VM" : "First VM",
      ];
    },
  },
  {
    id: "aws-s3",
    section: "AWS",
    group: "Cloud foundations",
    title: "S3 objects & versioning",
    challenge:
      "Delete the current object, inspect the delete marker and remove it to reveal the previous version.",
    definition:
      "Amazon S3 stores objects under names called keys. With versioning enabled, several versions can share a key.",
    analogy:
      "A note on the front of a folder can hide every photo behind it without destroying the prints.",
    mechanism:
      "Deleting without a version ID adds a delete marker. Removing that specific marker exposes the newest remaining version. Deleting a data version instead is permanent.",
    example: "PUT photo.jpg → v1, v2\nDELETE photo.jpg → marker M\nDELETE photo.jpg?versionId=M",
    devices: [
      ["client", "Gallery", "An ordinary read asks for the current version."],
      ["bucket", "S3 bucket", "Older versions remain stored under the same key."],
      ["document", "Latest", "A marker hides the current object from ordinary reads."],
    ],
    settings: {
      version: ["Uploads", "One photo", "Upload v2"],
      marker: ["Key", "Visible", "Delete object", "Remove marker"],
    },
    steps: [
      ["Upload a photo", { version: 0, marker: 0 }],
      ["Replace the photo", { version: 1, marker: 0 }],
      ["Delete by key", { version: 1, marker: 1 }],
      ["Remove the marker", { version: 1, marker: 2 }],
    ],
    observe: ({ version, marker }) => {
      const v = "v" + (version + 1);
      return [
        marker === 1
          ? "A delete marker is now current. The gallery gets 404, but the stored photo versions remain."
          : marker
            ? "Deleting the marker by its ID reveals " + v + " again without another upload."
            : v + " is the newest upload. The gallery requests the key without a version ID.",
        [0, 1, 2, 0],
        marker === 1 ? "404" : v,
        [version + 1 + " stored", version + 1],
        [marker === 1 ? "Marker" : v, 1, marker === 1 ? "down" : "normal"],
      ];
    },
  },
  {
    id: "aws-iam",
    section: "AWS",
    group: "Cloud foundations",
    title: "IAM roles & policies",
    challenge:
      "Change the requested action, then add an explicit deny. Inspect which policy decides the outcome.",
    definition:
      "IAM controls who can do what in AWS. A workload can assume a role to get temporary credentials.",
    analogy: "A visitor badge grants entry to certain rooms. A closure overrides even a valid badge.",
    mechanism:
      "The role trust policy allows this app to assume it. In this same-account example the identity policy allows GetObject only. An applicable explicit deny overrides an allow.",
    example: "Allow s3:GetObject on reports/*\nDeny s3:* on reports/private/*",
    devices: [
      ["broker", "Workload", "This app assumes the report role."],
      ["document", "Role session", "Temporary credentials identify the session."],
      ["gate", "IAM check", "The requested action and resource determine access."],
      ["bucket", "Reports", "The target object is private."],
    ],
    settings: { write: ["Request", "Read", "Write"], deny: ["Policy", "Read grant", "Add explicit deny"] },
    steps: [
      ["Read a report", { write: 0, deny: 0 }],
      ["Try to overwrite", { write: 1, deny: 0 }],
      ["Override the grant", { write: 0, deny: 1 }],
    ],
    observe: ({ write, deny }) => {
      const ok = !write && !deny;
      return [
        deny
          ? "The explicit deny covers this object and wins even if another statement allows the action."
          : write
            ? "No statement grants PutObject. The request fails by implicit deny."
            : "The trusted app assumes a role. Its temporary credentials allow GetObject on this report.",
        ok ? [0, 1, 2, 3] : [0, 1, 2],
        write ? "PutObject" : "GetObject",
        ["Temporary", 1],
        [ok ? "Allow" : deny ? "Deny" : "No grant", 0, ok ? "normal" : "down"],
        ok ? "Read" : "Unchanged",
      ];
    },
  },
  {
    id: "aws-lambda",
    section: "AWS",
    group: "Cloud foundations",
    title: "Lambda triggers",
    challenge:
      "Change the trigger prefix and replay a delivery. Compare invocation count with unique thumbnails.",
    definition:
      "AWS Lambda runs a function when an event arrives. A matching photo upload can trigger thumbnail generation.",
    analogy: "A print shop may receive two copies of the same order. Both use the same pickup number.",
    mechanism:
      "S3 notification filters match key prefixes. Delivery can repeat. Here every invocation writes to the same output key for an input version in a different prefix.",
    example: "input = originals/cat.jpg\noutput = thumbs/cat-v1.jpg",
    devices: [
      ["bucket", "Uploads", "The incoming key begins with originals/."],
      ["gate", "Filter", "The prefix matches before delivery."],
      ["fleet", "Lambda", "Each delivery can invoke the handler."],
      ["bucket", "Thumbnails", "The output key is stable across repeats."],
    ],
    settings: { miss: ["Prefix", "originals/", "videos/"], repeat: ["Delivery", "Once", "Replay"] },
    steps: [
      ["Match the upload", { miss: 0, repeat: 0 }],
      ["Deliver twice", { miss: 0, repeat: 1 }],
      ["Change the prefix", { miss: 1, repeat: 1 }],
    ],
    observe: ({ miss, repeat }) => {
      const n = miss ? 0 : repeat + 1;
      return [
        miss
          ? "The uploaded key misses the prefix filter. No function runs."
          : repeat
            ? "Both invocations write the same output key. The gallery still sees one thumbnail."
            : "The matching upload invokes Lambda. Writing under thumbs/ avoids firing this rule again.",
        miss ? [0, 1] : [0, 1, 2, 3],
        "cat.jpg",
        [miss ? "No match" : "Match", 0, miss ? "down" : "normal"],
        [n + " calls", n],
        [miss ? "Empty" : "1 key", +!miss],
      ];
    },
  },
  {
    id: "aws-routes",
    section: "AWS",
    group: "Networking and access",
    title: "Route tables & internet gateways",
    challenge: "Remove the internet route or public address. See where the trip fails, then restore both.",
    definition:
      "A route table directs packets by destination. An internet gateway connects a VPC to the public internet.",
    analogy: "A local street sign takes priority over a general sign for everything outside town.",
    mechanism:
      "The most specific matching prefix wins. For direct IPv4 internet access this instance needs a public address, a route to the attached gateway and permissive filters.",
    example: "10.0.0.0/16 → local\n0.0.0.0/0 → igw",
    devices: [
      ["broker", "Server", "Starts the outbound request."],
      ["gate", "Route table", "Chooses a target by destination prefix."],
      ["gate", "Gateway", "Maps a public IPv4 address for this instance."],
      ["client", "Website", "Returns traffic through the gateway."],
    ],
    settings: {
      missing: ["Default route", "Attached", "Remove route"],
      privateIP: ["Address", "Public IPv4", "Private only"],
    },
    steps: [
      ["Find the default", { missing: 0, privateIP: 0 }],
      ["Remove the route", { missing: 1, privateIP: 0 }],
      ["Try a private address", { missing: 0, privateIP: 1 }],
      ["Restore access", { missing: 0, privateIP: 0 }],
    ],
    observe: ({ missing, privateIP }) => {
      const ok = !missing && !privateIP;
      return [
        missing
          ? "The local prefix cannot match the public site. Without a default route the packet stops here."
          : privateIP
            ? "The gateway has no public IPv4 mapping for this instance."
            : "The public destination matches the default route. The gateway maps the instance address and a reply can return.",
        missing ? [0, 1] : privateIP ? [0, 1, 2] : [0, 1, 2, 3],
        privateIP ? "Private" : "Public IP",
        [missing ? "No route" : "0.0.0.0/0", 0, missing ? "down" : "normal"],
        [privateIP ? "No mapping" : "Attached", 0, privateIP ? "down" : "normal"],
        ok ? "Reply" : "Idle",
      ];
    },
  },
  {
    id: "aws-nat",
    section: "AWS",
    group: "Networking and access",
    title: "NAT gateways",
    challenge:
      "Remove the private subnet’s default route to the gateway. Restore it and compare a reply with an unsolicited inbound connection.",
    definition:
      "A public NAT gateway lets private servers start internet connections through a shared public address.",
    analogy: "A hotel switchboard can return a call to the room that placed it.",
    mechanism:
      "The private subnet routes outbound traffic to the NAT gateway. Its public subnet routes to an internet gateway. Return packets must match an existing translation.",
    example: "private default → NAT\npublic default → internet gateway",
    devices: [
      ["broker", "Private VM", "Downloads an update without its own public IP."],
      ["gate", "Route", "Directs internet traffic to NAT."],
      ["gate", "Public NAT", "Tracks outgoing connections."],
      ["client", "Internet", "Hosts the update server."],
    ],
    settings: {
      off: ["Private route", "Via NAT", "Remove"],
      inbound: ["Traffic", "Download", "Unsolicited"],
    },
    steps: [
      ["Start a download", { off: 0, inbound: 0 }],
      ["Break the route", { off: 1, inbound: 0 }],
      ["Try inbound traffic", { off: 0, inbound: 1 }],
      ["Receive a reply", { off: 0, inbound: 0 }],
    ],
    observe: ({ off, inbound }) => {
      return [
        inbound
          ? "The incoming connection has no existing mapping. NAT cannot forward it to a private server."
          : off
            ? "The private subnet no longer sends the packet to NAT."
            : "NAT translates the outbound flow. Its mapping sends the reply back to the same private server.",
        inbound ? [3, 2] : off ? [0, 1] : [0, 1, 2, 3, 2, 0],
        off || inbound ? "Waiting" : "Updated",
        [off ? "No route" : "Default", 0, off ? "down" : "normal"],
        [inbound ? "Dropped" : off ? "Idle" : "1 mapping", 0, inbound ? "down" : "normal"],
        inbound ? "New flow" : "Update",
      ];
    },
  },
  {
    id: "aws-firewalls",
    section: "AWS",
    group: "Networking and access",
    title: "Security groups & network access control lists",
    challenge:
      "Block the return path at the subnet. Restore it and inspect how the security group tracks the connection.",
    definition:
      "A security group filters traffic for a resource. A network access control list (ACL) filters packets at a subnet boundary.",
    analogy: "A venue remembers your entry wristband, but the car park checks every trip separately.",
    mechanism:
      "Security groups track allowed connections. ACLs check each direction independently, including the return packet destined for the client’s temporary port.",
    example: "Inbound TCP 443 → allow\nOutbound TCP 51000 → allow",
    devices: [
      ["client", "Client", "Uses source port 51000."],
      ["gate", "Subnet ACL", "Checks inbound and outbound packets separately."],
      ["gate", "Group", "Allows tracked response traffic."],
      ["broker", "Web server", "Listens on port 443."],
    ],
    settings: {
      deny: ["Inbound group", "Allow 443", "Deny by default"],
      block: ["Outbound ACL", "Allow reply", "Block reply"],
    },
    steps: [
      ["Open a connection", { deny: 0, block: 0 }],
      ["Stop the reply", { deny: 0, block: 1 }],
      ["Remove inbound access", { deny: 1, block: 0 }],
      ["Restore both", { deny: 0, block: 0 }],
    ],
    observe: ({ deny, block }) => {
      return [
        deny
          ? "The group has no matching inbound allow. The web server sees no request."
          : block
            ? "The group remembers the connection and allows its reply. The stateless ACL blocks destination port 51000."
            : "The inbound request passes both filters. The return ACL permits the client port and the group tracks the flow.",
        deny ? [0, 1, 2] : block ? [0, 1, 2, 3, 2, 1] : [0, 1, 2, 3, 2, 1, 0],
        deny || block ? "Timeout" : "200 OK",
        [block ? "Egress off" : "Both ways", 0, block ? "down" : "normal"],
        [deny ? "No allow" : "Stateful", 0, deny ? "down" : "normal"],
        deny ? "Idle" : "Replied",
      ];
    },
  },
  {
    id: "aws-endpoints",
    section: "AWS",
    group: "Networking and access",
    title: "VPC endpoints",
    challenge:
      "Associate a different route table and adjust the endpoint policy. Compare route selection and permission decisions.",
    definition:
      "A gateway endpoint gives a subnet a private route to S3 without an internet gateway or NAT.",
    analogy: "A staff entrance shortens the trip but still checks your pass.",
    mechanism:
      "Associating the route table installs a route for the service prefix list. Endpoint policies restrict access alongside IAM and bucket policies. This subnet has no other exit.",
    example: "S3 prefix list → vpce\naction = s3:GetObject",
    devices: [
      ["broker", "Private app", "Its role permits reads."],
      ["gate", "Subnet route", "Looks for the S3 prefix list."],
      ["gate", "Endpoint", "Evaluates the endpoint policy."],
      ["bucket", "S3", "Returns the requested object."],
    ],
    settings: {
      off: ["Route table", "Associated", "Unlinked"],
      deny: ["Policy", "Allow read", "Restrict"],
    },
    steps: [
      ["Fetch privately", { off: 0, deny: 0 }],
      ["Change the table", { off: 1, deny: 0 }],
      ["Restrict the endpoint", { off: 0, deny: 1 }],
      ["Permit the read", { off: 0, deny: 0 }],
    ],
    observe: ({ off, deny }) => {
      return [
        off
          ? "No matching route exists in this table. The policy is never evaluated."
          : deny
            ? "S3 is reachable, but the endpoint policy does not permit this read."
            : "The S3 route points to the endpoint and all policies permit the read.",
        off ? [0, 1] : deny ? [0, 1, 2] : [0, 1, 2, 3],
        "GetObject",
        [off ? "Missing" : "S3 route", 0, off ? "down" : "normal"],
        [deny ? "Deny" : "Allow", 0, deny ? "down" : "normal"],
        off || deny ? "No data" : "1 object",
      ];
    },
  },
  {
    id: "aws-peering",
    section: "AWS",
    group: "Networking and access",
    title: "VPC peering & Transit Gateway",
    challenge:
      "Try reaching the third network through two peering links. Switch to the hub and complete both directions of the route.",
    definition:
      "VPC peering directly connects two private networks. Transit Gateway can route between many attached networks.",
    analogy:
      "A pair of private footbridges can forbid through travel. A public interchange is built for it.",
    mechanism:
      "Peering is non-transitive. A hub needs attachments and routes in the source VPC, destination VPC and transit tables. The ranges here do not overlap.",
    example: "A → hub → C\nC → hub → A",
    devices: [
      ["broker", "VPC A", "Starts the connection."],
      ["gate", "Middle", "Either VPC B or a transit router."],
      ["store", "VPC C", "Must route its response back to A."],
    ],
    settings: {
      hub: ["Topology", "Peer via B", "Transit hub"],
      back: ["Return path", "Missing", "Add route"],
    },
    steps: [
      ["Try two peers", { hub: 0, back: 0 }],
      ["Attach the hub", { hub: 1, back: 0 }],
      ["Route the reply", { hub: 1, back: 1 }],
    ],
    observe: ({ hub, back }) => {
      return [
        !hub
          ? "B cannot forward traffic from its A peer to its C peer. Adding a return route alone cannot fix that."
          : back
            ? "The transit router forwards traffic in both directions. A receives C’s reply."
            : "The packet reaches C through the hub. C has no route back to A.",
        !hub ? [0, 1] : back ? [0, 1, 2, 1, 0] : [0, 1, 2],
        "Request",
        [hub ? "Transit" : "Peering", 0, hub ? "normal" : "down"],
        !hub ? "Unreached" : back ? "Reply" : "No return",
      ];
    },
  },
  {
    id: "aws-route53",
    section: "AWS",
    group: "Networking and access",
    title: "Route 53 & DNS failover",
    challenge:
      "Fail the primary and advance simulated time. Watch fresh lookups switch before older cached answers expire.",
    definition:
      "Route 53 can direct new DNS lookups to a healthy backup. Resolvers may keep a previous answer until its time to live expires.",
    analogy: "A new address appears in the directory before everyone replaces their saved copy.",
    mechanism:
      "Failover routing uses health information at authoritative lookup time. Here one resolver has a 60 second cached answer and the other starts empty. Existing connections are separate.",
    example: "primary = A\nsecondary = B\nTTL = 60 seconds",
    devices: [
      ["gate", "Route 53", "Answers a fresh DNS query."],
      ["broker", "Primary", "The monitored endpoint serves first."],
      ["broker", "Backup", "This endpoint remains healthy."],
      ["clock", "Cached DNS", "Remembers an earlier primary answer."],
    ],
    settings: { fail: ["Primary", "Healthy", "Fail check"], expired: ["Cache age", "10 s", "60 s"] },
    steps: [
      ["Cache the address", { fail: 0, expired: 0 }],
      ["Fail the primary", { fail: 1, expired: 0 }],
      ["Expire the cache", { fail: 1, expired: 1 }],
    ],
    observe: ({ fail, expired }) => {
      return [
        fail
          ? expired
            ? "The old entry expires. Both resolvers now return the healthy backup."
            : "A fresh lookup returns B. The cached resolver still returns A for another 50 seconds."
          : "The healthy primary is selected on lookup. The resolver saves address A.",
        fail ? [3, 0, 2] : [3, 0, 1],
        fail ? "Fresh → B" : "Fresh → A",
        [fail ? "Offline" : "Online", 1, fail ? "down" : "normal"],
        fail ? "Selected" : "Ready",
        [fail && expired ? "B" : "A", expired ? 12 : 2],
      ];
    },
  },
  {
    id: "aws-alb",
    section: "AWS",
    group: "Serving and scaling requests",
    title: "Application Load Balancer",
    challenge:
      "Change a path rule and make one target unhealthy. Inspect the chosen group and the eligible servers.",
    definition: "An Application Load Balancer routes web requests using rules such as the URL path.",
    analogy: "A receptionist reads each form and sends it to an available specialist.",
    mechanism:
      "A listener evaluates rules in priority order. The API group keeps one healthy target even during this failure. Health checks run independently of the path rules.",
    example: "GET /api/items\nrule /api/* → API\ndefault → web",
    devices: [
      ["client", "Browser", "Sends a product request."],
      ["gate", "Listener", "Matches the first applicable rule."],
      ["fleet", "API group", "Serves product data."],
      ["fleet", "Web group", "Handles the default page."],
    ],
    settings: {
      rule: ["API rule", "On", "Remove rule"],
      fault: ["API targets", "Both healthy", "Fail one"],
    },
    steps: [
      ["Match the API", { rule: 0, fault: 0 }],
      ["Remove a target", { rule: 0, fault: 1 }],
      ["Use default", { rule: 1, fault: 1 }],
      ["Restore rule", { rule: 0, fault: 1 }],
    ],
    observe: ({ rule, fault }) => {
      return [
        rule
          ? "Without the path rule the listener sends /api/items to the web group, which may return the wrong page."
          : fault
            ? "The path still selects the API group. Only its remaining healthy server receives new traffic."
            : "The listener matches /api/* before the default rule. Both API servers are eligible.",
        [0, 1, rule ? 3 : 2],
        "/api/items",
        rule ? "Default" : "API rule",
        [2 - fault + " healthy", 2 - fault],
        ["1 healthy", 1],
      ];
    },
  },
  {
    id: "aws-nlb",
    section: "AWS",
    group: "Serving and scaling requests",
    title: "Network Load Balancer",
    challenge: "Add a server and open new connections. Compare existing and new flows in the model.",
    definition:
      "A Network Load Balancer distributes transport connections. Packets in one TCP connection keep going to the selected target.",
    analogy:
      "A phone exchange can send a new call to another operator without transferring your current call.",
    mechanism:
      "A flow hash uses connection attributes. These illustrative hash results assume stable healthy targets. HTTP paths do not select the target.",
    example: "flow A → server 1\nflow B → hash(new connection)",
    devices: [
      ["client", "Client", "Opens TCP sockets."],
      ["gate", "NLB", "Selects a target for each new connection."],
      ["broker", "Server 1", "Owns the established flow."],
      ["fleet", "Server 2", "Can accept new connections once registered."],
    ],
    settings: {
      add: ["Targets", "One", "Add server"],
      fresh: ["Traffic", "Existing flow", "New connection"],
    },
    steps: [
      ["Establish flow A", { add: 0, fresh: 0 }],
      ["Register server 2", { add: 1, fresh: 0 }],
      ["Open flow B", { add: 1, fresh: 1 }],
      ["Resume flow A", { add: 1, fresh: 0 }],
    ],
    observe: ({ add, fresh }) => {
      const second = add && fresh;
      return [
        second
          ? "In this sample the new connection hashes to server 2. Flow A stays on server 1."
          : fresh
            ? "Only server 1 is registered, so it receives both connections."
            : "Flow A keeps its original target even if capacity changes.",
        [0, 1, second ? 3 : 2],
        fresh ? "Flow B" : "Flow A",
        "TCP 443",
        [fresh && !add ? "2 flows" : "1 flow", fresh && !add ? 2 : 1],
        [second ? "Flow B" : add ? "Ready" : "Absent", add],
      ];
    },
  },
  {
    id: "aws-scaling",
    section: "AWS",
    group: "Serving and scaling requests",
    title: "EC2 Auto Scaling",
    challenge:
      "Raise traffic and cap the group size. Advance warmup and compare requested capacity with usable capacity.",
    definition:
      "EC2 Auto Scaling adjusts the number of instances in a group as demand changes. Starting instances take time to serve traffic.",
    analogy: "Opening an extra checkout lane only helps once a cashier arrives.",
    mechanism:
      "Here each server handles 50 requests per second at target utilization. Round demand up to whole servers, enforce the maximum and wait for readiness. Actual scaling uses measured metrics and policies.",
    example: "target = 50 requests/s per instance\ndesired = min(maxSize, ceil(rate / 50))",
    devices: [
      ["client", "Demand", "Incoming requests per second."],
      ["gate", "Policy", "Caps desired capacity at the maximum."],
      ["fleet", "Starting", "New servers are warming up."],
      ["fleet", "Ready", "Only healthy instances take requests."],
    ],
    settings: {
      rush: ["Traffic", "50 / s", "150 / s"],
      cap: ["Maximum", "3 instances", "2 instances"],
      warm: ["Readiness", "Starting", "Finish warmup"],
    },
    steps: [
      ["Meet current demand", { rush: 0, cap: 0, warm: 0 }],
      ["Traffic triples", { rush: 1, cap: 0, warm: 0 }],
      ["Limit the group", { rush: 1, cap: 1, warm: 0 }],
      ["Finish warmup", { rush: 1, cap: 1, warm: 1 }],
      ["Lift the cap", { rush: 1, cap: 0, warm: 1 }],
    ],
    observe: ({ rush, cap, warm }) => {
      const need = rush ? 3 : 1,
        want = Math.min(need, 3 - cap),
        ready = warm ? want : 1;
      return [
        "Target load calls for " +
          need +
          " servers. " +
          ready +
          " ready, " +
          (want - ready) +
          " starting. " +
          (need - ready) * 50 +
          " requests/s exceed target capacity.",
        want > ready ? [0, 1, 2] : [0, 1, 3],
        need * 50 + "/s",
        "Want " + want,
        [want - ready + " pending", want - ready],
        [ready * 50 + "/s", ready],
      ];
    },
  },
  {
    id: "aws-cloudfront",
    section: "AWS",
    group: "Serving and scaling requests",
    title: "CloudFront & origins",
    challenge: "Vary a cache key and remove origin access. Compare a warm hit with a fresh origin request.",
    definition:
      "CloudFront serves cached files near visitors and fetches missing files from an origin such as S3.",
    analogy: "A local library can lend its own copy even when the central archive is closed.",
    mechanism:
      "The configured key includes the image size. A fresh hit needs no origin request. Origin access control signs private S3 requests but the bucket policy must allow them.",
    example: "cache key = /cat.jpg?size=small\norigin = private S3 bucket",
    devices: [
      ["client", "Visitor", "Requests a particular image size."],
      ["broker", "Edge", "Stores a fresh small image."],
      ["gate", "Origin access", "The bucket policy permits or denies a fetch."],
      ["bucket", "S3", "Stores both sizes."],
    ],
    settings: { size: ["Image", "Small", "Large"], deny: ["Origin", "Accessible", "Revoke access"] },
    steps: [
      ["Request a new size", { size: 1, deny: 0 }],
      ["Reuse the warm key", { size: 0, deny: 0 }],
      ["Close the origin", { size: 0, deny: 1 }],
      ["Try a miss", { size: 1, deny: 1 }],
    ],
    observe: ({ size, deny }) => {
      return [
        !size
          ? "The small image is fresh at this edge. Even a closed origin does not prevent this hit."
          : deny
            ? "The large image misses. The bucket denies the origin fetch and the viewer receives 403."
            : "The new size has a different key. CloudFront fetches it from S3 and stores a copy.",
        !size ? [0, 1, 0] : deny ? [0, 1, 2] : [0, 1, 2, 3, 1],
        size ? "Large" : "Small",
        [size ? "Miss" : "Hit", 1],
        [deny ? "Denied" : "Allowed", 0, deny ? "down" : "normal"],
        size && !deny ? "1 fetch" : "0 fetches",
      ];
    },
  },
  {
    id: "aws-api-gateway",
    section: "AWS",
    group: "Serving and scaling requests",
    title: "API Gateway",
    challenge: "Change the method, credentials or backend response. See which stage produced the response.",
    definition:
      "API Gateway exposes a web endpoint, checks a request and passes accepted calls to a backend such as Lambda.",
    analogy: "A help desk finds the right form, checks your ID and forwards it to a specialist.",
    mechanism:
      "This HTTP API has one route, a JWT authorizer and a Lambda proxy integration. A valid error response from the handler differs from a gateway rejection.",
    example: "GET /notes → JWT → Lambda\nno default route",
    devices: [
      ["client", "Caller", "Requests the notes endpoint."],
      ["gate", "Route", "Matches method and path."],
      ["gate", "Authorizer", "Checks the supplied token."],
      ["broker", "Lambda", "The handler can return its own error."],
    ],
    settings: {
      post: ["Method", "GET", "POST"],
      invalid: ["Token", "Valid", "Missing"],
      error: ["Handler", "Healthy", "Return 500"],
    },
    steps: [
      ["Match a route", { post: 0, invalid: 0, error: 0 }],
      ["Try another method", { post: 1, invalid: 0, error: 0 }],
      ["Omit the token", { post: 0, invalid: 1, error: 0 }],
      ["Fail inside Lambda", { post: 0, invalid: 0, error: 1 }],
    ],
    observe: ({ post, invalid, error }) => {
      const status = post ? 404 : invalid ? 401 : error ? 500 : 200;
      return [
        post
          ? "No POST route exists. The gateway returns 404 before invoking Lambda."
          : invalid
            ? "The route matches but credentials are missing. Authorization stops the request with 401."
            : error
              ? "Authorization succeeds. The handler itself returns 500."
              : "GET /notes matches, the token passes and Lambda returns a list with 200.",
        post ? [0, 1] : invalid ? [0, 1, 2] : [0, 1, 2, 3],
        String(status),
        [post ? "No match" : "GET", 0, post ? "down" : "normal"],
        [invalid ? "No token" : "Valid", 0, invalid ? "down" : "normal"],
        post || invalid ? "Idle" : error ? "Error" : "Notes",
      ];
    },
  },
  {
    id: "aws-waf",
    section: "AWS",
    group: "Serving and scaling requests",
    title: "Web Application Firewall",
    challenge:
      "Switch a sample rule between count and block. Compare matches with the requests reaching the server.",
    definition: "AWS WAF evaluates web requests against ordered rules before they reach an application.",
    analogy: "A ticket inspector can count oversized bags or stop them at the entrance.",
    mechanism:
      "Count records a match and continues evaluation. Block ends evaluation. The next rule here allows the remaining traffic.",
    example: "Rule 1 matches /preview\nDefault action = allow",
    devices: [
      ["client", "Requests", "Sends four requests."],
      ["gate", "WAF", "Checks the path before forwarding."],
      ["document", "Matches", "Counts requests to the preview path."],
      ["broker", "Origin", "Processes only forwarded requests."],
    ],
    settings: { block: ["Action", "Count", "Block"], many: ["Preview paths", "One", "Three"] },
    steps: [
      ["Record matches", { block: 0, many: 0 }],
      ["Send more previews", { block: 0, many: 1 }],
      ["Enforce the rule", { block: 1, many: 1 }],
    ],
    observe: ({ block, many }) => {
      const n = many ? 3 : 1,
        pass = 4 - block * n;
      return [
        n +
          " paths match. " +
          (block
            ? "Blocking ends evaluation for each match. "
            : "Counting allows evaluation to continue. ") +
          pass +
          " of 4 reach the app.",
        [0, 1, 2, 1, 3],
        ["4 sent", 4],
        block ? "Block" : "Count",
        [n + " matched", n],
        [pass + " received", pass],
      ];
    },
  },
  {
    id: "aws-ebs",
    section: "AWS",
    group: "Storage and databases",
    title: "EBS volumes & snapshots",
    challenge: "Edit the file and restore a new volume from the snapshot. Identify which version survived.",
    definition:
      "EBS provides a disk for an EC2 server. A snapshot saves its contents at a point in time for later restoration.",
    analogy: "A photocopy preserves the page as it looked when copied.",
    mechanism:
      "Snapshots capture written blocks. Flush application writes before taking a consistent snapshot. Restoring creates a separate volume.",
    example: "write v1 → flush → snapshot\nwrite v2 → restore snapshot",
    devices: [
      ["broker", "EC2", "Writes a file and flushes it."],
      ["store", "Volume", "The live disk can keep changing."],
      ["bucket", "Snapshot", "Captures version 1."],
      ["store", "New disk", "A separate volume receives the saved blocks."],
    ],
    settings: {
      edit: ["Live file", "Version 1", "Edit to v2"],
      restore: ["Recovery", "Snapshot only", "Restore disk"],
    },
    steps: [
      ["Capture the blocks", { edit: 0, restore: 0 }],
      ["Edit the original", { edit: 1, restore: 0 }],
      ["Restore a copy", { edit: 1, restore: 1 }],
    ],
    observe: ({ edit, restore }) => {
      return [
        restore
          ? "The new disk contains version 1 from the snapshot. The source stays at version " +
            (edit + 1) +
            "."
          : edit
            ? "The live file changes to version 2 while the saved blocks stay at version 1."
            : "The instance flushes version 1 to its attached volume and takes a snapshot.",
        restore ? [2, 3] : edit ? [0, 1] : [0, 1, 2],
        "Writer",
        ["v" + (edit + 1), edit + 1],
        ["v1", 1],
        [restore ? "v1" : "Absent", restore],
      ];
    },
  },
  {
    id: "aws-efs",
    section: "AWS",
    group: "Storage and databases",
    title: "EFS shared storage",
    challenge:
      "Write on one server, close the file and reopen it on another. Disconnect one mount and check the other.",
    definition:
      "EFS lets several machines mount the same network file system. A file written on one can be opened on another.",
    analogy: "Two desks open the same shared filing cabinet.",
    mechanism:
      "Regional EFS provides mount targets in multiple zones. With close-to-open consistency, a new open can see a completed write. Losing one client mount need not disconnect others.",
    example: "A writes report → close\nB opens report → read",
    devices: [
      ["broker", "Zone A", "Writes and closes the shared file."],
      ["store", "EFS", "Holds one shared file system."],
      ["broker", "Zone B", "Reopens the file through its own mount."],
    ],
    settings: {
      write: ["File", "Original", "Write and close"],
      disconnect: ["Mount B", "Connected", "Disconnect"],
    },
    steps: [
      ["Open on B", { write: 0, disconnect: 0 }],
      ["Close and reopen", { write: 1, disconnect: 0 }],
      ["Lose B’s mount", { write: 1, disconnect: 1 }],
    ],
    observe: ({ write, disconnect }) => {
      return [
        disconnect
          ? "B cannot open the shared file. A still has access through its mount."
          : write
            ? "A closes version 2. When B reopens the path it sees the updated file."
            : "Both machines mount the same file system and open the original file.",
        disconnect ? [0, 1] : [0, 1, 2],
        "v" + (1 + write),
        ["v" + (1 + write), 1],
        [disconnect ? "No access" : "v" + (1 + write), 0, disconnect ? "down" : "normal"],
      ];
    },
  },
  {
    id: "aws-lifecycle",
    section: "AWS",
    group: "Storage and databases",
    title: "S3 lifecycle & storage classes",
    challenge:
      "Change the lifecycle rule and try to read an archived object. Observe when a restore is needed.",
    definition:
      "S3 lifecycle rules move matching files to another storage class as they age. Some archive classes require a restore before reading.",
    analogy:
      "A library moves older editions to an off-site archive and brings a temporary copy back on request.",
    mechanism:
      "This 1 MB object transitions to Glacier Flexible Retrieval after 90 days. Eligibility and actual transition can differ. A completed restore gives temporary access.",
    example: "prefix = logs/\nage ≥ 90 days → Glacier Flexible Retrieval",
    devices: [
      ["clock", "Age", "Accelerated time since object creation."],
      ["gate", "Prefix rule", "Selects keys beginning with logs/."],
      ["bucket", "Storage", "Retains the original even after restoration."],
      ["client", "Reader", "Attempts an ordinary download."],
    ],
    settings: {
      old: ["Age", "Day 1", "Day 100"],
      miss: ["Filter", "logs/", "images/"],
      restore: ["Read", "Direct", "Restore complete"],
    },
    steps: [
      ["Write logs", { old: 0, miss: 0, restore: 0 }],
      ["Archive the file", { old: 1, miss: 0, restore: 0 }],
      ["Restore a copy", { old: 1, miss: 0, restore: 1 }],
      ["Exclude the prefix", { old: 1, miss: 1, restore: 0 }],
    ],
    observe: ({ old, miss, restore }) => {
      const archive = old && !miss,
        ok = !archive || restore;
      return [
        !archive
          ? "The rule does not yet apply to this object. Standard storage serves it directly."
          : restore
            ? "The restore has completed. A temporary copy is readable while the archive remains."
            : "The transition has completed. A direct read must wait for a restore.",
        [0, 1, 2, 3],
        [old ? "100 days" : "1 day", old ? 10 : 1],
        miss ? "Excluded" : "Match",
        archive ? "Archive" : "Standard",
        [ok ? "Readable" : "Restore", 0, ok ? "normal" : "down"],
      ];
    },
  },
  {
    id: "aws-rds",
    section: "AWS",
    group: "Storage and databases",
    title: "RDS Multi-AZ & read replicas",
    challenge:
      "Delay the replica and fail the writer. Observe stale reads, standby promotion and client reconnection.",
    definition:
      "An RDS Multi-AZ DB instance has a standby for failover. A separate read replica can serve queries but may fall behind.",
    analogy:
      "An emergency replacement keeps a synchronized ledger while a public display gets delayed updates.",
    mechanism:
      "This is a Multi-AZ DB instance deployment with a synchronous, non-readable standby. The read replica updates asynchronously. Clients reconnect after the writer endpoint changes.",
    example: "primary v2 → standby v2\nread replica → v1 until catch-up",
    devices: [
      ["client", "Client", "Reconnects through the writer endpoint."],
      ["broker", "Writer", "Accepts the committed update."],
      ["store", "Standby", "Holds a synchronous copy for failover."],
      ["store", "Replica", "Handles separate read traffic."],
    ],
    settings: {
      lag: ["Replication", "Caught up", "Delay read replica"],
      fail: ["Writer", "Online", "Fail", "Reconnect"],
    },
    steps: [
      ["Commit version 2", { lag: 0, fail: 0 }],
      ["Read an older copy", { lag: 1, fail: 0 }],
      ["Promote standby", { lag: 1, fail: 1 }],
      ["Reconnect client", { lag: 1, fail: 2 }],
    ],
    observe: ({ lag, fail }) => {
      return [
        (fail === 1
          ? "The writer fails. The standby takes over with v2. Connections must reopen."
          : fail
            ? "The client reconnects to the promoted writer at v2."
            : "The commit is on both the writer and standby.") +
          (lag ? " A replica read still sees v1." : " The read replica has v2."),
        fail === 1 ? [1, 2] : fail ? [0, 2] : [0, 1, 2, 1, 3],
        fail === 1 ? "Retry" : "Connected",
        [fail ? "Down" : "v2", 1, fail ? "down" : "normal"],
        fail ? "Writer v2" : "Sync v2",
        ["Read v" + (2 - lag), 2 - lag],
      ];
    },
  },
  {
    id: "aws-aurora",
    section: "AWS",
    group: "Storage and databases",
    title: "Aurora clusters",
    challenge:
      "Promote an eligible reader, reconnect and compare the destination for new reads and writes.",
    definition:
      "Aurora separates database compute from shared cluster storage. Clients use endpoints to find the writer or a reader.",
    analogy: "Several librarians use a shared catalog. Only the designated editor approves changes.",
    mechanism:
      "The cluster endpoint tracks the writer. A reader endpoint balances new connections across eligible readers. With no readers it can connect to the writer.",
    example: "writer endpoint → A\nreader endpoint → B\npromote B and reconnect",
    devices: [
      ["client", "Client", "Opens a new connection."],
      ["broker", "Instance A", "Original writer, later a recovered reader."],
      ["broker", "Instance B", "Eligible promotion target."],
      ["store", "Cluster disk", "Storage remains shared during promotion."],
    ],
    settings: { promote: ["Writer", "A", "Promote B"], read: ["Endpoint", "Cluster", "Reader"] },
    steps: [
      ["Send a write", { promote: 0, read: 0 }],
      ["Open a read", { promote: 0, read: 1 }],
      ["Promote and reconnect", { promote: 1, read: 0 }],
      ["Read after A returns", { promote: 1, read: 1 }],
    ],
    observe: ({ promote, read }) => {
      const target = promote !== read ? 2 : 1;
      return [
        (promote
          ? "After failover B writes and recovered A serves reads. "
          : "A writes and B serves reads. ") +
          "This new connection goes to " +
          (target === 1 ? "A" : "B") +
          " using the same shared storage.",
        [0, target, 3],
        read ? "Read" : "Write",
        promote ? "Reader" : "Writer",
        promote ? "Writer" : "Reader",
        "Shared",
      ];
    },
  },
  {
    id: "aws-dynamodb",
    section: "AWS",
    group: "Storage and databases",
    title: "DynamoDB keys & conditional writes",
    challenge:
      "Spread a busy key across more values, then race conditional updates. Inspect load distribution and the one successful claim.",
    definition:
      "DynamoDB uses a partition key to locate data. A conditional write changes an item only when a rule still holds.",
    analogy: "A clerk sells the last ticket only if it is still in the drawer when the buyer pays.",
    mechanism:
      "Spreading independent order keys can distribute load, without guaranteeing separate physical partitions. The last stock unit stays on one item so both contenders check the same value.",
    example: "UpdateItem stock-7\nSET available = 0 IF available = 1",
    devices: [
      ["log", "Orders", "Six independent order writes arrive."],
      ["store", "Keys", "Logical keys distribute orders."],
      ["gate", "Condition", "Stock is checked atomically per item."],
      ["document", "Claims", "Only a successful update receives the item."],
    ],
    settings: { spread: ["Order keys", "One key", "Three keys"], race: ["Claimants", "One", "Race two"] },
    steps: [
      ["Send six orders", { spread: 0, race: 0 }],
      ["Spread the writes", { spread: 1, race: 0 }],
      ["Race for one item", { spread: 1, race: 1 }],
    ],
    observe: ({ spread, race }) => {
      return [
        (spread ? "Two orders per key. " : "All six orders share a hot key. ") +
          (race
            ? "The first claim sets stock to zero. The second condition fails."
            : "One conditional update claims the unit."),
        [0, 1, 2, 3],
        ["6 writes", 6],
        [spread ? "2 per key" : "6 per key", spread ? 3 : 1],
        race ? "1 rejected" : "Passed",
        ["1 won", 1],
      ];
    },
  },
  {
    id: "aws-elasticache",
    section: "AWS",
    group: "Events and integration",
    title: "ElastiCache",
    challenge: "Expire a popular item, refresh it and compare cache hits with database reads.",
    definition:
      "ElastiCache provides managed in-memory data stores. An app can reuse a product result instead of querying its database on every visit.",
    analogy: "A café keeps today’s menu at the counter instead of asking the kitchen for every order.",
    mechanism:
      "This cache-aside client loads a missing value from the database, stores it with an expiry and reuses it. Reads are sequential so there is no simultaneous refill.",
    example: "GET product:7\non miss → SELECT → SET EX 60",
    devices: [
      ["client", "Shop", "Requests product 7."],
      ["broker", "Cache", "Keeps the product temporarily."],
      ["store", "Database", "Supplies the authoritative record."],
    ],
    settings: { cold: ["Entry", "Fresh", "Expire"], more: ["Requests", "One", "Four"] },
    steps: [
      ["Serve a hit", { cold: 0, more: 0 }],
      ["Refresh on miss", { cold: 1, more: 0 }],
      ["Reuse the refill", { cold: 1, more: 1 }],
    ],
    observe: ({ cold, more }) => {
      const n = more ? 4 : 1;
      return [
        cold
          ? "The first lookup misses and repopulates the cache. " + (n - 1) + " later lookups hit it."
          : "All " + n + " requests use the warm entry without a database read.",
        cold ? [0, 1, 2, 1, 0] : [0, 1, 0],
        [n + " visits", n],
        [n - cold + " hits", n - cold],
        [cold + " reads", cold],
      ];
    },
  },
  {
    id: "aws-sqs",
    section: "AWS",
    group: "Events and integration",
    title: "SQS & dead-letter queues",
    challenge:
      "Stop the worker before deletion. Advance visibility time and repeat failures until the configured redrive policy isolates the job.",
    definition:
      "Amazon SQS holds jobs until workers process and delete them. A dead-letter queue isolates jobs that repeatedly fail.",
    analogy:
      "An unclaimed parcel returns to the shelf after each reservation expires. Repeated delivery failures go to a review desk.",
    mechanism:
      "Receiving hides a message for a visibility timeout. Successful consumers delete by receipt handle. Here maxReceiveCount is two. A later receive cycle can move the message to the dead-letter queue.",
    example: "visibility timeout = 30 s\nmaxReceiveCount = 2",
    devices: [
      ["log", "Main queue", "Available jobs can be received."],
      ["fleet", "Worker", "Deletes a job only after success."],
      ["clock", "Visibility", "Hidden jobs become eligible again after timeout."],
      ["log", "Dead letters", "Stores exhausted jobs for inspection."],
    ],
    settings: {
      stop: ["Worker", "Process", "Stop before delete"],
      tick: ["Delivery", "Receive", "After 30 s", "Retry", "Retry expires", "Next poll"],
    },
    steps: [
      ["Receive a job", { stop: 1, tick: 0 }],
      ["Wait for visibility", { stop: 1, tick: 1 }],
      ["Receive again", { stop: 1, tick: 2 }],
      ["Redrive the job", { stop: 1, tick: 4 }],
      ["Compare success", { stop: 0, tick: 0 }],
    ],
    observe: ({ stop, tick }) => {
      const dead = stop && tick === 4,
        waiting = stop && (tick === 1 || tick === 3);
      return [
        !stop
          ? "The worker processes the job and deletes it. No redelivery is needed."
          : dead
            ? "Both attempts timed out. On the next poll the redrive policy isolates the job."
            : waiting
              ? "The timeout expires without deletion. The same job is visible again."
              : "Receive " +
                (tick === 2 ? 2 : 1) +
                " hides the job for 30 seconds. The worker stops before deletion.",
        !stop ? [0, 1, 0] : dead ? [0, 3] : waiting ? [2, 0] : [0, 1, 2],
        [!stop ? "Deleted" : dead ? "Moved" : waiting ? "Available" : "In flight", +!!waiting],
        [stop ? "Stopped" : "Done", 1, stop ? "down" : "normal"],
        [!stop || dead ? "Idle" : waiting ? "Expired" : "30 s", waiting ? 12 : 0],
        [dead ? "1 job" : "Empty", +!!dead],
      ];
    },
  },
  {
    id: "aws-sns",
    section: "AWS",
    group: "Events and integration",
    title: "SNS subscriptions",
    challenge: "Add a filter and change the event attributes. Compare deliveries to each subscriber.",
    definition:
      "Amazon SNS broadcasts a published message to subscriptions. Each subscription can filter the messages it receives.",
    analogy: "A bulletin goes to every branch, but the warehouse requests only dispatch notices.",
    mechanism:
      "An SNS subscription filter here matches the string message attribute status. Reporting has no filter and receives both kinds of event.",
    example: 'shipping filter = {"status":["paid"]}\nreporting filter = none',
    devices: [
      ["broker", "SNS topic", "Publishes one event to matching subscriptions."],
      ["log", "Shipping", "Can select only paid orders."],
      ["log", "Reporting", "Accepts every status."],
    ],
    settings: { filter: ["Shipping", "All", "Paid only"], cancel: ["Status", "Paid", "Cancelled"] },
    steps: [
      ["Notify both", { filter: 0, cancel: 0 }],
      ["Filter shipping", { filter: 1, cancel: 0 }],
      ["Cancel the order", { filter: 1, cancel: 1 }],
    ],
    observe: ({ filter, cancel }) => {
      const send = !filter || !cancel;
      return [
        send
          ? "Both subscriptions match. Each gets its own copy of the event."
          : "The cancelled event fails the shipping filter. Reporting still receives it.",
        send ? [1, 0, 2] : [0, 2],
        cancel ? "Cancelled" : "Paid",
        [send ? "1 message" : "Filtered", +send],
        ["1 message", 1],
      ];
    },
  },
  {
    id: "aws-eventbridge",
    section: "AWS",
    group: "Events and integration",
    title: "EventBridge rules",
    challenge: "Change the source and event type, then inspect which rules match and which targets run.",
    definition:
      "EventBridge matches events to rules on a bus. Each rule can send a matching event to a different target.",
    analogy: "A mailroom sends all invoices to accounts and all mail from suppliers to purchasing.",
    mechanism:
      "Two independent patterns match source and detail-type. Both can match one event. This example uses a separate target per rule.",
    example: "rule A = source: shop\nrule B = detail-type: Paid",
    devices: [
      ["document", "Event", "Carries a source and type."],
      ["gate", "Event bus", "Evaluates both rules independently."],
      ["broker", "Shop log", "Listens for the shop source."],
      ["broker", "Receipts", "Listens for the Paid detail type."],
    ],
    settings: { other: ["Source", "Shop", "Partner"], refund: ["Type", "Paid", "Refund"] },
    steps: [
      ["Match both rules", { other: 0, refund: 0 }],
      ["Change the source", { other: 1, refund: 0 }],
      ["Change the type", { other: 1, refund: 1 }],
      ["Restore shop", { other: 0, refund: 1 }],
    ],
    observe: ({ other, refund }) => {
      return [
        2 -
          other -
          refund +
          " rules match. " +
          (other ? "Partner events skip the shop log. " : "The shop event is logged. ") +
          (refund ? "Refunds skip receipts." : "Paid events trigger a receipt."),
        [0, 1, ...(!other ? [2, 1] : []), ...(!refund ? [3] : [])],
        refund ? "Refund" : "Paid",
        2 - other - refund + " matches",
        other ? "Idle" : "Logged",
        refund ? "Idle" : "Sent",
      ];
    },
  },
  {
    id: "aws-kinesis",
    section: "AWS",
    group: "Events and integration",
    title: "Kinesis Data Streams",
    challenge:
      "Concentrate traffic on one key, then spread it. Inspect shard load, throttling and reader progress.",
    definition:
      "Kinesis Data Streams groups incoming records into shards. Partition keys decide where records go, and readers track their own progress.",
    analogy:
      "Delivery lanes split vans by destination. One popular destination can fill its lane while another sits empty.",
    mechanism:
      "Keys map into shard hash ranges. This model uses a teaching limit of four records per tick per shard. Throttled writes require retries. Checkpoints belong to each consumer.",
    example: "8 readings per tick\nshard A capacity = shard B capacity = 4",
    devices: [
      ["client", "Sensors", "Send eight readings per tick."],
      ["log", "Shard A", "Receives the hot key."],
      ["log", "Shard B", "Receives the second example key."],
      ["broker", "Readers", "Independent readers follow accepted records."],
    ],
    settings: { spread: ["Keys", "Hot key", "Spread evenly"], slow: ["Reader B", "Running", "Pause"] },
    steps: [
      ["Overload A", { spread: 0, slow: 0 }],
      ["Use both shards", { spread: 1, slow: 0 }],
      ["Pause a reader", { spread: 1, slow: 1 }],
    ],
    observe: ({ spread, slow }) => {
      const n = spread ? 8 : 4;
      return [
        8 -
          n +
          " writes throttled. Reader A processes " +
          n +
          " accepted records. " +
          (slow ? "B stays at its checkpoint." : "B processes the same records independently."),
        spread ? [0, 1, 3, 2, 0] : [0, 1, 3],
        ["8 sent", 7],
        ["4 saved", 4],
        [spread ? "4 saved" : "Idle", 4 * spread],
        "A " + n + " · B " + (slow ? 0 : n),
      ];
    },
  },
  {
    id: "aws-step-functions",
    section: "AWS",
    group: "Events and integration",
    title: "Step Functions",
    challenge:
      "Fail a task, adjust retries and choose a recovery branch. Inspect the final workflow state.",
    definition:
      "Step Functions coordinates tasks in a state machine. Each result determines the next step, a retry or a recovery path.",
    analogy: "A dispatcher waits for both packing and address checks before releasing a parcel.",
    mechanism:
      "A Parallel state waits for its branches. A transient error can be retried. After retries are exhausted a Catch path can route work to review.",
    example: "Parallel [pack, verify] → fulfill\nRetry = 1\nCatch → review",
    devices: [
      ["gate", "Order", "Starts both checks."],
      ["broker", "Packing", "Completes on the first attempt."],
      ["broker", "Verify", "Can fail on the first attempt."],
      ["document", "Outcome", "Ships only after both checks succeed."],
    ],
    settings: {
      fail: ["Verification", "Healthy", "Fail once"],
      retry: ["Retries", "None", "Retry once"],
      recover: ["Fallback", "Stop", "Manual review"],
    },
    steps: [
      ["Run both tasks", { fail: 0, retry: 0, recover: 0 }],
      ["Fail verification", { fail: 1, retry: 0, recover: 0 }],
      ["Catch the error", { fail: 1, retry: 0, recover: 1 }],
      ["Retry successfully", { fail: 1, retry: 1, recover: 1 }],
    ],
    observe: ({ fail, retry, recover }) => {
      const ok = !fail || retry;
      return [
        ok
          ? fail
            ? "The retry passes. Both branches are complete so the order can ship."
            : "Packing and verification both pass. The workflow joins the results and ships."
          : recover
            ? "The error handler sends the order for review without shipping it."
            : "Verification fails with no retry or recovery. The execution stops.",
        [0, 1, 0, 2, 3],
        "Parallel",
        "Packed",
        [ok ? (fail ? "2 tries" : "Passed") : "Failed", 1, ok ? "normal" : "down"],
        [ok ? "Shipped" : recover ? "Review" : "Stopped", 1],
      ];
    },
  },
  {
    id: "aws-ecs",
    section: "AWS",
    group: "Containers, delivery and operations",
    title: "ECR & ECS on Fargate",
    challenge:
      "Deploy an unavailable image, inspect stopped tasks, then select a valid image and watch capacity recover.",
    definition:
      "ECR stores container images. ECS runs copies called tasks, and Fargate supplies the compute for them.",
    analogy: "A kitchen uses a stored recipe to open more serving counters.",
    mechanism:
      "An ECS service requests tasks from a task definition. The execution role needs image access. With no old tasks here, a failed pull leaves the load balancer without targets.",
    example: "image = shop:v2\ndesiredCount = 2\nlaunchType = FARGATE",
    devices: [
      ["bucket", "ECR", "Stores a tagged image."],
      ["gate", "ECS", "Requests two tasks."],
      ["fleet", "Fargate", "Starts tasks after a successful pull."],
      ["gate", "Balancer", "Sends traffic to healthy tasks."],
    ],
    settings: {
      missing: ["Tag", "Available", "Missing image"],
      ready: ["Health", "Starting", "Pass checks"],
    },
    steps: [
      ["Pull the image", { missing: 0, ready: 0 }],
      ["Register healthy tasks", { missing: 0, ready: 1 }],
      ["Try missing image", { missing: 1, ready: 1 }],
      ["Redeploy valid tag", { missing: 0, ready: 1 }],
    ],
    observe: ({ missing, ready }) => {
      const n = missing ? 0 : 2 * ready;
      return [
        missing
          ? "Both tasks stop because the image cannot be pulled. Neither can register as healthy."
          : ready
            ? "Both tasks pass checks and can receive requests."
            : "ECS launches two Fargate tasks. They are still starting, so traffic waits.",
        missing ? [1, 0] : ready ? [0, 1, 2, 3] : [0, 1, 2],
        missing ? "No tag" : "v2",
        "2 desired",
        [missing ? "2 stopped" : ready ? "Healthy" : "Booting", missing ? 0 : 2],
        [n + " ready", 0, n ? "normal" : "down"],
      ];
    },
  },
  {
    id: "aws-eks",
    section: "AWS",
    group: "Containers, delivery and operations",
    title: "EKS & worker capacity",
    challenge:
      "Request more resources than the nodes have. Add node capacity and watch pending Pods start.",
    definition:
      "EKS manages the Kubernetes control plane. The scheduler finds a worker node with enough free resources for each Pod.",
    analogy: "A class can use only a room with enough free seats.",
    mechanism:
      "Scheduling considers resource requests and allocatable capacity on individual nodes. Here each worker offers two free CPU cores and each Pod requests one.",
    example: "requests.cpu = 1\nallocatable per worker = 2 cores",
    devices: [
      ["gate", "Scheduler", "Assigns Pods that fit."],
      ["log", "Pending", "Waits for available CPU."],
      ["fleet", "Nodes", "Each worker has two slots."],
      ["document", "Running", "Pods start on assigned workers."],
    ],
    settings: { busy: ["Pods", "Two", "Four"], more: ["Nodes", "One", "Add node"] },
    steps: [
      ["Fill one node", { busy: 0, more: 0 }],
      ["Queue two Pods", { busy: 1, more: 0 }],
      ["Supply capacity", { busy: 1, more: 1 }],
    ],
    observe: ({ busy, more }) => {
      const n = 2 + busy * 2,
        run = Math.min(n, 2 + 2 * more);
      return [
        run < n
          ? "Two Pods cannot fit. They remain pending until more CPU is available."
          : "All " +
            n +
            " Pods fit on the available workers. The scheduler binds them and the containers start.",
        run < n ? [0, 2, 3, 0, 1] : [1, 0, 2, 3],
        n + " Pods",
        [n - run + " waiting", n - run],
        [1 + more + " nodes", 1 + more],
        [run + " live", run],
      ];
    },
  },
  {
    id: "aws-cloudformation",
    section: "AWS",
    group: "Containers, delivery and operations",
    title: "CloudFormation stacks",
    challenge:
      "Fail a resource during creation with rollback enabled. See which resources get cleaned up and retry with a corrected dependency.",
    definition:
      "CloudFormation creates a stack of related resources from a template. Dependencies tell it what must exist first.",
    analogy: "A builder lays a foundation before putting up walls and can dismantle unfinished work.",
    mechanism:
      "Resource references imply dependencies. A create failure normally triggers rollback of created resources, subject to retention and cleanup exceptions. This example retains nothing.",
    example: "VPC → subnet → instance\non creation failure = ROLLBACK",
    devices: [
      ["document", "Template", "Declares a dependency chain."],
      ["gate", "VPC", "Created before the subnet."],
      ["gate", "Subnet", "Supplies an address range."],
      ["fleet", "Instance", "Needs a valid subnet reference."],
    ],
    settings: {
      fail: ["Instance", "Valid", "Invalid setting"],
      undo: ["Failure mode", "Keep resources", "Roll back"],
    },
    steps: [
      ["Create dependencies", { fail: 1, undo: 0 }],
      ["Clean up the stack", { fail: 1, undo: 1 }],
      ["Retry a corrected stack", { fail: 0, undo: 1 }],
    ],
    observe: ({ fail, undo }) => {
      const gone = fail && undo;
      return [
        gone
          ? "The instance fails. Rollback removes the subnet before removing its VPC."
          : fail
            ? "VPC and subnet succeed. The invalid instance stops creation and completed resources remain."
            : "With the corrected setting the stack creates the VPC, then subnet, then instance.",
        gone ? [3, 2, 1, 0] : [0, 1, 2, 3],
        gone ? "Rolled back" : fail ? "Failed" : "Complete",
        gone ? "Removed" : "Created",
        gone ? "Removed" : "Created",
        [fail ? "Failed" : "Ready", 1 - fail, fail ? "down" : "normal"],
      ];
    },
  },
  {
    id: "aws-codepipeline",
    section: "AWS",
    group: "Containers, delivery and operations",
    title: "CodePipeline & blue-green delivery",
    challenge: "Fail a validation step, then run a healthy release. Compare rollback with full cutover.",
    definition:
      "CodePipeline coordinates a release. Blue-green delivery tests a replacement environment before moving live traffic to it.",
    analogy: "A second stage rehearses the show while the first is still performing.",
    mechanism:
      "The pipeline invokes build and deployment actions. In this example CodeDeploy validates a green target group and keeps or restores the original blue targets on failure.",
    example: "build → deploy green → validate\nsuccess → green\nfailure → blue",
    devices: [
      ["broker", "Build", "Produces the release artifact."],
      ["fleet", "Green", "Runs the candidate behind a test listener."],
      ["gate", "Validation", "Checks the candidate before full cutover."],
      ["fleet", "Blue", "Hosts the stable release."],
    ],
    settings: { fail: ["Test", "Pass", "Fail"], cut: ["Stage", "Validate", "Release"] },
    steps: [
      ["Test green", { fail: 0, cut: 0 }],
      ["Reject a bad build", { fail: 1, cut: 1 }],
      ["Cut over safely", { fail: 0, cut: 1 }],
    ],
    observe: ({ fail, cut }) => {
      const live = !fail && cut;
      return [
        fail
          ? "Validation fails. The deployment rolls back to blue and green gets no production traffic."
          : live
            ? "Validation passes. The production listener switches to green."
            : "Test traffic reaches green while blue handles all customer requests.",
        [0, 1, 2, live ? 1 : 3],
        "Build 2",
        [live ? "100%" : "Test only", 1],
        [fail ? "Failed" : "Passed", 0, fail ? "down" : "normal"],
        [live ? "0%" : "100%", 1],
      ];
    },
  },
  {
    id: "aws-cloudwatch",
    section: "AWS",
    group: "Containers, delivery and operations",
    title: "CloudWatch metrics, logs & alarms",
    challenge:
      "Inject a short spike and a sustained failure. Change evaluation periods and inspect when the alarm changes state.",
    definition:
      "CloudWatch collects measurements and logs. An alarm changes state when a measurement crosses a threshold often enough.",
    analogy: "A caretaker reacts differently to one hot reading and several in succession.",
    mechanism:
      "Each minute has 100 requests. The alarm counts minutes with more than five percent errors among three complete periods. Logs hold individual error details.",
    example: "threshold > 5%\nevaluation periods = 3\ndatapoints to alarm = 2",
    devices: [
      ["broker", "Service", "Handles 100 requests per minute."],
      ["log", "Logs", "Stores individual error entries."],
      ["document", "Error rate", "Shows three one-minute periods."],
      ["gate", "Alarm", "Evaluates the chosen number of breaches."],
    ],
    settings: {
      sustain: ["Errors", "One spike", "Sustained"],
      sensitive: ["Required", "2 of 3", "1 of 3"],
    },
    steps: [
      ["Observe one spike", { sustain: 0, sensitive: 0 }],
      ["Detect repeated errors", { sustain: 1, sensitive: 0 }],
      ["Increase sensitivity", { sustain: 0, sensitive: 1 }],
    ],
    observe: ({ sustain, sensitive }) => {
      const alert = sustain || sensitive;
      return [
        1 +
          sustain +
          " of three periods exceed 5%. " +
          (alert
            ? "The threshold is met and the alarm enters ALARM."
            : "Two breaches are required, so the alarm stays OK."),
        [0, 1, 2, 3],
        "300 calls",
        [10 + 10 * sustain + " errors", 1 + sustain],
        [sustain ? "0 · 10 · 10%" : "0 · 0 · 10%", 1 + sustain],
        [alert ? "ALARM" : "OK", 0, alert ? "down" : "normal"],
      ];
    },
  },
  {
    id: "aws-cloudtrail",
    section: "AWS",
    group: "Containers, delivery and operations",
    title: "CloudTrail & change history",
    challenge:
      "Compare successful and denied changes. Filter the timeline by actor to identify who changed a route.",
    definition:
      "CloudTrail records account activity. Its events help explain who attempted a change and whether it succeeded.",
    analogy: "A building register records both successful and refused entries.",
    mechanism:
      "Management events can include the caller identity, operation, request parameters and error code. Filtering an event history changes the view without changing resources.",
    example: "09:00 Alice CreateRoute\n09:01 Ben DeleteRoute → AccessDenied",
    devices: [
      ["client", "Operators", "Alice adds a route and Ben tries to delete it."],
      ["gate", "API", "Checks permissions on each call."],
      ["document", "Trail", "Displays the matching management events."],
      ["broker", "Route", "Changes only on success."],
    ],
    settings: {
      allow: ["Ben", "Denied", "Permit delete"],
      filter: ["History", "Everyone", "Alice", "Ben"],
    },
    steps: [
      ["Inspect both events", { allow: 0, filter: 0 }],
      ["Find the creator", { allow: 0, filter: 1 }],
      ["Check the denial", { allow: 0, filter: 2 }],
      ["Permit the change", { allow: 1, filter: 2 }],
    ],
    observe: ({ allow, filter }) => {
      return [
        (filter === 1
          ? "Alice created the route. "
          : filter === 2
            ? "Ben attempted deletion. "
            : "Both API calls appear. ") +
          (allow
            ? "Deletion succeeded and the route is gone."
            : "AccessDenied leaves Alice’s route in place."),
        [0, 1, allow ? 3 : 2, 1, 2],
        "2 calls",
        allow ? "Allowed" : "1 denied",
        [
          filter === 1 ? "Created" : filter === 2 ? (allow ? "Deleted" : "Denied") : "2 events",
          filter ? 1 : 2,
        ],
        allow ? "Removed" : "Present",
      ];
    },
  },
];
