import { useState, type FormEvent } from 'react';
import { slots, type Slot } from './api';

export type HistoryFilters = { from: string; to: string; slot: Slot | ''; min: string; max: string };
export const emptyFilters: HistoryFilters = { from: '', to: '', slot: '', min: '', max: '' };

export function HistoryFilterForm({ value, onChange }: {
    value: HistoryFilters; onChange: (value: HistoryFilters) => void;
}) {
    const [draft, setDraft] = useState(value);
    const [error, setError] = useState('');
    function submit(event: FormEvent) {
        event.preventDefault();
        if (draft.from && draft.to && draft.from > draft.to) return setError('Start date must not follow end date.');
        if (draft.min && draft.max && Number(draft.min) > Number(draft.max)) return setError('Minimum must not exceed maximum.');
        setError('');
        onChange(draft);
    }
    return <form className="history-filters" onSubmit={submit}>
        <h2>Filter readings</h2>
        <div className="filter-grid">
            <label>From date<input type="date" value={draft.from} onChange={e => setDraft({ ...draft, from: e.target.value })}/></label>
            <label>To date<input type="date" value={draft.to} onChange={e => setDraft({ ...draft, to: e.target.value })}/></label>
            <label>Time slot<select value={draft.slot} onChange={e => setDraft({ ...draft, slot: e.target.value as Slot | '' })}><option value="">All slots</option>{slots.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
            <label>Minimum (mg/dL)<input type="number" min="40" max="600" step="1" value={draft.min} onChange={e => setDraft({ ...draft, min: e.target.value })}/></label>
            <label>Maximum (mg/dL)<input type="number" min="40" max="600" step="1" value={draft.max} onChange={e => setDraft({ ...draft, max: e.target.value })}/></label>
        </div>
        {error && <p role="alert" className="error">{error}</p>}
        <div className="form-actions"><button className="primary">Apply filters</button><button type="button" className="secondary" onClick={() => { setDraft(emptyFilters); setError(''); onChange(emptyFilters); }}>Clear filters</button></div>
    </form>;
}
