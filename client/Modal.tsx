import { useEffect, useRef, type ReactNode } from 'react';

/** Native modal dialog provides focus trapping and restores focus on close. */
export function Modal({ titleId, onClose, children, className = "" }: {
    titleId: string; className?: string;
    onClose: () => void;
    children: ReactNode;
}) {
    const ref = useRef<HTMLDialogElement>(null);
    useEffect(() => {
        const dialog = ref.current;
        const previous = document.activeElement as HTMLElement | null;
        if (!dialog) return;
        dialog.showModal();
        return () => {
            dialog.close();
            previous?.focus();
        };
    }, []);
    return <dialog ref={ref} className={`modal ${className}`} aria-labelledby={titleId}
        onCancel={event => { event.preventDefault(); onClose(); }}>
        {children}
    </dialog>;
}
