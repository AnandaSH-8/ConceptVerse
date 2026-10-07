import type { Chapter } from "@/types";
import { learningLessons } from "@/data/learning-lessons";

export const chapters: Chapter[] = [
  {
    id: "http",
    title: "HTTP Requests",
    category: "Networking",
    duration: "12 min",
    progress: 82,
    isActive: true,
  },
  {
    id: "tcp",
    title: "TCP - Reliable Delivery",
    category: "Transport",
    duration: "10 min",
    progress: 0,
  },
  {
    id: "udp",
    title: "UDP - Lightweight Datagrams",
    category: "Transport",
    duration: "8 min",
    progress: 0,
  },
  {
    id: "dns",
    title: "DNS Resolution",
    category: "Infrastructure",
    duration: "8 min",
    progress: 41,
  },
  {
    id: "browser",
    title: "Browser Rendering",
    category: "Frontend",
    duration: "15 min",
    progress: 26,
  },
  {
    id: "react",
    title: "React Reconciliation",
    category: "UI",
    duration: "18 min",
    progress: 12,
  },
  {
    id: "https",
    title: "HTTPS - Secure Communication",
    category: "Security",
    duration: "16 min",
    progress: 0,
  },
  {
    id: "websocket",
    title: "WebSocket - Live Communication",
    category: "Application Protocol",
    duration: "10 min",
    progress: 0,
  },
  ...learningLessons.map((lesson) => ({
    id: lesson.id,
    title: lesson.title,
    category: lesson.section,
    duration: "8 min",
    progress: 0,
  })),
];
