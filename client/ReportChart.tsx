import { BarChart, Bar, LineChart, Line, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { useQuery } from '@tanstack/react-query';
import { api, slots, formatDate, type Report, type ReportType, type Trend } from './api';
export function ReportChart({ report, type, date, userId }: { report: Report; type: ReportType; date: string; userId: string }) {
    const trend = useQuery({ queryKey: ['trend', userId, type, date], enabled: type !== 'daily',
        queryFn: () => api<Trend>('/reports/trends?type=' + type + '&date=' + date) });
    const period = formatDate(report.from) + (report.from === report.to ? '' : ' – ' + formatDate(report.to));
    const daily = slots.map(s => ({ name: s.short, value: report.readings.find(r => r.slot === s.id)?.value ?? null }));
    const points = trend.data?.points || [];
    const days: { date: string; average: number | null }[] = [];
    if (type !== 'daily' && trend.data) {
        const end = new Date(trend.data.to + 'T00:00:00Z');
        for (const d = new Date(trend.data.from + 'T00:00:00Z'); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
            const key = d.toISOString().slice(0, 10);
            days.push({ date: key, average: points.find(p => p.date === key)?.average ?? null });
        }
    }
    return <section className="card chart-card"><h2>{type === 'daily' ? 'Daily readings chart' : 'Daily averages'}</h2>
        <p className="muted">{period} · {type === 'daily' ? 'Individual readings' : 'Mean per recorded day'} · mg/dL</p>
        {type === 'daily' && <dl className="report-slot-list">{slots.map(s => {
            const reading = report.readings.find(r => r.slot === s.id);
            return <div key={s.id}><dt>{s.label}</dt><dd>{reading ? reading.value + ' mg/dL' : 'Not recorded'}</dd></div>;
        })}</dl>}
        {type !== 'daily' && points.length === 1 && <p className="muted">One recorded day in this period.</p>}
        {type !== 'daily' && points.length > 1 && points.length < days.length && <p className="muted">Days without readings are shown as gaps.</p>}
        {type !== 'daily' && trend.isPending ? <p role="status">Loading chart…</p> :
        type !== 'daily' && trend.error ? <p role="alert">Chart unavailable. <button className="text-button" onClick={() => trend.refetch()}>Retry</button></p> :
        (type === 'daily' ? report.count === 0 : points.length === 0) ? <p className="muted">No readings in this period. Missing readings are not zero.</p> :
        <div className="chart" role="img" aria-label={type === 'daily' ? 'Bar chart of individual readings' : 'Line chart of daily averages'}>
          <ResponsiveContainer width="100%" height="100%">
            {type === 'daily' ? <BarChart data={daily}><CartesianGrid strokeDasharray="3 4" vertical={false}/><XAxis dataKey="name"/><YAxis width={42}/><Tooltip formatter={v => [String(v) + ' mg/dL', 'Reading']}/><Bar dataKey="value" fill="#087d70" radius={[5,5,0,0]}/></BarChart>
            : <LineChart data={days}><CartesianGrid strokeDasharray="3 4" vertical={false}/><XAxis dataKey="date" tickFormatter={d => new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(d + 'T00:00:00Z'))} minTickGap={32}/><YAxis width={42}/><Tooltip labelFormatter={d => formatDate(String(d))} formatter={v => [Number(v).toFixed(1) + ' mg/dL', 'Daily average']}/><Line type="linear" dataKey="average" stroke="#087d70" strokeWidth={2} connectNulls={false} dot={{r:3}}/></LineChart>}
          </ResponsiveContainer></div>}
    </section>;
}
