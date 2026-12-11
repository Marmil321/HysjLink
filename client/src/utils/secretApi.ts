import type {
  CreateSecretErrors,
  CreateSecretRequestDto,
  CreateSecretResponseDto,
  RevokeSecretRequestDto,
  SecretStatusResponseDto,
  ViewSecretResponseDto,
} from '../../../shared/src/secretDto';

const SECRETS_ENDPOINT = '/api/secrets';
const BAD_REQUEST_STATUS = 400;
const FORBIDDEN_STATUS = 403;
const NOT_FOUND_STATUS = 404;
const TOO_MANY_REQUESTS_STATUS = 429;
const UNEXPECTED_ERROR_MESSAGE = 'Something went wrong. Try again.';
const REVOKE_NOT_FOUND_MESSAGE =
  'This revoke link is not valid, or the secret has already been revoked, opened or has expired.';

const FAILURE_MESSAGES_BY_STATUS: Partial<Record<number, string>> = {
  [FORBIDDEN_STATUS]: 'This secret can only be opened from a different IP address.',
  [NOT_FOUND_STATUS]: 'This secret does not exist, has expired or has already been opened.',
  [TOO_MANY_REQUESTS_STATUS]: 'Too many requests. Wait a few minutes and try again.',
};

type FailedResult = { status: 'failed'; message: string };

export type CreateSecretResult =
  | { status: 'created'; secret: CreateSecretResponseDto }
  | { status: 'invalid'; errors: CreateSecretErrors }
  | FailedResult;

export type ViewSecretResult = { status: 'viewed'; secret: ViewSecretResponseDto } | FailedResult;

export type SecretStatusResult =
  { status: 'found'; secretStatus: SecretStatusResponseDto } | FailedResult;

export type RevokeSecretResult = { status: 'revoked' } | FailedResult;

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

async function readViewSecretResponse(response: Response): Promise<ViewSecretResult> {
  if (response.ok) {
    const secret: ViewSecretResponseDto = await response.json();
    return { status: 'viewed', secret };
  }
  return createFailedResult(response);
}

function createRevokeLinkFailedResult(response: Response): FailedResult {
  if (response.status === NOT_FOUND_STATUS) {
    return { status: 'failed', message: REVOKE_NOT_FOUND_MESSAGE };
  }
  return createFailedResult(response);
}

async function readSecretStatusResponse(response: Response): Promise<SecretStatusResult> {
  if (response.ok) {
    const secretStatus: SecretStatusResponseDto = await response.json();
    return { status: 'found', secretStatus };
  }
  return createRevokeLinkFailedResult(response);
}

async function readRevokeSecretResponse(response: Response): Promise<RevokeSecretResult> {
  if (response.ok) {
    return { status: 'revoked' };
  }
  return createRevokeLinkFailedResult(response);
}

export function createSecret(request: CreateSecretRequestDto): Promise<CreateSecretResult> {
  return requestSecretApi(SECRETS_ENDPOINT, createJsonPostInit(request), readCreateSecretResponse);
}

export function viewSecret(id: string): Promise<ViewSecretResult> {
  return requestSecretApi(
    `${createSecretPath(id)}/views`,
    { method: 'POST', cache: 'no-store' },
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
