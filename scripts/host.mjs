// Runs the website on a hosting service: the backend stays private and the frontend answers visitors on PORT.
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is missing. Add your PostgreSQL address in the hosting settings.');
  process.exit(1);
}
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const backPort = '4100';
const children = [];
let stopping = false;
const stop = (code) => {
  if (stopping) return;
  stopping = true;
  children.forEach((c) => c.kill('SIGTERM'));
  setTimeout(() => process.exit(code), 3000);
};
const run = (folder, args, more) => {
  const child = spawn(process.execPath, ['--max-old-space-size=170', ...args], { cwd: join(root, folder), stdio: 'inherit', env: { ...process.env, ...more } });
  child.on('exit', () => { if (!stopping) { console.error(`The ${folder} stopped.`); stop(1); } });
  children.push(child);
};
process.on('SIGTERM', () => stop(0));
process.on('SIGINT', () => stop(0));

run('backend', ['dist/main.js'], { PORT: backPort, HOST: '127.0.0.1', COOKIE_SECURE: process.env.COOKIE_SECURE ?? 'true' });
run('frontend', ['node_modules/next/dist/bin/next', 'start', '-H', '0.0.0.0', '-p', process.env.PORT ?? '3000'], { API_URL: `http://127.0.0.1:${backPort}` });
