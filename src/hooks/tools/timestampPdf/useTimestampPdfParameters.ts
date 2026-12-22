import { BaseParameters } from "@editor/types/parameters";
import {
  useBaseParameters,
  BaseParametersHook,
} from "@editor/hooks/tools/shared/useBaseParameters";

export const FALLBACK_TSA_PRESETS: readonly {
  readonly label: string;
  readonly url: string;
}[] = [];

export interface TimestampPdfParameters extends BaseParameters {
  tsaUrl: string;
}

export const defaultParameters: TimestampPdfParameters = {
  tsaUrl: "",
};

export type TimestampPdfParametersHook =
  BaseParametersHook<TimestampPdfParameters>;

/** Whether these parameters are complete enough to run. Shared by the tool's settings
 * hook and its operationConfig, so the editor and the pipeline builder agree. */
export function validateTimestampPdfParameters(
  params: TimestampPdfParameters,
): boolean {
  return params.tsaUrl.trim().length > 0;
}

export const useTimestampPdfParameters = (): TimestampPdfParametersHook => {
  return useBaseParameters({
    defaultParameters,
    endpointName: "timestamp-pdf",
    validateFn: validateTimestampPdfParameters,
  });
};
