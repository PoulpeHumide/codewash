const path = require('node:path');

const createAppController = ({ app, BrowserWindow }) => {
    let mainWindow = null;

    const createWindow = () => {
        mainWindow = new BrowserWindow({
            width: 1280,
            height: 720,
            webPreferences: {
                nodeIntegration: false,
                contextIsolation: true,
            },
            autoHideMenuBar: true,
        });

        mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));

        if (app.isPackaged) {
            mainWindow.webContents.on('before-input-event', (event, input) => {
                if (
                    input.key === 'F12' ||
                    (input.control && input.shift && input.key === 'I') ||
                    (input.control && input.shift && input.key === 'C')
                ) {
                    event.preventDefault();
                }
            });
        }

        mainWindow.on('closed', () => {
            mainWindow = null;
        });

        return mainWindow;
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
