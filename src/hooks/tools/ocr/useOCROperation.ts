import { useTranslation } from "react-i18next";
import {
  OCRParameters,
  defaultParameters,
  validateOCRParameters,
} from "@editor/hooks/tools/ocr/useOCRParameters";
import {
  useToolOperation,
  defineTool,
} from "@editor/hooks/tools/shared/useToolOperation";
import { createStandardErrorHandler } from "@editor/utils/toolErrorHandler";

async function processOcr(
  _parameters: OCRParameters,
  _files: File[],
): Promise<{ files: File[] }> {
  throw new Error("OCR is not yet available in local client-side mode.");
}

// Static configuration object (without t function dependencies)
export const ocrOperationConfig = defineTool<OCRParameters>({
  operationType: "ocr",
  customProcessor: processOcr,
  validateParams: validateOCRParameters,
  defaultParameters,
});

export const useOCROperation = () => {
  const { t } = useTranslation();

  return useToolOperation({
    ...ocrOperationConfig,
    getErrorMessage: createStandardErrorHandler(
      t("ocr.error.failed", "OCR operation failed"),
    ),
  });
};
