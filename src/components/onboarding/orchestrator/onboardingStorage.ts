const STORAGE_PREFIX = "onboarding";
const ONBOARDING_COMPLETED_KEY = `${STORAGE_PREFIX}::completed`;

// Per-flow persistence lives under a single namespace so completion state
// composes across build flavors and, in future, checklist-style flows that
// track individual step completion (see getFlowProgress).
const flowProgressKey = (flowId: string) =>
  `${STORAGE_PREFIX}::flow::${flowId}::progress`;

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

/** Completed step ids for a checklist-style flow, in completion order. */
export function getFlowProgress(flowId: string): string[] {
  const value = readJson<string[]>(flowProgressKey(flowId), []);
  return Array.isArray(value) ? value : [];
}

export function isOnboardingCompleted(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(ONBOARDING_COMPLETED_KEY) === "true";
  } catch {
    return false;
  }
}

export function markOnboardingCompleted(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(ONBOARDING_COMPLETED_KEY, "true");
  } catch (error) {
    console.error(
      "[onboardingStorage] Error marking onboarding as completed:",
      error,
    );
  }
}

export function migrateFromLegacyPreferences(): void {
  if (typeof window === "undefined") return;

  const migrationKey = `${STORAGE_PREFIX}::migrated`;

  try {
    // Skip if already migrated
    if (localStorage.getItem(migrationKey) === "true") return;

    const prefsRaw = localStorage.getItem("stirlingpdf_preferences");
    if (prefsRaw) {
      const prefs = JSON.parse(prefsRaw) as Record<string, unknown>;

      // If user had completed onboarding in old system, mark new system as complete
      if (
        prefs.hasCompletedOnboarding === true ||
        prefs.hasSeenIntroOnboarding === true
      ) {
        markOnboardingCompleted();
      }
    }

    // Mark migration complete
    localStorage.setItem(migrationKey, "true");
  } catch {
    // If migration fails, onboarding will show again - safer than hiding it
  }
}
