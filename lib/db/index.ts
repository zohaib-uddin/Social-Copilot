import 'dotenv/config';
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';

const databaseUrl = process.env.DATABASE_URL?.trim();

function createMockDb() {
  const createChain = (): any => {
    const fn: any = (..._args: any[]) => createChain();
    return new Proxy(fn, {
      get(_target, prop) {
        if (prop === 'then') {
          return (resolve: any) => Promise.resolve([]).then(resolve);
        }
        if (prop === 'catch') {
          return (reject: any) => Promise.resolve([]).catch(reject);
        }
        if (prop === 'findMany') return async () => [];
        if (prop === 'findFirst' || prop === 'findUnique') return async () => null;
        if (prop === 'create' || prop === 'update') return async (d: any) => d?.data ?? {};
        if (prop === 'delete') return async () => ({});
        return createChain();
      },
    });
  };

  return createChain();
}

let dbInstance: ReturnType<typeof drizzle<typeof schema>>;

if (!databaseUrl) {
  console.warn(
    '[Social Copilot DB Warning] DATABASE_URL is missing in .env. Server is running in offline/mock DB mode until you add your Neon PostgreSQL connection string.',
  );
  dbInstance = createMockDb();
} else {
  try {
    const sql = neon(databaseUrl);
    dbInstance = drizzle(sql, { schema });
  } catch (err) {
    console.warn('[Social Copilot DB Warning] Failed to initialize Neon DB client. Falling back to mock DB mode:', err);
    dbInstance = createMockDb();
  }
}

export const db = dbInstance;
