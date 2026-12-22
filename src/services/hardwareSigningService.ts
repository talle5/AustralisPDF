/** A signing certificate held on a hardware source (Windows store or PKCS#11 token). */
export interface HardwareCertificateInfo {
  alias: string;
  source: "WINDOWS_STORE" | "PKCS11";
  subject: string;
  issuer: string;
  subjectCommonName: string;
  issuerCommonName: string;
  serialNumber: string;
  keyAlgorithm: string;
  notBefore: string;
  notAfter: string;
  expired: boolean;
  notYetValid: boolean;
}

export interface Pkcs11LibraryInfo {
  name: string;
  path: string;
}

export interface HardwareSigningCapabilities {
  desktop: boolean;
  osName: string;
  windowsStoreSupported: boolean;
  pkcs11Supported: boolean;
  detectedLibraries: Pkcs11LibraryInfo[];
}

/** Local browser mode has no hardware certificate store bridge. */
export async function getHardwareSigningCapabilities(): Promise<HardwareSigningCapabilities> {
  return {
    desktop: false,
    osName: "",
    windowsStoreSupported: false,
    pkcs11Supported: false,
    detectedLibraries: [],
  };
}

export async function listWindowsCertificates(): Promise<
  HardwareCertificateInfo[]
> {
  return [];
}

export async function listPkcs11Certificates(_params: {
  libraryPath: string;
  slot?: number;
  pin: string;
}): Promise<HardwareCertificateInfo[]> {
  return [];
}
