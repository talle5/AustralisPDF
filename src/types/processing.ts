export interface ProcessingError {
  type:
    | "network"
    | "parsing"
    | "memory"
    | "corruption"
    | "timeout"
    | "cancelled";
  message: string;
  recoverable: boolean;
  retryCount: number;
  maxRetries: number;
  originalError?: Error;
}

export interface ProcessedFile {
  id: string;
  pages: PDFPage[];
  totalPages: number;
  metadata: {
    title: string;
    createdAt: string;
    modifiedAt: string;
  };
}

export interface PDFPage {
  id: string;
  pageNumber: number;
  thumbnail: string | null;
  rotation: number;
  selected: boolean;
  splitBefore?: boolean;
}

export type ProcessingStrategy =
  | "immediate_full"
  | "progressive_chunked"
  | "metadata_only"
  | "priority_pages";

export interface FileAnalysis {
  fileSize: number;
  estimatedPageCount?: number;
  isEncrypted: boolean;
  isCorrupted: boolean;
  recommendedStrategy: ProcessingStrategy;
  estimatedProcessingTime: number; // milliseconds
}
