import React from "react";
import type { InfoTab } from "@/types";

export const httpChapterTabs: InfoTab[] = [
  {
    id: "explanation",
    label: "Explanation",
    content: (
      <div className="space-y-4 text-base leading-8 text-[var(--text-soft)]">
        <p>
          The client creates a request package containing the HTTP method, headers, cookies, and body.
          This package represents the intent of the user action, such as fetching, updating, or deleting
          data.
        </p>
        <p>
          TCP then handles the reliable delivery path. It ensures the message is packaged, transmitted,
          and acknowledged before the server processes the payload.
        </p>
        <p>
          Once the server receives the request, it computes the response and sends a new package back on
          the same reliable route.
        </p>
      </div>
    ),
  },
  {
    id: "analogy",
    label: "Real-world Analogy",
    content: (
      <div className="space-y-4 text-base leading-8 text-[var(--text-soft)]">
        <p className="font-medium text-[var(--text)]">Customer → Waiter → Kitchen → Food → Waiter → Customer</p>
        <p>
          The customer is the client, the waiter is the TCP transport layer, and the kitchen is the
          server. HTTP describes what the customer wants, while TCP guarantees the delivery of the order
          with care and reliability.
        </p>
      </div>
    ),
  },
  {
    id: "internals",
    label: "Internals",
    content: (
      <ul className="space-y-3 text-base leading-8 text-[var(--text-soft)]">
        <li>• HTTP expresses intent through verbs such as GET, POST, PUT, and DELETE.</li>
        <li>• TCP ensures reliable packet transport through sequencing, acknowledgements, and retries.</li>
        <li>• HTTP is app-level semantics; TCP is transport-level reliability.</li>
        <li>• The server turns the request into a response payload that flows back to the client.</li>
      </ul>
    ),
  },
  {
    id: "interview",
    label: "Interview Notes",
    content: (
      <div className="space-y-4 text-base leading-8 text-[var(--text-soft)]">
        <p>
          <span className="font-semibold text-[var(--text)]">Q:</span> Why do we need both HTTP and TCP?
        </p>
        <p>
          <span className="font-semibold text-[var(--text)]">A:</span> HTTP defines the request and
          response structure, while TCP handles guaranteed packet delivery.
        </p>
        <p>
          <span className="font-semibold text-[var(--text)]">Q:</span> What happens when packets are lost?
        </p>
        <p>
          <span className="font-semibold text-[var(--text)]">A:</span> TCP retransmits missing packets so
          the application receives complete data.
        </p>
      </div>
    ),
  },
  {
    id: "summary",
    label: "Summary",
    content: (
      <div className="space-y-4 text-base leading-8 text-[var(--text-soft)]">
        <p>
          HTTP and TCP work together: HTTP communicates intent, and TCP ensures the journey is reliable.
          Together, they form the core of the web request lifecycle.
        </p>
      </div>
    ),
  },
];
