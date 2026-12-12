import 'dotenv/config';
import { spawnSync } from 'node:child_process';

const target = new URL(process.env.DATABASE_URL || '');
target.pathname = '/turfbookpk_closedtest';
const result = spawnSync(process.execPath, ['scripts/migrate-locked.mjs'], {
  cwd: process.cwd(),
  env: { ...process.env, DATABASE_URL: target.toString(), DB_POOL_MODE: 'direct' },
  stdio: 'inherit',
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
