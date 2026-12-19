import { useState } from 'react';
import { slots, type Slot, type Reading, errorMessage } from './api';
export type ReadingInput = Omit<Reading, 'id'>;
export const validGlucose = (value: string) => /^\d+$/.test(value) && Number(value) >= 40 && Number(value) <= 600;
export function GlucoseInput({ value, onChange, label = 'Glucose value (mg/dL)', hideLabel = false }: { value: string; onChange: (v: string) => void; label?: string; hideLabel?: boolean }) {
    const [invalid, setInvalid] = useState(false);
    function change(v: string) {
        if (!/^\d*$/.test(v)) { setInvalid(true); onChange(''); return; }
        setInvalid(false); onChange(v);
    }
    return <label><span className={hideLabel ? "sr-only" : undefined}>{label}</span><input type="text" inputMode="numeric" pattern="[0-9]*" autoComplete="off" value={value} onChange={e => change(e.target.value)} aria-invalid={invalid || undefined} placeholder="e.g. 110"/>{invalid && <small role="alert" className="field-error">Enter digits only; decimals and signs are not accepted.</small>}</label>;
}
export function ReadingForm({ today, selectedDate = today, initial, occupied, onDateChange, loading = false, availabilityError, onRetry, onSave, onCancel }: {
    today: string; selectedDate?: string; initial?: Reading; occupied: Reading[] | undefined;
    onDateChange?: (date: string) => void; loading?: boolean; availabilityError?: string; onRetry?: () => void;
    onSave: (value: ReadingInput) => Promise<unknown>; onCancel?: () => void;
}) {
    const [date, setDate] = useState(initial?.date || selectedDate);
    const [chosen, setChosen] = useState<Slot | null>(initial?.slot || null);
    const [value, setValue] = useState(initial ? String(initial.value) : '');
    const [error, setError] = useState(''), [busy, setBusy] = useState(false);
    const taken = (slot: Slot) => !!occupied?.some(r => r.slot === slot && r.id !== initial?.id);
    const available = slots.filter(s => !taken(s.id));
    const slot = chosen && !taken(chosen) ? chosen : available[0]?.id;
    const ready = !!occupied && !loading && !availabilityError && !!date && date <= today;
    const unchanged = !!initial && date === initial.date && slot === initial.slot && Number(value) === initial.value;
    async function submit(e: React.FormEvent) {
        e.preventDefault();
        if (!ready || !slot || !validGlucose(value) || busy || unchanged) return;
        setBusy(true); setError('');
        try { await onSave({ date, slot, value: Number(value) }); }
        catch (err) { setError(errorMessage(err)); onRetry?.(); }
        finally { setBusy(false); }
    }
    return <form onSubmit={submit} noValidate className="reading-form"><div className="form-grid">
        <label>Date<input type="date" value={date} max={today} onChange={e => { setDate(e.target.value); onDateChange?.(e.target.value); setChosen(null); setError(''); }} required/></label>
        <label>Time slot<select value={slot || ''} disabled={!ready || !available.length} onChange={e => { setChosen(e.target.value as Slot); setError(''); }}>
            {!slot && <option value="">No available slots</option>}
            {slots.map(s => <option key={s.id} value={s.id} disabled={taken(s.id)}>{s.label}{taken(s.id) ? ' — Already recorded' : ''}</option>)}
        </select></label>
        <GlucoseInput value={value} onChange={v => { setValue(v); setError(''); }}/>
    </div>
    {loading && <p role="status">Checking available slots…</p>}
    {!date && <p className="field-error">Choose a date.</p>}
    {date > today && <p className="field-error">Date cannot be in the future.</p>}
    {availabilityError && <p role="alert" className="error">{availabilityError} <button type="button" className="text-button" onClick={onRetry}>Retry</button></p>}
    {ready && !available.length && <p role="status" className="notice">All four slots are recorded. Choose another date or edit an existing reading.</p>}
    {value && !validGlucose(value) && <p className="field-error">Enter a whole number from 40 to 600 mg/dL.</p>}
    {error && <p role="alert" className="error">{error}</p>}
    <div className="form-actions"><button className="primary" disabled={busy || !ready || !slot || !validGlucose(value) || unchanged}>{busy ? 'Saving…' : initial ? 'Save changes' : 'Add reading'}</button>
    {onCancel && <button type="button" className="secondary" onClick={onCancel}>Cancel</button>}</div></form>;
}


