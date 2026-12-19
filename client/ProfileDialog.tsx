import { UserRound, ChartNoAxesCombined, X } from 'lucide-react';
import { Modal } from './Modal';
import { ReportChart } from './ReportChart';
import { QueryState, Stats, useReport } from './Reports';
import type { User } from './api';

export function ProfileDialog({ user, today, onClose, onReports }: {
    user: User; today: string; onClose: () => void; onReports: () => void;
}) {
    const report = useReport(user.id, 'month-to-date', today);
    return <Modal titleId="profile-title" className="profile-modal" onClose={onClose}>
        <div className="profile-topbar"><span className="eyebrow">ACCOUNT OVERVIEW</span>
            <button className="icon-button" aria-label="Close profile" onClick={onClose}><X size={22}/></button>
        </div>
        <div className="profile-hero">
            <div className="profile-avatar" aria-hidden="true"><UserRound size={48} strokeWidth={1.6}/></div>
            <div><h2 id="profile-title">{user.name}</h2><p>{user.email}</p>
                {user.createdAt && <small>Member since {new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(user.createdAt))}</small>}
            </div>
        </div>
        <section className="profile-insights" aria-label="Glucose insights">
            <div className="profile-insights-heading"><div><h3>Glucose insights</h3><p className="muted">Month to date</p></div>
                <button className="secondary" onClick={onReports}><ChartNoAxesCombined size={17}/> View reports</button>
            </div>
            <QueryState query={report}/>
            {report.data && !report.error && <><Stats report={report.data}/>
                <ReportChart report={report.data} type="month-to-date" date={today} userId={user.id}/></>}
        </section>
    </Modal>;
}
