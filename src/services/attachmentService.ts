export interface AttachmentInfo {
  filename: string;
  size?: number;
  contentType?: string;
  description?: string;
  creationDate?: string;
  modificationDate?: string;
}

const UNAVAILABLE_MESSAGE =
  "Attachment API operations are not yet wired to the local WASM engine.";

export async function parseBlobError(
  error: unknown,
  fallbackMessage: string,
): Promise<string> {
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallbackMessage;
}

export async function listAttachments(
  _fileInput: File,
): Promise<AttachmentInfo[]> {
  return [];
}

export async function renameAttachment(
  _fileInput: File,
  _attachmentName: string,
  _newName: string,
): Promise<Blob> {
  throw new Error(UNAVAILABLE_MESSAGE);
}

export async function deleteAttachment(
  _fileInput: File,
  _attachmentName: string,
): Promise<Blob> {
  throw new Error(UNAVAILABLE_MESSAGE);
}

export async function extractAttachments(_fileInput: File): Promise<Blob> {
  throw new Error(UNAVAILABLE_MESSAGE);
}

export async function extractSingleAttachment(
  _fileInput: File,
  _filename: string,
): Promise<Blob> {
  throw new Error(UNAVAILABLE_MESSAGE);
}

export async function addAttachments(
  _fileInput: File,
  _attachments: File[],
  _convertToPdfA3b?: boolean,
): Promise<Blob> {
  throw new Error(UNAVAILABLE_MESSAGE);
}

export async function applyBatchAttachmentOps(
  _fileInput: File,
  _ops: {
    renames: { oldName: string; newName: string }[];
    deletions: string[];
    additions: File[];
    convertToPdfA3b?: boolean;
  },
): Promise<Blob> {
  throw new Error(UNAVAILABLE_MESSAGE);
}
