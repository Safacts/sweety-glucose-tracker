import 'dotenv/config';
import { Pool } from 'pg';
import { createApp } from './app';
if (!process.env.DATABASE_URL)
    throw new Error('DATABASE_URL is required');
const secret = process.env.SESSION_SECRET;
if (!secret || secret.length < 32)
    throw new Error('SESSION_SECRET must contain at least 32 characters');
if (process.env.NODE_ENV === 'production' && (secret.includes('replace-with') || process.env.COOKIE_SECURE !== 'true' || !process.env.APP_ORIGIN?.startsWith('https://')))
    throw new Error('Production requires a unique secret, secure cookies, and an HTTPS APP_ORIGIN');
const zone = process.env.APP_TIME_ZONE || 'Asia/Kolkata';
// Validate before passing the timezone to PostgreSQL startup options.
new Intl.DateTimeFormat('en', { timeZone: zone });
if (!/^[A-Za-z0-9_+/-]+$/.test(zone)) throw new Error('Invalid APP_TIME_ZONE');
const pool = new Pool({ connectionString: process.env.DATABASE_URL, options: `-c app.time_zone=${zone}` });
await pool.query('SELECT 1');
const { app, store } = createApp(pool, { secret, zone: process.env.APP_TIME_ZONE, secure: process.env.COOKIE_SECURE === 'true', origin: process.env.APP_ORIGIN, trustProxy: Number(process.env.TRUST_PROXY || 0) });
const server = app.listen(Number(process.env.PORT || 3000), process.env.HOST || '127.0.0.1', () => console.log('Sweety API listening'));
for (const signal of ['SIGINT', 'SIGTERM'])
    process.once(signal, () => server.close(async () => { store.close(); await pool.end(); process.exit(0); }));

