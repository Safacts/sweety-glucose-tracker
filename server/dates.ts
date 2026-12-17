export function todayInZone(zone = 'Asia/Kolkata', now = new Date()): string {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now);
    const get = (type: string) => parts.find(p => p.type === type)?.value;
    return `${get('year')}-${get('month')}-${get('day')}`;
}
export function validDate(s: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || s.startsWith('0000'))
        return false;
    const d = new Date(`${s}T00:00:00Z`);
    return !Number.isNaN(d.valueOf()) && d.toISOString().slice(0, 10) === s;
}
export type ReportType = 'daily' | 'month-to-date' | 'monthly';
export function reportRange(type: ReportType, date: string) {
    if (!validDate(date))
        throw new Error('Invalid date');
    if (type === 'daily')
        return { from: date, to: date };
    const first = date.slice(0, 7) + '-01';
    if (type === 'month-to-date')
        return { from: first, to: date };
    const previous = new Date(`${first}T00:00:00Z`);
    previous.setUTCDate(0);
    const to = previous.toISOString().slice(0, 10);
    return { from: to.slice(0, 7) + '-01', to };
}
