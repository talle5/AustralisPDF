import { describe, it, expect } from "vitest";
import { renderHook } from "@testing-library/react";
import { useSharingEnabled } from "@editor/hooks/useSharingEnabled";

describe("useSharingEnabled", () => {
  it("is disabled", () => {
    const { result } = renderHook(() => useSharingEnabled());
    expect(result.current).toEqual({
      sharingEnabled: false,
      shareLinksEnabled: false,
    });
  });
});
