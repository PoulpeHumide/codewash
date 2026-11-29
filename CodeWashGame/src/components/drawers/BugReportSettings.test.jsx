// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import BugReportSettings from './BugReportSettings';
import { BUG_REPORT_CONFIGURATION_KEY } from '../../utils/bugReport/bugReportConfigurationStorage';

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const unlockConfiguration = () => {
    fireEvent.click(screen.getByRole('button', { name: 'Configure report delivery' }));
    fireEvent.change(document.querySelector('input[type="text"]'), { target: { value: 'floppydisk' } });
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
};

describe('bug report settings', () => {
    it('requires parental verification and persists validated runtime settings', () => {
        render(<BugReportSettings />);

        expect(screen.queryByLabelText('Report contact')).toBeNull();
        expect(screen.queryByLabelText('Report endpoint (optional)')).toBeNull();

        unlockConfiguration();

        const contact = screen.getByLabelText('Report contact');
        const endpoint = screen.getByLabelText('Report endpoint (optional)');
        fireEvent.change(contact, { target: { value: 'parent@example.test' } });
        fireEvent.change(endpoint, { target: { value: 'https://reports.example.test/receive' } });
        fireEvent.click(screen.getByRole('button', { name: 'Save report settings' }));

        expect(screen.getByRole('status').textContent).toContain('saved');
        expect(JSON.parse(localStorage.getItem(BUG_REPORT_CONFIGURATION_KEY))).toEqual({
            contact: 'parent@example.test',
            endpoint: 'https://reports.example.test/receive',
        });
    });

    it('keeps the settings locked after an incorrect parental answer and rejects an unsafe endpoint', () => {
        render(<BugReportSettings />);
        fireEvent.click(screen.getByRole('button', { name: 'Configure report delivery' }));
        fireEvent.change(document.querySelector('input[type="text"]'), { target: { value: 'wrong' } });
        fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
        expect(screen.getByText('Incorrect answer. Try again!')).not.toBeNull();
        expect(screen.queryByLabelText('Report endpoint (optional)')).toBeNull();

        fireEvent.change(document.querySelector('input[type="text"]'), { target: { value: 'FLOPPYDISK' } });
        fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
        fireEvent.change(screen.getByLabelText('Report endpoint (optional)'), {
            target: { value: 'javascript:alert(1)' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Save report settings' }));

        expect(screen.getByRole('alert').textContent).toContain('HTTP(S)');
        expect(localStorage.getItem(BUG_REPORT_CONFIGURATION_KEY)).toBeNull();
    });

    it('closes parental verification without unlocking the configuration', () => {
        render(<BugReportSettings />);
        fireEvent.click(screen.getByRole('button', { name: 'Configure report delivery' }));
        fireEvent.click(screen.getAllByRole('button')[1]);

        expect(screen.queryByText('What is this?')).toBeNull();
        expect(screen.queryByLabelText('Report contact')).toBeNull();
    });
});
