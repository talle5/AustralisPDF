import type { IconName } from "@editor/ui/Icon";

export interface CloudPickOptions {
  multiple?: boolean;
  accept?: string;
}

export interface CloudFilePicker {
  id: "googledrive" | "onedrive";
  icon: IconName;
  name: string;
  actionLabel: string;
  failedTitle: string;
  testId: string;
  isLoading: boolean;
  error: string | null;
  reconnectNeeded: boolean;
  clearError: () => void;
  openPicker: (options?: CloudPickOptions) => Promise<File[]>;
}

const NO_CLOUD_PICKERS: CloudFilePicker[] = [];

export function useCloudFilePickers(): CloudFilePicker[] {
  return NO_CLOUD_PICKERS;
}
