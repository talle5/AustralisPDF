export interface ToolRecommendationDto {
  toolKey: string;
  score: number;
}

export function resetToolRecommendationsAvailabilityForTests(): void {
  // No-op in local client-side mode.
}

/**
 * Local client-side build has no recommendation backend; callers fall back to
 * the static recommended tool list.
 */
export async function fetchToolRecommendations(
  _currentTool: string | null,
  _limit = 6,
): Promise<ToolRecommendationDto[] | null> {
  return null;
}

/** No-op in local client-side mode. */
export async function recordToolUsage(
  _toolKey: string,
  _priorChains: string[][] = [],
): Promise<void> {
  // No external usage tracking.
}
