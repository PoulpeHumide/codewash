const { createAppController } = require('./appController.cjs');

const startElectronApp = (electronDependencies = require('electron')) =>
    createAppController(electronDependencies).start();

const bootstrap = ({ isMain = require.main === module, electronDependencies } = {}) => {
    if (!isMain) return null;
    return startElectronApp(electronDependencies);
};

bootstrap();

module.exports = { createAppController, startElectronApp, bootstrap };
