import { useTranslation } from "react-i18next";
import {
  useToolOperation,
  defineTool,
} from "@editor/hooks/tools/shared/useToolOperation";
import { createStandardErrorHandler } from "@editor/utils/toolErrorHandler";
import {
  AddStampParameters,
  defaultParameters,
  validateAddStampParameters,
} from "@editor/components/tools/addStamp/useAddStampParameters";
import { createCustomProcessor } from "@app/brain/pdf-cpu";

const customProcessor = createCustomProcessor<AddStampParameters>(
  "addStamp",
  "stamped_output.pdf",
  {
    toFiles: (params, files) => {
      const entries = files.map((file) => ({ file, role: "input" }));
      if (params.stampType === "image" && params.stampImage) {
        entries.push({ file: params.stampImage, role: "stamp" });
      }
      return entries;
    },
    toParams: (p) => ({
      stampType: p.stampType || "text",
      stampText: p.stampText,
      fontSize: p.fontSize,
      rotation: p.rotation,
      opacity: p.opacity,
      position: p.position,
      customMargin: p.customMargin,
      customColor: p.customColor.startsWith("#")
        ? p.customColor
        : `#${p.customColor}`,
      pageNumbers: p.pageNumbers,
    }),
  },
);

export const addStampOperationConfig = defineTool({
  customProcessor,
  validateParams: validateAddStampParameters,
  operationType: "addStamp",
  filePrefix: "stamped_",
  defaultParameters,
});

export const useAddStampOperation = () => {
  const { t } = useTranslation();

  return useToolOperation<AddStampParameters>({
    ...addStampOperationConfig,
    getErrorMessage: createStandardErrorHandler(
      t(
        "AddStampRequest.error.failed",
        "An error occurred while adding stamp to the PDF.",
      ),
    ),
  });
};
