import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { buildBugReport, detectPlatform, sanitizeGameState } from '../../utils/bugReport/bugReportCollector';
import {
    bugReportConfiguration,
    bugReportService,
    createBugReportService,
} from '../../utils/bugReport/bugReportService';
import { loadBugReportConfiguration } from '../../utils/bugReport/bugReportConfigurationStorage';
import { captureScreenshot, isScreenCaptureSupported } from '../../utils/bugReport/screenCapture';
import { validateAttachments, validateDescription } from '../../utils/bugReport/bugReportValidation';
import { getRecentDiagnostics } from '../../utils/diagnostics/diagnosticLog';
import { useTranslation } from '../../i18n/useTranslation.js';

const AttachmentFields = ({
    attachments,
    attachmentError,
    onFiles,
    onRemove,
    onCapture,
    isCapturing,
    screenCaptureSupported,
}) => {
    const { t } = useTranslation();
    return (
        <fieldset className="space-y-3 rounded-lg border border-stone-700 p-3">
            <legend className="px-1 font-semibold">{t('bug.attachments')}</legend>
            <label className="block text-sm" htmlFor="bug-report-screenshots">
                {t('bug.screenshots')}
            </label>
            <input
                id="bug-report-screenshots"
                aria-label={t('bug.screenshotsLabel')}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                multiple
                onChange={onFiles}
                className="block w-full text-sm text-stone-300"
            />
            <button
                type="button"
                onClick={onCapture}
                disabled={!screenCaptureSupported || isCapturing}
                className="rounded border border-stone-500 px-3 py-1 text-sm hover:bg-stone-700 disabled:opacity-50"
            >
                {isCapturing ? t('bug.capturing') : t('bug.capture')}
            </button>
            {!screenCaptureSupported && <p className="text-xs text-stone-400">{t('bug.captureUnavailable')}</p>}
            <label className="block text-sm" htmlFor="bug-report-files">
                {t('bug.additionalFiles')}
            </label>
            <input
                id="bug-report-files"
                aria-label={t('bug.additionalFilesLabel')}
                type="file"
                accept="application/pdf,application/json,text/csv,text/plain"
                multiple
                onChange={onFiles}
                className="block w-full text-sm text-stone-300"
            />
            {attachments.length > 0 && (
                <ul aria-label={t('bug.selectedAttachments')} className="space-y-1 text-sm text-stone-300">
                    {attachments.map((file, index) => (
                        <li key={`${file.name}-${index}`} className="flex items-center justify-between gap-2">
                            <span>
                                {file.name} ({(file.size / (1024 * 1024)).toFixed(2)} MB)
                            </span>
                            <button type="button" className="text-amber-300 underline" onClick={() => onRemove(index)}>
                                {t('bug.removeAttachment', { name: file.name })}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            {attachmentError && (
                <p role="alert" className="text-sm text-amber-300">
                    {attachmentError}
                </p>
            )}
            <p className="text-xs text-stone-400">{t('bug.attachmentLimits')}</p>
        </fieldset>
    );
};

const GameStatePreview = ({ gameState }) => {
    const { t } = useTranslation();
    return gameState ? (
        <details>
            <summary>{t('bug.inspectGameData')}</summary>
            <pre className="max-h-40 overflow-auto whitespace-pre-wrap text-xs">
                {JSON.stringify(gameState, null, 2)}
            </pre>
        </details>
    ) : null;
};

const ErrorLogPreview = ({ logs }) => {
    const { t } = useTranslation();
    return logs.length > 0 ? (
        <details>
            <summary>{t('bug.inspectErrors')}</summary>
            <pre className="max-h-40 overflow-auto whitespace-pre-wrap text-xs">{JSON.stringify(logs, null, 2)}</pre>
        </details>
    ) : null;
};

const getProfileLabel = (profileId, t) =>
    [1, 2, 3].includes(profileId) ? t('bug.profileSlot', { slot: profileId }) : t('bug.profileUnknown');

const getSubmissionMessage = (submission, t) => {
    if (submission.message) return submission.message;
    if (submission.delivery === 'server') return t('bug.reportReceived');
    if (submission.delivery === 'error') return t('bug.reportFailed');
    return t('bug.reportDownloaded');
};

const ReportPreview = ({ description, configuration, context, includeGameState, gameState, includeLogs, logs }) => {
    const { t } = useTranslation();
    const theme = context.theme ? t(`cosmetics.theme.${context.theme}`) : t('bug.unknown');
    return (
        <section
            aria-label={t('bug.previewLabel')}
            className="space-y-1 rounded-lg border border-sky-800 bg-sky-950/40 p-3 text-sm"
        >
            <h3 className="font-bold text-sky-200">{t('bug.previewTitle')}</h3>
            <p>
                <strong>{t('bug.description')}</strong> {description.trim() || t('bug.notEntered')}
            </p>
            <p>
                <strong>{t('bug.recipient')}</strong> {configuration.contact || t('bug.notConfiguredLocal')}
            </p>
            <p>
                <strong>{t('bug.app')}</strong> {configuration.appVersion || t('bug.unknown')} · {theme} ·{' '}
                {context.platform || detectPlatform()}
            </p>
            <p>
                <strong>{t('bug.profile')}</strong> {getProfileLabel(context.currentProfile, t)}
            </p>
            <p>
                <strong>{t('bug.saveData')}</strong> {includeGameState ? t('bug.saveIncluded') : t('bug.notIncluded')}
            </p>
            <GameStatePreview gameState={gameState} />
            <p>
                <strong>{t('bug.errorLogs')}</strong>{' '}
                {includeLogs ? t('bug.recentEntries', { count: logs.length }) : t('bug.notIncluded')}
            </p>
            {includeLogs && <ErrorLogPreview logs={logs} />}
            <p>
                <strong>{t('bug.files')}</strong>{' '}
                {context.attachments.length ? context.attachments.map(({ name }) => name).join(', ') : t('bug.none')}
            </p>
        </section>
    );
};

const SubmissionFeedback = ({ submission, contact }) => {
    const { t } = useTranslation();
    if (!submission) return null;
    const isError = submission.delivery === 'error';
    const message = getSubmissionMessage(submission, t);
    const warningReason = submission.warning?.split(': ').slice(1).join(': ');
    return (
        <div
            role={isError ? 'alert' : 'status'}
            className={`rounded-lg p-3 text-sm ${
                isError
                    ? 'border border-red-700 bg-red-950 text-red-200'
                    : 'border border-green-700 bg-green-950 text-green-200'
            }`}
        >
            <p>{message}</p>
            {submission.delivery === 'download' && (
                <p className="mt-1">{contact ? t('bug.sendToContact', { contact }) : t('bug.shareWithMaintainer')}</p>
            )}
            {warningReason && <p className="mt-1">{t('bug.serverWarning', { reason: warningReason })}</p>}
            {submission.delivery === 'server' && (
                <p className="mt-1">{t('bug.reference', { id: submission.id, receivedAt: submission.receivedAt })}</p>
            )}
        </div>
    );
};

const ConfigurationSummary = ({ configuration }) => {
    const { t } = useTranslation();
    return (
        <div className="mb-4 rounded-lg border border-stone-700 bg-stone-800 p-3 text-sm">
            <p>
                <strong>{t('bug.contact')}</strong> {configuration.contact || t('bug.localContactHelp')}
            </p>
            <p>
                <strong>{t('bug.delivery')}</strong>{' '}
                {configuration.endpoint ? t('bug.serverDelivery') : t('bug.localBundle')}
            </p>
        </div>
    );
};

const DescriptionField = ({ description, onChange, error }) => {
    const { t } = useTranslation();
    return (
        <>
            <label className="block font-semibold" htmlFor="bug-report-description">
                {t('bug.describeProblem')}
            </label>
            <textarea
                id="bug-report-description"
                value={description}
                onChange={onChange}
                maxLength={2000}
                rows={4}
                className="w-full rounded-lg border border-stone-600 bg-stone-950 p-3 text-white"
                placeholder={t('bug.descriptionPlaceholder')}
                required
            />
            {error && description.length > 0 && <p className="text-sm text-amber-300">{error}</p>}
        </>
    );
};

const DiagnosticsFields = ({ includeGameState, setIncludeGameState, includeLogs, setIncludeLogs }) => {
    const { t } = useTranslation();
    return (
        <fieldset className="space-y-2 rounded-lg border border-stone-700 p-3">
            <legend className="px-1 font-semibold">{t('bug.optionalDiagnostics')}</legend>
            <label className="flex items-start gap-2 text-sm">
                <input
                    type="checkbox"
                    checked={includeGameState}
                    onChange={(event) => setIncludeGameState(event.target.checked)}
                />
                <span>{t('bug.includeGameState')}</span>
            </label>
            <label className="flex items-start gap-2 text-sm">
                <input
                    type="checkbox"
                    checked={includeLogs}
                    onChange={(event) => setIncludeLogs(event.target.checked)}
                />
                <span>{t('bug.includeLogs')}</span>
            </label>
        </fieldset>
    );
};

const ReportActions = ({ isSubmitting, canSubmit, hasEndpoint, onClose }) => {
    const { t } = useTranslation();
    return (
        <div className="flex justify-end gap-3">
            <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-stone-500 bg-stone-700 px-4 py-2 font-semibold hover:bg-stone-600"
            >
                {t('bug.cancel')}
            </button>
            <button
                type="submit"
                disabled={!canSubmit || isSubmitting}
                className="rounded-lg border border-sky-400 bg-sky-700 px-4 py-2 font-bold hover:bg-sky-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
                {isSubmitting ? t('bug.preparing') : hasEndpoint ? t('bug.send') : t('bug.createBundle')}
            </button>
        </div>
    );
};

const ReportForm = ({
    onSubmit,
    description,
    setDescription,
    descriptionError,
    attachments,
    attachmentError,
    onFiles,
    onRemove,
    onCapture,
    isCapturing,
    screenCaptureSupported,
    includeGameState,
    setIncludeGameState,
    includeLogs,
    setIncludeLogs,
    preview,
    configuration,
    context,
    submission,
    isSubmitting,
    onClose,
}) => (
    <form onSubmit={onSubmit} className="space-y-4">
        <DescriptionField
            description={description}
            onChange={(event) => setDescription(event.target.value)}
            error={descriptionError}
        />
        <AttachmentFields
            attachments={attachments}
            attachmentError={attachmentError}
            onFiles={onFiles}
            onRemove={onRemove}
            onCapture={onCapture}
            isCapturing={isCapturing}
            screenCaptureSupported={screenCaptureSupported}
        />
        <DiagnosticsFields
            includeGameState={includeGameState}
            setIncludeGameState={setIncludeGameState}
            includeLogs={includeLogs}
            setIncludeLogs={setIncludeLogs}
        />
        <ReportPreview
            description={description}
            configuration={configuration}
            context={{ ...context, attachments }}
            includeGameState={includeGameState}
            gameState={preview.gameState}
            includeLogs={includeLogs}
            logs={preview.logs}
        />
        <SubmissionFeedback submission={submission} contact={configuration.contact} />
        <ReportActions
            isSubmitting={isSubmitting}
            canSubmit={Boolean(description.trim()) && !descriptionError}
            hasEndpoint={Boolean(configuration.endpoint)}
            onClose={onClose}
        />
    </form>
);

const resolveModalProps = (props) => {
    const configuration = props.configuration ?? loadBugReportConfiguration();
    return {
        isOpen: props.isOpen,
        onClose: props.onClose,
        context: props.context || {},
        configuration,
        reportService:
            props.reportService ??
            (configuration.endpoint === bugReportConfiguration.endpoint
                ? bugReportService
                : createBugReportService({ endpoint: configuration.endpoint })),
        diagnosticsProvider: props.diagnosticsProvider || getRecentDiagnostics,
        captureScreen: props.captureScreen || captureScreenshot,
        screenCaptureSupported: props.screenCaptureSupported ?? isScreenCaptureSupported(),
    };
};

const getPreviewData = ({ includeLogs, diagnosticsProvider, includeGameState, context }) => ({
    logs: includeLogs ? diagnosticsProvider(50) : [],
    gameState: includeGameState ? sanitizeGameState(context.gameState) : null,
});

const BugReportModal = (props) => {
    const { t } = useTranslation();
    const {
        isOpen,
        onClose,
        context,
        configuration,
        reportService,
        diagnosticsProvider,
        captureScreen,
        screenCaptureSupported,
    } = resolveModalProps(props);
    const [description, setDescription] = useState('');
    const [attachments, setAttachments] = useState([]);
    const [attachmentError, setAttachmentError] = useState('');
    const [includeGameState, setIncludeGameState] = useState(false);
    const [includeLogs, setIncludeLogs] = useState(false);
    const [isCapturing, setIsCapturing] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submission, setSubmission] = useState(null);
    const descriptionValidation = validateDescription(description, t);
    const preview = getPreviewData({ includeLogs, diagnosticsProvider, includeGameState, context });

    useEffect(() => {
        if (isOpen) return undefined;
        setDescription('');
        setAttachments([]);
        setAttachmentError('');
        setIncludeGameState(false);
        setIncludeLogs(false);
        setIsCapturing(false);
        setIsSubmitting(false);
        setSubmission(null);
        return undefined;
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen) return undefined;
        const handleKeyDown = (event) => {
            if (event.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, onClose]);

    const handleFiles = (event) => {
        const result = validateAttachments([...attachments, ...Array.from(event.currentTarget.files || [])], t);
        setAttachments(result.files);
        setAttachmentError(result.errors.join(' '));
        event.currentTarget.value = '';
    };

    const handleCapture = async () => {
        setIsCapturing(true);
        setAttachmentError('');
        try {
            const screenshot = await captureScreen();
            const result = validateAttachments([...attachments, screenshot], t);
            setAttachments(result.files);
            setAttachmentError(result.errors.join(' '));
        } catch {
            setAttachmentError(t('bug.captureFailed'));
        } finally {
            setIsCapturing(false);
        }
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (descriptionValidation.error) {
            setSubmission({ delivery: 'error', message: descriptionValidation.error });
            return;
        }

        setIsSubmitting(true);
        setSubmission(null);
        try {
            const report = buildBugReport({
                description: descriptionValidation.value,
                recipient: configuration.contact,
                theme: context.theme,
                platform: context.platform || detectPlatform(),
                appVersion: configuration.appVersion,
                currentProfile: context.currentProfile,
                gameState: context.gameState,
                logs: includeLogs ? diagnosticsProvider(50) : [],
                includeGameState,
                includeLogs,
                attachments,
            });
            setSubmission(await reportService.submit(report));
        } catch (error) {
            setSubmission({
                delivery: 'error',
                message: error instanceof Error ? error.message : t('bug.genericError'),
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            <button
                type="button"
                aria-label={t('bug.closeBackdrop')}
                className="absolute inset-0 bg-black/70 backdrop-blur-sm"
                onClick={onClose}
            />
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="bug-report-title"
                className="relative z-10 mx-4 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border-4 border-stone-600 bg-stone-900 p-6 text-stone-100 shadow-2xl"
            >
                <button
                    type="button"
                    aria-label={t('bug.close')}
                    className="absolute right-4 top-4 rounded p-1 text-stone-300 hover:bg-stone-700 hover:text-white"
                    onClick={onClose}
                >
                    <X size={24} />
                </button>
                <h2
                    id="bug-report-title"
                    className="mb-2 pr-10 text-2xl font-bold uppercase tracking-wider text-slate-300"
                >
                    {t('bug.discovered')}
                </h2>
                <p className="mb-5 text-stone-300">{t('bug.explain')}</p>

                <ConfigurationSummary configuration={configuration} />
                <ReportForm
                    onSubmit={handleSubmit}
                    description={description}
                    setDescription={setDescription}
                    descriptionError={descriptionValidation.error}
                    attachments={attachments}
                    attachmentError={attachmentError}
                    onFiles={handleFiles}
                    onRemove={(index) => setAttachments(attachments.filter((_, itemIndex) => itemIndex !== index))}
                    onCapture={handleCapture}
                    isCapturing={isCapturing}
                    screenCaptureSupported={screenCaptureSupported}
                    includeGameState={includeGameState}
                    setIncludeGameState={setIncludeGameState}
                    includeLogs={includeLogs}
                    setIncludeLogs={setIncludeLogs}
                    preview={preview}
                    configuration={configuration}
                    context={context}
                    submission={submission}
                    isSubmitting={isSubmitting}
                    onClose={onClose}
                />
            </section>
        </div>
    );
};

export default BugReportModal;
