/**
 * Local client-side build has no external failure registry. All reporting
 * functions are safe no-ops; error parsing helpers remain for local UI.
 */

interface ToolFailureReport {
  /** The tool that failed, e.g. `remove-password`. */
  operation: string;
  /** Whatever the tool call rejected with. */
  error: unknown;
  /** Opaque file ids from FileContext. Names are deliberately not accepted. */
  fileIds?: string[];
  /**
   * Accepted and ignored, so a call site that has names on hand cannot pass them
   * somewhere they would be stored. Present to make that explicit rather than to
   * be used.
   */
  fileNames?: string[];
}

/**
 * The `errorCode` from a tool's Problem Details response, or null when there is
 * none. A download-typed call fails with a Blob body, so that shape is parsed too.
 */
export async function errorCodeOf(error: unknown): Promise<string | null> {
  const data = (error as { response?: { data?: unknown } })?.response?.data;
  if (!data) return null;

  const body = await asJson(data);
  const code = (body as { errorCode?: unknown })?.errorCode;
  return typeof code === "string" && code.trim() !== "" ? code : null;
}

async function asJson(data: unknown): Promise<unknown> {
  if (typeof data === "object" && data !== null && !isBlobLike(data)) {
    return data;
  }
  try {
    const text = isBlobLike(data)
      ? await data.text()
      : typeof data === "string"
        ? data
        : "";
    return text ? JSON.parse(text) : null;
  } catch {
    return null;
  }
}

function isBlobLike(value: unknown): value is { text: () => Promise<string> } {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { text?: unknown }).text === "function"
  );
}

/**
 * Report a failure whose code and wording are already known, for a client that has learned
 * something new about a document it already reported. Folds on by the server's own dedup.
 */
export async function reportKnownFailure(_report: {
  operation: string;
  errorCode: string;
  detail: string | null;
  fileIds?: string[];
}): Promise<void> {
  // No external reporting.
}

export async function reportToolFailure(_report: ToolFailureReport): Promise<void> {
  // No external reporting.
}

export async function reportFilesRemoved(_fileIds: string[]): Promise<void> {
  // No external reporting.
}

/**
 * A user cancelling is the one failure worth dropping. Both shapes are checked, since
 * `useToolApiCalls` rethrows an axios cancellation as an Error with the original as its cause.
 */
export function wasCancelled(error: unknown): boolean {
  const candidate = error as {
    code?: unknown;
    name?: unknown;
    message?: unknown;
    cause?: { code?: unknown; name?: unknown };
  };
  return (
    candidate?.code === "ERR_CANCELED" ||
    candidate?.cause?.code === "ERR_CANCELED" ||
    candidate?.name === "CanceledError" ||
    candidate?.cause?.name === "CanceledError" ||
    candidate?.message === "Operation was cancelled"
  );
}
