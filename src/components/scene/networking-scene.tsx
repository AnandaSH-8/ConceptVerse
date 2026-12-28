"use client";

import { networkSteps, type NetworkingConceptId } from "@/data/network-steps";
import type { ThemeMode } from "@/hooks/use-theme";
import { ExchangeScene } from "./education-scene";

export function NetworkingScene({ concept, theme }: {
  concept: NetworkingConceptId;
  theme: ThemeMode;
}) {
  return <ExchangeScene steps={networkSteps[concept]} theme={theme} />;
}
