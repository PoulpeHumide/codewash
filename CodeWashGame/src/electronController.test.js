import { createRequire } from 'node:module';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';

const require = createRequire(import.meta.url);
const { createAppController } = require('../electron/appController.cjs');
const mainModule = require('../electron/main.cjs');

const createElectronDependencies = ({ isPackaged = false } = {}) => {
    const windows = [];
    const createdWindows = [];
    const appListeners = new Map();

    class MockBrowserWindow {
        constructor(options) {
            this.options = options;
            this.listeners = new Map();
            this.webContentsListeners = new Map();
            this.webContents = {
                on: vi.fn((event, listener) => this.webContentsListeners.set(event, listener)),
            };
            this.loadFile = vi.fn();
            this.show = vi.fn();
            windows.push(this);
            createdWindows.push(this);
        }

        once(event, listener) {
            this.listeners.set(event, listener);
        }

        on(event, listener) {
            this.listeners.set(event, listener);
        }

        emit(event) {
            const listener = this.listeners.get(event);
            this.listeners.delete(event);
            listener?.();
        }

        close() {
            windows.splice(windows.indexOf(this), 1);
            this.emit('closed');
        }
    }

    MockBrowserWindow.getAllWindows = vi.fn(() => windows);

    return {
        app: {
            isPackaged,
            whenReady: vi.fn(() => Promise.resolve()),
            on: vi.fn((event, listener) => appListeners.set(event, listener)),
            quit: vi.fn(),
        },
        BrowserWindow: MockBrowserWindow,
        appListeners,
        windows,
        createdWindows,
    };
};

describe('Electron app controller', () => {
    it('does not start Electron on import and bootstraps only when explicitly selected', async () => {
        expect(mainModule.createAppController).toBe(createAppController);
        expect(mainModule.bootstrap()).toBeNull();

        const electron = createElectronDependencies();
        await mainModule.bootstrap({ isMain: true, electronDependencies: electron });

        expect(electron.windows).toHaveLength(1);
    });

    it('creates a secure window when ready and recreates it after close on activate', async () => {
        const electron = createElectronDependencies();
        const controller = createAppController(electron);

        await controller.start();

        expect(electron.windows).toHaveLength(1);
        expect(electron.windows[0].options).toMatchObject({
            width: 1280,
            height: 720,
            show: false,
            backgroundColor: '#171412',
            webPreferences: { nodeIntegration: false, contextIsolation: true },
            autoHideMenuBar: true,
        });
        expect(electron.windows[0].show).not.toHaveBeenCalled();
        electron.windows[0].emit('ready-to-show');
        expect(electron.windows[0].show).toHaveBeenCalledOnce();
        expect(electron.windows[0].loadFile).toHaveBeenCalledWith(
            path.join(path.dirname(require.resolve('../electron/appController.cjs')), '../dist/index.html'),
        );

        electron.appListeners.get('activate')();
        expect(electron.windows).toHaveLength(1);

        electron.windows[0].close();
        electron.appListeners.get('activate')();
        expect(electron.windows).toHaveLength(1);
        expect(electron.createdWindows).toHaveLength(2);
    });

    it('quits when windows close and blocks packaged developer-tool shortcuts', async () => {
        const electron = createElectronDependencies({ isPackaged: true });
        const controller = createAppController(electron);
        await controller.start();

        const window = electron.windows[0];
        const beforeInput = window.webContentsListeners.get('before-input-event');
        for (const input of [
            { key: 'F12' },
            { key: 'I', control: true, shift: true },
            { key: 'C', control: true, shift: true },
        ]) {
            const event = { preventDefault: vi.fn() };
            beforeInput(event, input);
            expect(event.preventDefault).toHaveBeenCalledOnce();
        }

        const allowedEvent = { preventDefault: vi.fn() };
        beforeInput(allowedEvent, { key: 'X', control: true, shift: true });
        expect(allowedEvent.preventDefault).not.toHaveBeenCalled();

        electron.appListeners.get('window-all-closed')();
        expect(electron.app.quit).toHaveBeenCalledOnce();
    });

    it('does not add the developer-tool shortcut guard for unpackaged windows', async () => {
        const electron = createElectronDependencies();
        const controller = createAppController(electron);
        await controller.start();

        expect(electron.windows[0].webContents.on).not.toHaveBeenCalled();
    });
});
