import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useFileManager } from "@editor/hooks/useFileManager";
import apiClient from "@editor/services/apiClient";

vi.mock("@editor/services/apiClient", () => ({
  default: { get: vi.fn() },
}));
vi.mock("@editor/contexts/IndexedDBContext", () => ({
  useIndexedDB: () => ({}),
}));
vi.mock("@editor/services/fileStorage", () => ({
  fileStorage: { getLeafStirlingFileStubs: vi.fn(async () => []) },
}));
vi.mock("@editor/services/pruneMissingRecentFiles", () => ({
  pruneMissingRecentFiles: vi.fn(async (stubs: unknown[]) => stubs),
}));
vi.mock("@editor/hooks/useDiskLinkReconcile", () => ({
  useDiskLinkReconcile: () => ({
    openFileIdsRef: { current: [] },
    onOpenFilesDetached: vi.fn(),
  }),
}));
const appConfigState = vi.hoisted(() => ({
  storageEnabled: true,
  storageShareLinksEnabled: true,
}));
vi.mock("@editor/contexts/AppConfigContext", () => ({
  useAppConfig: () => ({
    config: appConfigState,
  }),
}));

const mockGet = vi.mocked(apiClient.get);

describe("useFileManager server files", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    appConfigState.storageEnabled = true;
    appConfigState.storageShareLinksEnabled = true;
    mockGet.mockResolvedValue({ data: [] });
  });

  it("does not ask the server when storage is disabled", async () => {
    appConfigState.storageEnabled = false;
    const { result } = renderHook(() => useFileManager());

    await act(async () => {
      await result.current.loadRecentFiles();
    });

    expect(mockGet).not.toHaveBeenCalled();
  });

  it("loads stored files and accessed share links when storage is enabled", async () => {
    const { result } = renderHook(() => useFileManager());

    await act(async () => {
      await result.current.loadRecentFiles();
    });

    const urls = mockGet.mock.calls.map(([url]) => url);
    expect(urls).toEqual([
      "/api/v1/storage/files",
      "/api/v1/storage/share-links/accessed",
    ]);
  });
});
