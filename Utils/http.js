'use strict';

const https = require('https');

/**
 * Performs a lightweight HTTPS GET request and parses JSON if possible.
 * Zero-dependency replacement for external HTTP clients.
 * @param {string} url
 * @param {{ timeout?: number, unref?: boolean }} [options]
 * @returns {Promise<any>}
 */
function getJson(url, options = {}) {
    const timeout = options.timeout ?? 5000;

    return new Promise((resolve, reject) => {
        const req = https.get(
            url,
            {
                headers: {
                    'User-Agent': 'mzrjs',
                    Accept: 'application/json',
                },
            },
            (res) => {
                let raw = '';

                res.setEncoding('utf8');
                res.on('data', (chunk) => {
                    raw += chunk;
                });

                res.on('end', () => {
                    if (res.statusCode && res.statusCode >= 400) {
                        reject(new Error(`HTTP ${res.statusCode}`));

                        return;
                    };

                    try {
                        resolve(JSON.parse(raw));
                    } catch {
                        resolve(raw);
                    }
                });
            }
        );

        req.setTimeout(timeout, () => {
            req.destroy(new Error('Request timed out'));
        });

        req.on('error', reject);

        if (options.unref && typeof req.socket?.unref === 'function') {
            req.socket.unref();
        } else if (options.unref) {
            req.on('socket', (socket) => {
                if (typeof socket.unref === 'function') socket.unref();
            });
        };
    });
}

module.exports = { getJson };