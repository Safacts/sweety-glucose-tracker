// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { ReadingForm } from '../client/ReadingForm';
afterEach(cleanup);
describe('reading form', () => {
    it('shows required-value error', () => { const save = vi.fn(); render(<ReadingForm today="2026-10-15" onSave={save}/>); fireEvent.click(screen.getByRole('button', { name: 'Add reading' })); expect(screen.getByRole('alert')).toHaveTextContent('Please enter a glucose value'); expect(save).not.toHaveBeenCalled(); });
    it('rejects fractional values', () => { const save = vi.fn(); render(<ReadingForm today="2026-10-15" onSave={save}/>); fireEvent.change(screen.getByLabelText('Glucose value (mg/dL)'), { target: { value: '100.5' } }); fireEvent.click(screen.getByRole('button', { name: 'Add reading' })); expect(screen.getByRole('alert')).toHaveTextContent('whole number'); expect(save).not.toHaveBeenCalled(); });
    it('submits a numeric reading', async () => { const save = vi.fn().mockResolvedValue(undefined); render(<ReadingForm today="2026-10-15" onSave={save}/>); fireEvent.change(screen.getByLabelText('Glucose value (mg/dL)'), { target: { value: '110' } }); fireEvent.click(screen.getByRole('button', { name: 'Add reading' })); await waitFor(() => expect(save).toHaveBeenCalledWith({ date: '2026-10-15', slot: 'morning', value: 110 })); });
    it('displays server validation failures', async () => { const save = vi.fn().mockRejectedValue(new Error('Duplicate slot')); render(<ReadingForm today="2026-10-15" onSave={save}/>); fireEvent.change(screen.getByLabelText('Glucose value (mg/dL)'), { target: { value: '110' } }); fireEvent.click(screen.getByRole('button', { name: 'Add reading' })); expect(await screen.findByRole('alert')).toHaveTextContent('Duplicate slot'); });
});
