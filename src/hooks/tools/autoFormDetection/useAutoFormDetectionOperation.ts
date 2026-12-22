import { useTranslation } from "react-i18next";

import {
  defineCustomTool,
  useToolOperation,
} from "@editor/hooks/tools/shared/useToolOperation";
import { createStandardErrorHandler } from "@editor/utils/toolErrorHandler";
import {
  AutoFormDetectionParameters,
  defaultParameters,
  resolveConfidence,
  sensitivityFor,
} from "@editor/hooks/tools/autoFormDetection/useAutoFormDetectionParameters";

const DETECT_ENDPOINT = "/api/v1/form/form-detection/detect";

export const buildAutoFormDetectionFormData = (
  parameters: AutoFormDetectionParameters,
  file: File,
): FormData => {
  const formData = new FormData();
  formData.append("file", file);
  // The server writes the AcroForm with PDFBox and reports what it added in a header, so one
  // request covers both the fillable PDF and the counts the results panel shows.
  formData.append("applyToPdf", "true");
  const confidence = resolveConfidence(parameters);
  if (typeof confidence === "number") {
    formData.append("confThreshold", String(confidence));
  }
  return formData;
};

async function processAutoFormDetection(
  _parameters: AutoFormDetectionParameters,
  _files: File[],
): Promise<{ files: File[] }> {
  throw new Error(
    "Auto form detection is not yet available in local client-side mode.",
  );
}

export const autoFormDetectionOperationConfig =
  defineCustomTool<AutoFormDetectionParameters>({
    customProcessor: processAutoFormDetection,
    operationType: "autoFormDetection",
    endpoint: DETECT_ENDPOINT,
    defaultParameters,
    // Automation runs the endpoint directly rather than through customProcessor, so the request
    // it builds comes from here. applyToPdf keeps a chained step producing a document.
    toApiParams: (parameters) => ({
      applyToPdf: true,
      confThreshold: resolveConfidence(parameters),
    }),
    fromApiParams: (api) => {
      // Narrowed to this endpoint's generated model, so a spec rename breaks the build here.
      const { confThreshold } = api;
      return {
        sensitivity: sensitivityFor(confThreshold),
        confidence: confThreshold,
      };
    },
  });

export const useAutoFormDetectionOperation = () => {
  const { t } = useTranslation();

  return useToolOperation<AutoFormDetectionParameters>({
    ...autoFormDetectionOperationConfig,
    getErrorMessage: createStandardErrorHandler(
      t(
        "autoFormDetection.error.failed",
        "An error occurred while detecting form fields.",
      ),
    ),
  });
};
