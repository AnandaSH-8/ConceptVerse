import type { ReactNode } from "react";

export interface Chapter {
  id: string;
  title: string;
  category: string;
  group?: string;
  duration: string;
  progress: number;
  isActive?: boolean;
}

export interface InfoTab {
  id: string;
  label: string;
  content: ReactNode;
}
