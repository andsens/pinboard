import { useSettings } from "@getpaseo/plugin/client";
import { useEffect } from "react";
import { type SplitSide, layoutSettings } from "../shared/contracts";

const FALLBACK: SplitSide = "right";
let lastRead: SplitSide | null = null;

export function SplitSideMirror() {
  const settings = useSettings(layoutSettings);
  const split = settings.status === "ready" ? settings.values.split : null;
  const error = settings.status === "error" || settings.status === "invalid" ? settings.error : null;
  useEffect(() => {
    if (split) lastRead = split;
  }, [split]);
  useEffect(() => {
    if (error) console.warn(`[pinboard] reading the split side failed, the board opens on the ${lastRead ?? FALLBACK}:`, error);
  }, [error]);
  return null;
}

export function splitSide(): SplitSide {
  if (!lastRead) console.warn(`[pinboard] the split side has not been read yet, the board opens on the ${FALLBACK}`);
  return lastRead ?? FALLBACK;
}
