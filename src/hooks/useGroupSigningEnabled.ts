/**
 * Returns whether the shared (group) signing feature is available.
 * Server-backed collaborative signing is disabled in client-only mode.
 */
export function useGroupSigningEnabled(): boolean {
  return useGroupSigningState().enabled;
}

/** Always settled as disabled in client-only mode. */
export function useGroupSigningState(): { enabled: boolean; settled: boolean } {
  return {
    enabled: false,
    settled: true,
  };
}
