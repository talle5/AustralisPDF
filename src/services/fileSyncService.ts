import type { FileId } from "@editor/types/file";
import type { StirlingFile, StirlingFileStub } from "@editor/types/fileContext";

export interface ReconcileOptions {
  storageEnabled: boolean;
  shareLinksEnabled: boolean;
  isAnonymous?: boolean;
}

/** Local client-side mode has no remote storage server; return local stubs unchanged. */
export async function reconcileServerFiles(
  localStubs: StirlingFileStub[],
  _opts: ReconcileOptions,
): Promise<StirlingFileStub[]> {
  return localStubs;
}

export interface MaterializedServerStubsResult {
  stubs: StirlingFileStub[];
  successfulSourceCount: number;
}

/** Local client-side mode has no remote storage server; keep only local stubs. */
export async function materializeServerStubs(
  stubs: StirlingFileStub[],
  _helpers: {
    addFiles: (
      files: File[],
      options: {
        selectFiles: boolean;
        autoUnzip: boolean;
        skipAutoUnzip: boolean;
        allowDuplicates: boolean;
        skipUploadTracking?: boolean;
      },
    ) => Promise<StirlingFile[]>;
    updateStub: (id: FileId, updates: Partial<StirlingFileStub>) => void;
  },
): Promise<MaterializedServerStubsResult> {
  const localStubs = stubs.filter((stub) => {
    const isServerStub =
      typeof stub.id === "string" &&
      stub.id.startsWith("server-") &&
      typeof stub.remoteStorageId === "number";
    const isSharedStub =
      typeof stub.id === "string" &&
      stub.id.startsWith("shared-") &&
      typeof stub.remoteShareToken === "string";
    return !isServerStub && !isSharedStub;
  });
  return {
    stubs: localStubs,
    successfulSourceCount: localStubs.length,
  };
}
