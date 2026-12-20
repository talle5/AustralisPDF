export interface SharingEnabledResult {
  sharingEnabled: boolean;
  shareLinksEnabled: boolean;
}

/**
 * Returns whether file-sharing features are available.
 * Disabled in local-only builds without user accounts.
 */
export function useSharingEnabled(): SharingEnabledResult {
  return {
    sharingEnabled: false,
    shareLinksEnabled: false,
  };
}
