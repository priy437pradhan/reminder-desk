import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const cwd = fileURLToPath(new URL('../backend', import.meta.url));
for (const args of [['node_modules/typescript/bin/tsc', '-p', '.'], ['--test', 'test/api.test.mjs']]) {
  const { status } = spawnSync(process.execPath, args, { cwd, stdio: 'inherit' });
  if (status) process.exit(status);
}
