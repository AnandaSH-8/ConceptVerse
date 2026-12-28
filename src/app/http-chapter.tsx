import { exampleTab } from "@/components/ui/example";
import React from "react";
import type { InfoTab } from "@/types";

export const httpChapterTabs: InfoTab[] = [
  {
    id: "explanation",
    label: "Explanation",
    content: (
      <div className="space-y-4 text-base leading-8 text-[var(--text-soft)]">
        <ol className="list-decimal space-y-2 pl-5">
          <li>A browser prepares an HTTP request with a method, target, headers and sometimes a body.</li>
          <li>The blue line represents an open TCP connection. The orange envelope is the request. TCP can split its bytes across several segments.</li>
          <li>The server reads the ordered bytes and handles the request. It can start while more data is arriving.</li>
          <li>The green envelope is the response. It carries the status, headers and, in this example, the HTML page.</li>
          <li>The browser reads the response. A TCP acknowledgment alone cannot tell it whether the request succeeded.</li>
        </ol>
      </div>
    ),
  },
  {
    id: "analogy",
    label: "Real-World Analogy",
    content: (
      <div className="space-y-4 text-base leading-8 text-[var(--text-soft)]">
        <p className="font-medium text-[var(--text)]">Customer → Waiter → Kitchen → Food → Waiter → Customer</p>
        <p>
          The customer is the client, the waiter is the TCP transport layer, and the kitchen is the
          server. HTTP describes what the customer wants, while TCP tracks the bytes and retries missing portions. A broken connection can still interrupt delivery.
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
        <li>• TCP delivers an ordered byte stream using sequence numbers, acknowledgments and retransmissions.</li>
        <li>• This example uses HTTP/1.1 over TCP. HTTP/3 uses QUIC over UDP.</li>
        <li>• The server turns the request into a response payload that flows back to the client.</li>
      </ul>
    ),
  },
  exampleTab([
    "Inspect a web server’s response headers over HTTP/1.1.",
    "curl --http1.1 -I http://example.com/",
    "The -I option requests headers with HEAD. Even a redirect is a valid HTTP response. Read its status line to see what the server decided.",
  ]),
  {
    id: "summary",
    label: "Summary",
    content: (
      <div className="space-y-4 text-base leading-8 text-[var(--text-soft)]">
        <p>
          HTTP defines the request and response. TCP delivers their bytes in order. In this example, the 200 OK status tells the browser that the request succeeded.
        </p>
      </div>
    ),
  },
];
