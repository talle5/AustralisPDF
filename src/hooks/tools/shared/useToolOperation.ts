import { useCallback, useRef, useEffect, useContext } from "react";
import {
  assertFilesNotBlocked,
  policySourceIds,
} from "@editor/services/policyFileGuard";
import { useTranslation } from "react-i18next";
import { useFileContext } from "@editor/contexts/FileContext";
import { useNavigationActions } from "@editor/contexts/NavigationContext";
import { ViewerContext } from "@editor/contexts/ViewerContext";
import { useToolState } from "@editor/hooks/tools/shared/useToolState";
import { useToolResources } from "@editor/hooks/tools/shared/useToolResources";
import {
  extractErrorMessage,
  handle422Error,
  isSignupRequiredError,
} from "@editor/utils/toolErrorHandler";
import {
  StirlingFile,
  extractFiles,
  FileId,
  StirlingFileStub,
} from "@editor/types/fileContext";
import {
  reportToolFailure,
  wasCancelled,
} from "@editor/services/failureReporting";
import { refreshNotificationsNow } from "@editor/hooks/useNotifications";
import { useResolutionContinuation } from "@editor/hooks/tools/shared/useResolutionContinuation";
import { useToolRunComplete } from "@editor/hooks/useToolRunComplete";
import { notifyPdfProcessingComplete } from "@editor/services/desktopNotificationService";
import { getFilenameWithoutExtension } from "@editor/utils/fileUtils";
import {
  createChildStub,
  generateProcessedFileMetadata,
} from "@editor/contexts/file/fileActions";
import { createNewStirlingFileStub } from "@editor/types/fileContext";
import { ToolOperation } from "@editor/types/file";
import { trackEditorOperation } from "@editor/services/analytics";
import { notifyToolCompleted } from "@editor/services/toolUsageTracker";
import {
  buildInputTracking,
  buildOutputPairs,
} from "@editor/hooks/tools/shared/toolOperationHelpers";
import {
  defineTool,
  defineCustomTool,
  ToolOperationConfig,
  ToolOperationHook,
  CustomProcessorResult,
  ProcessingProgress,
} from "@editor/hooks/tools/shared/toolOperationTypes";

export { defineTool, defineCustomTool };
export type {
  ToolOperationConfig,
  ToolOperationHook,
  CustomProcessorResult,
  ProcessingProgress,
};

// Re-export for backwards compatibility
export { createStandardErrorHandler } from "@editor/utils/toolErrorHandler";

/**
 * Shared hook for local tool operations providing consistent error handling, progress tracking,
 * and FileContext integration.
 *
 * @param config - Unified local tool operation configuration
 * @returns Hook interface with state and execution methods
 */
export const useToolOperation = <TParams>(
  config: ToolOperationConfig<TParams>,
): ToolOperationHook<TParams> => {
  const { t } = useTranslation();
  const { consumeFiles, undoConsumeFiles, selectors } = useFileContext();
  const { actions: navActions } = useNavigationActions();
  const viewerContext = useContext(ViewerContext);
  const setActiveFileId = viewerContext?.setActiveFileId ?? (() => {});

  // Composed hooks
  const { state, actions } = useToolState();
  const { actions: fileActions } = useFileContext();
  const inspectionCancellation = useRef<AbortController | null>(null);
  const { generateThumbnails, createDownloadInfo, cleanupBlobUrls } =
    useToolResources();

  const continueResolutions = useResolutionContinuation();
  const onToolRunComplete = useToolRunComplete();

  // Track last operation for undo functionality
  const lastOperationRef = useRef<{
    inputFiles: File[];
    inputStirlingFileStubs: StirlingFileStub[];
    outputFileIds: FileId[];
  } | null>(null);

  const reportFailure = useCallback(
    (error: unknown, fileIds: FileId[]) => {
      if (fileIds.length === 0 || wasCancelled(error)) return;

      void reportToolFailure({
        operation: config.operationType,
        error,
        fileIds,
      }).then(refreshNotificationsNow);
    },
    [config.operationType],
  );

  const eligibleFilesRef = useRef<StirlingFile[]>([]);
  const getEligibleFiles = useCallback(
    (_params: TParams, selectedFiles: StirlingFile[]) => {
      const eligibleFiles = selectedFiles.filter((file) => file.size > 0);
      const previous = eligibleFilesRef.current;
      if (
        eligibleFiles.length === previous.length &&
        eligibleFiles.every((file, index) => file === previous[index])
      ) {
        return previous;
      }
      eligibleFilesRef.current = eligibleFiles;
      return eligibleFiles;
    },
    [],
  );

  const executeOperation = useCallback(
    async (params: TParams, selectedFiles: StirlingFile[]): Promise<void> => {
      const policyIds = selectedFiles.flatMap((file) => {
        const stub = selectors.getStirlingFileStub(file.fileId);
        return stub ? policySourceIds(stub) : [file.fileId];
      });
      const cancellation = new AbortController();
      inspectionCancellation.current?.abort();
      inspectionCancellation.current = cancellation;
      try {
        assertFilesNotBlocked(policyIds);
      } catch (error) {
        actions.setError(extractErrorMessage(error));
        return;
      }

      if (selectedFiles.length === 0) {
        actions.setError(t("noFileSelected", "No file loaded"));
        return;
      }

      // Handle zero-byte inputs explicitly: mark as error and continue with others
      const zeroByteFiles = selectedFiles.filter((file) => file.size === 0);
      if (zeroByteFiles.length > 0) {
        try {
          for (const f of zeroByteFiles) {
            fileActions.markFileError(f.fileId);
          }
        } catch (e) {
          console.log("markFileError", e);
        }
      }
      const validFiles: StirlingFile[] = selectedFiles.filter(
        (file) => file.size > 0,
      );
      if (validFiles.length === 0) {
        actions.setError(t("noValidFiles", "No valid files to process"));
        return;
      }

      // Reset state
      actions.setLoading(true);
      actions.setError(null);
      actions.resetResults();
      cleanupBlobUrls();
      actions.setStatus("Processing files...");

      try {
        assertFilesNotBlocked(policyIds);
        const result = await config.customProcessor(params, validFiles);

        const processedFiles = result.files;
        const consumedAllInputs =
          result.consumedAllInputs ?? config.consumesAllInputs ?? false;

        let successSourceIds: FileId[] = [];
        if (consumedAllInputs) {
          successSourceIds = validFiles.map((f) => f.fileId);
        } else {
          // Try to map outputs back to inputs by filename (before extension)
          const inputBaseNames = new Map<string, FileId>();
          for (const f of validFiles) {
            const base = getFilenameWithoutExtension(f.name || "");
            inputBaseNames.set(base, f.fileId);
          }
          const mappedSuccess: FileId[] = [];
          for (const out of processedFiles) {
            const base = getFilenameWithoutExtension(out.name || "");
            const id = inputBaseNames.get(base);
            if (id) mappedSuccess.push(id);
          }
          // Fallback to naive alignment if names don't match
          if (mappedSuccess.length === 0) {
            successSourceIds = validFiles
              .slice(0, processedFiles.length)
              .map((f) => f.fileId);
          } else {
            successSourceIds = mappedSuccess;
          }
        }

        // Normalize error flags: mark failures, clear successes
        try {
          const allInputIds = validFiles.map((f) => f.fileId);
          const okSet = new Set(successSourceIds);
          for (const okId of okSet) {
            try {
              fileActions.clearFileError(okId);
            } catch (_e) {
              void _e;
            }
          }
          for (const id of allInputIds) {
            if (!okSet.has(id)) {
              try {
                fileActions.markFileError(id);
              } catch (_e) {
                void _e;
              }
            }
          }
        } catch (_e) {
          void _e;
        }

        if (processedFiles.length > 0) {
          assertFilesNotBlocked(policyIds);
          trackEditorOperation(
            config.operationType,
            successSourceIds.length || validFiles.length,
          );
          actions.setFiles(processedFiles);

          // Generate thumbnails and download URL concurrently
          actions.setGeneratingThumbnails(true);
          const [thumbnails, downloadInfo] = await Promise.all([
            generateThumbnails(processedFiles),
            createDownloadInfo(processedFiles, config.operationType),
          ]);
          actions.setGeneratingThumbnails(false);

          actions.setThumbnails(thumbnails);
          assertFilesNotBlocked(policyIds);

          // Determine whether outputs are new versions of their inputs or independent artifacts.
          // A version operation produces exactly one output per successful input, all in the same
          // format (e.g. compress, rotate, redact: 1→1 or N→N same extension).
          // Everything else — format conversions (ext change), merges (N→1), splits (1→N) —
          // produces outputs that have no meaningful parent-child relationship with the inputs.
          const isVersionOp =
            processedFiles.length > 0 &&
            successSourceIds.length === processedFiles.length &&
            successSourceIds.every((id, i) => {
              const inputFile = validFiles.find((f) => f.fileId === id);
              const inExt = inputFile?.name.split(".").pop()?.toLowerCase();
              const outExt = processedFiles[i].name
                .split(".")
                .pop()
                ?.toLowerCase();
              return inExt != null && inExt === outExt;
            });

          actions.setStatus("Generating metadata for processed files...");
          const processedFileMetadataArray = await Promise.all(
            processedFiles.map((file) => generateProcessedFileMetadata(file)),
          );

          const { inputFileIds, inputStirlingFileStubs } = buildInputTracking(
            validFiles,
            selectors,
          );

          let producedFileIds: FileId[] = [];
          let consumedInputIds: FileId[] = [];

          if (isVersionOp) {
            const downloadLocalPath =
              selectors.getStirlingFileStub(validFiles[0].fileId)
                ?.localFilePath ?? null;

            const newToolOperation: ToolOperation = {
              toolId: config.operationType,
              timestamp: Date.now(),
            };

            const successInputStubs = successSourceIds
              .map((id) => selectors.getStirlingFileStub(id))
              .filter(Boolean) as StirlingFileStub[];

            if (successInputStubs.length !== processedFiles.length) {
              console.warn(
                "[useToolOperation] Mismatch successInputStubs vs outputs",
                {
                  successInputStubs: successInputStubs.length,
                  outputs: processedFiles.length,
                },
              );
            }

            const { outputStirlingFileStubs, outputStirlingFiles } =
              buildOutputPairs(
                processedFiles,
                thumbnails,
                processedFileMetadataArray,
                (file, thumbnail, metadata, index) =>
                  createChildStub(
                    successInputStubs[index] ||
                      inputStirlingFileStubs[index] ||
                      inputStirlingFileStubs[0],
                    newToolOperation,
                    file,
                    metadata?.thumbnailUrl || thumbnail,
                    metadata,
                  ),
              );

            const toConsumeInputIds = successSourceIds.filter((id) =>
              inputFileIds.includes(id),
            );
            consumedInputIds = toConsumeInputIds;
            console.debug("[useToolOperation] Consuming files (version)", {
              inputCount: inputFileIds.length,
              toConsume: toConsumeInputIds.length,
            });
            assertFilesNotBlocked(policyIds);
            const outputFileIds = await consumeFiles(
              toConsumeInputIds,
              outputStirlingFiles,
              outputStirlingFileStubs,
            );
            if (outputFileIds.length === 1) setActiveFileId(outputFileIds[0]);
            producedFileIds = outputFileIds;

            await notifyPdfProcessingComplete(outputFileIds.length);

            if (toConsumeInputIds.length === 1 && outputFileIds.length === 1) {
              const inputStub = selectors.getStirlingFileStub(
                toConsumeInputIds[0],
              );
              if (inputStub?.localFilePath) {
                fileActions.updateStirlingFileStub(outputFileIds[0], {
                  localFilePath: inputStub.localFilePath,
                });
              }
            }

            actions.setDownloadInfo(
              downloadInfo.url,
              downloadInfo.filename,
              downloadLocalPath,
              outputFileIds,
            );

            lastOperationRef.current = {
              inputFiles: extractFiles(validFiles),
              inputStirlingFileStubs: inputStirlingFileStubs.map((record) => ({
                ...record,
              })),
              outputFileIds,
            };

            continueResolutions({
              operation: config.operationType,
              inputFileIds: validFiles.map((file) => file.fileId),
              outputs: processedFiles.map((file, index) => ({
                file,
                fileId: outputFileIds[index] ?? null,
                sourceFileId: successSourceIds[index] ?? null,
              })),
            });
          } else {
            const { outputStirlingFileStubs, outputStirlingFiles } =
              buildOutputPairs(
                processedFiles,
                thumbnails,
                processedFileMetadataArray,
                (file, thumbnail, metadata) =>
                  createNewStirlingFileStub(
                    file,
                    undefined,
                    metadata?.thumbnailUrl || thumbnail,
                    metadata,
                  ),
              );

            const toConsumeInputIds = successSourceIds.filter((id) =>
              inputFileIds.includes(id),
            );
            consumedInputIds = toConsumeInputIds;
            console.debug("[useToolOperation] Consuming files (independent)", {
              inputCount: inputFileIds.length,
              toConsume: toConsumeInputIds.length,
            });
            assertFilesNotBlocked(policyIds);
            const outputFileIds = await consumeFiles(
              toConsumeInputIds,
              outputStirlingFiles,
              outputStirlingFileStubs,
            );
            producedFileIds = outputFileIds;

            await notifyPdfProcessingComplete(outputFileIds.length);

            actions.setDownloadInfo(
              downloadInfo.url,
              downloadInfo.filename,
              null,
              outputFileIds,
            );

            const isSinglePdf =
              processedFiles.length === 1 &&
              processedFiles[0].type === "application/pdf";
            navActions.setWorkbench(isSinglePdf ? "viewer" : "fileEditor");

            lastOperationRef.current = {
              inputFiles: extractFiles(validFiles),
              inputStirlingFileStubs: inputStirlingFileStubs.map((record) => ({
                ...record,
              })),
              outputFileIds,
            };

            continueResolutions({
              operation: config.operationType,
              inputFileIds: validFiles.map((file) => file.fileId),
              outputs: processedFiles.map((file, index) => ({
                file,
                fileId: outputFileIds[index] ?? null,
                sourceFileId: null,
              })),
            });
          }

          notifyToolCompleted({
            toolId: config.operationType,
            inputs: inputStirlingFileStubs.filter((stub) =>
              consumedInputIds.includes(stub.id),
            ),
            outputFileIds: producedFileIds,
          });
          onToolRunComplete();
        }
      } catch (error) {
        if (cancellation.signal.aborted) return;
        if (isSignupRequiredError(error)) {
          actions.setStatus("");
          return;
        }
        try {
          const handled = await handle422Error(error, (id) =>
            fileActions.markFileError(id as FileId),
          );
          if (handled) {
            actions.setStatus(
              "Process failed due to invalid/corrupted file(s)",
            );
            return;
          }
        } catch (_e) {
          void _e;
        }

        reportFailure(
          error,
          validFiles.map((file) => file.fileId),
        );

        const errorMessage =
          config.getErrorMessage?.(error) || extractErrorMessage(error);
        actions.setError(errorMessage);
        actions.setStatus("");
      } finally {
        if (inspectionCancellation.current === cancellation)
          inspectionCancellation.current = null;
        actions.setLoading(false);
        actions.setProgress(null);
      }
    },
    [
      t,
      config,
      actions,
      selectors,
      fileActions,
      consumeFiles,
      navActions,
      setActiveFileId,
      generateThumbnails,
      createDownloadInfo,
      cleanupBlobUrls,
      continueResolutions,
      onToolRunComplete,
      reportFailure,
    ],
  );

  const cancelOperation = useCallback(() => {
    inspectionCancellation.current?.abort();
    actions.setLoading(false);
    actions.setProgress(null);
    actions.setStatus("Operation cancelled");
  }, [actions]);

  const resetResults = useCallback(() => {
    cleanupBlobUrls();
    actions.resetResults();
    lastOperationRef.current = null;
  }, [cleanupBlobUrls, actions]);

  useEffect(() => {
    return () => {
      inspectionCancellation.current?.abort();
      lastOperationRef.current = null;
    };
  }, []);

  const undoOperation = useCallback(async () => {
    if (!lastOperationRef.current) {
      actions.setError(t("noOperationToUndo", "No operation to undo"));
      return;
    }

    const { inputFiles, inputStirlingFileStubs, outputFileIds } =
      lastOperationRef.current;

    if (inputFiles.length === 0 || inputStirlingFileStubs.length === 0) {
      actions.setError(
        t("invalidUndoData", "Cannot undo: invalid operation data"),
      );
      return;
    }

    if (outputFileIds.length === 0) {
      actions.setError(
        t(
          "noFilesToUndo",
          "Cannot undo: no files were processed in the last operation",
        ),
      );
      return;
    }

    try {
      await undoConsumeFiles(inputFiles, inputStirlingFileStubs, outputFileIds);

      resetResults();
      lastOperationRef.current = null;

      actions.setStatus(t("undoSuccess", "Operation undone successfully"));
    } catch (error) {
      let errorMessage = extractErrorMessage(error);

      const err = error as { message?: string; name?: string };
      if (err.message?.includes("Mismatch between input files")) {
        errorMessage = t(
          "undoDataMismatch",
          "Cannot undo: operation data is corrupted",
        );
      } else if (err.message?.includes("IndexedDB")) {
        errorMessage = t(
          "undoStorageError",
          "Undo completed but some files could not be saved to storage",
        );
      } else if (err.name === "QuotaExceededError") {
        errorMessage = t(
          "undoQuotaError",
          "Cannot undo: insufficient storage space",
        );
      }

      actions.setError(
        `${t("undoFailed", "Failed to undo operation")}: ${errorMessage}`,
      );
    }
  }, [undoConsumeFiles, resetResults, actions, t]);

  return {
    // State
    files: state.files,
    thumbnails: state.thumbnails,
    isGeneratingThumbnails: state.isGeneratingThumbnails,
    downloadUrl: state.downloadUrl,
    downloadFilename: state.downloadFilename,
    downloadLocalPath: state.downloadLocalPath,
    outputFileIds: state.outputFileIds,
    isLoading: state.isLoading,
    status: state.status,
    errorMessage: state.errorMessage,
    progress: state.progress,
    willUseCloud: false,

    // Actions
    getEligibleFiles,
    executeOperation,
    resetResults,
    clearError: actions.clearError,
    cancelOperation,
    undoOperation,
  };
};
