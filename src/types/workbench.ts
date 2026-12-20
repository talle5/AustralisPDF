// Define workbench values once as source of truth
export const BASE_WORKBENCH_TYPES = [
  "viewer",
  // Multi-file page editor: every open PDF as its own track of pages.
  "pageEditor",
  "fileEditor",
  "myFiles",
  "signing",
] as const;

export type BaseWorkbenchType = (typeof BASE_WORKBENCH_TYPES)[number];

// Workbench types including custom views
export type WorkbenchType = BaseWorkbenchType | `custom:${string}`;

export const getDefaultWorkbench = (): WorkbenchType => "viewer";

export const isBaseWorkbench = (
  value: WorkbenchType,
): value is BaseWorkbenchType => {
  return BASE_WORKBENCH_TYPES.includes(value as BaseWorkbenchType);
};
