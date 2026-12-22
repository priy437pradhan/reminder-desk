// Installs what is missing, builds, starts the backend and frontend, and opens the website.
//   npm start        use the app
//   npm run phone    also let your phone open it on the same Wi-Fi
//   npm run dev      reload while you change the code
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { homedir, networkInterfaces } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dev = process.argv.includes('--dev');
const phone = process.argv.includes('--phone');
const windows = process.platform === 'win32';
const say = (text) => console.log(`\n  ${text}`);
const quit = (text) => { console.error(`\n  ${text}\n`); process.exit(1); };

const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 20 || (major === 20 && minor < 19)) quit(`Node.js ${process.versions.node} is too old. Please install version 22 or newer. On a Mac: brew install node`);

const env = { ...process.env, NEXT_TELEMETRY_DISABLED: '1' };
const npm = (folder, ...args) => {
  const done = spawnSync('npm', args, { cwd: join(root, folder), stdio: ['ignore', 'pipe', 'pipe'], env, shell: windows, encoding: 'utf8' });
  if (done.status !== 0) quit(`"npm ${args.join(' ')}" failed in ${folder}:\n\n${done.stdout ?? ''}${done.stderr ?? done.error ?? ''}`);
};

const newest = (path) => {
  if (!statSync(path).isDirectory()) return statSync(path).mtimeMs;
  return Math.max(0, ...readdirSync(path).filter((n) => !['node_modules', 'dist', 'data', '.next', 'test', 'next-env.d.ts', 'tsconfig.tsbuildinfo'].includes(n)).map((n) => newest(join(path, n))));
};
const isNew = (stamp, time) => !existsSync(stamp) || Number(readFileSync(stamp, 'utf8')) < time;

const health = async (port) => {
  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/health`, { signal: AbortSignal.timeout(3000) });
    return (await res.json()).app === 'reminder-desk';
  } catch { return false; }
};
const canListen = (port, host) => new Promise((ok) => {
  const s = createServer().once('error', () => ok(false)).once('listening', () => s.close(() => ok(true)));
  s.listen(port, host);
});
const isFree = async (port) => (await canListen(port, '127.0.0.1')) && (await canListen(port));
const freePort = async (from) => { for (let p = from; p < from + 50; p++) if (await isFree(p)) return p; quit(`No free port found near ${from}.`); };

const open = (url) => {
  if (process.env.NO_OPEN) return;
  const [cmd, args] = process.platform === 'darwin' ? ['open', [url]] : windows ? ['cmd', ['/c', 'start', '', url]] : ['xdg-open', [url]];
  spawn(cmd, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
};

// Already running in another terminal window? Two copies must not share one database.
// The records live outside this folder, so replacing it with a newer version keeps them.
const data = process.env.DATA_DIR || join(homedir(), 'ReminderDesk-data');
mkdirSync(data, { recursive: true });
const portFile = join(data, 'running-port');
if (existsSync(portFile)) {
  const port = Number(readFileSync(portFile, 'utf8'));
  if (await health(port)) {
    if (phone || dev) quit('Reminder desk is already running in another terminal window. Stop it there with Ctrl+C first.');
    say(`Reminder desk is already running: http://localhost:${port}\n`);
    open(`http://localhost:${port}`);
    process.exit(0);
  }
}

for (const folder of ['backend', 'frontend']) {
  const lock = newest(join(root, folder, 'package-lock.json'));
  const stamp = join(root, folder, 'node_modules', '.installed');
  if (isNew(stamp, lock)) {
    say(`Installing the ${folder} packages. This happens only the first time.`);
    npm(folder, 'ci', '--no-audit', '--no-fund');
    writeFileSync(stamp, String(lock));
  }
}
if (!dev) {
  for (const [folder, out] of [['backend', 'dist'], ['frontend', '.next']]) {
    const changed = newest(join(root, folder));
    const stamp = join(root, folder, out, 'built');
    if (isNew(stamp, changed)) {
      say(`Preparing the ${folder}. This can take a minute.`);
      npm(folder, 'run', 'build');
      writeFileSync(stamp, String(newest(join(root, folder))));
    }
  }
}

const backPort = await freePort(4000);
const webPort = await freePort(3000);
const children = [];
let stopping = false;
// Ctrl+C reaches the children directly, so they first get time to close the database themselves.
const stop = (code = 0, wait = 0) => {
  if (stopping) return;
  stopping = true;
  let left = children.filter((c) => c.exitCode === null && c.signalCode === null);
  const end = () => process.exit(code);
  if (!left.length) end();
  for (const c of left) { c.once('exit', () => { left = left.filter((x) => x !== c); if (!left.length) end(); }); setTimeout(() => c.kill('SIGTERM'), wait); }
  setTimeout(() => { left.forEach((c) => c.kill('SIGKILL')); end(); }, 8000).unref();
};
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, () => stop(0, signal === 'SIGINT' ? 3000 : 0));
const run = (folder, args, more) => {
  const child = spawn(process.execPath, args, { cwd: join(root, folder), env: { ...env, ...more }, stdio: ['ignore', dev ? 'inherit' : 'ignore', 'inherit'] });
  child.on('exit', (code) => { if (!stopping) { console.error(`\n  The ${folder} stopped. The reason is in the lines above.\n`); stop(code || 1); } });
  children.push(child);
};
if (dev) {
  npm('backend', 'run', 'build');
  run('backend', ['node_modules/typescript/bin/tsc', '-p', '.', '-w', '--preserveWatchOutput'], {});
}
run('backend', dev ? ['--watch', 'dist/main.js'] : ['dist/main.js'], { PORT: String(backPort), HOST: '127.0.0.1', DATA_DIR: join(data, 'database') });
run('frontend', ['node_modules/next/dist/bin/next', dev ? 'dev' : 'start', '-p', String(webPort), '-H', phone ? '0.0.0.0' : '127.0.0.1'], { API_URL: `http://127.0.0.1:${backPort}` });

for (let i = 0; i < 240 && !stopping; i++) {
  if (await health(webPort)) {
    writeFileSync(portFile, String(webPort));
    say(`Reminder desk is ready: http://localhost:${webPort}`);
    if (phone) {
      const ips = Object.values(networkInterfaces()).flat().filter((n) => n.family === 'IPv4' && !n.internal).map((n) => n.address);
      ips.forEach((ip) => say(`On your phone (same Wi-Fi): http://${ip}:${webPort}`));
    }
    say('Keep this window open while you use it. Press Ctrl+C to stop.\n');
    open(`http://localhost:${webPort}`);
    break;
  }
  if (i === 239) { console.error('\n  The website did not start in time.\n'); stop(1); }
  await new Promise((r) => setTimeout(r, 500));
}
