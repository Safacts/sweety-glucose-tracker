import { Pencil, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatDate, slotLabel, type Reading, type ReadingList } from './api';
export function HistoryList({ data, onEdit, onDelete, onPage }: {
    data: ReadingList; onEdit: (r: Reading) => void; onDelete: (r: Reading) => void; onPage: (n: number) => void;
}) {
    const groups = new Map<string, Reading[]>();
    for (const r of data.readings) groups.set(r.date, [...(groups.get(r.date) || []), r]);
    const pages = Math.ceil(data.total / data.limit);
    return <section className="card history-list"><h2>All readings</h2>
        <p className="muted" role="status">{data.total} matching {data.total === 1 ? 'reading' : 'readings'}</p>
        {!data.total && <p className="muted">No readings yet. Add your first reading to get started.</p>}
        {[...groups].map(([date, readings]) => <section className="history-group" key={date}><h3>{formatDate(date)}</h3>
            {readings.map(r => <div className="history-row" key={r.id}><span>{slotLabel(r.slot)}</span><strong>{r.value} mg/dL</strong>
                <div className="row-actions"><button className="icon-button" aria-label={'Edit ' + slotLabel(r.slot) + ' ' + date} onClick={() => onEdit(r)}><Pencil size={18}/></button>
                <button className="icon-button danger" aria-label={'Delete ' + slotLabel(r.slot) + ' ' + date} onClick={() => onDelete(r)}><Trash2 size={18}/></button></div></div>)}
        </section>)}
        {pages > 1 && <div className="pagination"><button className="secondary" disabled={data.page <= 1} onClick={() => onPage(data.page - 1)}><ChevronLeft size={16}/> Previous</button>
            <span>Page {data.page} of {pages}</span><button className="secondary" disabled={data.page >= pages} onClick={() => onPage(data.page + 1)}>Next <ChevronRight size={16}/></button></div>}
    </section>;
}
