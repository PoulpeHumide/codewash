// @vitest-environment jsdom
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GameStateProvider } from './GameStateProvider';
import { useGameState } from './useGameState';

const StateProbe = () => {
    const { profileName = 'no provider' } = useGameState();
    return <span>{profileName}</span>;
};

describe('GameStateContext', () => {
    it('provides injectable game state to consumers', () => {
        render(
            <GameStateProvider value={{ profileName: 'Ada' }}>
                <StateProbe />
            </GameStateProvider>,
        );

        expect(screen.getByText('Ada')).not.toBeNull();
    });

    it('allows components to retain their prop-based fallback outside the provider', () => {
        render(<StateProbe />);

        expect(screen.getByText('no provider')).not.toBeNull();
    });
});
