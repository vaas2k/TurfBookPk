import 'dotenv/config';
import { spawn } from 'node:child_process';

const role = process.argv[2];
if (role !== 'api' && role !== 'worker') throw new Error('Use: node scripts/run-closed-test-local.mjs api|worker');
const target = new URL(process.env.DATABASE_URL || '');
target.pathname = '/turfbookpk_closedtest';
const child = spawn(process.execPath, ['--import', 'tsx', role === 'api' ? 'src/server.ts' : 'src/worker.ts'], {
  cwd: process.cwd(),
  env: {
    ...process.env,
    NODE_ENV: 'development',
    DATABASE_URL: target.toString(),
    CLOSED_TEST_MODE: 'true',
    AUTH_OTP_FIXED_CODE: '',
    PAYMENT_PROVIDER: 'mock',
    PAYMENT_ENVIRONMENT: 'sandbox',
  },
  stdio: 'inherit',
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => child.kill(signal));
child.on('exit', (code) => { process.exitCode = code ?? 1; });
