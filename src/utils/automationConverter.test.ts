// @vitest-environment node
/**
 * Unit tests for automationConverter import/export round-tripping.
 */

import { describe, test, expect } from "vitest";
import {
  convertToAutomationConfig,
  convertToFolderScanningConfig,
  detectAutomationFormat,
  parseAutomationConfigJson,
  parseAutomationFile,
  parseFolderScanningConfig,
} from "@editor/utils/automationConverter";
import { AutomationConfig } from "@editor/types/automation";
import type { ToolRegistry } from "@editor/data/toolsTaxonomy";

// Minimal stub registry keyed by tool ID.
const registry = {
  merge: {
    operationConfig: {
      operationType: "merge",
    },
  },
  compress: {
    operationConfig: {
      operationType: "compress",
    },
  },
  ocr: {
    operationConfig: {
      operationType: "ocr",
    },
  },
  convert: {
    operationConfig: {
      operationType: "convert",
    },
  },
} as unknown as Partial<ToolRegistry>;

const sampleAutomation: AutomationConfig = {
  id: "auto-123",
  name: "Sample",
  description: "Test automation",
  icon: "CompressIcon",
  operations: [
    { operation: "merge", parameters: { generateToc: true } },
    { operation: "compress", parameters: { compressionLevel: 3 } },
  ],
  createdAt: "2025-01-01T00:00:00.000Z",
  updatedAt: "2025-01-02T00:00:00.000Z",
};

describe("automationConverter", () => {
  describe("convertToAutomationConfig", () => {
    test("strips id/createdAt/updatedAt and clones parameters", () => {
      const result = convertToAutomationConfig(sampleAutomation);
      expect(result).toEqual({
        name: "Sample",
        description: "Test automation",
        icon: "CompressIcon",
        operations: [
          { operation: "merge", parameters: { generateToc: true } },
          { operation: "compress", parameters: { compressionLevel: 3 } },
        ],
      });
      expect(result).not.toHaveProperty("id");
      expect(result).not.toHaveProperty("createdAt");
      expect(result).not.toHaveProperty("updatedAt");
      // Parameters should be cloned, not the same reference.
      expect(result.operations[0].parameters).not.toBe(
        sampleAutomation.operations[0].parameters,
      );
    });
  });

  describe("convertToFolderScanningConfig", () => {
    test("exports operation tool IDs directly and adds fileInput", () => {
      const config = convertToFolderScanningConfig(sampleAutomation, registry);
      expect(config.pipeline).toEqual([
        {
          operation: "merge",
          parameters: { generateToc: true, fileInput: "automated" },
        },
        {
          operation: "compress",
          parameters: { compressionLevel: 3, fileInput: "automated" },
        },
      ]);
    });

    test("preserves icon and description so round-tripping keeps UI metadata", () => {
      const config = convertToFolderScanningConfig(sampleAutomation, registry);
      expect(config.icon).toBe("CompressIcon");
      expect(config.description).toBe("Test automation");
    });

    test("omits icon and description when not set on the source automation", () => {
      const minimal: AutomationConfig = {
        id: "min",
        name: "Minimal",
        operations: [{ operation: "merge", parameters: {} }],
        createdAt: "2025-01-01T00:00:00.000Z",
        updatedAt: "2025-01-01T00:00:00.000Z",
      };
      const config = convertToFolderScanningConfig(minimal, registry);
      expect(config).not.toHaveProperty("icon");
      expect(config).not.toHaveProperty("description");
    });

    test("preserves unknown operation key verbatim", () => {
      const automation: AutomationConfig = {
        ...sampleAutomation,
        operations: [{ operation: "unknownTool", parameters: {} }],
      };
      const config = convertToFolderScanningConfig(automation, registry);
      expect(config.pipeline[0].operation).toBe("unknownTool");
    });

    test("preserves frontend params on export", () => {
      const automation: AutomationConfig = {
        ...sampleAutomation,
        operations: [
          { operation: "compress", parameters: { compressionLevel: 9 } },
        ],
      };
      const config = convertToFolderScanningConfig(automation, registry);
      expect(config.pipeline[0].parameters).toEqual({
        compressionLevel: 9,
        fileInput: "automated",
      });
    });
  });

  describe("detectAutomationFormat", () => {
    test("detects native Automate JSON", () => {
      expect(detectAutomationFormat({ operations: [] })).toBe("automate");
    });
    test("detects folder-scanning JSON", () => {
      expect(detectAutomationFormat({ pipeline: [] })).toBe("folderScanning");
    });
    test("returns unknown for ambiguous or invalid input", () => {
      expect(detectAutomationFormat({ pipeline: [], operations: [] })).toBe(
        "unknown",
      );
      expect(detectAutomationFormat(null)).toBe("unknown");
      expect(detectAutomationFormat("string")).toBe("unknown");
    });
  });

  describe("parseAutomationConfigJson", () => {
    test("accepts a previously exported native Automate JSON", () => {
      const exported = convertToAutomationConfig(sampleAutomation);
      const parsed = parseAutomationConfigJson(exported, registry);
      expect(parsed.unresolvedOperations).toEqual([]);
      expect(parsed.automation.name).toBe("Sample");
      expect(parsed.automation.operations).toHaveLength(2);
      expect(parsed.automation.operations[0].operation).toBe("merge");
      expect(parsed.automation.icon).toBe("CompressIcon");
    });

    test("flags operations not present in the registry", () => {
      const result = parseAutomationConfigJson(
        {
          name: "x",
          operations: [{ operation: "notARealTool", parameters: {} }],
        },
        registry,
      );
      expect(result.unresolvedOperations).toEqual(["notARealTool"]);
    });

    test("throws on missing operations array", () => {
      expect(() => parseAutomationConfigJson({ name: "x" }, registry)).toThrow(
        /operations/,
      );
    });
  });

  describe("parseFolderScanningConfig", () => {
    test("round-trips a folder-scan export back to tool IDs", () => {
      const exported = convertToFolderScanningConfig(
        sampleAutomation,
        registry,
      );
      const parsed = parseFolderScanningConfig(exported, registry);
      expect(parsed.unresolvedOperations).toEqual([]);
      expect(parsed.automation.operations.map((o) => o.operation)).toEqual([
        "merge",
        "compress",
      ]);
      expect(parsed.automation.icon).toBe("CompressIcon");
      for (const op of parsed.automation.operations) {
        expect(op.parameters).not.toHaveProperty("fileInput");
      }
    });

    test("round-trips frontend params losslessly", () => {
      const automation: AutomationConfig = {
        ...sampleAutomation,
        operations: [
          { operation: "compress", parameters: { compressionLevel: 9 } },
        ],
      };
      const exported = convertToFolderScanningConfig(automation, registry);
      const parsed = parseFolderScanningConfig(exported, registry);
      expect(parsed.unresolvedOperations).toEqual([]);
      expect(parsed.automation.operations[0]).toEqual({
        operation: "compress",
        parameters: { compressionLevel: 9 },
      });
    });

    test("keeps unknown operations verbatim and reports them", () => {
      const config = {
        name: "Mystery",
        pipeline: [{ operation: "unknownOp", parameters: {} }],
      };
      const parsed = parseFolderScanningConfig(config, registry);
      expect(parsed.unresolvedOperations).toEqual(["unknownOp"]);
      expect(parsed.automation.operations[0].operation).toBe("unknownOp");
    });

    test("throws on missing pipeline array", () => {
      expect(() => parseFolderScanningConfig({ name: "x" }, registry)).toThrow(
        /pipeline/,
      );
    });
  });

  describe("parseAutomationFile", () => {
    test("auto-detects Automate JSON", () => {
      const text = JSON.stringify({
        name: "x",
        operations: [{ operation: "merge", parameters: {} }],
      });
      const result = parseAutomationFile(text, registry);
      expect(result.format).toBe("automate");
    });

    test("auto-detects Folder Scanning JSON", () => {
      const text = JSON.stringify({
        name: "x",
        pipeline: [{ operation: "merge", parameters: {} }],
      });
      const result = parseAutomationFile(text, registry);
      expect(result.format).toBe("folderScanning");
    });

    test("rejects mismatched explicit format", () => {
      const text = JSON.stringify({
        name: "x",
        operations: [{ operation: "merge", parameters: {} }],
      });
      expect(() =>
        parseAutomationFile(text, registry, "folderScanning"),
      ).toThrow();
    });

    test("rejects malformed JSON", () => {
      expect(() => parseAutomationFile("{ not json", registry)).toThrow(
        /not valid JSON/,
      );
    });

    test("rejects unrecognized shape", () => {
      expect(() =>
        parseAutomationFile(JSON.stringify({ foo: "bar" }), registry),
      ).toThrow(/Unrecognized JSON/);
    });
  });
});
