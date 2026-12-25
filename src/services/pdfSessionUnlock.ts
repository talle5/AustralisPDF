import {
  getPdfAccess,
  signedPdfEditsBlocked,
  type PdfAccessInfo,
} from "@editor/services/pdfAccessService";

export class SignedPdfEditsBlockedError extends Error {
  constructor(message = signedPdfEditsBlockedMessage()) {
    super(message);
    this.name = "SignedPdfEditsBlockedError";
  }
}

export function signedPdfEditsBlockedMessage(): string {
  return "This PDF is digitally signed. Editing is blocked by policy to preserve its signature.";
}

export function supportsSessionUnlock(_endpoint?: string): boolean {
  return false;
}

export function signedPdfEditRefused(
  access: PdfAccessInfo | undefined,
  _endpoint?: string,
  _editsInBrowser?: boolean,
): boolean {
  return signedPdfEditsBlocked(access);
}

export function assertPdfSessionEditable(file: File | undefined): void {
  if (!file) return;
  if (signedPdfEditsBlocked(getPdfAccess(file))) {
    throw new SignedPdfEditsBlockedError();
  }
}

export function assertSignedPdfsEditable(
  files: File[],
  _endpoint?: string,
  _editsInBrowser?: boolean,
): void {
  for (const file of files) {
    if (signedPdfEditsBlocked(getPdfAccess(file))) {
      throw new SignedPdfEditsBlockedError();
    }
  }
}
