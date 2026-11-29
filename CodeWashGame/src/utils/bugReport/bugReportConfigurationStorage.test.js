import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createStorageAdapter } from '../storage/storageAdapter';
import {
    BUG_REPORT_CONFIGURATION_KEY,
    loadBugReportConfiguration,
    saveBugReportConfiguration,
    validateBugReportConfiguration,
} from './bugReportConfigurationStorage';

const createMemoryStorage = (initialEntries = []) => {
    const values = new Map(initialEntries);
    return {
        getItem: vi.fn((key) => values.get(key) ?? null),
        setItem: vi.fn((key, value) => values.set(key, value)),
        removeItem: vi.fn((key) => values.delete(key)),
        values,
    };
};

const defaults = {
    contact: 'build@example.test',
    endpoint: 'https://build.example.test/reports',
    appVersion: '1.2.3',
};

describe('bug report configuration storage', () => {
    beforeEach(() => {
        vi.restoreAllMocks();
    });

    it('uses build-time defaults when no runtime override is stored', () => {
        const storage = createStorageAdapter(createMemoryStorage());

        expect(loadBugReportConfiguration({ storage, defaults })).toEqual(defaults);
    });

    it('loads only validated runtime contact and endpoint overrides', () => {
        const rawStorage = createMemoryStorage([
            [
                BUG_REPORT_CONFIGURATION_KEY,
                JSON.stringify({ contact: ' parent@example.test ', endpoint: '/api/reports', extra: 'ignored' }),
            ],
        ]);
        const storage = createStorageAdapter(rawStorage);

        expect(loadBugReportConfiguration({ storage, defaults })).toEqual({
            contact: 'parent@example.test',
            endpoint: '/api/reports',
            appVersion: '1.2.3',
        });
    });

    it('validates contact and endpoint values and saves only public settings', () => {
        const rawStorage = createMemoryStorage();
        const storage = createStorageAdapter(rawStorage);
        const configuration = {
            contact: ' reports@example.test ',
            endpoint: ' https://reports.example.test/receive ',
            appVersion: 'must-not-be-persisted',
        };

        expect(validateBugReportConfiguration(configuration)).toEqual({
            value: { contact: 'reports@example.test', endpoint: 'https://reports.example.test/receive' },
            errors: [],
        });
        expect(saveBugReportConfiguration(configuration, storage)).toEqual({
            contact: 'reports@example.test',
            endpoint: 'https://reports.example.test/receive',
        });
        expect(rawStorage.setItem).toHaveBeenCalledWith(
            BUG_REPORT_CONFIGURATION_KEY,
            JSON.stringify({ contact: 'reports@example.test', endpoint: 'https://reports.example.test/receive' }),
        );
        expect(rawStorage.values.get(BUG_REPORT_CONFIGURATION_KEY)).not.toContain('must-not-be-persisted');
    });

    it('rejects malformed contacts, unsafe endpoints, and embedded endpoint credentials', () => {
        expect(validateBugReportConfiguration({ contact: 'not-an-email', endpoint: '' }).errors).toContain(
            'Enter a valid contact email address.',
        );
        expect(validateBugReportConfiguration({ contact: '', endpoint: 'javascript:alert(1)' }).errors).toContain(
            'Use an HTTP(S) endpoint without embedded credentials.',
        );
        expect(
            validateBugReportConfiguration({
                contact: '',
                endpoint: 'https://user:password@reports.example.test',
            }).errors,
        ).toContain('Use an HTTP(S) endpoint without embedded credentials.');
        expect(() =>
            saveBugReportConfiguration(
                { contact: 'invalid', endpoint: '' },
                createStorageAdapter(createMemoryStorage()),
            ),
        ).toThrow('Invalid bug report configuration');
    });

    it('uses the injected translator for settings validation messages', () => {
        const translate = (key) => `localized:${key}`;
        expect(
            validateBugReportConfiguration({ contact: 'invalid', endpoint: 'javascript:alert(1)' }, translate).errors,
        ).toEqual([
            'localized:settings.bug.validation.invalidContact',
            'localized:settings.bug.validation.invalidEndpoint',
        ]);
        expect(() =>
            saveBugReportConfiguration(
                { contact: '', endpoint: 'javascript:alert(1)' },
                createStorageAdapter(createMemoryStorage()),
                translate,
            ),
        ).toThrow('localized:settings.bug.validation.invalidEndpoint');
    });

    it('rejects non-string values and endpoints that cannot be parsed or exceed the limit', () => {
        expect(validateBugReportConfiguration({ contact: 42, endpoint: 42 }).errors).toEqual([
            'Enter a valid contact email address.',
            'Use an HTTP(S) endpoint without embedded credentials.',
        ]);
        expect(validateBugReportConfiguration({ endpoint: 'https://[' }).errors).toContain(
            'Use an HTTP(S) endpoint without embedded credentials.',
        );
        expect(
            validateBugReportConfiguration({ endpoint: `https://reports.example.test/${'a'.repeat(2048)}` }).errors,
        ).toContain('Use an HTTP(S) endpoint without embedded credentials.');
        expect(validateBugReportConfiguration({}).value).toEqual({ contact: '', endpoint: '' });
    });

    it('warns and falls back to build defaults for corrupt saved settings', () => {
        const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const storage = createStorageAdapter(
            createMemoryStorage([
                [BUG_REPORT_CONFIGURATION_KEY, JSON.stringify({ contact: 'broken', endpoint: '/reports' })],
            ]),
        );

        expect(loadBugReportConfiguration({ storage, defaults })).toEqual(defaults);
        expect(warning).toHaveBeenCalledWith('Invalid saved bug report configuration; using build-time defaults.');
    });

    it('falls back to build defaults for a non-object saved value', () => {
        const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const storage = createStorageAdapter(
            createMemoryStorage([[BUG_REPORT_CONFIGURATION_KEY, JSON.stringify(['unexpected'])]]),
        );

        expect(loadBugReportConfiguration({ storage, defaults })).toEqual(defaults);
        expect(warning).toHaveBeenCalledWith('Invalid saved bug report configuration; using build-time defaults.');
    });

    it('reports persistence failures instead of claiming the settings were saved', () => {
        const storage = {
            writeJSON: vi.fn(() => false),
        };

        expect(() => saveBugReportConfiguration({ contact: '', endpoint: '' }, storage)).toThrow(
            'Could not save bug report configuration.',
        );
    });
});
