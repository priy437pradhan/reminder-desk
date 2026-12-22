import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { Global, Inject, Injectable, Module, type OnApplicationShutdown } from '@nestjs/common';
import { drizzle as drizzlePg } from 'drizzle-orm/node-postgres';
import { drizzle as drizzleLocal, type PgliteDatabase } from 'drizzle-orm/pglite';
import pg from 'pg';
import { migrations } from './migrations.js';

export type Db = PgliteDatabase;
export const DB = Symbol('DB');
const CONNECTION = Symbol('CONNECTION');

interface Connection {
  db: Db;
  close(): Promise<void>;
}

/**
 * With DATABASE_URL set, uses that PostgreSQL server (for hosting).
 * Without it, uses PostgreSQL built into the app and saved in DATA_DIR, so nothing has to be installed.
 */
async function connect(): Promise<Connection> {
  if (process.env.DATABASE_URL) {
    // Also accepts the whole "psql 'postgresql://...'" line that some database websites give you to copy.
    const address = process.env.DATABASE_URL.match(/postgres(?:ql)?:\/\/[^\s'"]+/)?.[0];
    if (!address) stop('DATABASE_URL in backend/.env is not a PostgreSQL address. It should start with postgresql://');
    const pool = new pg.Pool({ connectionString: address, ssl: process.env.DATABASE_SSL === 'true' ? true : undefined, connectionTimeoutMillis: 20_000 });
    // Online databases close unused connections. The pool opens a new one at the next request.
    pool.on('error', () => {});
    try {
      await pool.query('SELECT 1');
    } catch (e) {
      stop(`Could not connect to the database in backend/.env: ${(e as Error).message || (e as { code?: string }).code}`);
    }
    await migrate((sql) => pool.query(sql), async () => (await pool.query('SELECT max(version) AS v FROM migrations')).rows[0].v);
    console.log('Connected to the online database.');
    return { db: drizzlePg(pool) as unknown as Db, close: () => pool.end() };
  }
  const folder = process.env.DATA_DIR!;
  mkdirSync(folder, { recursive: true });
  await onlyOne(`${folder}-port`);
  const local = await PGlite.create(folder);
  await migrate((sql) => local.exec(sql), async () => (await local.query<{ v: number | null }>('SELECT max(version) AS v FROM migrations')).rows[0].v);
  return { db: drizzleLocal(local), close: () => local.close() };
}

function stop(reason: string): never {
  console.error(`\n  ${reason}\n`);
  process.exit(1);
}

/** Two backends writing to one built-in database would damage it, so the second one stops. */
async function onlyOne(file: string) {
  const port = existsSync(file) ? Number(readFileSync(file, 'utf8')) : 0;
  const running = port && await fetch(`http://127.0.0.1:${port}/health`, { signal: AbortSignal.timeout(2000) })
    .then((r) => r.json()).then((r) => r.app === 'reminder-desk', () => false);
  if (running) {
    stop(`The backend is already running on port ${port}. Stop it there with Ctrl+C first.`);
  }
  writeFileSync(file, String(process.env.PORT ?? 4000));
}

async function migrate(run: (sql: string) => Promise<unknown>, current: () => Promise<number | null>) {
  await run('CREATE TABLE IF NOT EXISTS migrations (version integer PRIMARY KEY)');
  for (let i = (await current()) ?? 0; i < migrations.length; i++) {
    await run(`BEGIN; ${migrations[i]}; INSERT INTO migrations VALUES (${i + 1}); COMMIT;`);
  }
}

@Injectable()
class DatabaseCloser implements OnApplicationShutdown {
  constructor(@Inject(CONNECTION) private readonly connection: Connection) {}
  onApplicationShutdown() {
    return this.connection.close();
  }
}

@Global()
@Module({
  providers: [
    { provide: CONNECTION, useFactory: connect },
    { provide: DB, useFactory: (c: Connection) => c.db, inject: [CONNECTION] },
    DatabaseCloser,
  ],
  exports: [DB],
})
export class DatabaseModule {}
