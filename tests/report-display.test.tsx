// @vitest-environment jsdom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReportChart } from '../client/ReportChart';
import { HistoryList } from '../client/HistoryList';
import type { Report } from '../client/api';

afterEach(cleanup);
vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
});
const date = '2026-12-18';
const report: Report = { type: 'daily', from: date, to: date, count: 1, highest: 110, lowest: 110, average: 110,
    readings: [{ id: '1', date, slot: 'morning', value: 110 }] };
it('shows daily values and missing slots in text', () => {
    const client = new QueryClient();
    render(<QueryClientProvider client={client}><ReportChart report={report} type="daily" date={date} userId="1"/></QueryClientProvider>);
    expect(screen.getByText('110 mg/dL')).toBeTruthy();
    expect(screen.getAllByText('Not recorded')).toHaveLength(3);
});
it('shows the matching history count', () => {
    render(<HistoryList data={{ readings: report.readings, total: 1, page: 1, limit: 10 }} onEdit={vi.fn()} onDelete={vi.fn()} onPage={vi.fn()}/>);
    expect(screen.getByRole('status').textContent).toContain('1 matching reading');
});
