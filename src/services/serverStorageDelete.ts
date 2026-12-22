/** Where a delete should remove the file from. */
export type DeleteScope = "device" | "cloud" | "everywhere";

/** Local client-side mode has no remote storage server. */
export async function deleteServerFile(_remoteId: number): Promise<void> {
  // No-op in local mode.
}
