import express, { type Request, type Response, type NextFunction } from 'express';
import session from 'express-session';
import connectPgSimple from 'connect-pg-simple';
import bcrypt from 'bcrypt';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { type Pool } from 'pg';
import { z } from 'zod';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { reportRange, todayInZone, type ReportType } from './dates';
import { registerSchema, loginSchema, readingSchema, dateSchema, slotLabels, slots } from './validation';
declare module 'express-session' {
    interface SessionData {
        userId?: string;
    }
}
class HttpError extends Error {
    constructor(public status: number, message: string) { super(message); }
}
const PgStore = connectPgSimple(session);
const fields = `id::text AS id, reading_date::text AS date,time_slot AS slot,glucose_value AS value`;
const order = `reading_date DESC, array_position(ARRAY['morning','breakfast','lunch','dinner'],time_slot)`;
const idSchema = z.string().refine(v => /^[1-9]\d{0,18}$/.test(v) && BigInt(v) <= 9223372036854775807n, 'Invalid reading ID.');
const pageSchema = z.object({ page: z.coerce.number().int().min(1).max(100000).default(1), limit: z.coerce.number().int().min(1).max(100).default(20) });
const uid = (req: Request) => req.session.userId!;
const regenerate = (req: Request) => new Promise<void>((ok, fail) => req.session.regenerate(e => e ? fail(e) : ok()));
const save = (req: Request) => new Promise<void>((ok, fail) => req.session.save(e => e ? fail(e) : ok()));
const destroy = (req: Request) => new Promise<void>((ok, fail) => req.session.destroy(e => e ? fail(e) : ok()));
const code = (err: unknown) => (err as {
    code?: string;
})?.code;
export function createApp(pool: Pool, options: {
    secret: string;
    zone?: string;
    secure?: boolean;
    origin?: string;
    trustProxy?: number;
    test?: boolean;
    now?: () => Date;
}) {
    const app = express();
    const today = () => todayInZone(options.zone, options.now?.());
    const store = new PgStore({ pool, tableName: 'user_sessions', pruneSessionInterval: options.test ? false : 900 });
    if (options.trustProxy)
        app.set('trust proxy', options.trustProxy);
    app.disable('x-powered-by');
    app.use(helmet({ contentSecurityPolicy: options.test ? false : undefined }));
    app.use('/api', express.json({ limit: '16kb' }));
    app.use('/api', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
    // Cookie-backed mutations are same-origin. JSON-only writes prevent form-based CSRF.
    app.use('/api', (req, res, next) => {
        if (['GET', 'HEAD', 'OPTIONS'].includes(req.method))
            return next();
        const origin = req.get('origin');
        const expected = options.origin || `${req.protocol}://${req.get('host')}`;
        if (origin && origin !== expected && !(process.env.NODE_ENV !== 'production' && /^http:\/\/(localhost|127\.0\.0\.1):5173$/.test(origin)))
            return next(new HttpError(403, 'Request origin is not allowed.'));
        if (req.get('sec-fetch-site') === 'cross-site')
            return next(new HttpError(403, 'Cross-site request blocked.'));
        if (['POST', 'PATCH'].includes(req.method) && !req.is('application/json'))
            return next(new HttpError(415, 'Use application/json.'));
        next();
    });
    app.use('/api', session({ name: 'sweety.sid', secret: options.secret, store, resave: false, saveUninitialized: false, cookie: { httpOnly: true, sameSite: 'lax', secure: options.secure ?? false, maxAge: 7 * 24 * 60 * 60 * 1000, path: '/' } }));
    const authLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 25, skip: () => !!options.test, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Too many attempts. Try again later.' } });
    const requireAuth = (req: Request, _res: Response, next: NextFunction) => req.session.userId ? next() : next(new HttpError(401, 'Please sign in.'));
    app.get('/api/health', async (_req, res) => { await pool.query('SELECT 1'); res.json({ status: 'ok' }); });
    app.post('/api/auth/register', authLimit, async (req, res) => {
        const { name, email, password } = registerSchema.parse(req.body);
        const hash = await bcrypt.hash(password, 12);
        try {
            const { rows: [user] } = await pool.query('INSERT INTO users(name,email,password_hash) VALUES($1,$2,$3) RETURNING id::text,name,email,created_at AS "createdAt"', [name, email, hash]);
            await regenerate(req);
            req.session.userId = user.id;
            await save(req);
            res.status(201).json({ user, today: today() });
        }
        catch (err) {
            if (code(err) === '23505')
                throw new HttpError(409, 'An account with this email already exists.');
            throw err;
        }
    });
    app.post('/api/auth/login', authLimit, async (req, res) => {
        const { email, password } = loginSchema.parse(req.body);
        const { rows: [user] } = await pool.query('SELECT id::text,name,email,password_hash,created_at AS "createdAt" FROM users WHERE email=$1', [email]);
        // A dummy hash keeps missing-account and incorrect-password work comparable.
        const ok = await bcrypt.compare(password, user?.password_hash || '$2b$12$C6UzMDM.H6dfI/f/IKcEe.5Y5.lM4Ti63iIZoZklgLcR9O1p6APW2');
        if (!user || !ok)
            throw new HttpError(401, 'Invalid email or password.');
        await regenerate(req);
        req.session.userId = user.id;
        await save(req);
        res.json({ user: { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt }, today: today() });
    });
    app.post('/api/auth/logout', async (req, res) => { await destroy(req); res.clearCookie('sweety.sid', { path: '/', httpOnly: true, sameSite: 'lax', secure: options.secure ?? false }); res.status(204).end(); });
    app.get('/api/auth/me', requireAuth, async (req, res) => {
        const { rows: [user] } = await pool.query('SELECT id::text,name,email,created_at AS "createdAt" FROM users WHERE id=$1', [uid(req)]);
        if (!user) {
            await destroy(req);
            throw new HttpError(401, 'Please sign in.');
        }
        res.json({ user, today: today() });
    });
    app.use(['/api/readings', '/api/reports'], requireAuth);
    app.get('/api/readings', async (req, res) => {
        const { page, limit, from, to, slot, min, max } = pageSchema.extend({
            from: dateSchema(today()).optional(), to: dateSchema(today()).optional(),
            slot: z.enum(slots).optional(),
            min: z.coerce.number().int().min(40).max(600).optional(),
            max: z.coerce.number().int().min(40).max(600).optional(),
        }).refine(v => !v.from || !v.to || v.from <= v.to, 'From date must not follow to date.')
          .refine(v => v.min === undefined || v.max === undefined || v.min <= v.max, 'Minimum must not exceed maximum.')
          .parse(req.query);
        const where = `WHERE user_id=$1 AND ($2::date IS NULL OR reading_date >= $2) AND ($3::date IS NULL OR reading_date <= $3) AND ($4::text IS NULL OR time_slot=$4) AND ($5::integer IS NULL OR glucose_value >= $5) AND ($6::integer IS NULL OR glucose_value <= $6)`;
        const params = [uid(req), from ?? null, to ?? null, slot ?? null, min ?? null, max ?? null];
        const [data, count] = await Promise.all([
            pool.query(`SELECT ${fields} FROM glucose_readings ${where} ORDER BY ${order} LIMIT $7 OFFSET $8`, [...params, limit, (page - 1) * limit]),
            pool.query(`SELECT count(*)::int AS total FROM glucose_readings ${where}`, params),
        ]);
        res.json({ readings: data.rows, total: count.rows[0].total, page, limit });
    });
    app.get('/api/readings/:id', async (req, res) => {
        const { rows: [reading] } = await pool.query(`SELECT ${fields} FROM glucose_readings WHERE user_id=$1 AND id=$2`, [uid(req), idSchema.parse(req.params.id)]);
        if (!reading)
            throw new HttpError(404, 'Reading not found.');
        res.json(reading);
    });
    app.post('/api/readings', async (req, res) => {
        const { date, slot, value } = readingSchema(today()).parse(req.body);
        try {
            const { rows: [reading] } = await pool.query(`INSERT INTO glucose_readings(user_id,reading_date,time_slot,glucose_value) VALUES($1,$2,$3,$4) RETURNING ${fields}`, [uid(req), date, slot, value]);
            res.status(201).json(reading);
        }
        catch (err) {
            if (code(err) === '23505')
                throw new HttpError(409, `You already have an ${slotLabels[slot]} reading for this date. Maximum 4 readings per day.`);
            throw err;
        }
    });
    app.patch('/api/readings/:id', async (req, res) => {
        const { date, slot, value } = readingSchema(today()).parse(req.body);
        try {
            const { rows: [reading] } = await pool.query(`UPDATE glucose_readings SET reading_date=$3,time_slot=$4,glucose_value=$5,updated_at=now() WHERE user_id=$1 AND id=$2 RETURNING ${fields}`, [uid(req), idSchema.parse(req.params.id), date, slot, value]);
            if (!reading)
                throw new HttpError(404, 'Reading not found.');
            res.json(reading);
        }
        catch (err) {
            if (code(err) === '23505')
                throw new HttpError(409, `You already have an ${slotLabels[slot]} reading for this date. Maximum 4 readings per day.`);
            throw err;
        }
    });
    app.delete('/api/readings/:id', async (req, res) => { const result = await pool.query('DELETE FROM glucose_readings WHERE user_id=$1 AND id=$2', [uid(req), idSchema.parse(req.params.id)]); if (!result.rowCount)
        throw new HttpError(404, 'Reading not found.'); res.status(204).end(); });
    app.get('/api/reports/trends', async (req, res) => {
        const date = dateSchema(today()).parse(req.query.date ?? today());
        const type = z.enum(['month-to-date', 'monthly']).parse(req.query.type ?? 'month-to-date');
        const { from, to } = reportRange(type, date);
        const { rows } = await pool.query(`SELECT reading_date::text AS date, round(avg(glucose_value),1)::float8 AS average FROM glucose_readings WHERE user_id=$1 AND reading_date BETWEEN $2 AND $3 GROUP BY reading_date ORDER BY reading_date`, [uid(req), from, to]);
        res.json({ from, to, points: rows });
    });
    app.get('/api/reports/:type', async (req, res) => {
        const type = z.enum(['daily', 'month-to-date', 'monthly']).parse(req.params.type) as ReportType;
        const date = dateSchema(today()).parse(req.query.date ?? today());
        const { from, to } = reportRange(type, date);
        const where = 'WHERE user_id=$1 AND reading_date BETWEEN $2 AND $3';
        const params = [uid(req), from, to];
        const { rows: [summary] } = await pool.query(`SELECT max(glucose_value) AS highest,min(glucose_value) AS lowest,round(avg(glucose_value),1)::float8 AS average,count(*)::int AS count FROM glucose_readings ${where}`, params);
        const readings = type === 'daily' ? (await pool.query(`SELECT ${fields} FROM glucose_readings ${where} ORDER BY ${order}`, params)).rows : [];
        res.json({ type, from, to, ...summary, readings });
    });
    app.use('/api', (_req, _res, next) => next(new HttpError(404, 'Endpoint not found.')));
    const dist = resolve('dist');
    if (existsSync(dist)) {
        app.use(express.static(dist));
        app.get(/.*/, (_req, res) => res.sendFile(resolve(dist, 'index.html')));
    }
    app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
        if (code(err) === '23514') {
            res.status(400).json({ error: 'Reading violates a database validation rule.' });
            return;
        }
        if (err instanceof z.ZodError) {
            res.status(400).json({ error: err.issues[0]?.message ?? 'Invalid input', details: err.issues.map(i => ({ field: i.path.join('.'), message: i.message })) });
            return;
        }
        if (err instanceof HttpError) {
            res.status(err.status).json({ error: err.message });
            return;
        }
        const status = (err as {
            status?: number;
        })?.status;
        if (status === 400 || status === 413) {
            res.status(status).json({ error: 'Invalid request body.' });
            return;
        }
        // Database errors can contain query details or user input; log only the code.
        console.error('Request failed', { code: code(err) || 'internal' });
        res.status(500).json({ error: 'Something went wrong. Please try again.' });
    });
    return { app, store };
}
