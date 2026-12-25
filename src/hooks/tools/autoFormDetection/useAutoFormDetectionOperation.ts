import { useTranslation } from "react-i18next";

import {
  defineTool,
  useToolOperation,
} from "@editor/hooks/tools/shared/useToolOperation";
import { createStandardErrorHandler } from "@editor/utils/toolErrorHandler";
import {
  AutoFormDetectionParameters,
  defaultParameters,
} from "@editor/hooks/tools/autoFormDetection/useAutoFormDetectionParameters";

async function processAutoFormDetection(
  _parameters: AutoFormDetectionParameters,
  _files: File[],
): Promise<{ files: File[] }> {
  throw new Error(
    "Auto form detection is not yet available in local client-side mode.",
  );
}

export const autoFormDetectionOperationConfig =
  defineTool<AutoFormDetectionParameters>({
    customProcessor: processAutoFormDetection,
    operationType: "autoFormDetection",
    defaultParameters,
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
