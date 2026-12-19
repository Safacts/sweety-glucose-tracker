import 'dotenv/config';
import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { Pool } from 'pg';
import bcrypt from 'bcrypt';
import { createApp } from '../server/app';
import { migrate } from '../db/migrate';
const url = process.env.TEST_DATABASE_URL;
// Refuse to reset any database that is not explicitly named sweety_test.
if (url && !/^\/sweety_test$/.test(new URL(url).pathname))
    throw new Error('TEST_DATABASE_URL must point to a database named sweety_test');
if (!url) throw new Error('Set TEST_DATABASE_URL to a dedicated sweety_test database before running tests.');
describe('API with a real PostgreSQL database', () => {
    const pool = new Pool({ connectionString: url });
    const { app, store } = createApp(pool, { secret: 'test-only-session-secret-long-enough', zone: 'UTC', test: true, now: () => new Date('2026-10-15T12:00:00Z') });
    const a = request.agent(app), b = request.agent(app);
    const user = { name: 'Patient A', email: 'a@example.test', password: 'StrongPassword123' };
    let id: string;
    const reading = { date: '2026-10-15', slot: 'morning', value: 100 };
    beforeAll(async () => { await migrate(pool); await pool.query('TRUNCATE glucose_readings,user_sessions,users RESTART IDENTITY CASCADE'); });
    afterAll(async () => { await pool.query('TRUNCATE glucose_readings,user_sessions,users RESTART IDENTITY CASCADE'); store.close(); await pool.end(); });
    it('blocks unauthenticated readings', async () => { await request(app).get('/api/readings').expect(401); });
    it('rejects cross-site mutations and non-JSON bodies', async () => {
        await request(app).post('/api/auth/login').set('Origin', 'https://evil.example').send({ email: user.email, password: user.password }).expect(403);
        await request(app).post('/api/auth/login').type('form').send({ email: user.email }).expect(415);
    });
    it('registers and stores a bcrypt hash, not plaintext', async () => { const r = await a.post('/api/auth/register').send(user).expect(201); expect(r.body.user.password_hash).toBeUndefined(); expect(r.headers['set-cookie'][0]).toContain('HttpOnly'); const { rows: [row] } = await pool.query('SELECT password_hash FROM users WHERE email=$1', [user.email]); expect(await bcrypt.compare(user.password, row.password_hash)).toBe(true); });
    it('rejects duplicate email', async () => { await request(app).post('/api/auth/register').send({ ...user, email: 'A@EXAMPLE.TEST' }).expect(409); });
    it('rejects bad password', async () => { await request(app).post('/api/auth/login').send({ email: user.email, password: 'not-right' }).expect(401); });
    it('logs in and returns current identity', async () => { await a.post('/api/auth/login').send({ email: user.email, password: user.password }).expect(200); const r = await a.get('/api/auth/me').expect(200); expect(r.body.user.email).toBe(user.email); expect(r.body.user.createdAt).toEqual(expect.any(String)); expect(r.body.user.password_hash).toBeUndefined(); });
    it('registers another user', async () => { await b.post('/api/auth/register').send({ ...user, email: 'b@example.test', name: 'Patient B' }).expect(201); });
    it('creates a reading', async () => { const r = await a.post('/api/readings').send(reading).expect(201); id = r.body.id; expect(r.body.value).toBe(100); });
    it('rejects duplicate slot', async () => { await a.post('/api/readings').send(reading).expect(409); });
    it('isolates readings between users', async () => { const r = await b.get('/api/readings').expect(200); expect(r.body.total).toBe(0); await b.get(`/api/readings/${id}`).expect(404); await b.patch(`/api/readings/${id}`).send(reading).expect(404); await b.delete(`/api/readings/${id}`).expect(404); });
    it('allows same date and slot for different users', async () => { await b.post('/api/readings').send({ ...reading, value: 400 }).expect(201); });
    it('updates an owned reading', async () => { const r = await a.patch(`/api/readings/${id}`).send({ ...reading, value: 120 }).expect(200); expect(r.body.value).toBe(120); });
    it.each([{ value: 39 }, { value: 601 }, { value: 99.5 }, { value: null }, { date: '2026-10-16' }, { slot: 'extra' }])('rejects invalid reading %j', async (patch) => { await a.post('/api/readings').send({ ...reading, ...patch }).expect(400); });
    it('enforces uniqueness even during concurrent requests', async () => { const r = await Promise.all([a.post('/api/readings').send({ ...reading, slot: 'lunch', value: 141 }), a.post('/api/readings').send({ ...reading, slot: 'lunch', value: 141 })]); expect(r.map(x => x.status).sort()).toEqual([201, 409]); });
    it('supports all four slots but rejects any extra reading', async () => { await a.post('/api/readings').send({ ...reading, slot: 'breakfast', value: 130 }).expect(201); await a.post('/api/readings').send({ ...reading, slot: 'dinner', value: 150 }).expect(201); await a.post('/api/readings').send({ ...reading, slot: 'dinner' }).expect(409); });
    it('returns correct daily report and excludes other users', async () => { const r = await a.get('/api/reports/daily?date=2026-10-15').expect(200); expect(r.body).toMatchObject({ highest: 150, lowest: 120, average: 135.3, count: 4 }); expect(r.body.readings).toHaveLength(4); });
    it('returns friendly empty-report data', async () => { const r = await a.get('/api/reports/daily?date=2026-10-14').expect(200); expect(r.body).toMatchObject({ highest: null, lowest: null, average: null, count: 0, readings: [] }); });
    it('calculates month-to-date and previous-month independently', async () => { await a.post('/api/readings').send({ ...reading, date: '2026-09-30', value: 111 }).expect(201); await a.post('/api/readings').send({ ...reading, date: '2026-10-01', value: 80 }).expect(201); const mtd = await a.get('/api/reports/month-to-date?date=2026-10-15').expect(200); expect(mtd.body).toMatchObject({ count: 5, lowest: 80, from: '2026-10-01', to: '2026-10-15' }); const prev = await a.get('/api/reports/monthly?date=2026-10-15').expect(200); expect(prev.body).toMatchObject({ count: 1, average: 111, from: '2026-09-01', to: '2026-09-30' }); });
    it('returns paginated history', async () => { const r = await a.get('/api/readings?page=1&limit=2').expect(200); expect(r.body.readings).toHaveLength(2); expect(r.body.total).toBe(6); });
    it('filters history before pagination and validates bounds', async () => {
        const r = await a.get('/api/readings?from=2026-10-01&to=2026-10-15&slot=morning&min=80&max=120&limit=1&page=2').expect(200);
        expect(r.body.total).toBe(2); expect(r.body.readings).toHaveLength(1);
        expect(r.body.readings[0]).toMatchObject({ date: '2026-10-01', slot: 'morning', value: 80 });
        for (const query of ['from=2026-10-15&to=2026-10-01', 'min=150&max=100', 'slot=other', 'min=39', 'to=2026-02-30'])
            await a.get(`/api/readings?${query}`).expect(400);
    });
    it('deletes owned reading', async () => { await a.delete(`/api/readings/${id}`).expect(204); await a.get(`/api/readings/${id}`).expect(404); });
    it('limits previous-month trends to the prior calendar month', async () => { const r = await a.get('/api/reports/trends?type=monthly&date=2026-10-15').expect(200); expect(r.body).toMatchObject({ from: '2026-09-01', to: '2026-09-30', points: [{ date: '2026-09-30', average: 111 }] }); });
    it('logs out and invalidates session', async () => { await a.post('/api/auth/logout').send({}).expect(204); await a.get('/api/readings').expect(401); });
});


