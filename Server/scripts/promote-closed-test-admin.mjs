import 'dotenv/config';
import postgres from 'postgres';

const phone = process.argv[2];
if (!/^923\d{9}$/.test(phone || '')) throw new Error('Pass the verified test phone in 923001234567 format');
const target = new URL(process.env.DATABASE_URL || '');
target.pathname = '/turfbookpk_closedtest';
const sql = postgres(target.toString(), { max: 1, connect_timeout: 5 });
try {
  const [user] = await sql`SELECT id, role, email, is_verified FROM users WHERE phone = ${phone}`;
  if (!user?.email || !user.is_verified) throw new Error('Sign in with this phone and its email code first; only verified closed-test accounts can become admins');
  if (user.role === 'admin') console.log('This closed-test account already has administrator access.');
  else {
    await sql`UPDATE users SET role = 'admin', updated_at = now() WHERE id = ${user.id} AND email IS NOT NULL AND is_verified = true`;
    console.log('Verified closed-test account granted administrator access. Sign in to the admin panel again.');
  }
} finally {
  await sql.end({ timeout: 1 });
}
