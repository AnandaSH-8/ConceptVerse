import type { Chapter } from "@/types";
import { learningLessons } from "@/data/learning-lessons";

const networking = [
  ["http", "HTTP"], ["https", "HTTPS"], ["tcp", "TCP"],
  ["udp", "UDP"], ["dns", "DNS"], ["websocket", "WebSocket"],
];

const lessons = learningLessons.map(lesson => ({
  id: lesson.id,
  title: lesson.title,
  category: lesson.section,
  group: lesson.group,
}));

export const chapters: Chapter[] = [
  ...lessons.filter(l => l.category === "Introduction"),
  ...networking.map(([id, title]) => ({ id, title, category: "Networking" })),
  ...lessons.filter(l => l.category !== "Introduction"),
].map(chapter => ({
  ...chapter,
  duration: "8 min",
  progress: 0,
  isActive: chapter.id === "http",
}));

export function routeFor(id: string) {
  if (id === "intro") return "/";
  return networking.some(([slug]) => slug === id) ? `/${id}` : `/learn/${id}`;
}
