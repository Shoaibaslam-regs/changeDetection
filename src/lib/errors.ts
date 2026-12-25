/** An error whose message is safe and useful to show to the user. */
export class AppError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly httpStatus: number,
    readonly canRetry = false,
    /** Kept in the server-side run record, never sent to the browser. */
    readonly rawResponse: string | null = null,
  ) {
    super(message);
    this.name = "AppError";
  }
}
