import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { usePdfAccess } from "@editor/hooks/usePdfAccess";
import { getEditorOcrBlockedReason } from "@editor/tools/pdfTextEditor/util/ocrProtection";
import type { EditorStore } from "@editor/tools/pdfTextEditor/store/EditorStore";
import type { FileId } from "@editor/types/file";

interface EditorOcrOptions {
  store: EditorStore;
  fileName: string | null;
  fileId: FileId | null;
  onComplete: (file: File, isCurrent: () => boolean) => Promise<void>;
}

/** Local client-side OCR is not yet available in the editor. */
export function useEditorOcr({ store, fileId }: EditorOcrOptions) {
  const { t } = useTranslation();
  usePdfAccess(fileId);
  const blockedReason = getEditorOcrBlockedReason(store.document, fileId, t);

  const runOcr = useCallback(async () => {
    store.setError(
      t(
        "pdfTextEditor.inspector.ocrUnavailable",
        "OCR is not yet available in local client-side mode.",
      ),
    );
  }, [store, t]);

  return {
    runOcr,
    running: false,
    available: false,
    blockedReason,
  };
}
