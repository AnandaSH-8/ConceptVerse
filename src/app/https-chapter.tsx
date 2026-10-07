import React from "react";
import type { InfoTab } from "@/types";

export const httpsChapterTabs: InfoTab[] = [
  {
    id: "explanation",
    label: "What's Happening",
    content: (
      <div className="space-y-5 text-base leading-8 text-[var(--text-soft)]">
        <p className="text-[var(--text)] font-medium text-lg">
          Step-by-step: How HTTPS secures communication
        </p>
        <ol className="space-y-3 list-none">
          {[
            {
              step: 1,
              title: "TCP Connection Established",
              body: "Before any security handshake, the Client opens a reliable TCP connection to the Server. This is the same transport channel HTTP uses — HTTPS simply adds TLS on top of it.",
            },
            {
              step: 2,
              title: "Client Hello",
              body: "The Client sends a \"Hello\" message declaring which TLS versions and encryption algorithms it supports. It also sends a random number used later in key generation.",
            },
            {
              step: 3,
              title: "Server Hello + TLS Certificate",
              body: "The Server selects the strongest algorithm both sides support, then sends back its own Hello and its TLS Certificate — a digital document containing the server's public key and identity.",
            },
            {
              step: 4,
              title: "Certificate Verification",
              body: "The Client checks the certificate against a list of trusted Certificate Authorities (CAs) pre-installed in the operating system or browser. If the certificate is valid and not expired, the server's identity is confirmed.",
            },
            {
              step: 5,
              title: "Session Key Created",
              body: "Both sides use asymmetric cryptography (the server's public key) to securely agree on a shared symmetric Session Key. This key is unique to this session and is never transmitted over the wire in plain form.",
            },
            {
              step: 6,
              title: "Transport Lane Secured",
              body: "The handshake completes. Both client and server now switch to symmetric encryption using the Session Key. The transport lane is now encrypted — all data from here is unreadable to anyone intercepting the traffic.",
            },
            {
              step: 7,
              title: "Encrypted HTTPS Request Travels",
              body: "The Client encrypts its HTTP request (method, headers, cookies, body) using the Session Key and hands it to TCP for delivery. The TCP vehicle carries the encrypted payload securely to the Server.",
            },
            {
              step: 8,
              title: "Server Decrypts and Processes",
              body: "The Server decrypts the arriving packet using its copy of the Session Key, revealing the original HTTP request. It then processes the request — querying data, executing logic — just like a plain HTTP server would.",
            },
            {
              step: 9,
              title: "Encrypted Response Returns",
              body: "The Server encrypts its HTTP response using the Session Key and hands it back to TCP. The vehicle returns the encrypted payload to the Client.",
            },
            {
              step: 10,
              title: "Secure Connection Complete",
              body: "The Client decrypts the response using the Session Key and reads the data. From the user's perspective, this entire 10-step process happens in milliseconds — and the padlock appears in the browser bar.",
            },
          ].map(({ step, title, body }) => (
            <li key={step} className="flex gap-4">
              <span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[rgba(59,130,246,0.12)] text-[11px] font-bold text-[#60a5fa]">
                {step}
              </span>
              <div>
                <p className="font-semibold text-[var(--text)]">{title}</p>
                <p className="mt-0.5">{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    ),
  },
  {
    id: "analogy",
    label: "Real-World Analogy",
    content: (
      <div className="space-y-6 text-base leading-8 text-[var(--text-soft)]">
        <p className="text-[var(--text)] font-semibold text-lg">
          Sending Confidential Documents in a Locked Briefcase
        </p>
        <p>
          Imagine you (the <strong className="text-[var(--text)]">Client</strong>) need to send highly confidential
          business documents to a colleague across the city (the <strong className="text-[var(--text)]">Server</strong>).
          Instead of placing them in an open envelope, you use a professional secure courier service.
        </p>

        <div className="rounded-2xl border border-[rgba(59,130,246,0.2)] bg-[rgba(59,130,246,0.06)] p-5 space-y-4">
          <p className="font-medium text-[var(--text)]">How the analogy maps to HTTPS:</p>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--border)]">
                <th className="pb-2 text-left font-semibold text-[var(--text)]">Analogy</th>
                <th className="pb-2 text-left font-semibold text-[var(--text)]">HTTPS Concept</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {[
                ["You (sender)", "Client / Browser"],
                ["Colleague (receiver)", "Server"],
                ["Courier service", "TCP transport layer"],
                ["Colleague's official ID card", "TLS Certificate"],
                ["Checking the ID with a trusted authority", "Certificate Verification"],
                ["Agreed secret lock combination", "Session Key"],
                ["Locked security briefcase", "Encrypted HTTPS packet"],
                ["Anyone intercepting the briefcase", "Eavesdropper / Man-in-the-Middle"],
              ].map(([a, b]) => (
                <tr key={a}>
                  <td className="py-2 pr-4 text-[var(--text-soft)]">{a}</td>
                  <td className="py-2 font-medium text-[var(--text)]">{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="space-y-3">
          <p>
            <strong className="text-[var(--text)]">Step 1 — Verifying identity:</strong> Before handing over the briefcase, the courier presents
            your colleague&apos;s official government ID (<strong className="text-[var(--text)]">TLS Certificate</strong>).
            You verify it against a trusted authority (the government — a <strong className="text-[var(--text)]">Certificate Authority</strong>).
            Satisfied, you proceed.
          </p>
          <p>
            <strong className="text-[var(--text)]">Step 2 — Creating the lock combination:</strong> You and your colleague agree
            on a secret combination for the briefcase lock (<strong className="text-[var(--text)]">Session Key</strong>).
            This agreement itself happens in a secure way — the combination is never shouted in public.
          </p>
          <p>
            <strong className="text-[var(--text)]">Step 3 — Sending securely:</strong> You place the documents in the briefcase
            and lock it (<strong className="text-[var(--text)]">Encryption</strong>). Even if someone intercepts the courier,
            they cannot open the briefcase without the combination. Your colleague receives it, opens it with their copy
            of the key, and reads the documents safely.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "internals",
    label: "Internals",
    content: (
      <div className="space-y-6 text-base leading-8 text-[var(--text-soft)]">
        <p className="text-[var(--text)] font-semibold text-lg">Under the Hood</p>

        <ul className="space-y-5">
          {[
            {
              term: "TLS Handshake",
              body: "TLS (Transport Layer Security) is the protocol that secures the connection. The handshake is a multi-step negotiation at the start of every HTTPS session where the client and server agree on cipher suites, exchange keys, and verify identities.",
            },
            {
              term: "Client Hello",
              body: "The first message in the TLS handshake. The Client advertises supported TLS versions (e.g., TLS 1.3), a list of supported cipher suites (e.g., AES-GCM), and a randomly generated nonce used later in key derivation.",
            },
            {
              term: "Server Hello",
              body: "The Server selects the strongest options it supports from the Client Hello, confirms them, and sends its own nonce. It then sends its TLS Certificate so the client can verify the server's identity.",
            },
            {
              term: "Certificate Verification",
              body: "The Client inspects the certificate's digital signature, checks it was issued by a trusted CA (Certificate Authority), verifies the domain name matches, and ensures the certificate has not expired or been revoked.",
            },
            {
              term: "Session Key Creation",
              body: "In TLS 1.3 the client generates an ephemeral key pair and sends the public key. Both sides compute the same shared secret using Diffie-Hellman key exchange — this becomes the Session Key. It is symmetric, fast, and unique to this session.",
            },
            {
              term: "Symmetric Encryption",
              body: "After the handshake, all HTTP data is encrypted/decrypted using the Session Key with AES (Advanced Encryption Standard). Symmetric encryption is orders of magnitude faster than asymmetric and is ideal for bulk data transfer.",
            },
            {
              term: "Why HTTPS still uses HTTP internally",
              body: "HTTPS is not a separate application protocol. It is simply HTTP with an added TLS layer. The HTTP request (GET, POST, headers, body) is formatted exactly as in plain HTTP — TLS just encrypts it before it leaves the machine.",
            },
            {
              term: "Why HTTPS still uses TCP",
              body: "TLS sits above TCP in the protocol stack. TCP guarantees ordered, reliable delivery of packets. TLS uses this guarantee to ensure its own handshake messages and encrypted records arrive intact and in order.",
            },
            {
              term: "HTTP vs HTTPS",
              body: "HTTP transmits data as plaintext — anyone on the network can read it. HTTPS encrypts all data in transit, verifies the server's identity via a certificate, and prevents tampering with the content. The only overhead is the handshake (< 1 ms on modern hardware with TLS 1.3).",
            },
          ].map(({ term, body }) => (
            <li key={term} className="flex gap-4">
              <span className="mt-1 shrink-0 text-[#60a5fa]">•</span>
              <div>
                <p className="font-semibold text-[var(--text)]">{term}</p>
                <p className="mt-0.5">{body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    ),
  },
  {
    id: "summary",
    label: "Summary",
    content: (
      <div className="space-y-6 text-base leading-8 text-[var(--text-soft)]">
        <p className="text-[var(--text)] font-semibold text-lg">Key Takeaways</p>

        <ul className="space-y-3">
          {[
            ["HTTPS = HTTP + TLS", "HTTPS is not a new protocol — it layers TLS security on top of standard HTTP."],
            ["Data is encrypted in transit", "All payload, headers, and cookies are encrypted. Eavesdroppers on the network see only ciphertext."],
            ["Certificate verifies server identity", "The TLS Certificate prevents man-in-the-middle attacks by proving you are talking to the real server."],
            ["Session Key enables fast encryption", "After the handshake, symmetric AES encryption with the Session Key handles bulk data at near-zero overhead."],
            ["Prevents eavesdropping and tampering", "TLS provides confidentiality (encryption), integrity (message authentication codes), and authenticity (certificate)."],
            ["Still uses TCP", "TLS relies on TCP for reliable packet delivery. It does not replace TCP — it sits on top of it."],
            ["TLS 1.3 handshake is near-instant", "Modern TLS 1.3 completes in a single round-trip (1-RTT), making the security overhead imperceptible to users."],
          ].map(([title, desc]) => (
            <li key={title} className="rounded-2xl border border-[rgba(59,130,246,0.18)] bg-[rgba(59,130,246,0.06)] px-4 py-3">
              <p className="font-semibold text-[var(--text)]">{title}</p>
              <p className="mt-0.5 text-sm">{desc}</p>
            </li>
          ))}
        </ul>
      </div>
    ),
  },
];
