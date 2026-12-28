"use client";

import { ExchangeScene, type ExchangeProps, type ExchangeStep } from "./education-scene";

const steps: ExchangeStep[] = [
  {
    title: "Open a connection",
    detail: "The browser connects to the server over TCP. Both sides are ready to start the TLS handshake.",
    object: "tcp",
  },
  {
    title: "Send ClientHello",
    detail: "The browser sends its supported TLS options and a public key share to the server.",
    object: "hello",
    motion: "send",
  },
  {
    title: "Receive the certificate",
    detail: "The server replies with its settings and key share, then sends its certificate and a signature.",
    object: "certificate",
    motion: "return",
  },
  {
    title: "Verify the server",
    detail: "The browser checks the hostname, trust chain, dates and signature before continuing.",
    object: "certificate",
    motion: "verify",
  },
  {
    title: "Derive traffic keys",
    detail: "Each side calculates keys locally. A different key protects each direction of the conversation.",
    object: "keys",
  },
  {
    title: "Finish the handshake",
    detail: "Both sides confirm the handshake. The lock shows that TLS now protects the HTTP messages.",
    object: "tls",
    protected: true,
  },
  {
    title: "Send an encrypted request",
    detail: "The browser requests the home page. TLS encrypts the request before TCP carries it to the server.",
    object: "request",
    motion: "send",
    protected: true,
  },
  {
    title: "Process the request",
    detail: "The server checks and decrypts the message, reads GET / and prepares the page.",
    object: "server",
    protected: true,
  },
  {
    title: "Return encrypted data",
    detail: "The server encrypts the 200 OK response and the page content. TCP carries the bytes back.",
    object: "response",
    motion: "return",
    protected: true,
  },
  {
    title: "Display the page",
    detail: "The browser verifies and decrypts the response, then renders the page. It can reuse this connection.",
    object: "client",
    protected: true,
  },
];

export function HttpsScene(props: ExchangeProps) {
  return <ExchangeScene {...props} steps={steps} />;
}
