'use strict';

const { name, version } = require('../package.json');
const { versionCheck } = require('../Utils/versionCheck');

versionCheck(version, { packageName: name });

function exportModule(mod) {
    for (const key of Object.keys(mod)) {
        const desc = Object.getOwnPropertyDescriptor(mod, key);
        if (desc) Object.defineProperty(exports, key, desc);
    }
}

exportModule(require('./index'));
exportModule(require('./AntiCrash'));
exportModule(require('./kelime-oyunu'));
exportModule(require('./analyzeModuleUsage'));
exportModule(require('./helpers'));
exportModule(require('./node'));

exports.version = version;