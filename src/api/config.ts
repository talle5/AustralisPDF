import { getSimulatedAppConfig } from "@editor/testing/serverExperienceSimulations";
import type { AppConfig } from "@editor/types/appConfig";
import type { EndpointAvailabilityDetails } from "@editor/types/endpointAvailability";

/** Local client-side default configuration (no external backend). */
export const DEFAULT_APP_CONFIG: AppConfig = {
  enableLogin: false,
  storageEnabled: false,
  storageSharingEnabled: false,
  storageShareLinksEnabled: false,
  storageGroupSigningEnabled: false,
  enableAnalytics: false,
  enableScarf: false,
};

export async function fetchAppConfig(): Promise<AppConfig> {
  const simulated = getSimulatedAppConfig();
  if (simulated) return simulated;
  return DEFAULT_APP_CONFIG;
}

export type EndpointAvailabilityMap = Record<
  string,
  EndpointAvailabilityDetails
>;

export async function fetchEndpointsAvailability(): Promise<EndpointAvailabilityMap> {
  return {};
}

export async function fetchEndpointEnabled(_endpoint: string): Promise<boolean> {
  return true;
}

export interface FooterInfo {
  analyticsEnabled?: boolean;
  termsAndConditions?: string;
  privacyPolicy?: string;
  accessibilityStatement?: string;
  cookiePolicy?: string;
  impressum?: string;
}

export async function fetchFooterInfo(): Promise<FooterInfo> {
  return { analyticsEnabled: false };
}

export async function fetchGroupEnabled(_group: string): Promise<boolean> {
  return true;
}
