"use client";

import { useEffect } from "react";

export type ThemeMode = "dark";

export function useTheme() {
  useEffect(() => {
    document.documentElement.dataset.theme = "dark";
    document.documentElement.style.colorScheme = "dark";
    try {
      window.localStorage.removeItem("conceptverse-theme");
    } catch {
      // The fixed dark theme does not depend on browser storage being available.
    }
  }, []);

  return { theme: "dark" as const };
}
