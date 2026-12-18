import { z } from 'zod';
import { validDate } from './dates';
export const slots = ['morning', 'breakfast', 'lunch', 'dinner'] as const;
export const slotLabels = { morning: 'Morning (fasting)', breakfast: 'After breakfast', lunch: 'After lunch', dinner: 'After dinner' };
const email = z.string().trim().toLowerCase().email('Enter a valid email address.').max(254);
const password = z.string().min(8, 'Password must have at least 8 characters.').refine(v => Buffer.byteLength(v, 'utf8') <= 72, 'Password must be at most 72 UTF-8 bytes.');
export const registerSchema = z.object({ name: z.string().trim().min(1, 'Enter your name.').max(100), email, password }).strict();
export const loginSchema = z.object({ email, password: z.string().min(1).refine(v => Buffer.byteLength(v, 'utf8') <= 72) }).strict();
export const dateSchema = (today: string) => z.string().refine(validDate, 'Enter a valid date (YYYY-MM-DD).').refine(v => v <= today, 'Date cannot be in the future.');
export const readingSchema = (today: string) => z.object({ date: dateSchema(today), slot: z.enum(slots), value: z.number({ error: issue => issue.input === undefined ? 'Please enter a glucose value.' : 'Please enter a whole number.' }).int('Value must be a whole number.').min(40, 'Value must be between 40 and 600 mg/dL.').max(600, 'Value must be between 40 and 600 mg/dL.') }).strict();

