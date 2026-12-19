export type Slot = 'morning' | 'breakfast' | 'lunch' | 'dinner';
export const slots: {
    id: Slot;
    label: string;
    short: string;
}[] = [{ id: 'morning', label: 'Morning (fasting)', short: 'Morning' }, { id: 'breakfast', label: 'After breakfast', short: 'Breakfast' }, { id: 'lunch', label: 'After lunch', short: 'Lunch' }, { id: 'dinner', label: 'After dinner', short: 'Dinner' }];
export type Reading = {
    id: string;
    date: string;
    slot: Slot;
    value: number;
};
export type User = {
    id: string;
    name: string;
    email: string;
    createdAt?: string;
};
export type Identity = {
    user: User;
    today: string;
};
export type ReportType = 'daily' | 'month-to-date' | 'monthly';
export type Report = {
    type: ReportType;
    from: string;
    to: string;
    highest: number | null;
    lowest: number | null;
    average: number | null;
    count: number;
    readings: Reading[];
};
export type ReadingList = {
    readings: Reading[];
    total: number;
    page: number;
    limit: number;
};
export type Trend = {
    from: string;
    to: string;
    points: {
        date: string;
        average: number;
    }[];
};
export class ApiError extends Error {
    constructor(public status: number, message: string) { super(message); }
}
export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
    const res = await fetch('/api' + path, { method, credentials: 'same-origin', headers: method === 'GET' ? {} : { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
    if (res.status === 204)
        return undefined as T;
    const data = await res.json().catch(() => null);
    if (!res.ok)
        throw new ApiError(res.status, data?.error || `Request failed (${res.status}).`);
    return data as T;
}
export const formatDate = (date: string) => new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(date + 'T00:00:00Z'));
export const slotLabel = (id: Slot) => slots.find(s => s.id === id)?.label || id;
export const errorMessage = (error: unknown) => error instanceof Error ? error.message : 'Something went wrong.';
