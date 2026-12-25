import { ToolId } from "@editor/types/toolId";

export interface ToolRecommendationDto {
  toolId: ToolId;
  score: number;
}

export const DEFAULT_RECOMMENDATION_LIMIT = 8;

/**
 * Local offline stub: remote usage-ranked tool recommendations have been removed.
 * Always returns `null` so callers fall back to the curated local list.
 */
export function useToolRecommendations(
  _contextTool: ToolId | null,
  _limit: number = DEFAULT_RECOMMENDATION_LIMIT,
): { recommendations: ToolRecommendationDto[] | null } {
  return { recommendations: null };
}
