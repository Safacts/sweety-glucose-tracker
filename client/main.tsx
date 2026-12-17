import React, { useEffect, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider, useQuery, useQueryClient } from '@tanstack/react-query';
import { Activity, CalendarDays, ChartNoAxesCombined, ClipboardList, Droplets, HeartPulse, LogOut, Plus, Pencil, Trash2, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { api, ApiError, errorMessage, formatDate, slotLabel, slots, type Identity, type Reading, type ReadingList, type Report, type ReportType, type Trend } from './api';
import { ReadingForm, type ReadingInput } from './ReadingForm';
import './styles.css';
const qc = new QueryClient({ defaultOptions: { queries: { retry: (count, error) => !(error instanceof ApiError && error.status < 500) && count < 1, staleTime: 15000 } } });
function Brand() { return <div className="brand"><span className="brand-icon"><Droplets size={23}/></span><span>Sweety<small>GLUCOSE JOURNAL</small></span></div>; }
function Auth({ onSuccess }: {
    onSuccess: (v: Identity) => void;
}) {
    const [register, setRegister] = useState(false), [name, setName] = useState(''), [email, setEmail] = useState(''), [password, setPassword] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false);
    async function submit(e: FormEvent) { e.preventDefault(); setBusy(true); setError(''); try {
        onSuccess(await api<Identity>(register ? '/auth/register' : '/auth/login', 'POST', register ? { name, email, password } : { email, password }));
    }
    catch (err) {
        setError(errorMessage(err));
    }
    finally {
        setBusy(false);
    } }
    return <main className="auth-layout"><section className="auth-intro"><Brand /><div><span className="eyebrow">YOUR DAILY GLUCOSE JOURNAL</span><h1>Small check-ins.<br />Clearer insights.</h1><p>Keep your blood glucose readings organized and see how your numbers change over time.</p><div className="intro-note"><HeartPulse /> Four daily check-ins, one clear view.</div></div><small>For personal tracking, not a medical diagnosis.</small></section><section className="auth-right"><div className="auth-card"><h2>{register ? 'Create your account' : 'Welcome back'}</h2><p className="muted">{register ? 'Start your personal glucose journal.' : 'Sign in to your personal glucose journal.'}</p><form onSubmit={submit}>{register && <label>Name<input required autoComplete="name" value={name} onChange={e => setName(e.target.value)}/></label>}<label>Email<input required type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)}/></label><label>Password<input required type="password" minLength={register ? 8 : undefined} autoComplete={register ? 'new-password' : 'current-password'} value={password} onChange={e => setPassword(e.target.value)}/></label>{error && <p className="error" role="alert">{error}</p>}<button className="primary full" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}</button></form><p className="switch">{register ? 'Already have an account?' : 'New to Sweety?'} <button className="text-button" onClick={() => { setRegister(!register); setError(''); }}>{register ? 'Sign in' : 'Create account'}</button></p></div></section></main>;
}
function Stats({ report }: {
    report: Report;
}) { return <div className="stats">{[{ label: 'Highest', v: report.highest, unit: 'mg/dL' }, { label: 'Lowest', v: report.lowest, unit: 'mg/dL' }, { label: 'Average', v: report.average?.toFixed(1), unit: 'mg/dL' }, { label: 'Readings', v: report.count, unit: 'recorded' }].map(s => <div className="stat" key={s.label}><span>{s.label}</span><strong>{s.v ?? '—'}</strong><small>{s.unit}</small></div>)}</div>; }
function Empty({ children }: {
    children: React.ReactNode;
}) { return <div className="empty"><Droplets size={26}/><p>{children}</p></div>; }
function QueryState({ query }: {
    query: {
        isPending: boolean;
        error: unknown;
        refetch: () => unknown;
    };
}) { if (query.isPending)
    return <p role="status" className="muted">Loading…</p>; if (query.error)
    return <div role="alert" className="error">{errorMessage(query.error)} <button className="text-button" onClick={() => query.refetch()}>Retry</button></div>; return null; }
function ReportPanel({ type, date, userId }: {
    type: ReportType;
    date: string;
    userId: string;
}) {
    const q = useQuery({ queryKey: ['report', userId, type, date], queryFn: () => api<Report>(`/reports/${type}?date=${date}`) });
    return <section className="card"><div className="card-heading"><div><h2>{type === 'daily' ? 'Daily report' : type === 'month-to-date' ? 'Month-to-date report' : 'Previous month report'}</h2>{q.data && <p className="muted">{formatDate(q.data.from)}{q.data.from !== q.data.to ? ' – ' + formatDate(q.data.to) : ''}</p>}</div><Activity className="muted"/></div><QueryState query={q}/>{q.data && (q.data.count === 0 ? <Empty>No readings in this period. Add a reading to start seeing insights.</Empty> : <><Stats report={q.data}/>{type === 'daily' && <div className="slots">{slots.map(s => { const r = q.data!.readings.find(r => r.slot === s.id); return <div key={s.id}><span>{s.label}</span><strong>{r ? `${r.value} mg/dL` : 'Not recorded'}</strong></div>; })}</div>}</>)}</section>;
}
function Trends({ date, userId }: {
    date: string;
    userId: string;
}) {
    const q = useQuery({ queryKey: ['trend', userId, date], queryFn: () => api<Trend>(`/reports/trends?date=${date}`) });
    return <section className="card"><div className="card-heading"><div><h2>Glucose trends</h2><p className="muted">Daily averages, month-to-date (mg/dL)</p></div><ChartNoAxesCombined className="muted"/></div><QueryState query={q}/>{q.data && (q.data.points.length ? <div className="chart" role="img" aria-label="Line chart of average glucose by date"><ResponsiveContainer width="100%" height={250}><LineChart data={q.data.points} margin={{ left: 0, right: 12, top: 12, bottom: 5 }}><CartesianGrid strokeDasharray="3 4" vertical={false}/><XAxis dataKey="date" tickFormatter={d => d.slice(8)} tick={{ fontSize: 12 }}/><YAxis width={42} tick={{ fontSize: 12 }} domain={['auto', 'auto']}/><Tooltip labelFormatter={d => formatDate(String(d))} formatter={(v) => [`${Number(v).toFixed(1)} mg/dL`, 'Average']}/><Line type="monotone" dataKey="average" stroke="#087d70" strokeWidth={3} dot={{ r: 3 }}/></LineChart></ResponsiveContainer></div> : <Empty>No trend data for this month yet.</Empty>)}</section>;
}
function Workspace({ identity, onLogout }: {
    identity: Identity;
    onLogout: () => Promise<void>;
}) {
    const { user, today } = identity;
    const client = useQueryClient();
    const [view, setView] = useState<'overview' | 'history' | 'reports'>('overview'), [date, setDate] = useState(today), [type, setType] = useState<ReportType>('daily'), [page, setPage] = useState(1), [editing, setEditing] = useState<Reading | null>(null), [deleting, setDeleting] = useState<Reading | null>(null), [adding, setAdding] = useState(false), [notice, setNotice] = useState(''), [actionError, setActionError] = useState(''), [busy, setBusy] = useState(false);
    const history = useQuery({ queryKey: ['readings', user.id, page], queryFn: () => api<ReadingList>(`/readings?page=${page}&limit=10`), enabled: view === 'history' });
    useEffect(() => { if (history.data && page > 1 && history.data.readings.length === 0)
        setPage(p => p - 1); }, [history.data, page]);
    useEffect(() => { if (!notice)
        return; const timer = setTimeout(() => setNotice(''), 4500); return () => clearTimeout(timer); }, [notice]);
    useEffect(() => { const handler = (e: KeyboardEvent) => { if (e.key === 'Escape' && !busy) {
        setEditing(null);
        setDeleting(null);
        setAdding(false);
    } }; window.addEventListener('keydown', handler); return () => window.removeEventListener('keydown', handler); }, [busy]);
    async function refresh() { await Promise.all(['readings', 'report', 'trend'].map(k => client.invalidateQueries({ queryKey: [k, user.id] }))); }
    async function save(value: ReadingInput) { await api(editing ? `/readings/${editing.id}` : '/readings', editing ? 'PATCH' : 'POST', value); setEditing(null); setAdding(false); setNotice(editing ? 'Reading updated.' : 'Reading added.'); await refresh(); }
    async function remove() { if (!deleting)
        return; setBusy(true); setActionError(''); try {
        await api(`/readings/${deleting.id}`, 'DELETE');
        setDeleting(null);
        setNotice('Reading deleted.');
        await refresh();
    }
    catch (err) {
        setActionError(errorMessage(err));
    }
    finally {
        setBusy(false);
    } }
    return <div className="workspace"><aside className="sidebar"><Brand /><nav aria-label="Main navigation">{([{ id: 'overview', label: 'Overview', Icon: Activity }, { id: 'history', label: 'Reading history', Icon: ClipboardList }, { id: 'reports', label: 'Reports', Icon: ChartNoAxesCombined }] as const).map(({ id, label, Icon }) => <button key={id} className={view === id ? 'nav active' : 'nav'} onClick={() => { setView(id); setActionError(''); }}><Icon size={19}/>{label}</button>)}</nav><div className="sidebar-footer"><div className="avatar">{user.name.charAt(0).toUpperCase()}</div><div className="account"><strong>{user.name}</strong><small>{user.email}</small></div><button className="icon-button" aria-label="Sign out" onClick={() => onLogout().catch(e => setActionError(errorMessage(e)))}><LogOut size={19}/></button></div></aside><main className="content"><header className="page-header"><div><span className="eyebrow">PERSONAL GLUCOSE JOURNAL</span><h1>{view === 'overview' ? `Hello, ${user.name.split(' ')[0]}` : view === 'history' ? 'Reading history' : 'Reports'}</h1><p className="muted">{view === 'overview' ? 'Stay consistent with your daily check-ins.' : view === 'history' ? 'Review and manage your recorded readings.' : 'Explore your readings across different time periods.'}</p></div><button className="primary" onClick={() => { setEditing(null); setAdding(true); }}><Plus size={18}/> Add reading</button></header>{notice && <p className="notice" role="status">{notice}</p>}{actionError && !deleting && <p className="error" role="alert">{actionError}</p>}{view !== 'history' && <div className="date-toolbar"><CalendarDays size={19}/><label>Selected date<input type="date" value={date} max={today} onChange={e => { if (e.target.value && e.target.value <= today)
        setDate(e.target.value); }}/></label><button className="text-button" onClick={() => setDate(today)}>Today</button></div>}{view === 'overview' && <><ReportPanel type="daily" date={date} userId={user.id}/><Trends date={date} userId={user.id}/></>}{view === 'reports' && <><div className="tabs" role="group" aria-label="Report period">{([{ id: 'daily', label: 'Daily' }, { id: 'month-to-date', label: 'Month-to-date' }, { id: 'monthly', label: 'Previous month' }] as const).map(t => <button key={t.id} className={type === t.id ? 'selected' : ''} onClick={() => setType(t.id)}>{t.label}</button>)}</div><ReportPanel type={type} date={date} userId={user.id}/><Trends date={date} userId={user.id}/></>}{view === 'history' && <section className="card"><div className="card-heading"><h2>All readings</h2><span className="muted">{history.data?.total ?? '—'} total</span></div><QueryState query={history}/>{history.data && (history.data.readings.length ? <><div className="table-scroll"><table><thead><tr><th>Date</th><th>Time slot</th><th>Glucose (mg/dL)</th><th>Actions</th></tr></thead><tbody>{history.data.readings.map(r => <tr key={r.id}><td>{formatDate(r.date)}</td><td>{slotLabel(r.slot)}</td><td><strong>{r.value}</strong></td><td><div className="row-actions"><button className="icon-button" aria-label={`Edit ${slotLabel(r.slot)} ${r.date}`} onClick={() => setEditing(r)}><Pencil size={17}/></button><button className="icon-button danger" aria-label={`Delete ${slotLabel(r.slot)} ${r.date}`} onClick={() => { setDeleting(r); setActionError(''); }}><Trash2 size={17}/></button></div></td></tr>)}</tbody></table></div><div className="pagination"><button className="secondary" disabled={page === 1} onClick={() => setPage(p => p - 1)}><ChevronLeft size={16}/> Previous</button><span>Page {page} of {Math.max(1, Math.ceil(history.data.total / 10))}</span><button className="secondary" disabled={page * 10 >= history.data.total} onClick={() => setPage(p => p + 1)}>Next <ChevronRight size={16}/></button></div></> : <Empty>No readings yet. Add your first reading to get started.</Empty>)}</section>}<footer>Personal tracking only. This application does not provide medical advice.</footer></main>{(adding || editing) && <div className="overlay"><section className="modal" role="dialog" aria-modal="true" aria-labelledby="reading-title"><div className="card-heading"><h2 id="reading-title">{editing ? 'Edit reading' : 'Add a reading'}</h2><button className="icon-button" aria-label="Close" onClick={() => { setAdding(false); setEditing(null); }}><X size={20}/></button></div><ReadingForm key={editing?.id || 'new'} today={today} initial={editing || undefined} onSave={save} onCancel={() => { setAdding(false); setEditing(null); }}/></section></div>}{deleting && <div className="overlay"><section className="modal" role="dialog" aria-modal="true" aria-labelledby="delete-title"><h2 id="delete-title">Delete reading?</h2><p>This will permanently remove the {slotLabel(deleting.slot).toLowerCase()} reading from {formatDate(deleting.date)}.</p>{actionError && <p className="error" role="alert">{actionError}</p>}<div className="form-actions"><button className="danger-button" disabled={busy} onClick={remove}>{busy ? 'Deleting…' : 'Delete reading'}</button><button className="secondary" disabled={busy} onClick={() => { setDeleting(null); setActionError(''); }}>Cancel</button></div></section></div>}</div>;
}
function App() { const client = useQueryClient(); const identity = useQuery({ queryKey: ['identity'], queryFn: async () => { try {
        return await api<Identity>('/auth/me');
    }
    catch (e) {
        if (e instanceof ApiError && e.status === 401)
            return null;
        throw e;
    } }, refetchOnWindowFocus: true }); if (identity.isPending)
    return <div className="center"><Brand /><p>Loading your journal…</p></div>; if (identity.error)
    return <div className="center"><Brand /><p role="alert">{errorMessage(identity.error)}</p><button className="primary" onClick={() => identity.refetch()}>Retry</button></div>; if (!identity.data)
    return <Auth onSuccess={v => { client.removeQueries({ predicate: q => q.queryKey[0] !== 'identity' }); client.setQueryData(['identity'], v); }}/>; return <Workspace key={identity.data.user.id} identity={identity.data} onLogout={async () => { await api('/auth/logout', 'POST', {}); await client.cancelQueries(); client.removeQueries({ predicate: q => q.queryKey[0] !== 'identity' }); client.setQueryData(['identity'], null); }}/>; }
createRoot(document.getElementById('root')!).render(<React.StrictMode><QueryClientProvider client={qc}><App /></QueryClientProvider></React.StrictMode>);
