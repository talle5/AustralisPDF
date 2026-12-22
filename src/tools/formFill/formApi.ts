import type {
  FormField,
  FieldEditBatch,
  FieldEditResult,
} from "@editor/tools/formFill/types";

const OFFLINE_ERROR =
  "Server form API operations are unavailable in local client-side mode.";

export async function fetchFormFieldsWithCoordinates(
  _file: File | Blob,
): Promise<FormField[]> {
  return [];
}

export async function fillFormFields(
  _file: File | Blob,
  _values: Record<string, string>,
  _flatten: boolean = false,
): Promise<Blob> {
  throw new Error(OFFLINE_ERROR);
}

export async function extractFormFieldsCsv(
  _file: File | Blob,
  _values?: Record<string, string>,
): Promise<Blob> {
  throw new Error(OFFLINE_ERROR);
}

export async function extractFormFieldsXlsx(
  _file: File | Blob,
  _values?: Record<string, string>,
): Promise<Blob> {
  throw new Error(OFFLINE_ERROR);
}

export async function applyFieldEdits(
  _file: File | Blob,
  _batch: FieldEditBatch,
): Promise<FieldEditResult> {
  throw new Error(OFFLINE_ERROR);
}
