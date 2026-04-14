/**
 * One-shot smoke test: PGlite + seed + HTTP login + /me/dashboard
 */
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const apiRoot = join(__dirname, '..');
const env = {
  ...process.env,
  USE_PGLITE: 'true',
  // Allow smoke to run when CI or a developer is still on Node 24 (PGlite may still fail later).
  SKIP_PGLITE_NODE_GUARD: '1',
  // Use an isolated on-disk DB for smoke to avoid conflicts with dev servers.
  PGLITE_DATA_DIR: '.pgdata-smoke',
  JWT_SECRET: 'smoke-test',
  PORT: '4011',
};

async function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function httpJson(url, opts = {}) {
  const res = await fetch(url, opts);
  const text = await res.text();
  let body;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  if (!res.ok) {
    throw new Error(`${opts.method ?? 'GET'} ${url} -> ${res.status}: ${text}`);
  }
  return body;
}

const init = spawn('node', ['prisma/pglite-init.mjs'], { cwd: apiRoot, stdio: 'inherit', env });
await new Promise((resolve, reject) => {
  init.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`pglite-init ${code}`))));
});

const seed = spawn('npx', ['ts-node', 'prisma/seed.ts'], { cwd: apiRoot, stdio: 'inherit', env });
await new Promise((resolve, reject) => {
  seed.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`seed ${code}`))));
});

const server = spawn('node', ['dist/main.js'], { cwd: apiRoot, env, stdio: 'pipe' });
let out = '';
server.stderr.on('data', (c) => {
  out += c.toString();
});
server.stdout.on('data', (c) => {
  out += c.toString();
});

for (let i = 0; i < 40; i++) {
  if (out.includes('listening')) break;
  await wait(250);
}

const login = await httpJson('http://127.0.0.1:4011/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'jamie@acme.demo',
    password: 'ChangeMe!123',
    tenantSlug: 'acme-demo',
  }),
});

if (!login.accessToken) {
  server.kill('SIGTERM');
  throw new Error('No accessToken in login response');
}

const dash = await httpJson('http://127.0.0.1:4011/me/dashboard', {
  headers: { Authorization: `Bearer ${login.accessToken}` },
});

server.kill('SIGTERM');
await wait(200);

if (!dash.employee?.name) {
  throw new Error('Dashboard missing employee.name');
}

console.log('Smoke OK:', dash.employee.name, '| attendance:', dash.attendance?.status);
