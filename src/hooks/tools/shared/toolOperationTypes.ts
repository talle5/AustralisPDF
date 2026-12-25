import { lazy, type ComponentType } from "react";
import { StirlingFile } from "@editor/types/fileContext";
import { ToolId } from "@editor/types/toolId";
import type { ProcessingProgress } from "@editor/hooks/tools/shared/useToolState";

export type { ProcessingProgress };

/**
 * Reason the execute button is disabled. Resolved to a translated tooltip by OperationButton.
 * null means the button is enabled.
 */
export type ExecuteDisabledReason =
  | "endpointUnavailable"
  | "filesLoading"
  | "noFiles"
  | "invalidParams"
  | "viewerMode"
  | null;

/**
 * Result from a local tool processor with optional metadata about input consumption.
 */
export interface CustomProcessorResult {
  /** Processed output files */
  files: File[];
  /**
   * When true, marks all input files as successfully consumed regardless of output count.
   * Use when operation combines N inputs into fewer outputs (e.g., 3 images → 1 PDF).
   * When false/undefined, uses filename-based mapping to determine which inputs succeeded.
   */
  consumedAllInputs?: boolean;
}

/**
 * Unified configuration for local client-side tool operations.
 */
export interface ToolOperationConfig<TParams = void> {
  /** Operation identifier for tracking and logging */
  operationType: ToolId;

  /** Local processing logic returning output files and consumption metadata */
  customProcessor: (
    params: TParams,
    files: File[],
  ) => Promise<CustomProcessorResult>;

  /** Prefix added to processed filenames (e.g., 'compressed_', 'split_') */
  filePrefix?: string;

  /** Extract user-friendly error messages from processing errors */
  getErrorMessage?: (error: unknown) => string;

  /** Default parameter values for automation */
  defaultParameters?: TParams;

  /**
   * Whether these parameters are complete enough to run. The same predicate a tool gives
   * `useBaseParameters` as its `validateFn`, so the Run button in the editor and anything composing
   * the tool without rendering it agree on what "configured" means.
   */
  validateParams?: (params: TParams) => boolean;

  /**
   * If true, success implies all input files were successfully processed.
   * Use this for tools like Automate or Merge where Many-to-One relationships exist
   * and exact input-output mapping is difficult.
   */
  consumesAllInputs?: boolean;
}

/**
 * Define a local tool's operation config.
 */
export function defineTool<TParams>(
  config: ToolOperationConfig<TParams>,
): ToolOperationConfig<TParams> {
  return config;
}

/** Backwards-compatible alias for {@link defineTool}. */
export const defineCustomTool = defineTool;

/**
 * One generic source-of-truth for the props every automation settings component
 * accepts: the tool's parameters plus a typed change handler.
 */
export interface ToolAutomationSettingsProps<TParams> {
  parameters: TParams;
  onParameterChange: <K extends keyof TParams>(
    key: K,
    value: TParams[K],
  ) => void;
  disabled?: boolean;
}

/**
 * Erased parameter shape stored in the registry. Spreadable and callable, so
 * consumers can merge defaults and invoke customProcessor without per-tool type knowledge.
 */
export type ErasedToolParams = Record<string, unknown>;
export type RegistryToolOperationConfig = ToolOperationConfig<ErasedToolParams>;
export type RegistryAutomationSettings = ComponentType<
  ToolAutomationSettingsProps<ErasedToolParams>
> | null;

/**
 * Store a tool's typed operationConfig in the registry. The input is validated as
 * a real ToolOperationConfig<TParams>, then TParams is erased here. TParams is
 * invariant in ToolOperationConfig, so the erasure cannot be a plain assignment;
 * the `as unknown as` is the localized existential boundary.
 */
export function asRegistryConfig<TParams>(
  config: ToolOperationConfig<TParams>,
): RegistryToolOperationConfig {
  return config as unknown as RegistryToolOperationConfig;
}

/**
 * Lazily load a tool's automation settings component for the registry. The loaded
 * component is validated against ToolAutomationSettingsProps<TParams> (inferred
 * from the module), then erased to the registry's shared props shape.
 */
export function lazySettings<TParams>(
  loader: () => Promise<{
    default: ComponentType<ToolAutomationSettingsProps<TParams>>;
  }>,
): RegistryAutomationSettings {
  return lazy(loader) as unknown as RegistryAutomationSettings;
}

/**
 * Complete tool operation interface returned by useToolOperation.
 */
export interface ToolOperationHook<TParams = void> {
  // State
  files: File[];
  thumbnails: string[];
  isGeneratingThumbnails: boolean;
  downloadUrl: string | null;
  downloadFilename: string;
  downloadLocalPath?: string | null;
  outputFileIds?: string[] | null;
  isLoading: boolean;
  status: string;
  errorMessage: string | null;
  progress: ProcessingProgress | null;
  willUseCloud?: boolean;

  // Actions
  /** Non-empty inputs accepted for the current params, using FileContext's protection metadata.
   * Operations with their own execution path can omit this to retain their own selection rules. */
  getEligibleFiles?: (
    params: TParams,
    selectedFiles: StirlingFile[],
  ) => StirlingFile[];
  executeOperation: (
    params: TParams,
    selectedFiles: StirlingFile[],
  ) => Promise<void>;
  resetResults: () => void;
  clearError: () => void;
  cancelOperation: () => void;
  undoOperation: () => Promise<void>;
}
