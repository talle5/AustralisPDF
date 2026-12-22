import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ensureBackendReady } from "@editor/services/backendReadinessGuard";
import { assertFilesNotBlocked } from "@editor/services/policyFileGuard";
import { useEndpointEnabled } from "@editor/hooks/useEndpointConfig";
import { usePdfAccess } from "@editor/hooks/usePdfAccess";
import { useCreditCheck } from "@editor/hooks/useCreditCheck";
import { useToolResources } from "@editor/hooks/tools/shared/useToolResources";
import {
  ocrOperationConfig,
} from "@editor/hooks/tools/ocr/useOCROperation";
import { defaultParameters } from "@editor/hooks/tools/ocr/useOCRParameters";
import { extractErrorMessage } from "@editor/utils/toolErrorHandler";
import {
  assertEditorOcrAllowed,
  getEditorOcrBlockedReason,
} from "@editor/tools/pdfTextEditor/util/ocrProtection";
import type { EditorStore } from "@editor/tools/pdfTextEditor/store/EditorStore";
import type { FileId } from "@editor/types/file";

const OCR_ENDPOINT =
  (typeof ocrOperationConfig.endpoint === "function"
    ? ocrOperationConfig.endpoint(defaultParameters)
    : ocrOperationConfig.endpoint) ?? undefined;

interface EditorOcrOptions {
  store: EditorStore;
  fileName: string | null;
  fileId: FileId | null;
  onComplete: (file: File, isCurrent: () => boolean) => Promise<void>;
}

/** OCR the current editor bytes and only apply the result to the unchanged document. */
export function useEditorOcr({
  store,
  fileName,
  fileId,
  onComplete,
}: EditorOcrOptions) {
  const { t, i18n } = useTranslation();
  const { enabled } = useEndpointEnabled("ocr-pdf");
  usePdfAccess(fileId);
  const blockedReason = getEditorOcrBlockedReason(store.document, fileId, t);
  const { checkCredits } = useCreditCheck("ocr", OCR_ENDPOINT);
  const { extractZipFiles } = useToolResources();
  const [running, setRunning] = useState(false);
  const requestRef = useRef<AbortController | null>(null);
  const releaseLoadingRef = useRef<(() => void) | null>(null);
  const mountedRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      requestRef.current?.abort();
      releaseLoadingRef.current?.();
      releaseLoadingRef.current = null;
      requestRef.current = null;
    };
  }, []);

  const runOcr = useCallback(async () => {
    const doc = store.document;
    if (
      !doc ||
      store.getState().loading ||
      requestRef.current ||
      !OCR_ENDPOINT ||
      enabled !== true
    )
      return;
    const token = store.currentLoadToken;
    const position = store.savedPosition();
    const ownsDocument = () =>
      store.isCurrentLoad(token) && store.document === doc;
    const isSameDocument = () =>
      mountedRef.current && requestRef.current === request && ownsDocument();
    const isCurrent = () =>
      isSameDocument() && store.savedPosition() === position;
    const request = new AbortController();
    requestRef.current = request;
    releaseLoadingRef.current = () => {
      if (ownsDocument()) store.setLoading(false);
    };
    setRunning(true);
    store.setLoading(true);
    store.setProgress({
      stage: t("pdfTextEditor.inspector.ocrRunning", "Recognizing text..."),
      current: 0,
      total: 0,
    });
    const unsubscribe = store.subscribe(() => {
      if (!isCurrent()) request.abort();
    });

    try {
      assertEditorOcrAllowed(doc, fileId, t);
      assertFilesNotBlocked([fileId ?? undefined]);
      const creditError = await checkCredits(OCR_ENDPOINT);
      if (!isCurrent()) return;
      if (creditError) throw new Error(creditError);
      if (!(await ensureBackendReady(OCR_ENDPOINT))) {
        throw new Error(
          t(
            "backendHealth.offline",
            "Embedded backend is offline. Please try again shortly.",
          ),
        );
      }
      if (!isCurrent()) return;
      throw new Error(
        t(
          "pdfTextEditor.inspector.ocrUnavailable",
          "OCR is not yet available in local client-side mode.",
        ),
      );
    } catch (error) {
      if (isSameDocument()) store.setError(extractErrorMessage(error));
    } finally {
      unsubscribe();
      if (isSameDocument()) {
        if (store.savedPosition() !== position)
          store.setError(
            t(
              "pdfTextEditor.inspector.ocrDocumentChanged",
              "The document changed while OCR was running. Run OCR again to include your latest changes.",
            ),
          );
        store.setLoading(false);
      }
      requestRef.current = null;
      releaseLoadingRef.current = null;
      if (mountedRef.current) setRunning(false);
    }
  }, [
    store,
    enabled,
    fileId,
    fileName,
    checkCredits,
    i18n.language,
    extractZipFiles,
    onComplete,
    t,
  ]);

  return {
    runOcr,
    running,
    available: enabled,
    blockedReason,
  };
}
