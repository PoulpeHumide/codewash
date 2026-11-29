import { browserStorage, createStorageAdapter } from '../storage/storageAdapter';
import { bugReportConfiguration } from './bugReportService';

export const BUG_REPORT_CONFIGURATION_KEY = 'bugReportConfiguration_v1';

const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const getAdapter = (storage) => (typeof storage.readJSON === 'function' ? storage : createStorageAdapter(storage));
const getValidationMessage = (translate, key, fallback) =>
    typeof translate === 'function' ? translate(key) : fallback;

const validateContact = (source, errors, translate) => {
    if (source.contact === undefined) return '';
    if (typeof source.contact !== 'string') {
        errors.push(
            getValidationMessage(
                translate,
                'settings.bug.validation.invalidContact',
                'Enter a valid contact email address.',
            ),
        );
        return '';
    }
    const contact = source.contact.trim();
    if (contact && (contact.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact))) {
        errors.push(
            getValidationMessage(
                translate,
                'settings.bug.validation.invalidContact',
                'Enter a valid contact email address.',
            ),
        );
    }
    return contact;
};

const validateEndpoint = (source, errors, translate) => {
    if (source.endpoint === undefined) return '';
    if (typeof source.endpoint !== 'string') {
        errors.push(
            getValidationMessage(
                translate,
                'settings.bug.validation.invalidEndpoint',
                'Use an HTTP(S) endpoint without embedded credentials.',
            ),
        );
        return '';
    }
    const endpoint = source.endpoint.trim();
    if (!endpoint) return endpoint;
    try {
        const parsedEndpoint = new URL(endpoint, 'https://codewash.invalid');
        if (
            !['http:', 'https:'].includes(parsedEndpoint.protocol) ||
            parsedEndpoint.username ||
            parsedEndpoint.password ||
            endpoint.length > 2048
        ) {
            errors.push(
                getValidationMessage(
                    translate,
                    'settings.bug.validation.invalidEndpoint',
                    'Use an HTTP(S) endpoint without embedded credentials.',
                ),
            );
        }
    } catch {
        errors.push(
            getValidationMessage(
                translate,
                'settings.bug.validation.invalidEndpoint',
                'Use an HTTP(S) endpoint without embedded credentials.',
            ),
        );
    }
    return endpoint;
};

export const validateBugReportConfiguration = (configuration, translate) => {
    const source = isRecord(configuration) ? configuration : {};
    const errors = [];
    const contact = validateContact(source, errors, translate);
    const endpoint = validateEndpoint(source, errors, translate);
    return { value: { contact, endpoint }, errors };
};

export const loadBugReportConfiguration = ({ storage = browserStorage, defaults = bugReportConfiguration } = {}) => {
    const savedConfiguration = getAdapter(storage).readJSON(
        BUG_REPORT_CONFIGURATION_KEY,
        null,
        'Failed to parse saved bug report configuration:',
    );
    if (savedConfiguration === null) return { ...defaults };

    const result = validateBugReportConfiguration(savedConfiguration);
    if (!isRecord(savedConfiguration) || result.errors.length > 0) {
        console.warn('Invalid saved bug report configuration; using build-time defaults.');
        return { ...defaults };
    }

    return { ...defaults, ...result.value };
};

export const saveBugReportConfiguration = (configuration, storage = browserStorage, translate) => {
    const result = validateBugReportConfiguration(configuration, translate);
    if (result.errors.length > 0) {
        throw new TypeError(`Invalid bug report configuration: ${result.errors.join(' ')}`);
    }
    if (!getAdapter(storage).writeJSON(BUG_REPORT_CONFIGURATION_KEY, result.value)) {
        throw new Error('Could not save bug report configuration.');
    }
    return result.value;
};
