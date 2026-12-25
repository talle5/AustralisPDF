import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { splitFileName, detectFileExtension } from "@editor/utils/fileUtils";
import {
  useToolOperation,
  defineTool,
  CustomProcessorResult,
} from "@editor/hooks/tools/shared/useToolOperation";
import { isImageFormat } from "@editor/utils/convertUtils";
import { invokeFiles } from "@app/brain/pdf-cpu";

export interface ConvertParameters {
  fromExtension: string;
  toExtension: string;
  imageOptions: {
    combineImages: boolean;
  };
  pdfUaOptions?: {
    altText?: string;
  };
  isSmartDetection?: boolean;
  smartDetectionType?: string;
}

const WASM_RASTER_IMAGE_EXTS = new Set([
  "png",
  "jpg",
  "jpeg",
  "tif",
  "tiff",
  "webp",
]);

function isWasmSupportedImage(file: File, fromExt: string): boolean {
  const ext = (
    fromExt === "any" || fromExt === "image"
      ? detectFileExtension(file.name)
      : fromExt
  ).toLowerCase();
  return WASM_RASTER_IMAGE_EXTS.has(ext);
}

export const shouldProcessFilesSeparately = (
  selectedFiles: File[],
  parameters: ConvertParameters,
): boolean => {
  return (
    selectedFiles.length > 1 &&
    !(
      parameters.toExtension === "pdf" &&
      (isImageFormat(parameters.fromExtension) ||
        ["image", "svg"].includes(parameters.fromExtension)) &&
      parameters.imageOptions.combineImages
    )
  );
};

const parametersForFile = (
  parameters: ConvertParameters,
  file: File,
): ConvertParameters =>
  parameters.fromExtension === "any" && parameters.toExtension === "pdf"
    ? {
        ...parameters,
        fromExtension: detectFileExtension(file.name) || "any",
        isSmartDetection: false,
        smartDetectionType: "none",
      }
    : parameters;

const withoutCrossFileAltText = (
  parameters: ConvertParameters,
  selectedFiles: File[],
): ConvertParameters =>
  selectedFiles.length > 1 && parameters.pdfUaOptions?.altText
    ? {
        ...parameters,
        pdfUaOptions: { ...parameters.pdfUaOptions, altText: "" },
      }
    : parameters;

/**
 * Local conversion processor. Supports raster image → PDF via WASM pdfcpu;
 * other formats are not yet supported locally.
 */
export const convertProcessor = async (
  rawParameters: ConvertParameters,
  selectedFiles: File[],
): Promise<CustomProcessorResult> => {
  const parameters = withoutCrossFileAltText(rawParameters, selectedFiles);
  const processedFiles: File[] = [];
  let firstFailure: unknown;

  const actualToExtension =
    parameters.toExtension === "pdfx" ? "pdfa" : parameters.toExtension;

  const isSeparateProcessing = shouldProcessFilesSeparately(selectedFiles, {
    ...parameters,
    toExtension: actualToExtension,
  });

  if (
    actualToExtension === "pdf" &&
    selectedFiles.length > 0 &&
    selectedFiles.every((f) => isWasmSupportedImage(f, parameters.fromExtension))
  ) {
    if (isSeparateProcessing) {
      const filesOut: File[] = [];
      for (const file of selectedFiles) {
        const [pdf] = await invokeFiles("importImages", [file]);
        if (pdf) {
          const base = splitFileName(file.name)[0] || "converted";
          filesOut.push(
            new File([pdf], `${base}.pdf`, { type: "application/pdf" }),
          );
        }
      }
      return { files: filesOut, consumedAllInputs: false };
    }
    const [combined] = await invokeFiles("importImages", selectedFiles);
    const baseName =
      selectedFiles.length === 1
        ? splitFileName(selectedFiles[0].name)[0] || "converted"
        : "converted_files";
    return {
      files: combined
        ? [
            new File([combined], `${baseName}.pdf`, {
              type: "application/pdf",
            }),
          ]
        : [],
      consumedAllInputs: selectedFiles.length > 1,
    };
  }

  if (isSeparateProcessing || parameters.fromExtension === "any") {
    for (const file of selectedFiles) {
      try {
        const fileParameters = parametersForFile(parameters, file);
        if (
          fileParameters.fromExtension === "pdf" &&
          actualToExtension === "pdf"
        ) {
          processedFiles.push(file);
          continue;
        }
        throw new Error(
          "This conversion format is not yet supported locally.",
        );
      } catch (error) {
        firstFailure ??= error;
        console.warn(`Failed to convert file ${file.name}:`, error);
      }
    }
    if (processedFiles.length === 0 && firstFailure !== undefined) {
      throw firstFailure;
    }
  } else {
    throw new Error("This conversion format is not yet supported locally.");
  }

  const isCombiningMultiple = !isSeparateProcessing && selectedFiles.length > 1;

  return {
    files: processedFiles,
    consumedAllInputs: isCombiningMultiple,
  };
};

export const convertOperationConfig = defineTool<ConvertParameters>({
  operationType: "convert",
  customProcessor: convertProcessor,
});

export const useConvertOperation = (_parameters?: ConvertParameters) => {
  const { t } = useTranslation();

  const customConvertProcessor = useCallback(
    async (
      parameters: ConvertParameters,
      selectedFiles: File[],
    ): Promise<CustomProcessorResult> => {
      return convertProcessor(parameters, selectedFiles);
    },
    [],
  );

  return useToolOperation<ConvertParameters>({
    ...convertOperationConfig,
    customProcessor: customConvertProcessor,
    getErrorMessage: (error) => {
      const err = error as {
        response?: { data?: unknown };
        message?: string;
      };
      if (err.response?.data && typeof err.response.data === "string") {
        return err.response.data;
      }
      if (err.message) {
        return err.message;
      }
      return t(
        "convert.errorConversion",
        "An error occurred while converting the file.",
      );
    },
  });
};
