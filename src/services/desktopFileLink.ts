// Seam for keeping desktop files 1:1 with disk. Non-desktop builds get this
// no-op via @editor alias order, so web/SaaS keep IndexedDB as sole truth.

export type DiskUnavailableReason = "permission" | "offline" | "unknown";

export type DiskFileState =
  | { availability: "present"; size: number; modifiedMs: number }
  | { availability: "gone" }
  | { availability: "unavailable"; reason: DiskUnavailableReason };
