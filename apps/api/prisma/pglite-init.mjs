/**
 * Applies SQL migrations to on-disk PGlite (no Docker).
 * Safe to run multiple times: tracks applied migrations in a local file.
 */
import { readFileSync, existsSync, mkdirSync, writeFileSync, readdirSync, statSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const apiRoot = join(__dirname, '..');
const rawDir = process.env.PGLITE_DATA_DIR;
const dataDir =
  !rawDir || rawDir === '.pgdata'
    ? join(apiRoot, '.pgdata')
    : rawDir.startsWith('/')
      ? rawDir
      : join(apiRoot, rawDir);
const appliedPath = join(dataDir, '.pglite-migrations.json');
const migrationsDir = join(__dirname, 'migrations');
const legacyFlagPath = join(dataDir, '.migrated-init-v1');

const { PGlite } = await import('@electric-sql/pglite');

mkdirSync(dataDir, { recursive: true });
const pgl = new PGlite(dataDir);
await pgl.waitReady;

let applied = { applied: [] };
if (existsSync(appliedPath)) {
  try {
    applied = JSON.parse(readFileSync(appliedPath, 'utf8'));
    if (!Array.isArray(applied.applied)) applied = { applied: [] };
  } catch {
    applied = { applied: [] };
  }
}

// Backward compatibility: older init script wrote a single flag file after applying the init migration.
// If that file exists, seed the applied list so we don't try to re-run init.
if (applied.applied.length === 0 && existsSync(legacyFlagPath)) {
  applied.applied.push('20250330120000_init');
}

const migrationDirs = readdirSync(migrationsDir)
  .map((name) => join(migrationsDir, name))
  .filter((p) => statSync(p).isDirectory())
  .sort((a, b) => a.localeCompare(b));

let appliedCount = 0;
for (const dirPath of migrationDirs) {
  const name = dirPath.split('/').pop();
  if (!name) continue;
  if (applied.applied.includes(name)) continue;

  const sqlFile = join(dirPath, 'migration.sql');
  if (!existsSync(sqlFile)) continue;
  const sql = readFileSync(sqlFile, 'utf8');
  await pgl.exec(sql);
  applied.applied.push(name);
  appliedCount += 1;
}

writeFileSync(appliedPath, JSON.stringify(applied, null, 2), 'utf8');
console.log(`PGlite: applied ${appliedCount} migration(s).`);

await pgl.close();
