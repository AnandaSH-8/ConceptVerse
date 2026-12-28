import { exampleTab } from "@/components/ui/example";
import React from "react";
import type { InfoTab } from "@/types";

export const httpsChapterTabs: InfoTab[] = [
  {
    id: "explanation",
    label: "Explanation",
    content: (
      <div className="space-y-5 text-base leading-8 text-[var(--text-soft)]">
        <p className="text-[var(--text)] font-medium text-lg">
          How HTTPS protects the page request
        </p>
        <ol className="space-y-3 list-none">
          {[
            {
              step: 1,
              title: "TCP Connection Established",
              body: "This example follows a new HTTP/1.1 connection over TCP with TLS 1.3.",
            },
            {
              step: 2,
              title: "Client Hello",
              body: "The browser offers supported options and an ephemeral public key share.",
            },
            {
              step: 3,
              title: "Server Hello + TLS Certificate",
              body: "The server chooses compatible options and sends its own share. Both sides derive handshake keys. The server then sends its certificate and a signature inside protected handshake messages.",
            },
            {
              step: 4,
              title: "Certificate Verification",
              body: "The browser checks the certificate chain, hostname and validity period. It verifies the signature over the handshake to confirm the server controls the private key.",
            },
            {
              step: 5,
              title: "Derive traffic keys",
              body: "Each endpoint derives matching traffic keys locally, with separate keys for each direction. The gold symbols represent local calculations.",
            },
            {
              step: 6,
              title: "Finish the TLS handshake",
              body: "Finished messages confirm the handshake. The padlock represents the protection TLS gives each message. Addresses, sizes and timing can still be visible.",
            },
            {
              step: 7,
              title: "Encrypted HTTPS Request Travels",
              body: "TLS protects the request headers and body before TCP carries the bytes.",
            },
            {
              step: 8,
              title: "Server Decrypts and Processes",
              body: "The server verifies and decrypts records, reads the HTTP request and processes it.",
            },
            {
              step: 9,
              title: "Encrypted Response Returns",
              body: "The server protects the response with its sending key and writes it back to TCP.",
            },
            {
              step: 10,
              title: "Display the page",
              body: "The browser authenticates and decrypts the records, then renders the page. More requests can reuse this connection.",
            },
          ].map(({ step, title, body }) => (
            <li key={step} className="flex gap-4">
              <span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--brand-soft)] text-sm font-bold text-[var(--brand)]">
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
          <table className="w-full table-fixed text-sm break-words">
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
                ["Locked security briefcase", "Encrypted TLS record"],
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
              body: "TLS negotiates connection parameters, authenticates the server in this example and establishes secrets for protected communication.",
            },
            {
              term: "Client Hello",
              body: "ClientHello advertises versions and cipher suites. In this walkthrough it also includes a fresh key share.",
            },
            {
              term: "Server Hello",
              body: "ServerHello selects parameters and supplies the server share. Later handshake messages are encrypted.",
            },
            {
              term: "Certificate Verification",
              body: "Certificate validation checks trust, time and the requested hostname. CertificateVerify binds the handshake to the certified key.",
            },
            {
              term: "Session Key Creation",
              body: "The ephemeral key agreement produces a shared secret. TLS uses a key schedule and the handshake transcript to derive distinct handshake and application traffic secrets.",
            },
            {
              term: "Symmetric Encryption",
              body: "Authenticated encryption such as AES-GCM or ChaCha20-Poly1305 protects confidentiality and detects tampering.",
            },
            {
              term: "Why HTTPS still uses HTTP internally",
              body: "HTTP methods and response semantics still apply inside TLS.",
            },
            {
              term: "Why HTTPS still uses TCP",
              body: "In this example TCP supplies ordered bytes. HTTP/3 instead uses QUIC with TLS 1.3 over UDP.",
            },
            {
              term: "HTTP vs HTTPS",
              body: "Handshake latency depends on network round trips and connection reuse. Encryption also consumes CPU time.",
            },
          ].map(({ term, body }) => (
            <li key={term} className="flex gap-4">
              <span className="mt-1 shrink-0 text-[var(--brand)]">•</span>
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
  exampleTab(["Check an HTTPS response using certificate verification.", "curl --http1.1 -I https://example.com/", "The status comes from HTTP after TLS succeeds. A certificate error can stop the exchange before any HTTP status arrives."]),
  {
    id: "summary",
    label: "Summary",
    content: (
      <div className="space-y-6 text-base leading-8 text-[var(--text-soft)]">
        <p className="text-[var(--text)] font-semibold text-lg">Key Takeaways</p>

        <ul className="space-y-3">
          {[
            ["HTTPS = HTTP + TLS", "HTTPS carries HTTP messages over a connection protected by TLS."],
            ["Server authentication", "The client checks a certificate and proof of private key possession."],
            ["Traffic keys", "Both endpoints derive keys locally and use them to protect HTTP data."],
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
