import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import postgres from 'postgres';

const phone = (process.argv[2] || '').replace(/\D/g, '').replace(/^0(?=3\d{9}$)/, '92');
const email = (process.argv[3] || '').trim().toLowerCase();
if (!/^923\d{9}$/.test(phone) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  throw new Error('Pass a Pakistani phone and test email: node scripts/seed-closed-test-admin.mjs 03125028440 name@example.com');
}
const target = new URL(process.env.DATABASE_URL || '');
target.pathname = '/turfbookpk_closedtest';
const sql = postgres(target.toString(), { max: 1, connect_timeout: 5 });
try {
  const matches = await sql`SELECT id, phone, email, role FROM users WHERE phone = ${phone} OR email = ${email}`;
  if (matches.some((user) => user.phone !== phone || user.email !== email)) throw new Error('The phone or email is already paired with another test account');
  if (matches[0]) {
    if (matches[0].role !== 'admin') await sql`UPDATE users SET role = 'admin', updated_at = now() WHERE id = ${matches[0].id}`;
    console.log('Closed-test admin account is ready. Sign in using a fresh email OTP.');
  } else {
    await sql`INSERT INTO users (id, phone, email, full_name, role, is_verified, is_setup_complete) VALUES (${randomUUID()}, ${phone}, ${email}, 'Closed-test administrator', 'admin', false, true)`;
    console.log('Closed-test admin account created. Email verification is required at first sign-in.');
  }
} finally {
  await sql.end({ timeout: 1 });
}
