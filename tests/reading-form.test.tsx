// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { ReadingForm } from '../client/ReadingForm';
import { DailyEntry } from '../client/DailyEntry';
import type { Reading, Report } from '../client/api';
afterEach(cleanup);
const today='2026-12-19', date='2026-12-18';
const morning: Reading={id:'1',date,slot:'morning',value:110};
const props={today,selectedDate:date,occupied:[] as Reading[],onSave:vi.fn().mockResolvedValue(undefined)};
describe('reading workflow',()=>{
    it('does not submit an unchanged edit',()=>{
        const save=vi.fn();
        render(<ReadingForm {...props} initial={morning} occupied={[morning]} onSave={save}/>);
        expect(screen.getByRole('button',{name:'Save changes'})).toBeDisabled();
        fireEvent.change(screen.getByLabelText('Glucose value (mg/dL)'),{target:{value:'111'}});
        expect(screen.getByRole('button',{name:'Save changes'})).toBeEnabled();
        expect(save).not.toHaveBeenCalled();
    });
    it('rejects future dates even with a valid value',()=>{
        render(<ReadingForm {...props}/>);
        fireEvent.change(screen.getByLabelText('Date'),{target:{value:'2026-12-20'}});
        fireEvent.change(screen.getByLabelText('Glucose value (mg/dL)'),{target:{value:'110'}});
        expect(screen.getByText('Date cannot be in the future.')).toBeInTheDocument();
        expect(screen.getByRole('button',{name:'Add reading'})).toBeDisabled();
    });
    it('defaults to selected date and first free slot',()=>{
        render(<ReadingForm {...props} occupied={[morning]}/>);
        expect(screen.getByLabelText('Date')).toHaveValue(date);
        expect(screen.getByLabelText('Time slot')).toHaveValue('breakfast');
        expect(screen.getByRole('option',{name:/Morning.*Already recorded/})).toBeDisabled();
    });
    it('allows editing its own slot',()=>{
        render(<ReadingForm {...props} initial={morning} occupied={[morning]}/>);
        expect(screen.getByRole('option',{name:'Morning (fasting)'})).toBeEnabled();
        expect(screen.getByLabelText('Time slot')).toHaveValue('morning');
    });
    it('blocks full days and unverified availability',()=>{
        const all=(['morning','breakfast','lunch','dinner'] as const).map((slot,i)=>({...morning,id:String(i),slot}));
        const {rerender}=render(<ReadingForm {...props} occupied={all}/>);
        fireEvent.change(screen.getByLabelText('Glucose value (mg/dL)'),{target:{value:'110'}});
        expect(screen.getByRole('button',{name:'Add reading'})).toBeDisabled();
        expect(screen.getByRole('status')).toHaveTextContent('All four');
        rerender(<ReadingForm {...props} occupied={undefined} loading/>);
        expect(screen.getByRole('button',{name:'Add reading'})).toBeDisabled();
        expect(screen.getByRole('status')).toHaveTextContent('Checking');
    });
    it.each(['100.5','1e2','-100','abc','12a'])('rejects invalid input %s without conversion',value=>{
        render(<ReadingForm {...props}/>);
        fireEvent.change(screen.getByLabelText('Glucose value (mg/dL)'),{target:{value}});
        expect(screen.getByRole('alert')).toHaveTextContent('digits only');
        expect(screen.getByRole('button',{name:'Add reading'})).toBeDisabled();
    });
    it.each(['40','600'])('saves boundary %s',async value=>{
        const save=vi.fn().mockResolvedValue(undefined);
        render(<ReadingForm {...props} onSave={save}/>);
        fireEvent.change(screen.getByLabelText('Glucose value (mg/dL)'),{target:{value}});
        fireEvent.click(screen.getByRole('button',{name:'Add reading'}));
        await waitFor(()=>expect(save).toHaveBeenCalledWith({date,slot:'morning',value:Number(value)}));
    });
    it('clears errors on date change and requests availability for the new date',()=>{
        const change=vi.fn();
        render(<ReadingForm {...props} onDateChange={change}/>);
        fireEvent.change(screen.getByLabelText('Date'),{target:{value:'2026-12-17'}});
        expect(change).toHaveBeenCalledWith('2026-12-17');
    });
    it('shows server conflicts',async()=>{
        render(<ReadingForm {...props} onSave={vi.fn().mockRejectedValue(new Error('Duplicate slot'))}/>);
        fireEvent.change(screen.getByLabelText('Glucose value (mg/dL)'),{target:{value:'110'}});
        fireEvent.click(screen.getByRole('button',{name:'Add reading'}));
        expect(await screen.findByRole('alert')).toHaveTextContent('Duplicate slot');
    });
    it('shows daily progress and inline editing',()=>{
        const report:Report={type:'daily',from:date,to:date,count:1,highest:110,lowest:110,average:110,readings:[morning]};
        render(<DailyEntry report={report} date={date} onSave={vi.fn()}/>);
        expect(screen.getByText('1 of 4 readings recorded')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button',{name:'Edit Morning (fasting) reading'}));
        expect(screen.getByRole('button',{name:'Cancel'})).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button',{name:'Cancel'}));
        expect(screen.getByRole('button',{name:'Edit Morning (fasting) reading'})).toBeInTheDocument();
    });
});

