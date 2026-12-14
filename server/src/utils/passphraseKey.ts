import { hkdfSync, randomBytes, scryptSync } from 'node:crypto';

const PASSPHRASE_SALT_BYTES = 16;
const KEY_DERIVATION_DIGEST = 'sha256';
const KEY_DERIVATION_INFO = 'hysjlink-passphrase-key';

export function generatePassphraseSalt(): Buffer {
  return randomBytes(PASSPHRASE_SALT_BYTES);
}

function derivePassphraseKey(serverKey: Buffer, passphrase: string, salt: Buffer): Buffer {
  const stretchedPassphrase = scryptSync(passphrase, salt, serverKey.length);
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

export function resolveEncryptionKey(
  serverKey: Buffer,
  passphraseSalt: Buffer | null,
  passphrase: string | null,
): Buffer {
  if (!passphraseSalt) {
    return serverKey;
  }
  if (passphrase === null) {
    throw new Error('Passphrase required');
  }
  return derivePassphraseKey(serverKey, passphrase, passphraseSalt);
}
