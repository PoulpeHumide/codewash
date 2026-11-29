const path = require('node:path');

const createAppController = ({ app, BrowserWindow }) => {
    let mainWindow = null;

    const createWindow = () => {
        const window = new BrowserWindow({
            width: 1280,
            height: 720,
            show: false,
            backgroundColor: '#171412',
            webPreferences: {
                nodeIntegration: false,
                contextIsolation: true,
            },
            autoHideMenuBar: true,
        });
        mainWindow = window;

        window.once('ready-to-show', () => window.show());
        window.loadFile(path.join(__dirname, '../dist/index.html'));

        if (app.isPackaged) {
            window.webContents.on('before-input-event', (event, input) => {
                if (
                    input.key === 'F12' ||
                    (input.control && input.shift && input.key === 'I') ||
                    (input.control && input.shift && input.key === 'C')
                ) {
                    event.preventDefault();
                }
            });
        }

        window.on('closed', () => {
            if (mainWindow === window) mainWindow = null;
        });

        return window;
    };

    const start = () => {
        const ready = app.whenReady().then(createWindow);
        app.on('window-all-closed', () => {
            app.quit();
        });
        app.on('activate', () => {
            if (BrowserWindow.getAllWindows().length === 0) {
                createWindow();
            }
        });
        return ready;
    };

    return { start };
};

module.exports = { createAppController };
