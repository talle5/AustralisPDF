import { useAppConfig } from "@editor/contexts/AppConfigContext";

export const useBaseUrl = (): string => {
  const { config } = useAppConfig();
  if (config?.baseUrl) return config.baseUrl;
  return typeof window !== "undefined" ? window.location.origin : "";
};
