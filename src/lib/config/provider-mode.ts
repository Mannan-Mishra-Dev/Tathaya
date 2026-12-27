import type { ProviderMode } from "@prisma/client";
import { getEnv } from "./env";

export type ResolvedProviderMode = "live" | "mock";

export function getConfiguredProviderMode(): ProviderMode {
  const mode = process.env.PROVIDER_MODE ?? getEnv().PROVIDER_MODE;
  if (mode === "live" || mode === "mock" || mode === "auto") return mode;
  return "auto";
}

export function resolveProviderMode(hasLiveKey: boolean): ResolvedProviderMode {
  const mode = getConfiguredProviderMode();
  if (mode === "live") return hasLiveKey ? "live" : "mock";
  if (mode === "mock") return "mock";
  return hasLiveKey ? "live" : "mock";
}

export function recordProviderModes(modes: Record<string, ResolvedProviderMode>): ProviderMode {
  const values = Object.values(modes);
  if (values.every((m) => m === "mock")) return "mock";
  if (values.every((m) => m === "live")) return "live";
  return "auto";
}
