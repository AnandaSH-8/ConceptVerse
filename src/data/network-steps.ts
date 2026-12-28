export type NetworkingConceptId = "tcp" | "udp" | "dns" | "websocket";

export type Endpoint = {
  label: string;
  description: string;
  rackColor?: string;
};

export type NetworkStep = {
  title: string;
  detail: string;
  label: string;
  description: string;
  motion: "send" | "return" | "drop" | "pair" | "close" | "overtake" | "prepare" | "keep";
  model: "control" | "segment" | "datagram" | "envelope" | "chat";
  left: Endpoint;
  right: Endpoint;
  path: { label: string; description: string; dashed?: boolean; open?: boolean };
};

const client = {
  label: "Client",
  description: "The client opens a TCP connection and sends a nine-byte file. Its TCP stack keeps unacknowledged bytes available for retransmission.",
};
const server = {
  label: "Server",
  description: "The receiving TCP stack tracks the next byte it needs. The application reads an ordered stream, even when segments are delayed.",
  rackColor: "#7ab8ff",
};
const tcp = {
  label: "TCP",
  description: "The line represents the logical connection. Each direction has its own sequence numbers, acknowledgments and sending limits.",
};
const sender = {
  label: "Sender",
  description: "A tracking app sends a position and an update number in each datagram. The app chooses these numbers.",
};
const receiver = {
  label: "Receiver",
  description: "The map service checks the update number before changing the position. It ignores older samples that arrive late.",
  rackColor: "#7ab8ff",
};
const udp = {
  label: "UDP",
  description: "The dashed line shows possible delivery. Each datagram travels independently, with ports identifying the sending and receiving applications.",
  dashed: true,
};
const device = {
  label: "Device",
  description: "After a local cache miss, the device asks its configured recursive resolver for an IPv4 address for example.com.",
};
const resolver = {
  label: "Resolver",
  description: "The recursive resolver follows referrals on the device’s behalf. The blue lights identify it even when it becomes the one asking questions.",
  rackColor: "#52bfff",
};
const root = {
  label: "Root",
  description: "A root name server knows which name servers handle top-level domains such as .com. It returns a referral.",
  rackColor: "#ffac47",
};
const tld = {
  label: ".com TLD",
  description: "The .com top-level domain servers publish delegations to name servers for domains registered under .com.",
  rackColor: "#c79bff",
};
const authority = {
  label: "Authority",
  description: "An authoritative name server holds records for the example.com zone. Here it answers with an IPv4 address and a cache lifetime.",
  rackColor: "#40edbf",
};
const dns = {
  label: "DNS",
  description: "Each exchange is a DNS query and reply. The lines show the current lookup, which typically uses UDP or TCP on port 53 in classic DNS.",
  dashed: true,
};
const browser = {
  label: "Browser",
  description: "The live scores page opens a WebSocket, sends a subscription and listens for updates with its message event handler.",
};
const liveServer = {
  label: "Server",
  description: "The server associates the open connection with the selected match. When a team scores, it can send the new score immediately.",
  rackColor: "#7ab8ff",
};
const upgrade = {
  label: "HTTP",
  description: "This example starts with an HTTP/1.1 opening handshake over TCP. For wss URLs, the browser establishes TLS first.",
};
const socket = {
  label: "WS",
  description: "The green line represents an open WebSocket. Both endpoints can send frames independently over the same TCP connection.",
  open: true,
};

type Action = Omit<NetworkStep, "left" | "right" | "path">;

const tcpActions: Action[] = [
  {
    title: "Start with SYN",
    detail: "The client sends a SYN segment to open a connection and announces its starting sequence number.",
    label: "SYN",
    description: "SYN synchronizes sequence numbers. Each side chooses a starting value. We count the first data byte as 1 for simplicity.",
    motion: "send", model: "control",
  },
  {
    title: "Reply with SYN-ACK",
    detail: "The server acknowledges the client’s SYN and sends its own starting sequence number in the same segment.",
    label: "SYN-ACK",
    description: "The acknowledgment number covers the client’s SYN. The server’s own SYN starts a separate sequence in the reverse direction.",
    motion: "return", model: "control",
  },
  {
    title: "Confirm with ACK",
    detail: "The client acknowledges the server’s SYN. When this ACK arrives, the three-way handshake is complete.",
    label: "ACK",
    description: "Both sides now know where the other side’s byte stream starts. This final acknowledgment can also carry data.",
    motion: "send", model: "control",
  },
  {
    title: "Send six bytes",
    detail: "The client sends bytes 1–3 and then 4–6. Each blue block represents one TCP segment carrying three bytes.",
    label: "Bytes 1–3 and 4–6",
    description: "The sequence number identifies the first byte in each segment. The three dots illustrate the three bytes of payload in this example.",
    motion: "pair", model: "segment",
  },
  {
    title: "Acknowledge six bytes",
    detail: "The server sends ACK 7. It has received all six bytes in order and expects byte 7 next.",
    label: "ACK 7",
    description: "A cumulative acknowledgment covers all earlier contiguous bytes. One ACK can cover several segments.",
    motion: "return", model: "control",
  },
  {
    title: "Lose a segment",
    detail: "The segment carrying bytes 7–9 is lost in transit. The client waits for an acknowledgment that never arrives.",
    label: "Bytes 7–9 · lost",
    description: "The red mark shows where the segment disappears. The sender infers loss from missing feedback, without knowing where the loss happened.",
    motion: "drop", model: "segment",
  },
  {
    title: "Retry after timeout",
    detail: "The retransmission timer expires. The client sends the same bytes again with sequence number 7.",
    label: "Retry bytes 7–9",
    description: "TCP keeps the original byte positions on a retry. The receiver can use those positions to recognize duplicate bytes.",
    motion: "send", model: "segment",
  },
  {
    title: "Confirm delivery",
    detail: "ACK 10 tells the client that the server’s TCP stack has all nine bytes of the file.",
    label: "ACK 10",
    description: "TCP confirms reception. The application still needs to read and save the file.",
    motion: "return", model: "control",
  },
  {
    title: "Finish sending",
    detail: "The client sends FIN after its last byte. The server can still send data in the other direction.",
    label: "FIN",
    description: "Each direction closes independently. The FIN follows all data sent by that endpoint and uses one sequence number.",
    motion: "send", model: "control",
  },
  {
    title: "Close both directions",
    detail: "Here the server acknowledges the client’s FIN and sends its own FIN together. The client sends the final ACK.",
    label: "FIN-ACK ↔ ACK",
    description: "The server can also send its ACK and FIN separately. The client usually stays in TIME_WAIT to handle a repeated FIN.",
    motion: "close", model: "control",
  },
];

export const networkSteps: Record<NetworkingConceptId, NetworkStep[]> = {
  tcp: tcpActions.map(action => ({ ...action, left: client, right: server, path: tcp })),
  udp: [
    {
      title: "Prepare a position",
      detail: "A tracking app puts position 1 into a UDP datagram. It can send immediately, without a handshake.",
      label: "Update 1",
      description: "The number of dots shows the update number chosen by the app. UDP adds ports, length and a checksum field.",
      left: sender, right: receiver, path: udp, motion: "prepare", model: "datagram",
    },
    {
      title: "Update 2 arrives first",
      detail: "Orange update 1 leaves first. Blue update 2 takes less time and reaches the map service ahead of it.",
      label: "1 then 2 → 2 then 1",
      description: "The upper and lower paths show different delays. UDP passes both messages to the service in arrival order.",
      left: sender, right: receiver, path: udp, motion: "overtake", model: "datagram",
    },
    {
      title: "Lose update 3",
      detail: "The network drops the third datagram. UDP sends no acknowledgment and makes no automatic retry.",
      label: "Update 3 · lost",
      description: "A later update can still arrive. An application that needs guaranteed delivery must arrange its own recovery or choose another transport.",
      left: sender, right: receiver, path: udp, motion: "drop", model: "datagram",
    },
    {
      title: "Keep the latest position",
      detail: "The map service keeps update 2 and discards the late update 1. It can display position 2 while waiting for fresh data.",
      label: "Update 2 retained",
      description: "The app compares each update number with the newest one it has processed. That ordering rule belongs to the app.",
      left: sender, right: receiver, path: udp, motion: "keep", model: "datagram",
    },
  ],
  dns: [
    {
      title: "Ask the resolver",
      detail: "The device needs the IPv4 address of example.com. After a local cache miss, it asks a recursive resolver.",
      label: "example.com · A?",
      description: "The A record query requests an IPv4 address. An AAAA query would request an IPv6 address.",
      left: device, right: resolver, path: dns, motion: "send", model: "envelope",
    },
    {
      title: "Start at the root",
      detail: "The blue resolver now asks the questions. It has no cached referral, so it begins with a root name server.",
      label: "Where is .com?",
      description: "The resolver has a starting list of root server addresses. It can ask about just the .com zone to limit what it discloses.",
      left: resolver, right: root, path: dns, motion: "send", model: "envelope",
    },
    {
      title: "Follow the referral",
      detail: "The root server replies with the names of servers responsible for .com. The resolver picks one to ask next.",
      label: ".com name servers",
      description: "A referral contains NS records. It can include address records called glue that help the resolver reach the named servers.",
      left: resolver, right: root, path: dns, motion: "return", model: "envelope",
    },
    {
      title: "Ask a .com server",
      detail: "The resolver asks the .com top-level domain server which name servers handle example.com.",
      label: "example.com NS?",
      description: "The resolver follows the delegation one level deeper, from the top-level domain to the domain being looked up.",
      left: resolver, right: tld, path: dns, motion: "send", model: "envelope",
    },
    {
      title: "Find the authority",
      detail: "The .com server refers the resolver to the authoritative name servers for example.com.",
      label: "NS · example.com",
      description: "These NS records identify the servers responsible for the zone. The resolver still needs to ask one for the IPv4 address.",
      left: resolver, right: tld, path: dns, motion: "return", model: "envelope",
    },
    {
      title: "Request the A record",
      detail: "The resolver asks an authoritative server for the IPv4 address of example.com.",
      label: "example.com · A?",
      description: "The authoritative server can answer from the records it holds for the zone. This example assumes a direct A record.",
      left: resolver, right: authority, path: dns, motion: "send", model: "envelope",
    },
    {
      title: "Receive the address",
      detail: "The server returns an A record and its time to live (TTL). We use 192.0.2.10 as an example address.",
      label: "A · 192.0.2.10",
      description: "The TTL tells the resolver how long it may reuse the answer. The address here comes from a range reserved for examples.",
      left: resolver, right: authority, path: dns, motion: "return", model: "envelope",
    },
    {
      title: "Return the answer",
      detail: "The resolver replies to the device and caches the result. The browser can now connect to the web server.",
      label: "192.0.2.10",
      description: "A later lookup may use the cached entry until its TTL expires. Connecting to the website is a separate network operation.",
      left: device, right: resolver, path: dns, motion: "return", model: "envelope",
    },
  ],
  websocket: [
    {
      title: "Request an upgrade",
      detail: "A live scores page sends an HTTP/1.1 request asking the server to switch this connection to WebSocket.",
      label: "Upgrade · websocket",
      description: "The browser includes Upgrade and Connection headers along with a WebSocket version and a fresh Sec-WebSocket-Key.",
      left: browser, right: liveServer, path: upgrade, motion: "send", model: "envelope",
    },
    {
      title: "Accept the switch",
      detail: "The server replies with 101 Switching Protocols. Once the browser validates the response, it can send WebSocket frames.",
      label: "101 Switching Protocols",
      description: "The browser checks the upgrade headers and Sec-WebSocket-Accept. This completes the opening handshake.",
      left: browser, right: liveServer, path: upgrade, motion: "return", model: "envelope",
    },
    {
      title: "Subscribe to scores",
      detail: "The green link stays open. The browser sends a text frame asking for updates about the final.",
      label: "subscribe:final",
      description: "The subscription command belongs to the scores app. WebSocket provides framing for text and binary messages.",
      left: browser, right: liveServer, path: socket, motion: "send", model: "chat",
    },
    {
      title: "Push the new score",
      detail: "A team scores. The server sends the new score immediately over the same connection. Either side can send at any time.",
      label: "Goal! 2–1",
      description: "The browser receives a message event and updates the scoreboard. Each update can arrive without a new HTTP request.",
      left: browser, right: liveServer, path: socket, motion: "return", model: "chat",
    },
    {
      title: "Exchange close frames",
      detail: "The server sends a Close frame after the match. The browser replies with Close, then the server closes the TCP connection.",
      label: "Close ↔ Close",
      description: "Either side can initiate closing. A Close frame can carry a status code and a short reason.",
      left: browser, right: liveServer, path: socket, motion: "close", model: "control",
    },
  ],
};
