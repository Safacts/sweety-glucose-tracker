import 'dotenv/config';
import bcrypt from 'bcrypt';
import { Pool } from 'pg';
import { todayInZone } from '../server/dates';
if (!process.env.DATABASE_URL)
    throw new Error('DATABASE_URL is required');
if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_SEED !== 'true')
    throw new Error('Demo seed disabled in production');
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
try {
    const email = 'demo@sweety.example';
    const password = 'SweetyDemo123!';
    const hash = await bcrypt.hash(password, 12);
    await pool.query('INSERT INTO users(name,email,password_hash) VALUES($1,$2,$3) ON CONFLICT(email) DO NOTHING', ['Demo Patient', email, hash]);
    const { rows: [user] } = await pool.query('SELECT id FROM users WHERE email=$1', [email]);
    const today = todayInZone(process.env.APP_TIME_ZONE);
    for (let day = 0; day < 40; day++) {
        for (const [i, slot] of ['morning', 'breakfast', 'lunch', 'dinner'].entries()) {
            if ((day + i) % 7 === 0)
                continue;
            await pool.query(`INSERT INTO glucose_readings(user_id,reading_date,time_slot,glucose_value) VALUES($1,$2::date-$3::integer,$4,$5) ON CONFLICT(user_id,reading_date,time_slot) DO NOTHING`, [user.id, today, day, slot, 90 + (day * 13 + i * 23) % 75]);
        }
    }
    console.log(`Demo: ${email} / ${password} (synthetic data only)`);
}
finally {
    await pool.end();
}
