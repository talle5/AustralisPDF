import { FolderId, FolderRecord } from "@editor/types/folder";

const OFFLINE_ERROR = "Remote folder storage is unavailable in local client-side mode.";

/** Local client-side mode has no remote folder storage server. */
export const folderSyncService = {
  async list(): Promise<FolderRecord[]> {
    return [];
  },

  async create(_input: {
    id?: FolderId;
    name: string;
    parentFolderId: FolderId | null;
    color?: string;
    icon?: string;
  }): Promise<FolderRecord> {
    throw new Error(OFFLINE_ERROR);
  },

  async update(
    _id: FolderId,
    _patch: {
      name?: string;
      reparent?: boolean;
      parentFolderId?: FolderId | null;
      color?: string | null;
      icon?: string | null;
    },
  ): Promise<FolderRecord> {
    throw new Error(OFFLINE_ERROR);
  },

  async delete(_id: FolderId): Promise<FolderId[]> {
    throw new Error(OFFLINE_ERROR);
  },

  async moveFileToFolder(
    _fileRemoteId: number,
    _folderId: FolderId | null,
  ): Promise<void> {
    throw new Error(OFFLINE_ERROR);
  },

  async bulkMoveFiles(
    _fileRemoteIds: number[],
    _folderId: FolderId | null,
  ): Promise<{ movedFileIds: number[]; skippedFileIds: number[] }> {
    throw new Error(OFFLINE_ERROR);
  },
};
