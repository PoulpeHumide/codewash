export const createTriviaGame = (questions) => {
    if (!Array.isArray(questions) || questions.length === 0) {
        throw new TypeError('A trivia game requires at least one question.');
    }

    return {
        questions,
        questionIndex: 0,
        score: 0,
        streak: 0,
        bestStreak: 0,
        selectedAnswer: null,
        status: 'playing',
    };
};

export const getCurrentTriviaQuestion = (game) => game?.questions?.[game.questionIndex] ?? null;

export const answerTriviaQuestion = (game, answer) => {
    if (!game || game.status !== 'playing' || game.selectedAnswer !== null) return game;
    const question = getCurrentTriviaQuestion(game);
    if (!question || !question.answers.includes(answer)) return game;

    const isCorrect = answer === question.correctAnswer;
    const streak = isCorrect ? game.streak + 1 : 0;
    return {
        ...game,
        score: isCorrect ? game.score + 1 : game.score,
        streak,
        bestStreak: Math.max(game.bestStreak, streak),
        selectedAnswer: answer,
    };
};

export const advanceTriviaGame = (game) => {
    if (!game || game.status !== 'playing' || game.selectedAnswer === null) return game;
    if (game.questionIndex >= game.questions.length - 1) return { ...game, status: 'completed' };

    return { ...game, questionIndex: game.questionIndex + 1, selectedAnswer: null };
};

export const restartTriviaGame = (game) => {
    if (!game?.questions?.length) return game;
    return createTriviaGame(game.questions);
};
