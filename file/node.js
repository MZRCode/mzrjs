'use strict';

const { parseEnv } = require('./helpers');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');

function loadEnv(filePath = '.env', options = {}) {
    const resolved = path.resolve(filePath);
    const content = fs.readFileSync(resolved, 'utf8');
    const parsed = parseEnv(content);
    const override = options.override ?? false;

    for (const [key, val] of Object.entries(parsed)) {
        if (override || process.env[key] === undefined) process.env[key] = val;
    }

    return parsed;
}

function hash(text, algorithm = 'sha256') {
    if (typeof text !== 'string' && !(text instanceof Uint8Array)) throw new TypeError('Input must be a string or Uint8Array/Buffer.');

    return crypto.createHash(algorithm).update(text).digest('hex');
}

module.exports = {
    loadEnv,
    hash,
};