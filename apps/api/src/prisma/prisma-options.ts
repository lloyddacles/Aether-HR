import { join } from 'path';

/**
 * When USE_PGLITE=true, uses embedded Postgres (no Docker). Otherwise uses DATABASE_URL TCP.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function buildPrismaOptions(): any {
  if (process.env.USE_PGLITE !== 'true') {
    return undefined;
  }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { PGlite } = require('@electric-sql/pglite') as typeof import('@electric-sql/pglite');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { PrismaPGlite } = require('pglite-prisma-adapter') as typeof import('pglite-prisma-adapter');

  const rawDir = process.env.PGLITE_DATA_DIR;
  const dataDir =
    !rawDir || rawDir === '.pgdata' ? join(process.cwd(), '.pgdata') : rawDir.startsWith('/') ? rawDir : join(process.cwd(), rawDir);
  const pgl: InstanceType<typeof PGlite> = new PGlite(dataDir);
  return { adapter: new PrismaPGlite(pgl) };
}
