

import type { Request, Response, NextFunction } from 'express';
import { logger } from '../lib/logger.js';

export interface ApiErrorResponse {
  error: {
    message: string;
    code: string;
    requestId?: string;
    timestamp: string;
  };
}

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const requestId = (req.headers['x-request-id'] as string) ?? 'unknown';

  logger.error(
    {
      err,
      requestId,
      method: req.method,
      url: req.url,
    },
    'Unhandled request error'
  );

  const statusCode = (err as any).statusCode ?? 500;
  const errorCode = (err as any).code ?? 'INTERNAL_ERROR';

  const body: ApiErrorResponse = {
    error: {
      message: statusCode < 500 ? err.message : 'An internal server error occurred',
      code: errorCode,
      requestId,
      timestamp: new Date().toISOString(),
    },
  };

  res.status(statusCode).json(body);
}

export function createHttpError(statusCode: number, message: string, code = 'HTTP_ERROR'): Error {
  const err = new Error(message) as any;
  err.statusCode = statusCode;
  err.code = code;
  return err as Error;
}
