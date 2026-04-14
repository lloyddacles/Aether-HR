/**
 * PGlite (WASM Postgres) aborts during init on Node.js 24+ in many setups.
 * This module must be imported before AppModule so we exit before Prisma touches PGlite.
 * @see https://github.com/electric-sql/pglite/issues/884
 */
if (process.env.USE_PGLITE === 'true' && process.env.SKIP_PGLITE_NODE_GUARD !== '1') {
  const major = Number(process.version.slice(1).split('.')[0]);
  if (major >= 24) {
    // eslint-disable-next-line no-console
    console.error(
      `\n[api] PGlite does not work reliably on Node.js ${process.version}.\n` +
        `      Use Node.js 18, 20, or 22 (recommended: 22 LTS).\n` +
        `      Example: nvm install 22 && nvm use 22\n` +
        `      Or run Postgres and set DATABASE_URL, and do not set USE_PGLITE.\n`,
    );
    process.exit(1);
  }
}
