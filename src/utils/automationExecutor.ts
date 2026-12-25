import { ToolRegistry } from "@editor/data/toolsTaxonomy";
import { ToolId } from "@editor/types/toolId";
import { AUTOMATION_CONSTANTS } from "@editor/constants/automation";
import { type ErasedToolParams } from "@editor/hooks/tools/shared/toolOperationTypes";
import { extractErrorMessage } from "@editor/utils/toolErrorHandler";
import { type AutomationConfig } from "@editor/types/automation";

/**
 * Execute a tool operation directly without using React hooks
 */
export const executeToolOperation = async (
  operationName: string,
  parameters: ErasedToolParams,
  files: File[],
  toolRegistry: ToolRegistry,
): Promise<File[]> => {
  return executeToolOperationWithPrefix(
    operationName,
    parameters,
    files,
    toolRegistry,
    AUTOMATION_CONSTANTS.FILE_PREFIX,
  );
};

/**
 * Execute a local tool operation with custom prefix
 */
export const executeToolOperationWithPrefix = async (
  operationName: string,
  parameters: ErasedToolParams,
  files: File[],
  toolRegistry: ToolRegistry,
  _filePrefix: string = AUTOMATION_CONSTANTS.FILE_PREFIX,
): Promise<File[]> => {
  const config = toolRegistry[operationName as ToolId]?.operationConfig;
  if (!config) {
    throw new Error(`Tool operation not supported: ${operationName}`);
  }

  // Merge with default parameters to ensure all required fields are present
  const mergedParameters = { ...config.defaultParameters, ...parameters };

  try {
    const result = await config.customProcessor(mergedParameters, files);
    return result.files;
  } catch (error) {
    console.error(`❌ ${operationName} failed:`, error);
    throw new Error(
      `${operationName} operation failed: ${extractErrorMessage(error)}`,
      {
        cause: error,
      },
    );
  }
};

/**
 * Execute an entire automation sequence
 */
export const executeAutomationSequence = async (
  automation: AutomationConfig,
  initialFiles: File[],
  toolRegistry: ToolRegistry,
  onStepStart?: (stepIndex: number, operationName: string) => void,
  onStepComplete?: (stepIndex: number, resultFiles: File[]) => void,
  onStepError?: (stepIndex: number, error: string) => void,
): Promise<File[]> => {
  console.log(`🚀 Starting automation: ${automation.name || "Unnamed"}`);
  console.log(`📁 Input: ${initialFiles.length} file(s)`);

  if (!automation?.operations || automation.operations.length === 0) {
    throw new Error("No operations in automation");
  }

  let currentFiles = [...initialFiles];
  const automationPrefix = automation.name
    ? `${automation.name}_`
    : "automated_";

  for (let i = 0; i < automation.operations.length; i++) {
    const operation = automation.operations[i];

    console.log(
      `\n📋 Step ${i + 1}/${automation.operations.length}: ${operation.operation}`,
    );
    console.log(`   Input: ${currentFiles.length} file(s)`);

    try {
      onStepStart?.(i, operation.operation);

      const resultFiles = await executeToolOperationWithPrefix(
        operation.operation,
        operation.parameters || {},
        currentFiles,
        toolRegistry,
        i === automation.operations.length - 1 ? automationPrefix : "",
      );

      console.log(
        `✅ Step ${i + 1} completed: ${resultFiles.length} result files`,
      );
      currentFiles = resultFiles;
      onStepComplete?.(i, resultFiles);
    } catch (error) {
      console.error(`❌ Step ${i + 1} failed:`, error);
      onStepError?.(i, error instanceof Error ? error.message : String(error));
      throw error;
    }
  }

  console.log(`\n🎉 Automation complete: ${currentFiles.length} file(s)`);
  return currentFiles;
};
