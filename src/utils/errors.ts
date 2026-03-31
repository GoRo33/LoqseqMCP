export class LogseqApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly method: string,
  ) {
    super(message);
    this.name = "LogseqApiError";
  }
}

export class LogseqConnectionError extends Error {
  public override readonly cause?: unknown;

  constructor(message: string, cause?: unknown) {
    super(message);
    this.name = "LogseqConnectionError";
    this.cause = cause;
  }
}

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

export function toUserFacingError(error: unknown): string {
  if (error instanceof LogseqConnectionError) {
    return `Cannot connect to Logseq. Ensure Logseq is running and HTTP API is enabled at the configured URL.`;
  }
  if (error instanceof LogseqApiError) {
    return `Logseq API error (${error.method}): ${error.message}`;
  }
  if (error instanceof ValidationError) {
    return `Invalid input: ${error.message}`;
  }
  if (error instanceof Error) {
    return `Unexpected error: ${error.message}`;
  }
  return "An unknown error occurred";
}
