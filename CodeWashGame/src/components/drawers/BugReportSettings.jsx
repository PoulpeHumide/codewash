import React, { useState } from 'react';
import ParentalVerificationModal from '../ui/ParentalVerificationModal';
import {
    loadBugReportConfiguration,
    saveBugReportConfiguration,
} from '../../utils/bugReport/bugReportConfigurationStorage';

const BugReportSettings = () => {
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
            saveBugReportConfiguration(configuration);
            setFeedback({ type: 'status', message: 'Bug report settings saved on this device.' });
        } catch (error) {
            setFeedback({
                type: 'alert',
                message: error instanceof Error ? error.message : 'Could not save bug report settings.',
            });
        }
    };

    return (
        <section className="space-y-3 rounded-xl border-2 border-slate-600 bg-slate-900/50 p-5">
            <div>
                <h3 className="text-xl font-bold uppercase tracking-wider text-blue-300">Bug report delivery</h3>
                <p className="mt-1 text-sm text-slate-300">
                    Configure the recipient and optional server for this device. These values are not secrets.
                </p>
            </div>

            {!isUnlocked ? (
                <button
                    type="button"
                    onClick={() => setIsVerificationOpen(true)}
                    className="rounded-lg border border-blue-400 bg-blue-800 px-4 py-2 font-semibold text-white hover:bg-blue-700"
                >
                    Configure report delivery
                </button>
            ) : (
                <form onSubmit={handleSave} noValidate className="space-y-3">
                    <label className="block space-y-1 text-sm font-semibold" htmlFor="bug-report-contact">
                        <span>Report contact</span>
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
                        <span>Report endpoint (optional)</span>
                        <input
                            id="bug-report-endpoint"
                            name="endpoint"
                            type="url"
                            value={configuration.endpoint}
                            onChange={handleChange}
                            maxLength={2048}
                            placeholder="https://reports.example.org/api/reports"
                            className="w-full rounded border border-slate-500 bg-slate-950 p-2 text-white"
                        />
                    </label>
                    <p className="text-xs text-slate-400">
                        Leave the endpoint empty to download a diagnostic bundle instead. Build-time environment
                        defaults are shown until you save an override.
                    </p>
                    {feedback && (
                        <p role={feedback.type} className="text-sm text-amber-300">
                            {feedback.message}
                        </p>
                    )}
                    <button
                        type="submit"
                        className="rounded-lg border border-green-400 bg-green-800 px-4 py-2 font-semibold text-white hover:bg-green-700"
                    >
                        Save report settings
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
