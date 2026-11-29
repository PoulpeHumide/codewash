import React, { useState } from 'react';
import ParentalVerificationModal from '../ui/ParentalVerificationModal';
import {
    loadBugReportConfiguration,
    saveBugReportConfiguration,
} from '../../utils/bugReport/bugReportConfigurationStorage';
import { useTranslation } from '../../i18n/useTranslation.js';

const BugReportSettings = () => {
    const { t } = useTranslation();
    const [configuration, setConfiguration] = useState(loadBugReportConfiguration);
    const [isUnlocked, setIsUnlocked] = useState(false);
    const [isVerificationOpen, setIsVerificationOpen] = useState(false);
    const [feedback, setFeedback] = useState(null);

    const handleChange = (event) => {
        setConfiguration((current) => ({ ...current, [event.target.name]: event.target.value }));
        setFeedback(null);
    };

    const handleSave = (event) => {
        event.preventDefault();
        try {
            saveBugReportConfiguration(configuration, undefined, t);
            setFeedback({ type: 'status', message: t('settings.bug.saved') });
        } catch (error) {
            setFeedback({
                type: 'alert',
                message:
                    error instanceof TypeError
                        ? error.message.replace('Invalid bug report configuration: ', '')
                        : t('settings.bug.saveError'),
            });
        }
    };

    return (
        <section className="space-y-3 rounded-xl border-2 border-slate-600 bg-slate-900/50 p-5">
            <div>
                <h3 className="text-xl font-bold uppercase tracking-wider text-blue-300">{t('settings.bug.title')}</h3>
                <p className="mt-1 text-sm text-slate-300">{t('settings.bug.description')}</p>
            </div>

            {!isUnlocked ? (
                <button
                    type="button"
                    onClick={() => setIsVerificationOpen(true)}
                    className="rounded-lg border border-blue-400 bg-blue-800 px-4 py-2 font-semibold text-white hover:bg-blue-700"
                >
                    {t('settings.bug.configure')}
                </button>
            ) : (
                <form onSubmit={handleSave} noValidate className="space-y-3">
                    <label className="block space-y-1 text-sm font-semibold" htmlFor="bug-report-contact">
                        <span>{t('settings.bug.contact')}</span>
                        <input
                            id="bug-report-contact"
                            name="contact"
                            type="email"
                            autoComplete="email"
                            value={configuration.contact}
                            onChange={handleChange}
                            maxLength={254}
                            className="w-full rounded border border-slate-500 bg-slate-950 p-2 text-white"
                        />
                    </label>
                    <label className="block space-y-1 text-sm font-semibold" htmlFor="bug-report-endpoint">
                        <span>{t('settings.bug.endpoint')}</span>
                        <input
                            id="bug-report-endpoint"
                            name="endpoint"
                            type="url"
                            value={configuration.endpoint}
                            onChange={handleChange}
                            maxLength={2048}
                            placeholder={t('settings.bug.endpointPlaceholder')}
                            className="w-full rounded border border-slate-500 bg-slate-950 p-2 text-white"
                        />
                    </label>
                    <p className="text-xs text-slate-400">{t('settings.bug.endpointHelp')}</p>
                    {feedback && (
                        <p role={feedback.type} className="text-sm text-amber-300">
                            {feedback.message}
                        </p>
                    )}
                    <button
                        type="submit"
                        className="rounded-lg border border-green-400 bg-green-800 px-4 py-2 font-semibold text-white hover:bg-green-700"
                    >
                        {t('settings.bug.save')}
                    </button>
                </form>
            )}

            <ParentalVerificationModal
                isOpen={isVerificationOpen}
                onClose={() => setIsVerificationOpen(false)}
                onVerified={() => {
                    setIsVerificationOpen(false);
                    setIsUnlocked(true);
                }}
            />
        </section>
    );
};

export default BugReportSettings;
