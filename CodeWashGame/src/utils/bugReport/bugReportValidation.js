import { translate as defaultTranslate } from '../../i18n/translate.js';

export const MAX_ATTACHMENT_SIZE = 5 * 1024 * 1024;
export const MAX_TOTAL_ATTACHMENT_SIZE = 15 * 1024 * 1024;
export const MAX_ATTACHMENTS = 10;
export const MAX_DESCRIPTION_LENGTH = 2000;

const ALLOWED_ATTACHMENT_TYPES = new Set([
    'image/png',
    'image/jpeg',
    'image/webp',
    'application/pdf',
    'application/json',
    'text/plain',
    'text/csv',
]);

export const validateDescription = (description, t = defaultTranslate) => {
    const value = typeof description === 'string' ? description.trim() : '';
    if (!value) return { value, error: t('bug.validation.descriptionRequired') };
    if (value.length > MAX_DESCRIPTION_LENGTH) {
        return { value, error: t('bug.validation.descriptionTooLong', { max: MAX_DESCRIPTION_LENGTH }) };
    }
    return { value, error: '' };
};

export const validateAttachments = (inputFiles, t = defaultTranslate) => {
    const files = [];
    const errors = [];
    let totalSize = 0;
    const candidates = Array.from(inputFiles || []);

    for (const file of candidates) {
        if (files.length >= MAX_ATTACHMENTS) {
            errors.push(`${file.name}: ${t('bug.validation.maxFiles', { max: MAX_ATTACHMENTS })}`);
        } else if (!ALLOWED_ATTACHMENT_TYPES.has(file.type)) {
            errors.push(`${file.name}: ${t('bug.validation.unsupportedType')}`);
        } else if (file.size > MAX_ATTACHMENT_SIZE) {
            errors.push(`${file.name}: ${t('bug.validation.maxFileSize')}`);
        } else if (totalSize + file.size > MAX_TOTAL_ATTACHMENT_SIZE) {
            errors.push(`${file.name}: ${t('bug.validation.maxTotalSize')}`);
        } else {
            files.push(file);
            totalSize += file.size;
        }
    }

    return { files, errors };
};
