"use client";

import { useSyncExternalStore } from "react";

export type ThemeMode = "dark" | "light";

const eventName = "conceptverse-theme";

function current(): ThemeMode {
  try {
    return localStorage.getItem(eventName) === "light" ? "light" : "dark";
  } catch {
    return document.documentElement.dataset.theme === "light" ? "light" : "dark";
  }
}

function subscribe(update: () => void) {
  const sync = () => {
    document.documentElement.dataset.theme = current();
    update();
  };
  sync();
  window.addEventListener(eventName, sync);
  window.addEventListener("storage", sync);
  return () => {
    window.removeEventListener(eventName, sync);
    window.removeEventListener("storage", sync);
  };
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, current, () => "dark" as const);
  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem(eventName, next); } catch { /* session only */ }
    window.dispatchEvent(new Event(eventName));
  }
  return { theme, toggle };
}
