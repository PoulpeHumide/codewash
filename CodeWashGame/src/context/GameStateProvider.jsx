import GameStateContext from './GameStateContext';

export const GameStateProvider = ({ value, children }) => (
    <GameStateContext.Provider value={value}>{children}</GameStateContext.Provider>
);
