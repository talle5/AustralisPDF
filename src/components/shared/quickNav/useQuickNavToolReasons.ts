import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { getDisabledLabel } from "@editor/components/tools/fullscreen/shared";
import type {
  QuickNavToolReasons,
  QuickNavEntryId,
} from "@editor/contexts/QuickNavHostContext";

/** Shared signing is a feature toggle rather than an endpoint, so it has its own cause. */
type EndpointCause = "missingDependency" | "disabledByAdmin";
type Cause = EndpointCause | "groupSigningOff";
type Causes = Partial<Record<QuickNavEntryId, Cause>>;
const CAUSES: Cause[] = [
  "missingDependency",
  "disabledByAdmin",
  "groupSigningOff",
];

/** Causes, not sentences, so a language change can't resurrect stale text. */
const STORAGE_KEY = "stirling.quickNav.toolCauses";

function readRemembered(): Causes | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }
    const known = Object.entries(parsed as Record<string, unknown>).filter(
      ([, cause]) => CAUSES.includes(cause as Cause),
    ) as [QuickNavEntryId, Cause][];
    return Object.fromEntries(known);
  } catch {
    return null;
  }
}

function remember(causes: Causes): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(causes));
  } catch {
    // Won't survive the next reload.
  }
}

/** Why a rail entry can't be used. Null means no answer yet, an empty map nothing wrong. */
export function useQuickNavToolReasons(): QuickNavToolReasons | null {
  const { t } = useTranslation();

  // Read once: later reads would fight the live answer.
  const [remembered] = useState(readRemembered);
  const causes = remembered;

  return useMemo(() => {
    if (!causes) return null;
    const reasons: QuickNavToolReasons = {};
    for (const entry of Object.keys(causes) as QuickNavEntryId[]) {
      const cause = causes[entry];
      if (cause === "groupSigningOff") {
        // The tool's own wording, minus the full stop.
        reasons[entry] = t(
          "sharedSign.disabledBody",
          "Collaborative signing isn't enabled on this server.",
        ).replace(/\.\s*$/, "");
        continue;
      }
      if (!cause) continue;
      // These labels normally sit in front of a tool name, hence the trailing colon.
      const { key, fallback } = getDisabledLabel(cause);
      reasons[entry] = t(key, fallback).replace(/:\s*$/, "");
    }
    return reasons;
  }, [causes, t]);
}
