import { describe, it, expect } from 'vitest';
import { readingSchema, registerSchema } from '../server/validation';
const schema = readingSchema('2026-12-16');
const sample = { date: '2026-12-16', slot: 'morning', value: 100 };
describe('reading validation', () => {
    it.each([40, 600, 110])('accepts %d', value => expect(schema.safeParse({ ...sample, value }).success).toBe(true));
    it.each([39, 601, 100.5, '100', null, undefined])('rejects invalid value %s', value => expect(schema.safeParse({ ...sample, value }).success).toBe(false));
    it('rejects future date', () => expect(schema.safeParse({ ...sample, date: '2026-12-17' }).success).toBe(false));
    it('rejects impossible date', () => expect(schema.safeParse({ ...sample, date: '2026-11-31' }).success).toBe(false));
    it('rejects fifth slot', () => expect(schema.safeParse({ ...sample, slot: 'midnight' }).success).toBe(false));
    it('rejects supplied ownership field', () => expect(schema.safeParse({ ...sample, userId: '2' }).success).toBe(false));
    it('normalizes email', () => expect(registerSchema.parse({ name: ' Demo ', email: ' DEMO@EXAMPLE.COM ', password: 'Strong123' }).email).toBe('demo@example.com'));
    it('rejects bcrypt passwords longer than 72 bytes', () => expect(registerSchema.safeParse({ name: 'Demo', email: 'demo@example.com', password: 'é'.repeat(37) }).success).toBe(false));
});
