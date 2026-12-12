import 'dotenv/config';
import postgres from 'postgres';

const source = new URL(process.env.DATABASE_URL || '');
const targetName = 'turfbookpk_closedtest';
const sourceName = source.pathname.slice(1);
if (!sourceName || sourceName === targetName) throw new Error('Set DATABASE_URL to the existing local database used only to create the closed-test database');
const sql = postgres(source.toString(), { max: 1, connect_timeout: 5 });
try {
  const existing = await sql`SELECT 1 FROM pg_database WHERE datname = ${targetName}`;
  if (existing.length) console.log('Closed-test database already exists. Existing data was left unchanged.');
  else {
    await sql.unsafe(`CREATE DATABASE ${targetName}`);
    console.log('Created separate closed-test database.');
  }
} finally {
  await sql.end({ timeout: 1 });
}
