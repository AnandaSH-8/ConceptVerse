import type { Metadata } from "next";
import { SidebarProvider } from "@/components/layout/sidebar-visibility";
import { Geist, Geist_Mono } from "next/font/google";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "ConceptVerse | 3D Engineering Concepts",
  description: "Immersive educational platform for exploring software engineering concepts in motion.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <SidebarProvider>{children}</SidebarProvider>
      </body>
    </html>
  );
}
