import { describe, it, expect } from "vitest";
import { renderHook } from "@testing-library/react";
import {
  useGroupSigningEnabled,
  useGroupSigningState,
} from "@editor/hooks/useGroupSigningEnabled";

describe("useGroupSigningEnabled", () => {
  it("always returns false in client-only mode", () => {
    const { result } = renderHook(() => useGroupSigningEnabled());
    expect(result.current).toBe(false);
  });
});

describe("useGroupSigningState", () => {
  it("is always settled as disabled in client-only mode", () => {
    const { result } = renderHook(() => useGroupSigningState());
    expect(result.current).toEqual({ enabled: false, settled: true });
  });
});
