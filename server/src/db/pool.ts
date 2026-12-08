import { Pool } from 'pg';

export type DatabaseClient = Pick<Pool, 'query' | 'connect'>;

export function createPool(databaseUrl: string): Pool {
  return new Pool({ connectionString: databaseUrl });
}
