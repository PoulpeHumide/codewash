// @vitest-environment jsdom
import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import SettingsDrawer from './SettingsDrawer';

afterEach(cleanup);

const createProps = (isOpen) => ({
    isOpen,
    onReset: vi.fn(),
    bgmVol: 0.5,
    setBgmVol: vi.fn(),
    sfxVol: 0.5,
    setSfxVol: vi.fn(),
    currentProfile: 1,
    onSwitchProfile: vi.fn(),
    profileNames: { 1: 'One', 2: 'Two', 3: 'Three' },
    onRenameProfile: vi.fn(),
    getProfileStats: vi.fn(() => ({})),
    parentStatus: {},
    onParentVerified: vi.fn(),
    currentSkills: [],
});

describe('settings drawer bug report configuration', () => {
    it('shows delivery settings only while the drawer is open', () => {
        const { rerender } = render(<SettingsDrawer {...createProps(false)} />);
        expect(screen.queryByText('Bug report delivery')).toBeNull();

        rerender(<SettingsDrawer {...createProps(true)} />);
        expect(screen.getByText('Bug report delivery')).not.toBeNull();
        expect(screen.getByRole('button', { name: 'Configure report delivery' })).not.toBeNull();
    });

    it('preserves independent music and sound effect volume controls', () => {
        const props = createProps(true);
        render(<SettingsDrawer {...props} />);
        const [musicVolume, effectsVolume] = screen.getAllByRole('slider');

        fireEvent.change(musicVolume, { target: { value: '0.75' } });
        fireEvent.change(effectsVolume, { target: { value: '0.25' } });

        expect(props.setBgmVol).toHaveBeenCalledWith(0.75);
        expect(props.setSfxVol).toHaveBeenCalledWith(0.25);
    });
});
