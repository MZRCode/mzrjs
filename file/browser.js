'use strict';

const { version } = require('../package.json');

function exportModule(mod) {
    for (const key of Object.keys(mod)) {
        const desc = Object.getOwnPropertyDescriptor(mod, key);
        if (desc) Object.defineProperty(exports, key, desc);
    }
}

exportModule(require('./index'));
exportModule(require('./helpers'));

exports.version = version;