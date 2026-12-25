import { describe, expect, test, vi } from "vitest";
import { expectConsole } from "@editor/tests/failOnConsole";
import type { ToolRegistry } from "@editor/data/toolsTaxonomy";
import {
  executeAutomationSequence,
  executeToolOperation,
} from "@editor/utils/automationExecutor";
import type { AutomationConfig } from "@editor/types/automation";

const inputFiles = [
  new File(["%PDF-1.7"], "input.pdf", { type: "application/pdf" }),
];

describe("executeToolOperation (local execution)", () => {
  test("merges defaultParameters with step parameters and invokes customProcessor", async () => {
    const outputFile = new File(["%PDF-1.7"], "out.pdf", {
      type: "application/pdf",
    });
    const customProcessor = vi.fn().mockResolvedValue({
      files: [outputFile],
      consumedAllInputs: true,
    });
    const toolRegistry = {
      compress: {
        operationConfig: {
          operationType: "compress",
          defaultParameters: { quality: "medium", optimize: true },
          customProcessor,
        },
      },
    } as unknown as ToolRegistry;

    const result = await executeToolOperation(
      "compress",
      { quality: "high" },
      inputFiles,
      toolRegistry,
    );

    expect(customProcessor).toHaveBeenCalledWith(
      { quality: "high", optimize: true },
      inputFiles,
    );
    expect(result).toEqual([outputFile]);
  });

  test("throws when operation is not registered", async () => {
    const toolRegistry = {} as ToolRegistry;

    await expect(
      executeToolOperation("unknownOp", {}, inputFiles, toolRegistry),
    ).rejects.toThrow("Tool operation not supported: unknownOp");
  });

  test("wraps processor errors with operation name and original cause", async () => {
    expectConsole.error(/merge failed/);
    const rootCause = new Error("wasm boom");
    const toolRegistry = {
      merge: {
        operationConfig: {
          operationType: "merge",
          customProcessor: vi.fn().mockRejectedValue(rootCause),
        },
      },
    } as unknown as ToolRegistry;

    await expect(
      executeToolOperation("merge", {}, inputFiles, toolRegistry),
    ).rejects.toMatchObject({
      message: "merge operation failed: wasm boom",
      cause: rootCause,
    });
  });
});

describe("executeAutomationSequence (local execution)", () => {
  test("chains step outputs through customProcessor and invokes callbacks", async () => {
    const afterMerge = new File(["%PDF-1.7"], "merged.pdf", {
      type: "application/pdf",
    });
    const afterRotate = new File(["%PDF-1.7"], "rotated.pdf", {
      type: "application/pdf",
    });

    const mergeProcessor = vi
      .fn()
      .mockResolvedValue({ files: [afterMerge], consumedAllInputs: true });
    const rotateProcessor = vi
      .fn()
      .mockResolvedValue({ files: [afterRotate], consumedAllInputs: true });

    const toolRegistry = {
      merge: {
        operationConfig: {
          operationType: "merge",
          customProcessor: mergeProcessor,
        },
      },
      rotate: {
        operationConfig: {
          operationType: "rotate",
          customProcessor: rotateProcessor,
        },
      },
    } as unknown as ToolRegistry;

    const automation: AutomationConfig = {
      id: "auto-1",
      name: "Pipeline",
      operations: [
        { operation: "merge", parameters: {} },
        { operation: "rotate", parameters: { angle: 90 } },
      ],
      createdAt: "2025-01-01T00:00:00.000Z",
      updatedAt: "2025-01-01T00:00:00.000Z",
    };

    const onStepStart = vi.fn();
    const onStepComplete = vi.fn();
    const onStepError = vi.fn();

    const result = await executeAutomationSequence(
      automation,
      inputFiles,
      toolRegistry,
      onStepStart,
      onStepComplete,
      onStepError,
    );

    expect(mergeProcessor).toHaveBeenCalledWith({}, inputFiles);
    expect(rotateProcessor).toHaveBeenCalledWith({ angle: 90 }, [afterMerge]);
    expect(result).toEqual([afterRotate]);
    expect(onStepStart).toHaveBeenNthCalledWith(1, 0, "merge");
    expect(onStepStart).toHaveBeenNthCalledWith(2, 1, "rotate");
    expect(onStepComplete).toHaveBeenNthCalledWith(1, 0, [afterMerge]);
    expect(onStepComplete).toHaveBeenNthCalledWith(2, 1, [afterRotate]);
    expect(onStepError).not.toHaveBeenCalled();
  });
});
