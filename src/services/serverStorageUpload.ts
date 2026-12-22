import type { FileId } from "@editor/types/file";
import type { StirlingFileStub } from "@editor/types/fileContext";

const OFFLINE_ERROR =
  "Remote file storage is unavailable in local client-side mode.";

export async function uploadHistoryChain(
  _originalFileId: FileId,
  _existingRemoteId?: number,
): Promise<{ remoteId: number; updatedAt: number; chain: StirlingFileStub[] }> {
  throw new Error(OFFLINE_ERROR);
}

export async function uploadHistoryChains(
  _originalFileIds: FileId[],
  _existingRemoteId?: number,
): Promise<{ remoteId: number; updatedAt: number; chain: StirlingFileStub[] }> {
  throw new Error(OFFLINE_ERROR);
}
