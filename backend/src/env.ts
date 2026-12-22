import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Reads backend/.env when it exists. Settings already given by the terminal win. Imported first in main.ts.
const file = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(file)) process.loadEnvFile(file);

/** Where the built-in database is saved. Outside the project, so replacing the code keeps the records. */
process.env.DATA_DIR ||= join(homedir(), 'ReminderDesk-data', 'database');
