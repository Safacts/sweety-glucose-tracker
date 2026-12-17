// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { ReadingForm } from '../client/ReadingForm';
afterEach(cleanup);
describe('reading form', () => {
    it('rejects future dates before saving', () => {
        const save = vi.fn();
        render(<ReadingForm today="2026-10-15" onSave={save}/>);
        fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-10-16' } });
        fireEvent.change(screen.getByLabelText('Glucose value (mg/dL)'), { target: { value: '110' } });
        fireEvent.click(screen.getByRole('button', { name: 'Add reading' }));
        expect(screen.getByRole('alert')).toHaveTextContent('future');
        expect(save).not.toHaveBeenCalled();
    });
    it.each(['39', '601'])('rejects out-of-range glucose %s', value => {
        const save = vi.fn();
        render(<ReadingForm today="2026-10-15" onSave={save}/>);
        fireEvent.change(screen.getByLabelText('Glucose value (mg/dL)'), { target: { value } });
        fireEvent.click(screen.getByRole('button', { name: 'Add reading' }));
        expect(screen.getByRole('alert')).toHaveTextContent('40 and 600');
        expect(save).not.toHaveBeenCalled();
    });
    it('prefills edits and supports cancellation', () => {
        const cancel = vi.fn();
        render(<ReadingForm today="2026-10-15" initial={{ id: '1', date: '2026-10-14', slot: 'lunch', value: 120 }} onSave={vi.fn()} onCancel={cancel}/>);
        expect(screen.getByLabelText('Time slot')).toHaveValue('lunch');
        expect(screen.getByLabelText('Glucose value (mg/dL)')).toHaveValue(120);
        fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
        expect(cancel).toHaveBeenCalledOnce();
    });
    it('shows required-value error', () => { const save = vi.fn(); render(<ReadingForm today="2026-10-15" onSave={save}/>); fireEvent.click(screen.getByRole('button', { name: 'Add reading' })); expect(screen.getByRole('alert')).toHaveTextContent('Please enter a glucose value'); expect(save).not.toHaveBeenCalled(); });
    it('rejects fractional values', () => { const save = vi.fn(); render(<ReadingForm today="2026-10-15" onSave={save}/>); fireEvent.change(screen.getByLabelText('Glucose value (mg/dL)'), { target: { value: '100.5' } }); fireEvent.click(screen.getByRole('button', { name: 'Add reading' })); expect(screen.getByRole('alert')).toHaveTextContent('whole number'); expect(save).not.toHaveBeenCalled(); });
    it('submits a numeric reading', async () => { const save = vi.fn().mockResolvedValue(undefined); render(<ReadingForm today="2026-10-15" onSave={save}/>); fireEvent.change(screen.getByLabelText('Glucose value (mg/dL)'), { target: { value: '110' } }); fireEvent.click(screen.getByRole('button', { name: 'Add reading' })); await waitFor(() => expect(save).toHaveBeenCalledWith({ date: '2026-10-15', slot: 'morning', value: 110 })); });
    it('displays server validation failures', async () => { const save = vi.fn().mockRejectedValue(new Error('Duplicate slot')); render(<ReadingForm today="2026-10-15" onSave={save}/>); fireEvent.change(screen.getByLabelText('Glucose value (mg/dL)'), { target: { value: '110' } }); fireEvent.click(screen.getByRole('button', { name: 'Add reading' })); expect(await screen.findByRole('alert')).toHaveTextContent('Duplicate slot'); });
});
