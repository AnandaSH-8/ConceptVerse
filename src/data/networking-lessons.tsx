import { exampleTab, type Example } from "@/components/ui/example";
import type { InfoTab } from "@/types";

import { networkSteps, type NetworkingConceptId, type NetworkStep } from "./network-steps";

export type { NetworkingConceptId };

export type NetworkingLesson = {
  id: NetworkingConceptId;
  title: string;
  subtitle: string;
  chapter: string;
  previous: { label: string; href: string };
  next?: { label: string; href: string };
  stats: { label: string; value: string; detail: string }[];
  tabs: InfoTab[];
};

function StepList({ steps }: { steps: NetworkStep[] }) {
  return (
    <ol className="space-y-4 text-[var(--text-soft)]">
      {steps.map((step, index) => (
        <li key={step.title} className="flex gap-3">
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--brand-soft)] text-sm font-bold text-[var(--brand)]">
            {index + 1}
          </span>
          <div>
            <p className="font-semibold text-[var(--text)]">{step.title}</p>
            <p className="mt-1 leading-7">{step.detail}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function AnalogyMap({ rows }: { rows: [string, string][] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--panel-soft)] p-4">
      <table className="w-full min-w-[420px] text-left text-sm">
        <thead>
          <tr className="border-b border-[var(--border)] text-[var(--text)]">
            <th className="pb-3 pr-4 font-semibold">In the example</th>
            <th className="pb-3 font-semibold">In the protocol</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border)]">
          {rows.map(([analogy, concept]) => (
            <tr key={analogy}>
              <td className="py-3 pr-4 text-[var(--text-soft)]">{analogy}</td>
              <td className="py-3 font-medium text-[var(--text)]">{concept}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function InternalsList({ items }: { items: [string, string][] }) {
  return (
    <ul className="space-y-5 text-[var(--text-soft)]">
      {items.map(([term, body]) => (
        <li key={term}>
          <p className="font-semibold text-[var(--text)]">{term}</p>
          <p className="mt-1 leading-7">{body}</p>
        </li>
      ))}
    </ul>
  );
}

function SummaryList({ items }: { items: [string, string][] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {items.map(([title, detail]) => (
        <li key={title} className="rounded-2xl border border-[var(--border)] bg-[var(--panel-soft)] p-4">
          <p className="font-semibold text-[var(--text)]">{title}</p>
          <p className="mt-1 text-sm leading-6 text-[var(--text-soft)]">{detail}</p>
        </li>
      ))}
    </ul>
  );
}

function makeTabs({
  example,
  steps,
  analogyIntro,
  analogyRows,
  internals,
  summary,
}: {
  example: Example;
  steps: NetworkStep[];
  analogyIntro: string;
  analogyRows: [string, string][];
  internals: [string, string][];
  summary: [string, string][];
}): InfoTab[] {
  return [
    {
      id: "happening",
      label: "Explanation",
      content: <StepList steps={steps} />,
    },
    {
      id: "analogy",
      label: "Real-World Analogy",
      content: (
        <div className="space-y-5">
          <p className="leading-7 text-[var(--text-soft)]">{analogyIntro}</p>
          <AnalogyMap rows={analogyRows} />
        </div>
      ),
    },
    {
      id: "internals",
      label: "Internals",
      content: <InternalsList items={internals} />,
    },
    exampleTab(example),
    {
      id: "summary",
      label: "Summary",
      content: <SummaryList items={summary} />,
    },
  ];
}

const lessons: Record<NetworkingConceptId, NetworkingLesson> = {
  tcp: {
    id: "tcp",
    title: "TCP",
    subtitle: "The Transmission Control Protocol (TCP) gives two devices a reliable, ordered way to exchange data. If part of a file goes missing during a download, TCP can send that part again.",
    chapter: "Chapter 03",
    previous: { label: "Previous: HTTPS", href: "/https" },
    next: { label: "Next: UDP", href: "/udp" },
    stats: [
      { label: "Setup", value: "Three-way handshake", detail: "SYN → SYN-ACK → ACK" },
      { label: "Delivery", value: "Ordered byte stream", detail: "Sequence numbers track bytes" },
      { label: "Recovery", value: "Acknowledgments", detail: "Missing data can be retransmitted" },
      { label: "Best for", value: "Complete data", detail: "Web pages, files, and many APIs" },
    ],
    tabs: makeTabs({
      example: ["A file transfer sends nine bytes. The last segment goes missing.","1–3, 4–6 → ACK 7\n7–9 lost → timeout → retry 7–9 → ACK 10","Numbers are relative. ACK 10 means the receiving TCP stack has bytes through 9. Saving them to disk is a separate step."],
      steps: networkSteps.tcp,
      analogyIntro: "Think of a phone call where both people say hello before talking. As information is exchanged, each side confirms what it has heard so missing words can be repeated and the conversation stays in order.",
      analogyRows: [
        ["Starting the call", "SYN / SYN-ACK / ACK"],
        ["Numbered phrases", "Sequence numbers"],
        ["Saying what was heard", "Acknowledgments"],
        ["Repeating a missed phrase", "Retransmission"],
        ["The call itself", "A TCP connection"],
      ],
      internals: [
        ["TCP is connection-oriented", "The endpoints keep connection state and establish it with a three-way handshake before application data flows."],
        ["It provides a byte stream", "TCP preserves byte order, but it does not preserve application message boundaries. Applications define their own framing."],
        ["Sequence and acknowledgment numbers", "Sequence numbers identify positions in the stream. ACKs indicate which byte the receiver expects next."],
        ["Reliability has limits", "TCP retransmits unacknowledged data and detects corruption, but it cannot guarantee delivery if a connection or host fails."],
        ["Flow and congestion control", "TCP adjusts sending based on receiver capacity and network congestion. The blocks represent segments with relative byte numbers."],
      ],
      summary: [
        ["Handshake first", "SYN, SYN-ACK, ACK establish shared connection state."],
        ["Ordered stream", "Sequence numbers let the receiver restore byte order."],
        ["Acknowledged delivery", "Missing data can be retransmitted while the connection remains viable."],
        ["Not application messages", "TCP transports bytes; applications choose message boundaries."],
      ],
    }),
  },
  udp: {
    id: "udp",
    title: "UDP",
    subtitle: "The User Datagram Protocol (UDP) sends separate messages without guaranteeing that they arrive or stay in order. A live map can use a fresh location update even if an older one went missing.",
    chapter: "Chapter 04",
    previous: { label: "Previous: TCP", href: "/tcp" },
    next: { label: "Next: DNS", href: "/dns" },
    stats: [
      { label: "Setup", value: "No handshake", detail: "Send a datagram when ready" },
      { label: "Unit", value: "Independent datagrams", detail: "Each one carries its own boundaries" },
      { label: "Guarantees", value: "Best effort", detail: "No built-in retry or ordering" },
      { label: "Best for", value: "Low delay", detail: "Voice, games, and live media" },
    ],
    tabs: makeTabs({
      example: ["A live map sends numbered positions. Update 2 arrives before 1 and 3 never comes.","if (update.seq > latest) {\n  latest = update.seq\n  draw(update.position)\n}","The app discards stale positions using its own sequence field. UDP supplies no ordering."],
      steps: networkSteps.udp,
      analogyIntro: "Imagine mailing separate postcards. Each postcard has an address and arrives on its own. You do not set up a phone call first, and the postal service does not promise the cards arrive together or in order.",
      analogyRows: [
        ["One postcard", "One UDP datagram"],
        ["Address on the card", "IP address and UDP port"],
        ["Cards travel separately", "Datagrams are independent"],
        ["A card may be late or lost", "No built-in delivery or ordering guarantee"],
        ["Sender chooses what to do next", "Application may add its own recovery"],
      ],
      internals: [
        ["Connectionless", "UDP does not create per-connection state or run a transport handshake before sending."],
        ["Message boundaries remain", "Unlike TCP's byte stream, UDP delivers datagrams as separate units to the receiving application."],
        ["Small header", "UDP provides source and destination ports, a length, and a checksum; it does not implement retransmission, ordering, or congestion control."],
        ["Best effort is not always faster", "Avoiding transport setup can reduce overhead, but actual delay depends on the network and application."],
        ["Applications build what they need", "DNS, real-time media, and games may use UDP. Some applications add their own sequence numbers, retries, or congestion handling."],
      ],
      summary: [
        ["No connection handshake", "UDP sends datagrams without establishing transport state first."],
        ["Messages stay separate", "The receiver sees datagram boundaries."],
        ["No built-in reliability", "Loss, delay, or reordering is possible; UDP does not fix it."],
        ["Application chooses", "The application can accept best effort or add its own safeguards."],
      ],
    }),
  },
  dns: {
    id: "dns",
    title: "DNS",
    subtitle: "The Domain Name System (DNS) helps your browser find a website by name. It looks up an Internet Protocol (IP) address for a name like example.com so your device knows where to connect.",
    chapter: "Chapter 05",
    previous: { label: "Previous: UDP", href: "/udp" },
    next: { label: "Next: WebSocket", href: "/websocket" },
    stats: [
      { label: "Input", value: "Domain name", detail: "For example, example.com" },
      { label: "Lookup", value: "Resolver chain", detail: "Root → TLD → authoritative" },
      { label: "Output", value: "IP address", detail: "Used to contact the destination" },
      { label: "Speed", value: "Caching", detail: "Recent answers can be reused" },
    ],
    tabs: makeTabs({
      example: ["Inspect the IPv4 answer for a public name.","dig example.com A +noall +answer","The response includes a TTL in seconds. A cached answer may show a shorter remaining TTL. The IP in the scene is illustrative."],
      steps: networkSteps.dns,
      analogyIntro: "Finding a building by name is like asking an information desk. If the desk does not know the exact address, it asks increasingly specific directories until one lists the location, then brings the answer back.",
      analogyRows: [
        ["You asking for a place", "Device or browser"],
        ["Information desk", "Recursive resolver"],
        ["Broad directory", "Root DNS server"],
        ["City or district directory", "TLD DNS server"],
        ["Exact local listing", "Authoritative name server"],
        ["Street address", "IP address record"],
      ],
      internals: [
        ["Recursive and iterative work", "The client usually asks a recursive resolver for a complete answer. The resolver follows referrals by querying root, TLD, and authoritative servers."],
        ["DNS records", "A records map names to IPv4 addresses; AAAA records map names to IPv6 addresses. Other record types carry different information."],
        ["Delegation", "Root and TLD servers generally return referrals to the next name servers; they do not hold every host's final address."],
        ["Caching and TTL", "Resolvers cache records for their time-to-live, reducing repeated lookups. An answer may therefore come directly from cache."],
        ["Transport", "Classic DNS commonly uses UDP for small queries and may use TCP for larger or truncated responses and other DNS operations. DNS can also use encrypted transports."],
      ],
      summary: [
        ["Names become addresses", "DNS helps a device find where a named service can be reached."],
        ["Resolver follows referrals", "A recursive resolver can ask root, TLD, then authoritative servers."],
        ["Authoritative answer", "The domain's authoritative servers hold its records."],
        ["Cache saves work", "TTL controls how long many DNS answers may be reused."],
      ],
    }),
  },
  websocket: {
    id: "websocket",
    title: "WebSocket",
    subtitle: "WebSocket keeps a connection open so a browser and a server can send messages to each other at any time. A sports site can send a new score as soon as a team scores.",
    chapter: "Chapter 06",
    previous: { label: "Previous: DNS", href: "/dns" },
    next: { label: "Next: IP routing", href: "/learn/network-routing" },
    stats: [
      { label: "Start", value: "HTTP upgrade", detail: "Client requests a protocol switch" },
      { label: "Channel", value: "Persistent connection", detail: "Stays open between messages" },
      { label: "Direction", value: "Full duplex", detail: "Either side can send first" },
      { label: "Best for", value: "Live updates", detail: "Chat, collaboration, and dashboards" },
    ],
    tabs: makeTabs({
      example: ["Subscribe to live scores from a server that accepts a text command.","const ws = new WebSocket('wss://example.com/scores')\nws.onopen = () => ws.send('subscribe:final')\nws.onmessage = e => showScore(e.data)","Replace the sample URL with your service. Updates can arrive at any time until the channel closes."],
      steps: networkSteps.websocket,
      analogyIntro: "A normal web request is like sending a letter and waiting for a reply. A WebSocket is more like opening a phone line: after both sides connect, either can speak whenever something changes.",
      analogyRows: [
        ["Asking to open the phone line", "HTTP Upgrade request"],
        ["Agreeing to switch", "HTTP 101 response"],
        ["Open phone line", "Persistent WebSocket connection"],
        ["Speaking either way", "Client and server frames"],
        ["Hanging up", "Close frame and connection shutdown"],
      ],
      internals: [
        ["Handshake", "A WebSocket begins with an HTTP opening handshake. With HTTP/1.1, the client requests Upgrade and the server accepts with status 101."],
        ["Frames", "After the handshake, WebSocket messages travel in frames. Text and binary data can be exchanged over the established connection."],
        ["Full duplex", "Both endpoints can send independently over the open connection, which supports low-latency event-driven updates."],
        ["WebSocket is not HTTP polling", "The opening uses HTTP, but after switching protocols the connection carries WebSocket framing rather than a new HTTP request per update."],
        ["Security and transport", "Secure WebSocket uses WSS, which protects WebSocket traffic with TLS. Traditional WebSocket connections commonly use TCP underneath."],
      ],
      summary: [
        ["Starts with HTTP", "The opening handshake asks to upgrade the connection."],
        ["Stays open", "A persistent connection carries many later messages."],
        ["Either side can send", "Client and server exchange messages independently."],
        ["Useful for live data", "Avoids repeated request polling when updates are frequent."],
      ],
    }),
  },
};

export function getNetworkingLesson(id: NetworkingConceptId): NetworkingLesson {
  return lessons[id];
}

export function getNetworkingLessonIds(): NetworkingConceptId[] {
  return Object.keys(lessons) as NetworkingConceptId[];
}
