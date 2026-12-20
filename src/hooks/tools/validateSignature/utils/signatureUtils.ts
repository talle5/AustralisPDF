import {
  SignatureValidationBackendResult,
  SignatureValidationSignature,
} from "@editor/types/validateSignature";
import type { StirlingFile } from "@editor/types/fileContext";

export const coerceString = (
  value: string | number | null | undefined,
): string => {
  if (value === null || value === undefined) {
    return "";
  }
  return String(value);
};

export const coerceNumber = (
  value: number | string | null | undefined,
): number | null => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string") {
    const parsed = parseInt(value, 10);
    return Number.isNaN(parsed) ? null : parsed;
  }
  return null;
};

export const normalizeBackendResult = (
  item: SignatureValidationBackendResult,
  stirlingFile: StirlingFile,
  index: number,
): SignatureValidationSignature => ({
  id: `${stirlingFile.fileId}-${index}`,
  valid: Boolean(item.valid),
  chainValid: Boolean(item.chainValid),
  trustValid: Boolean(item.trustValid),
  notExpired: Boolean(item.notExpired),
  // Default to covered when the backend omits it (older payloads) to avoid false alarms.
  coversEntireDocument: item.coversEntireDocument !== false,
  revocationChecked:
    item.revocationChecked === null || item.revocationChecked === undefined
      ? null
      : Boolean(item.revocationChecked),
  revocationStatus: item.revocationStatus
    ? coerceString(item.revocationStatus)
    : null,
  validationTimeSource: item.validationTimeSource
    ? coerceString(item.validationTimeSource)
    : null,
  signerName: coerceString(item.signerName),
  signatureDate: coerceString(item.signatureDate),
  reason: coerceString(item.reason),
  location: coerceString(item.location),
  issuerDN: coerceString(item.issuerDN),
  subjectDN: coerceString(item.subjectDN),
  serialNumber: coerceString(item.serialNumber),
  validFrom: coerceString(item.validFrom),
  validUntil: coerceString(item.validUntil),
  signatureAlgorithm: coerceString(item.signatureAlgorithm),
  keySize: coerceNumber(item.keySize),
  version: coerceString(item.version),
  keyUsages: Array.isArray(item.keyUsages)
    ? item.keyUsages.filter(Boolean).map(coerceString)
    : [],
  selfSigned: Boolean(item.selfSigned),
  errorMessage: item.errorMessage ? coerceString(item.errorMessage) : null,
});
