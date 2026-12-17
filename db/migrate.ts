import 'dotenv/config';
import { Pool } from 'pg';
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
export async function migrate(pool: Pool) {
    const conn = await pool.connect();
    try {
        await conn.query('BEGIN');
        await conn.query('SELECT pg_advisory_xact_lock(812031)');
        await conn.query('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz DEFAULT now())');
        const dir = new URL('./migrations/', import.meta.url);
        for (const file of (await readdir(dir)).filter(f => f.endsWith('.sql')).sort()) {
            if ((await conn.query('SELECT 1 FROM schema_migrations WHERE name=$1', [file])).rowCount)
                continue;
            await conn.query(await readFile(new URL(file, dir), 'utf8'));
            await conn.query('INSERT INTO schema_migrations(name) VALUES($1)', [file]);
            console.log('Applied', file);
        }
        await conn.query('COMMIT');
    }
    catch (e) {
        await conn.query('ROLLBACK');
        throw e;
    }
    finally {
        conn.release();
    }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
    if (!process.env.DATABASE_URL)
        throw new Error('DATABASE_URL is required');
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    try {
        await migrate(pool);
    }
    finally {
        await pool.end();
    }
}
