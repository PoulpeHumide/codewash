import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { I18nProvider } from './i18n/I18nProvider.jsx';
import StartupGate from './components/startup/StartupGate';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <I18nProvider>
            <StartupGate>
                <App />
            </StartupGate>
        </I18nProvider>
    </React.StrictMode>,
);
