'use strict';

const { ms } = require('./index');

const TURKISH_CHAR_MAP = {
    ç: 'c', Ç: 'c',
    ğ: 'g', Ğ: 'g',
    ı: 'i', I: 'i', İ: 'i',
    ö: 'o', Ö: 'o',
    ş: 's', Ş: 's',
    ü: 'u', Ü: 'u',
};

const HTML_ESCAPE_MAP = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
};

const HTML_UNESCAPE_MAP = {
    '&amp;': '&',
    '&lt;': '<',
    '&gt;': '>',
    '&quot;': '"',
    '&#39;': "'",
    '&#x27;': "'",
};

const BYTE_UNITS = {
    b: 1,
    kb: 1024,
    kib: 1024,
    mb: 1024 ** 2,
    mib: 1024 ** 2,
    gb: 1024 ** 3,
    gib: 1024 ** 3,
    tb: 1024 ** 4,
    tib: 1024 ** 4,
    pb: 1024 ** 5,
    pib: 1024 ** 5,
    eb: 1024 ** 6,
    eib: 1024 ** 6,
};

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function getRandomBytes(size) {
    if (typeof globalThis !== 'undefined' && globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
        const buf = new Uint8Array(size);

        globalThis.crypto.getRandomValues(buf);
        return buf;
    };

    return require('crypto').randomBytes(size);
}

function resolveDurationMs(duration) {
    if (typeof duration === 'number') {
        if (!Number.isFinite(duration) || duration < 0) throw new RangeError('Duration must be a non-negative finite number.');

        return duration;
    };

    if (typeof duration === 'string') {
        const parsed = ms(duration);
        if (typeof parsed !== 'number' || !Number.isFinite(parsed) || parsed < 0) throw new Error(`Invalid duration string: ${JSON.stringify(duration)}`);

        return parsed;
    };

    throw new TypeError('Duration must be a number (ms) or a valid duration string.');
}

function wait(duration) {
    const delay = resolveDurationMs(duration);

    return new Promise((resolve) => setTimeout(resolve, delay));
}

async function retry(fn, options = {}) {
    if (typeof fn !== 'function') throw new TypeError('First argument must be a function.');

    const attempts = options.attempts ?? 3;
    const baseDelay = options.delay !== undefined ? resolveDurationMs(options.delay) : 0;
    const backoff = options.backoff ?? 1;

    if (!Number.isInteger(attempts) || attempts < 1) throw new RangeError('attempts must be a positive integer.');
    if (typeof backoff !== 'number' || !Number.isFinite(backoff) || backoff < 1) throw new RangeError('backoff must be a finite number >= 1.');

    let lastError;

    for (let attempt = 1; attempt <= attempts; attempt++) {
        try {
            return await fn(attempt);
        } catch (err) {
            lastError = err;

            if (attempt < attempts && baseDelay > 0) {
                const waitMs = baseDelay * Math.pow(backoff, attempt - 1);

                await wait(waitMs);
            };
        }
    }

    throw lastError;
}

function withTimeout(promise, duration, message = 'Operation timed out.') {
    const timeoutMs = resolveDurationMs(duration);

    return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error(message)), timeoutMs);

        Promise.resolve(promise).then(
            (val) => {
                clearTimeout(timer);
                resolve(val);
            },
            (err) => {
                clearTimeout(timer);
                reject(err);
            }
        );
    });
}

function debounce(fn, delay) {
    if (typeof fn !== 'function') throw new TypeError('First argument must be a function.');

    const waitMs = resolveDurationMs(delay);
    let timer = null;

    function debounced(...args) {
        if (timer) clearTimeout(timer);

        timer = setTimeout(() => {
            timer = null;

            fn.apply(this, args);
        }, waitMs);
    }

    debounced.cancel = () => {
        if (timer) {
            clearTimeout(timer);

            timer = null;
        };
    };

    return debounced;
}

function throttle(fn, delay) {
    if (typeof fn !== 'function') throw new TypeError('First argument must be a function.');

    const intervalMs = resolveDurationMs(delay);
    let lastRun = 0;

    return function throttled(...args) {
        const now = Date.now();
        if (now - lastRun >= intervalMs) {
            lastRun = now;

            return fn.apply(this, args);
        };

        return undefined;
    };
}

async function mapLimit(items, concurrency, fn) {
    if (!Array.isArray(items)) throw new TypeError('First argument must be an array.');
    if (!Number.isInteger(concurrency) || concurrency < 1) throw new RangeError('concurrency must be a positive integer.');
    if (typeof fn !== 'function') throw new TypeError('Third argument must be a function.');

    const results = new Array(items.length);
    let index = 0;

    async function worker() {
        while (index < items.length) {
            const currentIndex = index++;

            results[currentIndex] = await fn(items[currentIndex], currentIndex);
        }
    }

    const workerCount = Math.min(concurrency, items.length);

    await Promise.all(Array.from({ length: workerCount }, () => worker()));
    return results;
}

class Cooldown {
    constructor(defaultDuration = 0) {
        this.defaultDuration = defaultDuration ? resolveDurationMs(defaultDuration) : 0;
        this._store = new Map();
    }

    _prune(key) {
        const expiresAt = this._store.get(key);
        if (expiresAt === undefined) return 0;
        if (Date.now() >= expiresAt) {
            this._store.delete(key);

            return 0;
        };

        return expiresAt;
    }

    set(key, duration = this.defaultDuration) {
        const ttl = resolveDurationMs(duration);
        const expiresAt = Date.now() + ttl;

        this._store.set(key, expiresAt);
        return expiresAt;
    }

    has(key) {
        return this._prune(key) > 0;
    }

    remaining(key) {
        const expiresAt = this._prune(key);
        if (!expiresAt) return 0;

        return Math.max(0, expiresAt - Date.now());
    }

    delete(key) {
        return this._store.delete(key);
    }

    clear() {
        this._store.clear();
    }

    get size() {
        const now = Date.now();

        for (const [key, expiresAt] of this._store.entries()) {
            if (now >= expiresAt) this._store.delete(key);
        }

        return this._store.size;
    }
}

class TTLCache {
    constructor(defaultTtl = 0, maxSize = Infinity) {
        this.defaultTtl = defaultTtl ? resolveDurationMs(defaultTtl) : 0;

        if (maxSize !== Infinity && (!Number.isInteger(maxSize) || maxSize < 1)) throw new RangeError('maxSize must be a positive integer or Infinity.');

        this.maxSize = maxSize;
        this._store = new Map();
    }

    _isExpired(entry, now = Date.now()) {
        return entry.expiresAt > 0 && now >= entry.expiresAt;
    }

    set(key, value, ttl = this.defaultTtl) {
        const ttlMs = ttl ? resolveDurationMs(ttl) : 0;
        const expiresAt = ttlMs > 0 ? Date.now() + ttlMs : 0;

        if (this._store.has(key)) {
            this._store.delete(key);
        } else if (this._store.size >= this.maxSize) {
            const now = Date.now();

            for (const [k, entry] of this._store.entries()) {
                if (this._isExpired(entry, now)) this._store.delete(k);
            }

            if (this._store.size >= this.maxSize) {
                const oldestKey = this._store.keys().next().value;

                this._store.delete(oldestKey);
            };
        };

        this._store.set(key, { value, expiresAt });
        return this;
    }

    get(key) {
        const entry = this._store.get(key);
        if (!entry) return undefined;

        if (this._isExpired(entry)) {
            this._store.delete(key);

            return undefined;
        };

        this._store.delete(key);
        this._store.set(key, entry);

        return entry.value;
    }

    has(key) {
        const entry = this._store.get(key);
        if (!entry) return false;

        if (this._isExpired(entry)) {
            this._store.delete(key);

            return false;
        };

        return true;
    }

    delete(key) {
        return this._store.delete(key);
    }

    clear() {
        this._store.clear();
    }

    keys() {
        const now = Date.now();
        const active = [];

        for (const [k, entry] of this._store.entries()) {
            if (this._isExpired(entry, now)) this._store.delete(k);
            else active.push(k);
        }

        return active;
    }

    get size() {
        return this.keys().length;
    }
}

class RateLimiter {
    constructor(limit, windowDuration, options = {}) {
        if (!Number.isInteger(limit) || limit < 1) throw new RangeError('limit must be a positive integer.');

        this.limit = limit;
        this.windowMs = resolveDurationMs(windowDuration);

        if (this.windowMs < 1) throw new RangeError('windowDuration must be greater than 0ms.');

        const maxKeys = options?.maxKeys ?? 10000;
        if (maxKeys !== Infinity && (!Number.isInteger(maxKeys) || maxKeys < 1)) throw new RangeError('maxKeys must be a positive integer or Infinity.');

        this.maxKeys = maxKeys;
        this._hits = new Map();
    }

    _getActiveTimestamps(key, now) {
        const list = this._hits.get(key);
        if (!list) return [];

        const cutoff = now - this.windowMs;
        const active = list.filter((ts) => ts > cutoff);

        if (active.length === 0) this._hits.delete(key);
        else if (active.length !== list.length) this._hits.set(key, active);

        return active;
    }

    _pruneAll(now) {
        const cutoff = now - this.windowMs;

        for (const [k, list] of this._hits.entries()) {
            const active = list.filter((ts) => ts > cutoff);

            if (active.length === 0) this._hits.delete(k);
            else if (active.length !== list.length) this._hits.set(k, active);
        }
    }

    consume(key) {
        const now = Date.now();
        const active = this._getActiveTimestamps(key, now);

        if (active.length >= this.limit) {
            const resetIn = Math.max(0, active[0] + this.windowMs - now);

            return {
                allowed: false,
                remaining: 0,
                resetIn,
                limit: this.limit,
            };
        };

        if (!this._hits.has(key) && this._hits.size >= this.maxKeys) {
            this._pruneAll(now);

            if (this._hits.size >= this.maxKeys) {
                const oldestKey = this._hits.keys().next().value;

                this._hits.delete(oldestKey);
            };
        };

        active.push(now);

        this._hits.delete(key);
        this._hits.set(key, active);
        const resetIn = Math.max(0, active[0] + this.windowMs - now);

        return {
            allowed: true,
            remaining: this.limit - active.length,
            resetIn,
            limit: this.limit,
        };
    }

    isLimited(key) {
        const now = Date.now();
        const active = this._getActiveTimestamps(key, now);

        return active.length >= this.limit;
    }

    reset(key) {
        return this._hits.delete(key);
    }

    clear() {
        this._hits.clear();
    }

    get size() {
        this._pruneAll(Date.now());

        return this._hits.size;
    }
}

function splitWords(text) {
    if (typeof text !== 'string') throw new TypeError('Input must be a string.');

    return text
        .replace(/[çÇğĞıIİöÖşŞüÜ]/g, (ch) => TURKISH_CHAR_MAP[ch] || ch)
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
        .trim()
        .split(/[^a-zA-Z0-9]+/)
        .filter(Boolean);
}

function slugify(text) {
    return splitWords(text).map((w) => w.toLowerCase()).join('-');
}

function camelCase(text) {
    const words = splitWords(text);
    if (words.length === 0) return '';

    return words
        .map((w, i) => {
            const lower = w.toLowerCase();

            return i === 0 ? lower : lower.charAt(0).toUpperCase() + lower.slice(1);
        })
        .join('');
}

function pascalCase(text) {
    return splitWords(text)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join('');
}

function snakeCase(text) {
    return splitWords(text).map((w) => w.toLowerCase()).join('_');
}

function kebabCase(text) {
    return splitWords(text).map((w) => w.toLowerCase()).join('-');
}

function similarity(a, b, options = {}) {
    if (typeof a !== 'string' || typeof b !== 'string') throw new TypeError('Both arguments must be strings.');

    const caseSensitive = options.caseSensitive ?? true;
    const strA = caseSensitive ? a : a.toLowerCase();
    const strB = caseSensitive ? b : b.toLowerCase();
    if (strA === strB) return 1;

    const maxLen = Math.max(strA.length, strB.length);
    if (maxLen === 0) return 1;

    let prev = Array.from({ length: strB.length + 1 }, (_, i) => i);

    for (let i = 1; i <= strA.length; i++) {
        const curr = [i];

        for (let j = 1; j <= strB.length; j++) {
            const cost = strA[i - 1] === strB[j - 1] ? 0 : 1;

            curr[j] = Math.min(
                prev[j] + 1,
                curr[j - 1] + 1,
                prev[j - 1] + cost
            );
        }

        prev = curr;
    }

    return 1 - prev[strB.length] / maxLen;
}

function capitalize(text, locale = 'en-US') {
    if (typeof text !== 'string') throw new TypeError('Input must be a string.');
    if (text.length === 0) return '';

    return text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
}

function truncate(text, maxLength = 100, suffix = '...') {
    if (typeof text !== 'string') throw new TypeError('Input must be a string.');
    if (!Number.isFinite(maxLength) || maxLength < 0) throw new RangeError('maxLength must be a non-negative number.');
    if (text.length <= maxLength) return text;
    if (maxLength <= suffix.length) return suffix.slice(0, maxLength);

    return text.slice(0, maxLength - suffix.length) + suffix;
}

function formatBytes(bytes, decimals = 2) {
    if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes < 0) throw new RangeError('Bytes must be a non-negative finite number.');
    if (bytes === 0) return '0 B';

    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB'];
    const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);

    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

function parseBytes(input) {
    if (typeof input === 'number') {
        if (!Number.isFinite(input) || input < 0) throw new RangeError('Bytes must be a non-negative finite number.');

        return input;
    };

    if (typeof input !== 'string') throw new TypeError('Input must be a byte string or number.');

    const match = /^\s*(\d+(?:\.\d+)?)\s*(b|kb|kib|mb|mib|gb|gib|tb|tib|pb|pib|eb|eib)?\s*$/i.exec(input);
    if (!match) throw new Error(`Invalid byte string: ${JSON.stringify(input)}`);

    const value = parseFloat(match[1]);
    const unit = (match[2] || 'b').toLowerCase();

    return Math.round(value * BYTE_UNITS[unit]);
}

function splitMessage(text, options = {}) {
    if (typeof text !== 'string') throw new TypeError('Input must be a string.');

    const maxLength = options.maxLength ?? 2000;
    const splitChar = options.char ?? '\n';

    if (!Number.isFinite(maxLength) || maxLength < 1) throw new RangeError('maxLength must be at least 1.');
    if (text.length <= maxLength) return [text];

    const chunks = [];
    let current = '';

    const parts = splitChar ? text.split(splitChar) : [text];

    for (const part of parts) {
        if (part.length > maxLength) {
            if (current.length > 0) {
                chunks.push(current);

                current = '';
            };

            for (let i = 0; i < part.length; i += maxLength) {
                chunks.push(part.slice(i, i + maxLength));
            }

            continue;
        };

        const candidate = current.length > 0 ? `${current}${splitChar}${part}` : part;
        if (candidate.length > maxLength) {
            chunks.push(current);

            current = part;
        } else {
            current = candidate;
        };
    }

    if (current.length > 0) chunks.push(current);

    return chunks;
}

function progressBar(current, total, options = {}) {
    if (!Number.isFinite(current) || !Number.isFinite(total) || total <= 0) throw new RangeError('total must be a positive finite number.');

    const length = options.length ?? 15;
    const filledChar = options.filledChar ?? '█';
    const emptyChar = options.emptyChar ?? '░';
    const showPercentage = options.showPercentage ?? true;

    const ratio = Math.min(1, Math.max(0, current / total));
    const filledLength = Math.round(ratio * length);
    const bar = filledChar.repeat(filledLength) + emptyChar.repeat(Math.max(0, length - filledLength));

    if (!showPercentage) return bar;
    return `${bar} ${Math.round(ratio * 100)}%`;
}

function chunk(array, size) {
    if (!Array.isArray(array)) throw new TypeError('First argument must be an array.');
    if (!Number.isInteger(size) || size < 1) throw new RangeError('Chunk size must be a positive integer.');

    const result = [];

    for (let i = 0; i < array.length; i += size) {
        result.push(array.slice(i, i + size));
    }

    return result;
}

function shuffle(array) {
    if (!Array.isArray(array)) throw new TypeError('Input must be an array.');

    const copy = array.slice();

    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));

        [copy[i], copy[j]] = [copy[j], copy[i]];
    }

    return copy;
}

function randomItem(array) {
    if (!Array.isArray(array) || array.length === 0) throw new RangeError('Input must be a non-empty array.');

    return array[Math.floor(Math.random() * array.length)];
}

function weightedRandom(items) {
    if (!Array.isArray(items) || items.length === 0) throw new RangeError('Items must be a non-empty array.');

    let totalWeight = 0;

    for (const entry of items) {
        if (!entry || typeof entry.weight !== 'number' || !Number.isFinite(entry.weight) || entry.weight < 0) throw new TypeError('Each entry must have a non-negative finite numeric weight.');

        totalWeight += entry.weight;
    }

    if (totalWeight <= 0) throw new RangeError('Total weight must be greater than 0.');
    let threshold = Math.random() * totalWeight;

    for (const entry of items) {
        threshold -= entry.weight;

        if (threshold <= 0) return entry.item;
    }

    return items[items.length - 1].item;
}

function paginate(array, page = 1, perPage = 10) {
    if (!Array.isArray(array)) throw new TypeError('First argument must be an array.');
    if (!Number.isInteger(perPage) || perPage < 1) throw new RangeError('perPage must be a positive integer.');

    const totalItems = array.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
    const currentPage = Math.min(Math.max(1, Number.isInteger(page) ? page : 1), totalPages);
    const start = (currentPage - 1) * perPage;

    return {
        items: array.slice(start, start + perPage),
        page: currentPage,
        perPage,
        totalItems,
        totalPages,
        hasNext: currentPage < totalPages,
        hasPrev: currentPage > 1,
    };
}

function assertNumericArray(numbers, allowEmpty = false) {
    if (!Array.isArray(numbers)) throw new TypeError('Input must be an array of numbers.');
    if (!allowEmpty && numbers.length === 0) throw new RangeError('Array must not be empty.');

    for (const n of numbers) {
        if (typeof n !== 'number' || !Number.isFinite(n)) throw new TypeError('All array items must be finite numbers.');
    }
}

function sum(numbers) {
    assertNumericArray(numbers, true);
    let total = 0;

    for (const n of numbers) total += n;
    return total;
}

function average(numbers) {
    assertNumericArray(numbers);

    return sum(numbers) / numbers.length;
}

function min(numbers) {
    assertNumericArray(numbers);

    let lowest = numbers[0];

    for (let i = 1; i < numbers.length; i++) {
        if (numbers[i] < lowest) lowest = numbers[i];
    }

    return lowest;
}

function max(numbers) {
    assertNumericArray(numbers);
    let highest = numbers[0];

    for (let i = 1; i < numbers.length; i++) {
        if (numbers[i] > highest) highest = numbers[i];
    }

    return highest;
}

function median(numbers) {
    assertNumericArray(numbers);

    const sorted = numbers.slice().sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);

    return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function round(value, decimals = 0) {
    if (typeof value !== 'number' || !Number.isFinite(value)) throw new TypeError('value must be a finite number.');
    if (!Number.isInteger(decimals) || decimals < 0) throw new RangeError('decimals must be a non-negative integer.');
    if (decimals === 0) return Math.round(value);

    const rounded = Number(`${Math.round(Number(`${value}e${decimals}`))}e-${decimals}`);
    if (Number.isFinite(rounded)) return rounded;

    const factor = Math.pow(10, decimals);
    return Math.round((value + Number.EPSILON) * factor) / factor;
}

function parsePath(pathStr) {
    if (Array.isArray(pathStr)) return pathStr.map(String);
    if (typeof pathStr !== 'string' || pathStr.length === 0) return [];

    return pathStr
        .replace(/\[(\d+)\]/g, '.$1')
        .split('.')
        .filter(Boolean);
}

function get(obj, pathStr, fallback = undefined) {
    if (obj === null || typeof obj !== 'object') return fallback;

    const keys = parsePath(pathStr);
    let current = obj;

    for (const key of keys) {
        if (FORBIDDEN_KEYS.has(key) || current === null || typeof current !== 'object' || !(key in current)) return fallback;

        current = current[key];
    }

    return current === undefined ? fallback : current;
}

function set(obj, pathStr, value) {
    if (obj === null || typeof obj !== 'object') throw new TypeError('First argument must be an object or array.');

    const keys = parsePath(pathStr);
    if (keys.length === 0) return obj;

    let current = obj;

    for (let i = 0; i < keys.length - 1; i++) {
        const key = keys[i];
        if (FORBIDDEN_KEYS.has(key)) throw new Error(`Unsafe key "${key}" is not allowed.`);

        const nextKey = keys[i + 1];
        if (current[key] === null || typeof current[key] !== 'object') current[key] = /^\d+$/.test(nextKey) ? [] : {};

        current = current[key];
    }

    const lastKey = keys[keys.length - 1];
    if (FORBIDDEN_KEYS.has(lastKey)) throw new Error(`Unsafe key "${lastKey}" is not allowed.`);

    current[lastKey] = value;
    return obj;
}

function pick(obj, keys) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new TypeError('First argument must be a plain object.');
    if (!Array.isArray(keys)) throw new TypeError('Keys must be an array.');

    const result = {};

    for (const key of keys) {
        if (Object.prototype.hasOwnProperty.call(obj, key)) result[key] = obj[key];
    }

    return result;
}

function omit(obj, keys) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new TypeError('First argument must be a plain object.');
    if (!Array.isArray(keys)) throw new TypeError('Keys must be an array.');

    const exclude = new Set(keys);
    const result = {};

    for (const key of Object.keys(obj)) {
        if (!exclude.has(key)) result[key] = obj[key];
    }

    return result;
}

function groupBy(array, keyOrFn) {
    if (!Array.isArray(array)) throw new TypeError('First argument must be an array.');

    const getKey = typeof keyOrFn === 'function' ? keyOrFn : (item) => item?.[keyOrFn];
    const groups = {};

    for (const item of array) {
        const key = String(getKey(item));
        if (!Object.prototype.hasOwnProperty.call(groups, key)) groups[key] = [];

        groups[key].push(item);
    }

    return groups;
}

function unique(array, keyOrFn) {
    if (!Array.isArray(array)) throw new TypeError('First argument must be an array.');
    if (!keyOrFn) return Array.from(new Set(array));

    const getKey = typeof keyOrFn === 'function' ? keyOrFn : (item) => item?.[keyOrFn];
    const seen = new Set();
    const result = [];

    for (const item of array) {
        const key = getKey(item);
        if (!seen.has(key)) {
            seen.add(key);

            result.push(item);
        };
    }

    return result;
}

function isPlainObject(value) {
    return value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
}

function deepClone(value) {
    if (typeof structuredClone === 'function') return structuredClone(value);
    if (Array.isArray(value)) return value.map((item) => deepClone(item));
    if (value instanceof Date) return new Date(value.getTime());
    if (value instanceof RegExp) return new RegExp(value.source, value.flags);
    if (isPlainObject(value)) {
        const out = {};

        for (const key of Object.keys(value)) {
            out[key] = deepClone(value[key]);
        }

        return out;
    };

    return value;
}

function deepMerge(target, ...sources) {
    const output = isPlainObject(target) ? deepClone(target) : {};

    for (const source of sources) {
        if (!isPlainObject(source)) continue;

        for (const key of Object.keys(source)) {
            if (FORBIDDEN_KEYS.has(key)) continue;

            const srcVal = source[key];
            if (isPlainObject(srcVal) && isPlainObject(output[key])) output[key] = deepMerge(output[key], srcVal);
            else output[key] = deepClone(srcVal);
        }
    }

    return output;
}

function clamp(value, minVal, maxVal) {
    if (!Number.isFinite(value) || !Number.isFinite(minVal) || !Number.isFinite(maxVal)) throw new TypeError('All arguments must be finite numbers.');
    if (minVal > maxVal) throw new RangeError('min cannot be greater than max.');

    return Math.min(Math.max(value, minVal), maxVal);
}

function safeJsonParse(str, fallback = null) {
    if (typeof str !== 'string') return fallback;

    try {
        return JSON.parse(str);
    } catch {
        return fallback;
    }
}

function parseEnv(content) {
    if (typeof content !== 'string') throw new TypeError('Env content must be a string.');

    const result = {};
    const lines = content.split(/\r?\n/);

    for (const rawLine of lines) {
        const trimmed = rawLine.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;

        const cleanLine = trimmed.startsWith('export ') ? trimmed.slice(7).trim() : trimmed;
        const eqIndex = cleanLine.indexOf('=');

        if (eqIndex <= 0) continue;

        const key = cleanLine.slice(0, eqIndex).trim();
        if (!key || FORBIDDEN_KEYS.has(key)) continue;

        let val = cleanLine.slice(eqIndex + 1).trim();
        if ((val.startsWith('"') && val.endsWith('"') && val.length >= 2) || (val.startsWith("'") && val.endsWith("'") && val.length >= 2)) {
            const quote = val[0];

            val = val.slice(1, -1);

            if (quote === '"') val = val.replace(/\\n/g, '\n').replace(/\\r/g, '\r').replace(/\\t/g, '\t');
        } else {
            const commentIdx = val.indexOf(' #');
            if (commentIdx !== -1) val = val.slice(0, commentIdx).trim();
        };

        result[key] = val;
    }

    return result;
}

function uuid() {
    if (typeof globalThis !== 'undefined' && globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') return globalThis.crypto.randomUUID();

    const bytes = getRandomBytes(16);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;

    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function mask(text, visibleStartOrOptions = 2, visibleEnd, maskChar = '*') {
    if (typeof text !== 'string') throw new TypeError('Input must be a string.');
    if (text.length === 0) return '';

    let start = 2;
    let end = 2;
    let char = maskChar;
    let hasExplicitEnd = visibleEnd !== undefined;
    let emailMode;

    if (visibleStartOrOptions !== null && typeof visibleStartOrOptions === 'object') {
        start = visibleStartOrOptions.start ?? 2;

        if (visibleStartOrOptions.end !== undefined) {
            end = visibleStartOrOptions.end;

            hasExplicitEnd = true;
        };

        char = visibleStartOrOptions.char ?? '*';
        emailMode = visibleStartOrOptions.email;
    } else {
        start = visibleStartOrOptions ?? 2;

        if (hasExplicitEnd) end = visibleEnd;
    };

    const shouldMaskAsEmail = emailMode === true || (emailMode !== false && !hasExplicitEnd && isEmail(text));
    if (shouldMaskAsEmail && text.includes('@')) {
        const atIndex = text.lastIndexOf('@');
        const local = text.slice(0, atIndex);
        const domain = text.slice(atIndex);
        const safeStart = Math.max(0, start);

        if (local.length <= 1) return `${char.repeat(local.length)}${domain}`;

        const visible = local.length <= safeStart ? local.slice(0, local.length - 1) : local.slice(0, safeStart);
        const hiddenLen = local.length - visible.length;

        return `${visible}${char.repeat(hiddenLen)}${domain}`;
    };

    const safeStart = Math.max(0, start);
    const safeEnd = Math.max(0, end);
    if (safeStart + safeEnd >= text.length) return char.repeat(text.length);

    const hiddenLen = text.length - safeStart - safeEnd;
    return `${text.slice(0, safeStart)}${char.repeat(hiddenLen)}${safeEnd > 0 ? text.slice(-safeEnd) : ''}`;
}

function timeAgo(dateOrMs, lang = 'en') {
    const rawMs = dateOrMs instanceof Date ? dateOrMs.getTime() : Number(dateOrMs);
    if (!Number.isFinite(rawMs)) throw new TypeError('Invalid date or timestamp value.');

    const diffMs = Date.now() - rawMs;
    const isFuture = diffMs < 0;
    const absSeconds = Math.floor(Math.abs(diffMs) / 1000);

    if (absSeconds < 5) {
        if (lang === 'en') return isFuture ? 'in a few seconds' : 'just now';

        return isFuture ? 'birkaç saniye içinde' : 'az önce';
    };

    const intervals = [
        { sec: 31536000, tr: 'yıl', en: 'year' },
        { sec: 2592000, tr: 'ay', en: 'month' },
        { sec: 604800, tr: 'hafta', en: 'week' },
        { sec: 86400, tr: 'gün', en: 'day' },
        { sec: 3600, tr: 'saat', en: 'hour' },
        { sec: 60, tr: 'dakika', en: 'minute' },
        { sec: 1, tr: 'saniye', en: 'second' },
    ];

    for (const unit of intervals) {
        const count = Math.floor(absSeconds / unit.sec);
        if (count >= 1) {
            if (lang === 'en') {
                const label = `${count} ${unit.en}${count !== 1 ? 's' : ''}`;

                return isFuture ? `in ${label}` : `${label} ago`;
            };

            return isFuture ? `${count} ${unit.tr} içinde` : `${count} ${unit.tr} önce`;
        };
    }

    return lang === 'en' ? 'just now' : 'az önce';
}

function isEmail(str) {
    if (typeof str !== 'string') return false;

    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str.trim());
}

function isUrl(str) {
    if (typeof str !== 'string') return false;

    try {
        const parsed = new URL(str);

        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
        return false;
    }
}

function escapeHtml(str) {
    if (typeof str !== 'string') throw new TypeError('Input must be a string.');

    return str.replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch]);
}

function unescapeHtml(str) {
    if (typeof str !== 'string') throw new TypeError('Input must be a string.');

    return str.replace(/&(amp|lt|gt|quot|#39|#x27);/g, (entity) => HTML_UNESCAPE_MAP[entity]);
}

function stripHtml(str) {
    if (typeof str !== 'string') throw new TypeError('Input must be a string.');

    return str.replace(/<[^>]*>/g, '').trim();
}

function randomHex() {
    const num = Math.floor(Math.random() * 0xffffff);

    return `#${num.toString(16).padStart(6, '0')}`;
}

function hexToRgb(hex) {
    if (typeof hex !== 'string') throw new TypeError('Hex color must be a string.');

    const clean = hex.trim().replace(/^#/, '');
    const normalized = clean.length === 3
        ? clean.split('').map((c) => c + c).join('')
        : clean;

    if (!/^[0-9a-fA-F]{6}$/.test(normalized)) throw new Error(`Invalid hex color: ${JSON.stringify(hex)}`);
    const intVal = parseInt(normalized, 16);

    return {
        r: (intVal >> 16) & 255,
        g: (intVal >> 8) & 255,
        b: intVal & 255,
    };
}

function rgbToHex(r, g, b) {
    if (r !== null && typeof r === 'object') ({ r, g, b } = r);

    for (const channel of [r, g, b]) {
        if (typeof channel !== 'number' || !Number.isFinite(channel) || channel < 0 || channel > 255) throw new RangeError('RGB channels must be finite numbers between 0 and 255.');
    }

    const toHex = (n) => Math.round(n).toString(16).padStart(2, '0');

    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

module.exports = {
    wait,
    retry,
    withTimeout,
    debounce,
    throttle,
    mapLimit,
    Cooldown,
    TTLCache,
    RateLimiter,
    slugify,
    camelCase,
    pascalCase,
    snakeCase,
    kebabCase,
    similarity,
    capitalize,
    truncate,
    formatBytes,
    parseBytes,
    splitMessage,
    progressBar,
    chunk,
    shuffle,
    randomItem,
    weightedRandom,
    paginate,
    sum,
    average,
    min,
    max,
    median,
    round,
    get,
    set,
    pick,
    omit,
    groupBy,
    unique,
    deepClone,
    deepMerge,
    clamp,
    safeJsonParse,
    parseEnv,
    uuid,
    mask,
    timeAgo,
    isEmail,
    isUrl,
    escapeHtml,
    unescapeHtml,
    stripHtml,
    randomHex,
    hexToRgb,
    rgbToHex,
};