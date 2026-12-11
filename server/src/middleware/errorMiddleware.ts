import type { ErrorRequestHandler } from 'express';

const MIN_CLIENT_ERROR_STATUS = 400;
const MAX_CLIENT_ERROR_STATUS = 499;
const INTERNAL_SERVER_ERROR_STATUS = 500;

function getClientErrorStatus(error: unknown): number | null {
  if (typeof error !== 'object' || error === null || !('status' in error)) {
    return null;
  }
  const { status } = error;
  const isClientError =
    typeof status === 'number' &&
    status >= MIN_CLIENT_ERROR_STATUS &&
    status <= MAX_CLIENT_ERROR_STATUS;
  return isClientError ? status : null;
}

export function createErrorMiddleware(): ErrorRequestHandler {
  return (error, _req, res, _next) => {
    const clientErrorStatus = getClientErrorStatus(error);
    if (clientErrorStatus === null) {
      console.error(error);
    }
    res.sendStatus(clientErrorStatus ?? INTERNAL_SERVER_ERROR_STATUS);
  };
}
