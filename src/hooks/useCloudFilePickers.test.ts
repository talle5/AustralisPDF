import { renderHook } from "@testing-library/react";
import { expect, it } from "vitest";
import { useCloudFilePickers } from "@editor/hooks/useCloudFilePickers";

it("returns no cloud file pickers when cloud integrations are disabled", () => {
  const { result } = renderHook(useCloudFilePickers);
  expect(result.current).toEqual([]);
});
