import type {
  CreateSecretErrors,
  CreateSecretRequestDto,
  CreateSecretResponseDto,
  RevokeSecretRequestDto,
  SecretAvailabilityResponseDto,
  SecretStatusResponseDto,
  ViewSecretRequestDto,
  ViewSecretResponseDto,
} from '../../../shared/src/secretDto';

const SECRETS_ENDPOINT = '/api/secrets';
const BAD_REQUEST_STATUS = 400;
const UNAUTHORIZED_STATUS = 401;
const FORBIDDEN_STATUS = 403;
const NOT_FOUND_STATUS = 404;
const TOO_MANY_REQUESTS_STATUS = 429;
const UNEXPECTED_ERROR_MESSAGE = 'Something went wrong. Try again.';

const UNAVAILABLE_SECRET_STATUSES = new Set([FORBIDDEN_STATUS, NOT_FOUND_STATUS]);

const FAILURE_MESSAGES_BY_STATUS: Partial<Record<number, string>> = {
  [TOO_MANY_REQUESTS_STATUS]: 'Too many requests. Wait a few minutes and try again.',
};

type FailedResult = { status: 'failed'; message: string };

type NotFoundResult = { status: 'notFound' };

export type CreateSecretResult =
  | { status: 'created'; secret: CreateSecretResponseDto }
  | { status: 'invalid'; errors: CreateSecretErrors }
  | FailedResult;

export type SecretAvailabilityResult =
  { status: 'available'; hasPassphrase: boolean } | NotFoundResult | FailedResult;

export type ViewSecretResult =
  | { status: 'viewed'; secret: ViewSecretResponseDto }
  | { status: 'wrongPassphrase' }
  | NotFoundResult
  | FailedResult;

export type SecretStatusResult =
  { status: 'found'; secretStatus: SecretStatusResponseDto } | NotFoundResult | FailedResult;

export type RevokeSecretResult = { status: 'revoked' } | NotFoundResult | FailedResult;

function createSecretPath(id: string): string {
  return `${SECRETS_ENDPOINT}/${encodeURIComponent(id)}`;
}

function createJsonPostInit(body: unknown): RequestInit {
  return {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
}

function createFailedResult(response: Response): FailedResult {
  const message = FAILURE_MESSAGES_BY_STATUS[response.status] ?? UNEXPECTED_ERROR_MESSAGE;
  return { status: 'failed', message };
}

async function requestSecretApi<Result>(
  path: string,
  init: RequestInit,
  readResponse: (response: Response) => Promise<Result>,
): Promise<Result | FailedResult> {
  try {
    const response = await fetch(path, init);
    return await readResponse(response);
  } catch {
    return { status: 'failed', message: UNEXPECTED_ERROR_MESSAGE };
  }
}

async function readCreateSecretResponse(response: Response): Promise<CreateSecretResult> {
  if (response.ok) {
    const secret: CreateSecretResponseDto = await response.json();
    return { status: 'created', secret };
  }
  if (response.status === BAD_REQUEST_STATUS) {
    const { errors }: { errors: CreateSecretErrors } = await response.json();
    return { status: 'invalid', errors };
  }
  return createFailedResult(response);
}

function createUnavailableSecretResult(response: Response): NotFoundResult | FailedResult {
  if (UNAVAILABLE_SECRET_STATUSES.has(response.status)) {
    return { status: 'notFound' };
  }
  return createFailedResult(response);
}

async function readSecretAvailabilityResponse(
  response: Response,
): Promise<SecretAvailabilityResult> {
  if (response.ok) {
    const { hasPassphrase }: SecretAvailabilityResponseDto = await response.json();
    return { status: 'available', hasPassphrase };
  }
  return createUnavailableSecretResult(response);
}

async function readViewSecretResponse(response: Response): Promise<ViewSecretResult> {
  if (response.ok) {
    const secret: ViewSecretResponseDto = await response.json();
    return { status: 'viewed', secret };
  }
  if (response.status === UNAUTHORIZED_STATUS) {
    return { status: 'wrongPassphrase' };
  }
  return createUnavailableSecretResult(response);
}

async function readSecretStatusResponse(response: Response): Promise<SecretStatusResult> {
  if (response.ok) {
    const secretStatus: SecretStatusResponseDto = await response.json();
    return { status: 'found', secretStatus };
  }
  return createUnavailableSecretResult(response);
}

async function readRevokeSecretResponse(response: Response): Promise<RevokeSecretResult> {
  if (response.ok) {
    return { status: 'revoked' };
  }
  return createUnavailableSecretResult(response);
}

export function createSecret(request: CreateSecretRequestDto): Promise<CreateSecretResult> {
  return requestSecretApi(SECRETS_ENDPOINT, createJsonPostInit(request), readCreateSecretResponse);
}

export function checkSecretAvailability(id: string): Promise<SecretAvailabilityResult> {
  return requestSecretApi(
    `${createSecretPath(id)}/availability`,
    { cache: 'no-store' },
    readSecretAvailabilityResponse,
  );
}

export function viewSecret(id: string, passphrase: string | null): Promise<ViewSecretResult> {
  const request: ViewSecretRequestDto = { passphrase };
  return requestSecretApi(
    `${createSecretPath(id)}/views`,
    { ...createJsonPostInit(request), cache: 'no-store' },
    readViewSecretResponse,
  );
}

export function getSecretStatus(id: string, revokeKey: string): Promise<SecretStatusResult> {
  return requestSecretApi(
    createSecretPath(id),
    { cache: 'no-store', headers: { Authorization: `Bearer ${revokeKey}` } },
    readSecretStatusResponse,
  );
}

export function revokeSecret(id: string, revokeKey: string): Promise<RevokeSecretResult> {
  const request: RevokeSecretRequestDto = { revokeKey };
  return requestSecretApi(
    `${createSecretPath(id)}/revocations`,
    createJsonPostInit(request),
    readRevokeSecretResponse,
  );
}
