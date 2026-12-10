import type {
  CreateSecretErrors,
  CreateSecretRequestDto,
  CreateSecretResponseDto,
} from '../../../shared/src/secretDto';

const SECRETS_ENDPOINT = '/api/secrets';
const BAD_REQUEST_STATUS = 400;
const TOO_MANY_REQUESTS_STATUS = 429;
const TOO_MANY_REQUESTS_MESSAGE = 'Too many requests. Wait a few minutes and try again.';
const UNEXPECTED_ERROR_MESSAGE = 'Something went wrong. Try again.';

export type CreateSecretResult =
  | { status: 'created'; secret: CreateSecretResponseDto }
  | { status: 'invalid'; errors: CreateSecretErrors }
  | { status: 'failed'; message: string };

async function readCreateSecretResponse(response: Response): Promise<CreateSecretResult> {
  if (response.ok) {
    const secret: CreateSecretResponseDto = await response.json();
    return { status: 'created', secret };
  }
  if (response.status === BAD_REQUEST_STATUS) {
    const { errors }: { errors: CreateSecretErrors } = await response.json();
    return { status: 'invalid', errors };
  }
  if (response.status === TOO_MANY_REQUESTS_STATUS) {
    return { status: 'failed', message: TOO_MANY_REQUESTS_MESSAGE };
  }
  return { status: 'failed', message: UNEXPECTED_ERROR_MESSAGE };
}

export async function createSecret(request: CreateSecretRequestDto): Promise<CreateSecretResult> {
  try {
    const response = await fetch(SECRETS_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });
    return await readCreateSecretResponse(response);
  } catch {
    return { status: 'failed', message: UNEXPECTED_ERROR_MESSAGE };
  }
}
