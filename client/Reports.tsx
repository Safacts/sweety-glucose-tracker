import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Activity } from 'lucide-react';
import { api, formatDate, type Report, type ReportType, type Reading } from './api';
import { DailyEntry } from './DailyEntry';
import { ReportChart } from './ReportChart';
import { ReadingForm, type ReadingInput } from './ReadingForm';
export function useReport(userId: string, type: ReportType, date: string) {
    return useQuery({ queryKey: ['report', userId, type, date], queryFn: () => api<Report>('/reports/' + type + '?date=' + date), enabled: !!date });
}
export function QueryState({ query }: { query: { isPending: boolean; error: unknown; refetch: () => unknown } }) {
    if (query.isPending) return <p role="status" className="muted">Loading…</p>;
    if (query.error) return <p role="alert" className="error">Could not load readings. <button className="text-button" onClick={() => query.refetch()}>Retry</button></p>;
    return null;
}
export function Stats({ report }: { report: Report }) {
    return <div className="stats">{[
        { label: 'Highest', v: report.highest, unit: 'mg/dL' }, { label: 'Lowest', v: report.lowest, unit: 'mg/dL' },
        { label: 'Average', v: report.average?.toFixed(1), unit: 'mg/dL' }, { label: 'Readings', v: report.count, unit: 'recorded' }
    ].map(s => <div className="stat" key={s.label}><span>{s.label}</span><strong>{s.v ?? '—'}</strong><small>{s.unit}</small></div>)}</div>;
}
export function Overview({ date, userId, onSave }: { date: string; userId: string; onSave: (v: ReadingInput, id?: string) => Promise<void> }) {
    const q = useReport(userId, 'daily', date);
    return <><QueryState query={q}/>{q.data && !q.error && <>
        <DailyEntry report={q.data} date={date} onSave={onSave}/>
        <section className="card"><h2>Daily summary</h2><Stats report={q.data}/></section>
    </>}</>;
}
export function ReportView({ date, userId, type }: { date: string; userId: string; type: ReportType }) {
    const q = useReport(userId, type, date);
    return <><section className="card"><div className="card-heading"><div><h2>{type === 'daily' ? 'Daily report' : type === 'monthly' ? 'Previous month report' : 'Month-to-date report'}</h2>
        {q.data && <p className="muted">{formatDate(q.data.from)}{q.data.from !== q.data.to && ' – ' + formatDate(q.data.to)}</p>}</div><Activity className="muted"/></div>
        <QueryState query={q}/>{q.data && !q.error && <Stats report={q.data}/>}</section>
        {q.data && !q.error && <ReportChart report={q.data} type={type} date={date} userId={userId}/>}</>;
}
export function AvailableForm({ today, date, userId, initial, onSave, onCancel }: {
    today: string; date: string; userId: string; initial?: Reading;
    onSave: (v: ReadingInput) => Promise<void>; onCancel: () => void;
}) {
    const [selected, setSelected] = useState(initial?.date || date);
    const q = useReport(userId, 'daily', selected);
    return <ReadingForm today={today} selectedDate={date} initial={initial} onDateChange={setSelected}
        occupied={q.error ? undefined : q.data?.readings} loading={q.isFetching || q.isPending}
        availabilityError={q.error ? 'Could not verify available slots.' : undefined} onRetry={() => { void q.refetch(); }}
        onSave={onSave} onCancel={onCancel}/>;
}
