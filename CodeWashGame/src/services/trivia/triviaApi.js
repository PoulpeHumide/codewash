export const TRIVIA_API_URL = 'https://opentdb.com/api.php';

const OFFLINE_QUESTIONS = [
    {
        category: 'Science',
        difficulty: 'easy',
        question: 'Which planet is known as the Red Planet?',
        correct_answer: 'Mars',
        incorrect_answers: ['Venus', 'Jupiter', 'Mercury'],
    },
    {
        category: 'Geography',
        difficulty: 'easy',
        question: 'Which ocean is the largest?',
        correct_answer: 'Pacific Ocean',
        incorrect_answers: ['Atlantic Ocean', 'Indian Ocean', 'Arctic Ocean'],
    },
    {
        category: 'Nature',
        difficulty: 'easy',
        question: 'What gas do plants absorb from the atmosphere?',
        correct_answer: 'Carbon dioxide',
        incorrect_answers: ['Oxygen', 'Nitrogen', 'Hydrogen'],
    },
    {
        category: 'Mathematics',
        difficulty: 'easy',
        question: 'What is 9 multiplied by 7?',
        correct_answer: '63',
        incorrect_answers: ['56', '62', '72'],
    },
    {
        category: 'Nature',
        difficulty: 'easy',
        question: 'How many sides does a hexagon have?',
        correct_answer: 'Six',
        incorrect_answers: ['Five', 'Seven', 'Eight'],
    },
];

const NAMED_ENTITIES = {
    Aacute: 'Á',
    AElig: 'Æ',
    Agrave: 'À',
    Aring: 'Å',
    Auml: 'Ä',
    Ccedil: 'Ç',
    Egrave: 'È',
    Iacute: 'Í',
    Igrave: 'Ì',
    Ntilde: 'Ñ',
    Oacute: 'Ó',
    Ograve: 'Ò',
    Oslash: 'Ø',
    Ouml: 'Ö',
    Uacute: 'Ú',
    Ugrave: 'Ù',
    Uuml: 'Ü',
    Yacute: 'Ý',
    aacute: 'á',
    aelig: 'æ',
    amp: '&',
    apos: "'",
    aring: 'å',
    auml: 'ä',
    ccedil: 'ç',
    cent: '¢',
    copy: '©',
    deg: '°',
    divide: '÷',
    egrave: 'è',
    eacute: 'é',
    Eacute: 'É',
    euro: '€',
    gt: '>',
    hellip: '…',
    ldquo: '“',
    lsquo: '‘',
    lt: '<',
    mdash: '—',
    nbsp: '\u00a0',
    ndash: '–',
    ntilde: 'ñ',
    oacute: 'ó',
    ograve: 'ò',
    oslash: 'ø',
    ouml: 'ö',
    pound: '£',
    plusmn: '±',
    quot: '"',
    rdquo: '”',
    reg: '®',
    rsquo: '’',
    szlig: 'ß',
    times: '×',
    trade: '™',
    uacute: 'ú',
    ugrave: 'ù',
    uuml: 'ü',
    yen: '¥',
    yacute: 'ý',
};

const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

export const decodeHtmlEntities = (value) => {
    if (typeof value !== 'string') return value;

    return value.replace(/&(#(?:x[\da-f]{1,6}|\d{1,7})|[a-z][a-z\d]+);/gi, (entity, reference) => {
        if (reference.startsWith('#')) {
            const isHex = /^#x/i.test(reference);
            const codePoint = Number.parseInt(reference.slice(isHex ? 2 : 1), isHex ? 16 : 10);
            if (codePoint <= 0 || codePoint > 0x10ffff || (codePoint >= 0xd800 && codePoint <= 0xdfff)) {
                return entity;
            }
            return String.fromCodePoint(codePoint);
        }

        return NAMED_ENTITIES[reference] ?? entity;
    });
};

const shuffleAnswers = (answers, random) => {
    const shuffled = [...answers];
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
        const sample = random();
        if (!Number.isFinite(sample) || sample < 0 || sample >= 1) {
            throw new RangeError('Trivia random source must return a number from 0 up to, but not including, 1.');
        }
        const target = Math.floor(sample * (index + 1));
        [shuffled[index], shuffled[target]] = [shuffled[target], shuffled[index]];
    }
    return shuffled;
};

const decodeText = (value) => (typeof value === 'string' ? decodeHtmlEntities(value).trim() : '');

const normalizeQuestion = (question, random) => {
    if (!isRecord(question) || !Array.isArray(question.incorrect_answers) || question.incorrect_answers.length !== 3) {
        return null;
    }

    const category = decodeText(question.category);
    const difficulty = decodeText(question.difficulty);
    const text = decodeText(question.question);
    const correctAnswer = decodeText(question.correct_answer);
    const incorrectAnswers = question.incorrect_answers.map(decodeText);
    if (!category || !difficulty || !text || !correctAnswer || incorrectAnswers.some((answer) => !answer)) return null;

    return {
        category,
        difficulty,
        question: text,
        correctAnswer,
        answers: shuffleAnswers([correctAnswer, ...incorrectAnswers], random),
    };
};

const normalizeQuestions = (questions, random) => {
    if (!Array.isArray(questions) || questions.length === 0) return null;
    const normalized = questions.map((question) => normalizeQuestion(question, random));
    return normalized.every(Boolean) ? normalized : null;
};

export const getOfflineMessageKey = (message) => {
    if (/rate limit/i.test(message)) return 'trivia.offline.rateLimit';
    if (/no matching questions/i.test(message)) return 'trivia.offline.noQuestions';
    if (/could not reach/i.test(message)) return 'trivia.offline.network';
    if (/temporarily unavailable/i.test(message)) return 'trivia.offline.temporary';
    if (/invalid response/i.test(message)) return 'trivia.offline.invalidResponse';
    if (/invalid questions/i.test(message)) return 'trivia.offline.invalidQuestions';
    if (/invalid data/i.test(message)) return 'trivia.offline.invalidData';
    if (/HTTP/i.test(message)) return 'trivia.offline.http';
    if (/unavailable/i.test(message)) return 'trivia.offline.unavailable';
    return 'trivia.offline.generic';
};

const createOfflineResult = (amount, random, message, fallbackQuestions, difficulty) => {
    const offlineQuestions =
        difficulty === 'any' ? fallbackQuestions : fallbackQuestions.map((question) => ({ ...question, difficulty }));
    const questions = normalizeQuestions(offlineQuestions.slice(0, amount), random);
    if (!questions) throw new Error('The offline trivia question set is invalid.');
    const messageKey = getOfflineMessageKey(message);
    const status = message.match(/\bHTTP ([\w-]+)/)?.[1];
    return {
        questions,
        source: 'offline',
        message,
        messageKey,
        messageParams: status ? { status } : {},
    };
};

const responseCodeMessage = (code) => {
    if (code === 1) return 'Open Trivia DB has no matching questions. Playing offline questions instead.';
    if (code === 5) return 'Open Trivia DB rate limit reached. Playing offline questions instead.';
    return `Open Trivia DB is unavailable (response code ${String(code)}). Playing offline questions instead.`;
};

const validateRequest = (amount, random, difficulty) => {
    if (!Number.isInteger(amount) || amount < 1 || amount > 50) {
        throw new RangeError('Trivia question count must be an integer from 1 to 50.');
    }
    if (typeof random !== 'function') throw new TypeError('Trivia random source must be a function.');
    if (!['any', 'easy', 'medium', 'hard'].includes(difficulty)) {
        throw new RangeError('Trivia difficulty must be any, easy, medium, or hard.');
    }
};

const buildTriviaUrl = (amount, difficulty) => {
    const url = new URL(TRIVIA_API_URL);
    url.searchParams.set('amount', String(amount));
    url.searchParams.set('type', 'multiple');
    if (difficulty !== 'any') url.searchParams.set('difficulty', difficulty);
    return url.toString();
};

const getNetworkFailureMessage = (error) =>
    error instanceof Error
        ? 'Could not reach Open Trivia DB. Playing offline questions instead.'
        : 'Open Trivia DB is temporarily unavailable. Playing offline questions instead.';

const readResponsePayload = async (response) => {
    try {
        return await response.json();
    } catch {
        return null;
    }
};

const normalizeApiPayload = (payload, amount, random, fallbackQuestions, difficulty) => {
    if (!isRecord(payload) || !Number.isInteger(payload.response_code)) {
        return createOfflineResult(
            amount,
            random,
            'Open Trivia DB returned an invalid response. Playing offline questions instead.',
            fallbackQuestions,
            difficulty,
        );
    }
    if (payload.response_code !== 0) {
        return createOfflineResult(
            amount,
            random,
            responseCodeMessage(payload.response_code),
            fallbackQuestions,
            difficulty,
        );
    }

    const questions = normalizeQuestions(payload.results, random);
    if (!questions) {
        return createOfflineResult(
            amount,
            random,
            'Open Trivia DB returned invalid questions. Playing offline questions instead.',
            fallbackQuestions,
            difficulty,
        );
    }
    return { questions, source: 'online', message: null };
};

const requestTriviaResponse = async (fetchImpl, amount, random, difficulty, signal, fallbackQuestions) => {
    let response;
    try {
        response = await fetchImpl(buildTriviaUrl(amount, difficulty), { signal });
    } catch (error) {
        return createOfflineResult(amount, random, getNetworkFailureMessage(error), fallbackQuestions, difficulty);
    }

    if (!response?.ok) {
        return createOfflineResult(
            amount,
            random,
            `Open Trivia DB returned HTTP ${response?.status ?? 'unknown'}. Playing offline questions instead.`,
            fallbackQuestions,
            difficulty,
        );
    }

    const payload = await readResponsePayload(response);
    if (payload === null) {
        return createOfflineResult(
            amount,
            random,
            'Open Trivia DB returned invalid data. Playing offline questions instead.',
            fallbackQuestions,
            difficulty,
        );
    }
    return normalizeApiPayload(payload, amount, random, fallbackQuestions, difficulty);
};

export const fetchTriviaQuestions = async ({
    amount = 10,
    difficulty = 'any',
    fetchImpl = globalThis.fetch,
    random = Math.random,
    signal,
    fallbackQuestions = OFFLINE_QUESTIONS,
} = {}) => {
    validateRequest(amount, random, difficulty);
    if (typeof fetchImpl !== 'function') {
        return createOfflineResult(
            amount,
            random,
            'Trivia API is unavailable. Playing offline questions instead.',
            fallbackQuestions,
            difficulty,
        );
    }
    return requestTriviaResponse(fetchImpl, amount, random, difficulty, signal, fallbackQuestions);
};
