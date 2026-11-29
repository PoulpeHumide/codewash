import { describe, expect, it } from 'vitest';
import { translate } from './translate.js';

describe('translate', () => {
    it('uses the requested locale and interpolates string and numeric parameters', () => {
        expect(translate('trivia.questionCount', { current: 3, total: 10 }, 'es')).toBe('Pregunta 3 de 10');
        expect(translate('startup.remaining', { count: 0 }, 'en')).toBe('0% time remaining');
    });

    it('falls back to the default locale when a language or key is unavailable', () => {
        expect(translate('settings.title', {}, 'fr')).toBe('Settings');
        expect(translate('app.title', {}, 'es')).toBe('Level Up RPG');
        expect(translate('unregistered.key', {}, 'es')).toBe('unregistered.key');
    });

    it('preserves placeholders without values and stringifies false values', () => {
        expect(translate('bug.removeAttachment', { name: false }, 'en')).toBe('Remove false');
        expect(translate('bug.profileSlot', {}, 'es')).toBe('Espacio de perfil {{slot}} (sin nombre)');
        expect(translate('app.title', null, 'es')).toBe('Level Up RPG');
    });
});
