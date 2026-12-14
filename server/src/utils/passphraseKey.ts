import { hkdfSync, randomBytes, scrypt } from 'node:crypto';
import { promisify } from 'node:util';

const PASSPHRASE_SALT_BYTES = 16;
const KEY_DERIVATION_DIGEST = 'sha256';
const KEY_DERIVATION_INFO = 'hysjlink-passphrase-key';

const stretchPassphrase = promisify<string, Buffer, number, Buffer>(scrypt);

export function generatePassphraseSalt(): Buffer {
  return randomBytes(PASSPHRASE_SALT_BYTES);
}

async function derivePassphraseKey(
  serverKey: Buffer,
  passphrase: string,
  salt: Buffer,
): Promise<Buffer> {
  const stretchedPassphrase = await stretchPassphrase(passphrase, salt, serverKey.length);
  const combinedKeyMaterial = Buffer.concat([serverKey, stretchedPassphrase]);
  return Buffer.from(
    hkdfSync(
      KEY_DERIVATION_DIGEST,
      combinedKeyMaterial,
      salt,
      KEY_DERIVATION_INFO,
      serverKey.length,
    ),
  );
}

export async function resolveEncryptionKey(
  serverKey: Buffer,
  passphraseSalt: Buffer | null,
  passphrase: string | null,
): Promise<Buffer> {
  if (!passphraseSalt) {
    return serverKey;
  }
  if (passphrase === null) {
    throw new Error('Passphrase required');
  }
  return derivePassphraseKey(serverKey, passphrase, passphraseSalt);
}
