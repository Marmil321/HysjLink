export interface ServerConfig {
  databaseUrl: string;
  encryptionKey: Buffer;
  port: number;
  trustedProxyHops: number;
}
