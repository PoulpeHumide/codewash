import { useContext } from 'react';
import GameStateContext from './GameStateContext';

export const useGameState = () => useContext(GameStateContext) ?? {};
