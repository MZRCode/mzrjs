'use strict';

const { getJson } = require('./http');
const path = require('path');
const fs = require('fs');
const os = require('os');

const VERSION_CHECK_INTERVAL_MS = 60 * 60 * 1000;

function readVersionCache(cacheFile) {
    try {
        if (!fs.existsSync(cacheFile)) return null;

        return JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
    } catch {
        return null;
    }
}

function writeVersionCache(cacheFile, data) {
    try {
        fs.writeFileSync(cacheFile, JSON.stringify(data), 'utf8');
    } catch { }
}

function versionCheck(currentVersion, options = {}) {
    const force = options.force ?? false;
    if (!force && (process.env.MZR_NO_UPDATE_CHECK === '1' || process.env.NODE_ENV === 'test')) return Promise.resolve(false);

    const cacheFile = options.cacheFile || path.join(os.tmpdir(), '.mzrjs-version-check.json');
    const packageName = options.packageName || 'mzrjs';
    const fetcher = options.fetcher || ((url) => getJson(url, { timeout: 3000, unref: true }));
    const now = options.now ?? Date.now();
    const intervalMs = options.intervalMs ?? VERSION_CHECK_INTERVAL_MS;

    const cached = readVersionCache(cacheFile);
    if (cached && typeof cached.checkedAt === 'number' && now - cached.checkedAt < intervalMs) return Promise.resolve(false);

    writeVersionCache(cacheFile, { checkedAt: now, latestVersion: cached?.latestVersion ?? currentVersion });

    return fetcher(`https://registry.npmjs.org/${packageName}/latest`)
        .then((data) => {
            if (data && data.version) {
                writeVersionCache(cacheFile, { checkedAt: now, latestVersion: data.version });

                if (currentVersion !== data.version) {
                    console.warn(
                        `[MZRjs] It seems like you are using an outdated version of ${packageName}. Run 'npm install ${packageName}@latest' to update the module. Need help? Join my Discord server: https://discord.gg/ktVdQYrtXF`
                    );
                };
            };

            return true;
        })
        .catch(() => false);
}

module.exports = { versionCheck, VERSION_CHECK_INTERVAL_MS };