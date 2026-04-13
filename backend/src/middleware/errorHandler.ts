/**
 * Central error handling middleware and AppError class.
 *
 * Services throw AppError for known domain errors (bad input, not found, etc.).
 * The errorHandler middleware catches these and returns a structured JSON
 * response with the appropriate HTTP status code.
 *
 * Unknown errors (programming mistakes, unexpected throws) are caught as
 * 500 Internal Server Error without leaking stack traces to the client.
 *
 * @author Krutik Raythatha
 */

import { NextFunction, Request, Response } from 'express';

/**
 * A domain-level error with an associated HTTP status code.
 * Throw this from any service to signal a client-facing error.
 *
 * @example
 *   throw new AppError('Cart not found', 404);
 */
export class AppError extends Error {
  constructor(
    public readonly message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

/**
 * Wraps an async Express route handler so that any thrown error is forwarded
 * to Express's next() instead of becoming an unhandled rejection.
 *
 * Required for Express 4 which does not automatically catch async errors.
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>,
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    fn(req, res, next).catch(next);
  };
}

/**
 * Express error-handling middleware (4-argument signature required by Express).
 * Must be registered AFTER all routes in app.ts.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  // Unexpected error - log on the server, return a safe message to the client.
  console.error('[Unhandled error]', err);
  res.status(500).json({ error: 'Internal server error' });
}
