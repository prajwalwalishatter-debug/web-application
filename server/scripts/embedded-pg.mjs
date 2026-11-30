/* global console, process */
import EmbeddedPostgres from 'embedded-postgres';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbDir = path.resolve(__dirname, '../.data/postgres');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const pg = new EmbeddedPostgres({
  databaseDir: dbDir,
  user: 'postgres',
  password: 'postgres_dev_password',
  port: 5432,
  persistent: true,
});

async function main() {
  const isInit = !fs.existsSync(path.join(dbDir, 'PG_VERSION'));
  if (isInit) {
    console.log('[PG-SERVICE] Initialising Postgres cluster in', dbDir);
    await pg.initialise();
  }

  console.log('[PG-SERVICE] Starting Postgres on port 5432...');
  await pg.start();
  console.log('[PG-SERVICE] PostgreSQL 16 started and listening on 127.0.0.1:5432');

  try {
    await pg.createDatabase('real_estate_db');
    console.log('[PG-SERVICE] Created database real_estate_db');
  } catch (err) {
    // Database might already exist
    console.log('[PG-SERVICE] Database real_estate_db check:', err?.message || 'ready');
  }

  // Keep process alive if run as daemon or service
  process.on('SIGINT', async () => {
    console.log('[PG-SERVICE] Stopping PostgreSQL...');
    await pg.stop();
    process.exit(0);
  });

  process.on('SIGTERM', async () => {
    console.log('[PG-SERVICE] Stopping PostgreSQL...');
    await pg.stop();
    process.exit(0);
  });
}

main().catch((err) => {
  console.error('[PG-SERVICE] Failed to start Postgres:', err);
  process.exit(1);
});
