import type { ServerConfig } from '../types/serverConfig.js';

const DEFAULT_PORT = 3000;
const MIN_PORT = 1;
const MAX_PORT = 65_535;
const DEFAULT_TRUSTED_PROXY_HOPS = 0;
const ENCRYPTION_KEY_PATTERN = /^[0-9a-f]{64}$/i;

function readRequiredVariable(env: NodeJS.ProcessEnv, name: string): string {
  const value = env[name];
  if (!value) {
    throw new Error(`${name} must be set`);
  }
  return value;
}

function parseEncryptionKey(value: string): Buffer {
  if (!ENCRYPTION_KEY_PATTERN.test(value)) {
    throw new Error('ENCRYPTION_KEY must be 64 hexadecimal characters');
  }
  return Buffer.from(value, 'hex');
}

function parsePort(value: string | undefined): number {
  if (value === undefined) {
    return DEFAULT_PORT;
  }
  const port = Number(value);
  if (!Number.isInteger(port) || port < MIN_PORT || port > MAX_PORT) {
    throw new Error(`PORT must be a whole number from ${MIN_PORT} to ${MAX_PORT}`);
  }
  return port;
}

function parseTrustedProxyHops(value: string | undefined): number {
  if (value === undefined) {
    return DEFAULT_TRUSTED_PROXY_HOPS;
  }
  const hops = Number(value);
  if (!Number.isInteger(hops) || hops < 0) {
    throw new Error('TRUSTED_PROXY_HOPS must be a whole number of 0 or more');
  }
  return hops;
}

export function loadServerConfig(env: NodeJS.ProcessEnv): ServerConfig {
  return {
    databaseUrl: readRequiredVariable(env, 'DATABASE_URL'),
    encryptionKey: parseEncryptionKey(readRequiredVariable(env, 'ENCRYPTION_KEY')),
    port: parsePort(env.PORT),
    trustedProxyHops: parseTrustedProxyHops(env.TRUSTED_PROXY_HOPS),
  };
}
