"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

const SidebarVisibility = createContext<{
  open: boolean;
  toggle: () => void;
} | null>(null);

export function SidebarProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(true);

  return (
    <SidebarVisibility.Provider value={{ open, toggle: () => setOpen(value => !value) }}>
      {children}
    </SidebarVisibility.Provider>
  );
}

export function useSidebarVisibility() {
  const visibility = useContext(SidebarVisibility);
  if (!visibility) throw new Error("Sidebar controls require SidebarProvider");
  return visibility;
}
