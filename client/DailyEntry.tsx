import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { slots, type Reading, type Report } from './api';
import { GlucoseInput, validGlucose, type ReadingInput } from './ReadingForm';
export function DailyEntry({ report, date, onSave }: { report: Report; date: string; onSave: (v: ReadingInput, id?: string) => Promise<void> }) {
    return <section className="card daily-entry">
        <div className="card-heading"><div><h2>Daily readings</h2><p className="muted">{report.count} of 4 readings recorded</p></div>
        <span className="entry-unit">Glucose (mg/dL)</span></div>
        {report.count === 4 && <p className="notice" role="status">All four readings are recorded for this date.</p>}
        <div className="entry-grid">{slots.map(s => <SlotEntry key={date + s.id + (report.readings.find(r => r.slot === s.id)?.id || '')}
            label={s.label} slot={s.id} date={date} reading={report.readings.find(r => r.slot === s.id)} onSave={onSave}/>)}</div>
    </section>;
}
function SlotEntry({ label, slot, date, reading, onSave }: {
    label: string; slot: Reading['slot']; date: string; reading?: Reading;
    onSave: (v: ReadingInput, id?: string) => Promise<void>;
}) {
    const [editing, setEditing] = useState(false), [value, setValue] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('');
    const entry = !reading || editing;
    async function submit(e: React.FormEvent) {
        e.preventDefault();
        if (!validGlucose(value) || busy || (editing && Number(value) === reading?.value)) return;
        setBusy(true); setError('');
        try { await onSave({ date, slot, value: Number(value) }, reading?.id); setEditing(false); setValue(''); }
        catch (e) { setError(e instanceof Error ? e.message : 'Could not save reading.'); }
        finally { setBusy(false); }
    }
    return <article className="slot-card"><div className="slot-heading"><h3>{label}</h3>{reading && !editing && <button type="button" className="icon-button slot-edit" aria-label={"Edit " + label + " reading"} onClick={() => { setValue(String(reading.value)); setEditing(true); }}><Pencil size={17}/></button>}</div>
        {entry ? <form onSubmit={submit}><GlucoseInput label={label + ' glucose (mg/dL)'} hideLabel value={value} onChange={v => { setValue(v); setError(''); }}/>
            {value && !validGlucose(value) && <small className="field-error">Use a whole number from 40 to 600.</small>}
            <div className="slot-actions"><button className="primary" disabled={!validGlucose(value) || busy || (editing && Number(value) === reading?.value)}>{busy ? 'Saving…' : 'Save'}</button>
            {editing && <button type="button" className="secondary" onClick={() => { setEditing(false); setError(''); }}>Cancel</button>}</div>
            {error && <p role="alert" className="field-error">{error}</p>}
        </form> : <><p className="recorded-value">{reading.value} <small>mg/dL</small></p></>}
    </article>;
}

