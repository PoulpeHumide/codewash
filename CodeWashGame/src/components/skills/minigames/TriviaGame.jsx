import { useCallback, useEffect, useRef, useState } from 'react';
import { Brain, X } from 'lucide-react';
import { fetchTriviaQuestions } from '../../../services/trivia/triviaApi';
import {
    answerTriviaQuestion,
    advanceTriviaGame,
    createTriviaGame,
    getCurrentTriviaQuestion,
    restartTriviaGame,
} from '../../../services/trivia/triviaGame';
import { playClick } from '../../../utils/soundManager';
import { useTranslation } from '../../../i18n/useTranslation.js';

const QUESTION_COUNT = 10;
const GENERIC_LOAD_ERROR = 'generic';

const AnswerButton = ({ answer, index, selectedAnswer, correctAnswer, onSelect }) => {
    const { t } = useTranslation();
    const isSelected = selectedAnswer === answer;
    const hasAnswered = selectedAnswer !== null;
    const isCorrect = answer === correctAnswer;
    const answerStyle = !hasAnswered
        ? 'border-stone-600 bg-stone-800 hover:border-yellow-400 hover:bg-stone-700'
        : isCorrect
          ? 'border-green-500 bg-green-900/40'
          : isSelected
            ? 'border-red-500 bg-red-900/40'
            : 'border-stone-700 bg-stone-800/60';

    return (
        <button
            type="button"
            aria-label={t('trivia.answerLabel', { answer, index: index + 1 })}
            aria-pressed={isSelected}
            disabled={hasAnswered}
            onClick={() => onSelect(answer)}
            className={`flex min-h-16 w-full items-center gap-3 rounded-lg border-2 px-4 py-3 text-left text-lg font-bold text-white transition-colors duration-150 ${answerStyle}`}
        >
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded bg-black/30 text-sm text-yellow-300">
                {index + 1}
            </span>
            <span>{answer}</span>
        </button>
    );
};

const TriviaQuestion = ({ game, question, onAnswer, onAdvance }) => {
    const { t } = useTranslation();
    const answered = game.selectedAnswer !== null;
    const isLastQuestion = game.questionIndex === game.questions.length - 1;
    const isCorrect = answered && game.selectedAnswer === question.correctAnswer;

    return (
        <>
            <div className="mb-5 flex items-center justify-between text-sm font-bold uppercase tracking-wider text-stone-300">
                <span>{question.category}</span>
                <span>{t(`trivia.difficulty.${question.difficulty}`)}</span>
            </div>
            <p className="mb-2 text-sm font-bold text-yellow-300">
                {t('trivia.questionCount', { current: game.questionIndex + 1, total: game.questions.length })}
            </p>
            <h3 className="mb-6 text-2xl font-bold leading-tight text-white">{question.question}</h3>
            <div className="grid gap-3 sm:grid-cols-2">
                {question.answers.map((answer, index) => (
                    <AnswerButton
                        key={`${answer}-${index}`}
                        answer={answer}
                        index={index}
                        selectedAnswer={game.selectedAnswer}
                        correctAnswer={question.correctAnswer}
                        onSelect={onAnswer}
                    />
                ))}
            </div>
            <div aria-live="polite" className="mt-5 min-h-7 text-center font-bold">
                {answered ? (
                    <p className={isCorrect ? 'text-green-300' : 'text-red-300'}>
                        {isCorrect ? t('trivia.correct') : t('trivia.incorrect')}
                        {!isCorrect && <span> {t('trivia.answerIs', { answer: question.correctAnswer })}</span>}
                    </p>
                ) : (
                    <p className="text-stone-400">{t('trivia.chooseAnswer')}</p>
                )}
            </div>
            <div className="mt-5 flex items-center justify-between">
                <p className="font-bold text-yellow-300">{t('trivia.score', { score: game.score })}</p>
                <button
                    type="button"
                    disabled={!answered}
                    onClick={onAdvance}
                    className="rounded-lg border-2 border-yellow-400 bg-yellow-500 px-5 py-3 font-bold text-stone-950 transition-colors duration-150 hover:bg-yellow-300 disabled:cursor-not-allowed disabled:opacity-40"
                >
                    {isLastQuestion ? t('trivia.finish') : t('trivia.nextQuestion')}
                </button>
            </div>
        </>
    );
};

const TriviaComplete = ({ game, onReplay }) => {
    const { t } = useTranslation();
    return (
        <div className="flex flex-col items-center py-10 text-center">
            <h3 className="mb-4 text-3xl font-bold text-yellow-300">{t('trivia.complete')}</h3>
            <p className="mb-2 text-xl font-bold text-white">
                {t('trivia.scored', { score: game.score, total: game.questions.length })}
            </p>
            <p className="mb-7 text-stone-300">{t('trivia.bestStreak', { streak: game.bestStreak })}</p>
            <button
                type="button"
                onClick={onReplay}
                className="rounded-lg border-2 border-yellow-400 bg-yellow-500 px-6 py-3 font-bold text-stone-950 transition-colors duration-150 hover:bg-yellow-300"
            >
                {t('trivia.playAgain')}
            </button>
        </div>
    );
};

const TriviaPanelContent = ({
    isLoading,
    loadError,
    sourceMessage,
    sourceMessageParams,
    game,
    question,
    onRetry,
    onReplay,
    onAnswer,
    onAdvance,
}) => {
    const { t } = useTranslation();
    if (isLoading) {
        return (
            <p role="status" className="py-12 text-center text-lg text-yellow-200">
                {t('trivia.loading')}
            </p>
        );
    }
    if (loadError) {
        return (
            <div className="py-8 text-center">
                <p role="alert" className="mb-5 text-red-300">
                    {t('trivia.startError')} {loadError === GENERIC_LOAD_ERROR ? t('trivia.loadError') : loadError}
                </p>
                <button
                    type="button"
                    onClick={onRetry}
                    className="rounded-lg border-2 border-yellow-400 bg-yellow-500 px-5 py-3 font-bold text-stone-950 hover:bg-yellow-300"
                >
                    {t('trivia.retry')}
                </button>
            </div>
        );
    }
    return (
        <>
            {sourceMessage && (
                <p
                    role="status"
                    className="mb-5 rounded-lg border border-amber-500/60 bg-amber-950/40 p-3 text-amber-100"
                >
                    {t(sourceMessage, sourceMessageParams)}
                </p>
            )}
            {game?.status === 'playing' && question && (
                <TriviaQuestion game={game} question={question} onAnswer={onAnswer} onAdvance={onAdvance} />
            )}
            {game?.status === 'completed' && <TriviaComplete game={game} onReplay={onReplay} />}
        </>
    );
};

const handleTriviaKey = (event, game, onClose, onAnswer, onAdvance) => {
    if (event.key === 'Escape') {
        onClose();
        return;
    }
    if (game?.status !== 'playing') return;

    if (event.key === 'Enter') {
        event.preventDefault();
        onAdvance();
        return;
    }

    if (/^[1-4]$/.test(event.key)) {
        const answer = getCurrentTriviaQuestion(game)?.answers[Number(event.key) - 1];
        event.preventDefault();
        onAnswer(answer);
    }
};

export default function TriviaGame({ fetchImpl, random = Math.random, difficulty = 'easy', onClose, onGameComplete }) {
    const [attempt, setAttempt] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [game, setGame] = useState(null);
    const [sourceMessage, setSourceMessage] = useState(null);
    const [sourceMessageParams, setSourceMessageParams] = useState({});
    const { t } = useTranslation();
    const hasReportedCompletion = useRef(false);

    useEffect(() => {
        let isCurrentAttempt = true;
        hasReportedCompletion.current = false;
        fetchTriviaQuestions({ amount: QUESTION_COUNT, difficulty, fetchImpl, random })
            .then((result) => {
                if (!isCurrentAttempt) return;
                setGame(createTriviaGame(result.questions));
                setSourceMessage(result.messageKey);
                setSourceMessageParams(result.messageParams);
                setIsLoading(false);
            })
            .catch((error) => {
                if (!isCurrentAttempt) return;
                setLoadError(error instanceof Error ? error.message : GENERIC_LOAD_ERROR);
                setIsLoading(false);
            });

        return () => {
            isCurrentAttempt = false;
        };
    }, [attempt, difficulty, fetchImpl, random]);

    const handleAnswer = useCallback(
        (answer) => {
            const nextGame = answerTriviaQuestion(game, answer);
            if (nextGame === game) return;
            setGame(nextGame);
            playClick();
        },
        [game],
    );

    const handleAdvance = useCallback(() => {
        const nextGame = advanceTriviaGame(game);
        if (nextGame === game) return;
        setGame(nextGame);
        if (nextGame.status === 'completed' && !hasReportedCompletion.current) {
            hasReportedCompletion.current = true;
            onGameComplete?.({
                score: nextGame.score,
                totalQuestions: nextGame.questions.length,
                bestStreak: nextGame.bestStreak,
                difficulty,
            });
        }
        playClick();
    }, [game, difficulty, onGameComplete]);

    useEffect(() => {
        const onKeyDown = (event) => handleTriviaKey(event, game, onClose, handleAnswer, handleAdvance);

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [game, handleAnswer, handleAdvance, onClose]);

    const handleRetry = () => {
        setIsLoading(true);
        setLoadError('');
        setSourceMessage(null);
        setSourceMessageParams({});
        setGame(null);
        setAttempt((currentAttempt) => currentAttempt + 1);
    };
    const handleReplay = () => {
        hasReportedCompletion.current = false;
        setGame(restartTriviaGame(game));
        playClick();
    };
    const question = getCurrentTriviaQuestion(game);

    return (
        <div
            className="fixed inset-0 z-[70] flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="trivia-title"
        >
            <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={onClose} />
            <section className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border-4 border-yellow-500 bg-stone-900 p-6 text-white shadow-2xl sm:p-8">
                <button
                    type="button"
                    onClick={onClose}
                    aria-label={t('trivia.close')}
                    className="absolute right-4 top-4 rounded p-2 text-stone-300 transition-colors hover:bg-white/10 hover:text-white"
                >
                    <X size={24} />
                </button>
                <h2 id="trivia-title" className="mb-6 flex items-center gap-3 pr-12 text-3xl font-bold text-yellow-300">
                    <Brain aria-hidden="true" />
                    {t('trivia.title')}
                </h2>
                <TriviaPanelContent
                    isLoading={isLoading}
                    loadError={loadError}
                    sourceMessage={sourceMessage}
                    sourceMessageParams={sourceMessageParams}
                    game={game}
                    question={question}
                    onRetry={handleRetry}
                    onReplay={handleReplay}
                    onAnswer={handleAnswer}
                    onAdvance={handleAdvance}
                />
            </section>
        </div>
    );
}
