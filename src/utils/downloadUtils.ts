import { StirlingFileStub } from "@editor/types/fileContext";
import { fileStorage } from "@editor/services/fileStorage";
import { zipFileService } from "@editor/services/zipFileService";
import { downloadFile } from "@editor/services/downloadService";
import { downloadFileWithPolicy } from "@editor/services/exportWithPolicy";
import { enforceExportPolicies } from "@editor/services/policyExport";

/**
 * Downloads a single file from IndexedDB storage
 * @param file - The file object with storage information
 * @throws Error if file cannot be retrieved from storage
 */
export async function downloadFileFromStorage(
  file: StirlingFileStub,
): Promise<void> {
  const lookupKey = file.id;
  const stirlingFile = await fileStorage.getStirlingFile(lookupKey);

  if (!stirlingFile) {
    throw new Error(`File "${file.name}" not found in storage`);
  }

  await downloadFileWithPolicy({
    data: stirlingFile,
    filename: stirlingFile.name,
    localPath: file.localFilePath,
    fileId: file.id,
  });
}

/**
 * Downloads multiple files as individual downloads
 * @param files - Array of files to download
 */
export async function downloadMultipleFiles(
  files: StirlingFileStub[],
): Promise<void> {
  for (const file of files) {
    await downloadFileFromStorage(file);
  }
}

/**
 * Downloads multiple files as a single ZIP archive
 * @param files - Array of files to include in ZIP
 * @param zipFilename - Optional custom ZIP filename (defaults to timestamped name)
 */
export async function downloadFilesAsZip(
  files: StirlingFileStub[],
  zipFilename?: string,
): Promise<void> {
  if (files.length === 0) {
    throw new Error("No files provided for ZIP download");
  }

  // Convert stored files to File objects (tracking ids so export policies can
  // version the in-editor file).
  const filesToZip: File[] = [];
  const fileIds: (string | undefined)[] = [];
  for (const fileWithUrl of files) {
    const stirlingFile = await fileStorage.getStirlingFile(fileWithUrl.id);
    if (stirlingFile) {
      filesToZip.push(stirlingFile);
      fileIds.push(fileWithUrl.id);
    }
  }

  if (filesToZip.length === 0) {
    throw new Error("No valid files found in storage for ZIP download");
  }

  // Enforce any export-triggered policy on each PDF before they're zipped.
  const enforced = await enforceExportPolicies(filesToZip, fileIds);

  // Generate default filename if not provided
  const finalZipFilename =
    zipFilename ||
    `files-${new Date().toISOString().slice(0, 19).replace(/[:-]/g, "")}.zip`;

  // Create and download ZIP
  const { zipFile } = await zipFileService.createZipFromFiles(
    enforced,
    finalZipFilename,
  );
  await downloadFile({ data: zipFile, filename: finalZipFilename });
}

/**
 * Downloads text content as a file
 * @param content - Text content to download
 * @param filename - Filename for the download
 * @param mimeType - MIME type (defaults to text/plain)
 */
export function downloadTextAsFile(
  content: string,
  filename: string,
  mimeType: string = "text/plain",
): void {
  const blob = new Blob([content], { type: mimeType });
  void downloadFile({ data: blob, filename });
}
