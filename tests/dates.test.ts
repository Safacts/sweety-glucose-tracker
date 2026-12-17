import { describe, it, expect } from 'vitest';
import { reportRange, todayInZone, validDate } from '../server/dates';
describe('date-only reporting', () => {
    it('daily range is exactly the selected date', () => expect(reportRange('daily', '2026-10-15')).toEqual({ from: '2026-10-15', to: '2026-10-15' }));
    it('month-to-date ends on the selected date', () => expect(reportRange('month-to-date', '2026-10-15')).toEqual({ from: '2026-10-01', to: '2026-10-15' }));
    it('monthly means previous calendar month, not rolling 30 days', () => expect(reportRange('monthly', '2026-10-15')).toEqual({ from: '2026-09-01', to: '2026-09-30' }));
    it('handles January rollover', () => expect(reportRange('monthly', '2026-01-01')).toEqual({ from: '2025-12-01', to: '2025-12-31' }));
    it('handles leap years', () => expect(reportRange('monthly', '2024-03-15').to).toBe('2024-02-29'));
    it('handles non-leap years', () => expect(reportRange('monthly', '2026-03-15').to).toBe('2026-02-28'));
    it.each(['2026-02-29', '2026-04-31', '2026-1-01', '0000-01-01', '2026-13-01'])('rejects %s', d => expect(validDate(d)).toBe(false));
    it('uses configured time zone rather than host local date', () => expect(todayInZone('Asia/Kolkata', new Date('2026-12-15T20:00:00Z'))).toBe('2026-12-16'));
});
