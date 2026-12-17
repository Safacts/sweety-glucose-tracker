import { useState, type FormEvent } from 'react';
import { slots, type Slot, type Reading, errorMessage } from './api';
export type ReadingInput = Omit<Reading, 'id'>;
export function ReadingForm({ today, initial, onSave, onCancel }: {
    today: string;
    initial?: Reading;
    onSave: (value: ReadingInput) => Promise<unknown>;
    onCancel?: () => void;
}) {
    const [date, setDate] = useState(initial?.date || today), [slot, setSlot] = useState<Slot>(initial?.slot || 'morning'), [value, setValue] = useState(initial ? String(initial.value) : ''), [error, setError] = useState(''), [busy, setBusy] = useState(false);
    async function submit(e: FormEvent) {
        e.preventDefault();
        setError('');
        if (!date)
            return setError('Please enter a date.');
        if (date > today)
            return setError('Date cannot be in the future.');
        if (!value.trim())
            return setError('Please enter a glucose value.');
        const n = Number(value);
        if (!Number.isInteger(n) || n < 40 || n > 600)
            return setError('Value must be a whole number between 40 and 600 mg/dL.');
        setBusy(true);
        try {
            await onSave({ date, slot, value: n });
            if (!initial)
                setValue('');
        }
        catch (err) {
            setError(errorMessage(err));
        }
        finally {
            setBusy(false);
        }
    }
    return <form onSubmit={submit} noValidate className="reading-form"><div className="form-grid"><label>Date<input type="date" value={date} max={today} onChange={e => setDate(e.target.value)} required/></label><label>Time slot<select value={slot} onChange={e => setSlot(e.target.value as Slot)}>{slots.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label><label>Glucose value (mg/dL)<input type="number" inputMode="numeric" placeholder="e.g. 110" min="40" max="600" step="1" value={value} onChange={e => setValue(e.target.value)} required/></label></div>{error && <p role="alert" className="error">{error}</p>}<div className="form-actions"><button className="primary" disabled={busy}>{busy ? 'Saving…' : initial ? 'Save changes' : 'Add reading'}</button>{onCancel && <button type="button" className="secondary" onClick={onCancel}>Cancel</button>}</div></form>;
}
