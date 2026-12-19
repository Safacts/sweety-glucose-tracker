import { HistoryFilterForm, emptyFilters } from './HistoryFilters';
import { Modal } from './Modal';
import React, { useEffect, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider, useQuery, useQueryClient } from '@tanstack/react-query';
import { Activity, CalendarDays, ChartNoAxesCombined, ClipboardList, Droplets, HeartPulse, LogOut, Plus, X } from 'lucide-react';
import { api, ApiError, errorMessage, formatDate, slotLabel, slots, type Identity, type Reading, type ReadingList, type ReportType } from './api';
import { type ReadingInput } from './ReadingForm';
import { Overview, ReportView, AvailableForm, QueryState } from './Reports';
import { HistoryList } from './HistoryList';
import './styles.css';
function shiftDay(date: string, amount: number) { const d = new Date(date + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + amount); return d.toISOString().slice(0,10); }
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
function Workspace({ identity, onLogout }: {
    identity: Identity;
    onLogout: () => Promise<void>;
}) {
    const { user, today } = identity;
    const client = useQueryClient();
    const [view, setView] = useState<'overview' | 'history' | 'reports'>('overview'), [date, setDate] = useState(today), [type, setType] = useState<ReportType>('daily'), [page, setPage] = useState(1), [editing, setEditing] = useState<Reading | null>(null), [deleting, setDeleting] = useState<Reading | null>(null), [adding, setAdding] = useState(false), [notice, setNotice] = useState(''), [actionError, setActionError] = useState(''), [busy, setBusy] = useState(false);
    const [filters, setFilters] = useState(emptyFilters), [profileOpen, setProfileOpen] = useState(false);
    const historyParams = new URLSearchParams({ page: String(page), limit: '10' });
    Object.entries(filters).forEach(([key, value]) => { if (value) historyParams.set(key, value); });
    const history = useQuery({ queryKey: ['readings', user.id, page, filters], queryFn: () => api<ReadingList>('/readings?' + historyParams.toString()), enabled: view === 'history' });
    useEffect(() => { if (history.data && page > 1 && history.data.readings.length === 0)
        setPage(p => p - 1); }, [history.data, page]);
    useEffect(() => { if (!notice)
        return; const timer = setTimeout(() => setNotice(''), 4500); return () => clearTimeout(timer); }, [notice]);

    async function refresh() { await Promise.all(['readings', 'report', 'trend'].map(k => client.invalidateQueries({ queryKey: [k, user.id] }))); }
    async function save(value: ReadingInput, id?: string) { const target = id || editing?.id; try { await api(target ? '/readings/' + target : '/readings', target ? 'PATCH' : 'POST', value); setEditing(null); setAdding(false); setNotice(target ? 'Reading updated.' : 'Reading added.'); } finally { await refresh(); } }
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
    return <div className="workspace"><aside className="sidebar"><Brand /><nav aria-label="Main navigation">{([{ id: 'overview', label: 'Overview', Icon: Activity }, { id: 'history', label: 'Reading history', Icon: ClipboardList }, { id: 'reports', label: 'Reports', Icon: ChartNoAxesCombined }] as const).map(({ id, label, Icon }) => <button key={id} aria-current={view === id ? 'page' : undefined} className={view === id ? 'nav active' : 'nav'} onClick={() => { setView(id); setActionError(''); }}><Icon size={19}/>{label}</button>)}</nav><div className="sidebar-footer"><button className="profile-trigger" aria-label="View profile" onClick={() => setProfileOpen(true)}><span className="avatar">{user.name.charAt(0).toUpperCase()}</span><span className="account"><strong>{user.name}</strong><small>{user.email}</small></span></button><button className="icon-button" aria-label="Sign out" onClick={() => onLogout().catch(e => setActionError(errorMessage(e)))}><LogOut size={19}/></button></div></aside><main className="content"><header className="page-header"><div><span className="eyebrow">PERSONAL GLUCOSE JOURNAL</span><h1>{view === 'overview' ? `Hello, ${user.name.split(' ')[0]}` : view === 'history' ? 'Reading history' : 'Reports'}</h1><p className="muted">{view === 'overview' ? 'Stay consistent with your daily check-ins.' : view === 'history' ? 'Review and manage your recorded readings.' : 'Explore your readings across different time periods.'}</p></div><button className="primary" onClick={() => { setEditing(null); setAdding(true); }}><Plus size={18}/> Add reading</button></header>{notice && <p className="notice" role="status">{notice}</p>}{actionError && !deleting && <p className="error" role="alert">{actionError}</p>}{view !== 'history' && <div className="date-toolbar"><CalendarDays size={19}/><button className="secondary day-nav" aria-label="Previous day" onClick={() => setDate(shiftDay(date,-1))}>‹</button><label>Selected date<input type="date" value={date} max={today} onChange={e => { if (e.target.value && e.target.value <= today) setDate(e.target.value); }}/></label><button className="secondary day-nav" aria-label="Next day" disabled={date >= today} onClick={() => setDate(shiftDay(date,1))}>›</button><button className="text-button" onClick={() => setDate(today)}>Today</button></div>}{view === 'overview' && <Overview date={date} userId={user.id} onSave={save}/>}{view === 'reports' && <><div className="tabs" role="group" aria-label="Report period">{([{ id: 'daily', label: 'Daily' }, { id: 'month-to-date', label: 'Month-to-date' }, { id: 'monthly', label: 'Previous month' }] as const).map(t => <button key={t.id} aria-pressed={type === t.id} className={type === t.id ? 'selected' : ''} onClick={() => setType(t.id)}>{t.label}</button>)}</div><ReportView type={type} date={date} userId={user.id}/></>}{view === 'history' && <><HistoryFilterForm value={filters} onChange={next => { setFilters(next); setPage(1); }}/><QueryState query={history}/>{history.data && !history.error && <HistoryList data={history.data} onPage={setPage} onEdit={setEditing} onDelete={r => { setDeleting(r); setActionError(''); }}/>}</>}<footer>Personal tracking only. This application does not provide medical advice.</footer></main>{profileOpen && <Modal titleId="profile-title" onClose={() => setProfileOpen(false)}><div className="card-heading"><h2 id="profile-title">Your profile</h2><button className="icon-button" aria-label="Close profile" onClick={() => setProfileOpen(false)}><X size={20}/></button></div><dl className="profile-details"><dt>Name</dt><dd>{user.name}</dd><dt>Email</dt><dd>{user.email}</dd><dt>Account ID</dt><dd>{user.id}</dd><dt>Member since</dt><dd>{user.createdAt ? new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(new Date(user.createdAt)) : "Unavailable"}</dd></dl></Modal>}{(adding || editing) && <Modal titleId="reading-title" onClose={() => { setAdding(false); setEditing(null); }}><div className="card-heading"><h2 id="reading-title">{editing ? 'Edit reading' : 'Add a reading'}</h2><button className="icon-button" aria-label="Close" onClick={() => { setAdding(false); setEditing(null); }}><X size={20}/></button></div><AvailableForm key={editing?.id || 'new'} today={today} date={view === 'overview' ? date : today} userId={user.id} initial={editing || undefined} onSave={save} onCancel={() => { setAdding(false); setEditing(null); }}/></Modal>}{deleting && <Modal titleId="delete-title" onClose={() => { if (!busy) { setDeleting(null); setActionError(''); } }}><h2 id="delete-title">Delete reading?</h2><p>This will permanently remove the {slotLabel(deleting.slot).toLowerCase()} reading from {formatDate(deleting.date)}.</p>{actionError && <p className="error" role="alert">{actionError}</p>}<div className="form-actions"><button className="danger-button" disabled={busy} onClick={remove}>{busy ? 'Deleting…' : 'Delete reading'}</button><button className="secondary" disabled={busy} onClick={() => { setDeleting(null); setActionError(''); }}>Cancel</button></div></Modal>}</div>;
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

