import { useTranslation } from "react-i18next";
import {
  useToolOperation,
  defineTool,
} from "@editor/hooks/tools/shared/useToolOperation";
import { createStandardErrorHandler } from "@editor/utils/toolErrorHandler";
import {
  AddPageNumbersParameters,
  defaultParameters,
  validateAddPageNumbersParameters,
} from "@editor/components/tools/addPageNumbers/useAddPageNumbersParameters";
import { createCustomProcessor } from "@app/brain/pdf-cpu";

const customProcessor = createCustomProcessor<AddPageNumbersParameters>(
  "addPageNumbers",
  "numbered_output.pdf",
);

export const addPageNumbersOperationConfig = defineTool({
  customProcessor,
  validateParams: validateAddPageNumbersParameters,
  operationType: "addPageNumbers",
  filePrefix: "numbered_",
  defaultParameters,
});

export const useAddPageNumbersOperation = () => {
  const { t } = useTranslation();

  return useToolOperation<AddPageNumbersParameters>({
    ...addPageNumbersOperationConfig,
    getErrorMessage: createStandardErrorHandler(
      t(
        "addPageNumbers.error.failed",
        "An error occurred while adding page numbers to the PDF.",
      ),
    ),
  });
};
