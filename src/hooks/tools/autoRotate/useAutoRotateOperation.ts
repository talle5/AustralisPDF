import { useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import {
  useToolOperation,
  defineTool,
  CustomProcessorResult,
  ToolOperationHook,
} from "@editor/hooks/tools/shared/useToolOperation";
import { createStandardErrorHandler } from "@editor/utils/toolErrorHandler";
import {
  AutoRotateParameters,
  defaultParameters,
  validateAutoRotateParameters,
} from "@editor/hooks/tools/autoRotate/useAutoRotateParameters";

export type AutoRotateMethod = "text" | "osd" | "inferred" | "none";

export interface AutoRotatePageResult {
  pageNumber: number;
  currentRotation: number;
  correction: number;
  /** Percentage of glyphs sharing a direction (text) or Tesseract OSD score (osd). */
  confidence: number | null;
  method: AutoRotateMethod;
  apply: boolean;
  note?: string | null;
}

export interface AutoRotateReport {
  pages: AutoRotatePageResult[];
  totalPages: number;
  pagesToRotate: number;
  detectedByText: number;
  detectedByOsd: number;
  inferred: number;
  undetected: number;
}

async function processAutoRotate(
  _parameters: AutoRotateParameters,
  _files: File[],
): Promise<CustomProcessorResult> {
  throw new Error(
    "Auto-rotate analysis is not yet available in local client-side mode.",
  );
}

// Static config for the registry/automation: same processing, no report UI.
export const autoRotateOperationConfig = defineTool<AutoRotateParameters>({
  operationType: "autoRotate",
  customProcessor: processAutoRotate,
  defaultParameters,
  validateParams: validateAutoRotateParameters,
});

export interface AutoRotateOperationHook
  extends ToolOperationHook<AutoRotateParameters> {
  /** Per-file detection reports from the last run, keyed in run order. */
  reports: { fileName: string; report: AutoRotateReport }[];
}

export const useAutoRotateOperation = (): AutoRotateOperationHook => {
  const { t } = useTranslation();
  const [reports, setReports] = useState<
    { fileName: string; report: AutoRotateReport }[]
  >([]);

  const operation = useToolOperation<AutoRotateParameters>({
    ...autoRotateOperationConfig,
    customProcessor: useCallback(
      async (parameters: AutoRotateParameters, files: File[]) => {
        setReports([]);
        return processAutoRotate(parameters, files);
      },
      [],
    ),
    getErrorMessage: createStandardErrorHandler(
      t(
        "autoRotate.error.failed",
        "An error occurred while auto-rotating the PDF.",
      ),
    ),
  });

  return { ...operation, reports };
};
