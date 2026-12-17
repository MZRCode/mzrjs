import mzr, { AntiCrash, Cooldown, RateLimiter, TTLCache, ms, timestamp, slugify, mask, retry, get, set, pick, omit, parseBytes, rgbToHex, tdk } from 'mzrjs';
import { RateLimiter as AsyncLimiter, TTLCache as AsyncCache } from 'mzrjs/async';
import { ms as timeMs, timestamp as timeStamp } from 'mzrjs/time';
import { camelCase, similarity } from 'mzrjs/string';
import { deepMerge, parseEnv } from 'mzrjs/object';
import { round, median } from 'mzrjs/math';

const ver: string = mzr.version;
const sec: number = timestamp(Date.now());
const discordTs: string = timestamp(new Date(), 'R');
const parsedMs: string | number | undefined = ms('1h 30m');
const timeMsVal: string | number | undefined = timeMs(1000, { short: true, lang: 'en' });
const timeStampStr: string = timeStamp(1706218604000, 'F');

const slug: string = slugify('Hello World');
const masked: string = mask('user@custom.io', { start: 2, char: '*' });
const cc: string = camelCase('hello_world');
const sim: number = similarity('abc', 'abd', { caseSensitive: false });

const rounded: number = round(0.1 + 0.2, 2);
const med: number = median([1, 2, 3]);
const bytes: number = parseBytes('10 MB');
const hex: string = rgbToHex({ r: 255, g: 136, b: 0 });

const obj = { a: { b: 1 }, secret: 'x' };
const picked = pick(obj, ['a']);
const omitted = omit(obj, ['secret']);
const val = get<number>(obj, 'a.b', 0);

set(obj, 'a.b', 2);
const merged = deepMerge({ a: 1 }, { b: 2 });
const envMap = parseEnv('PORT=3000');

const cd = new Cooldown('10s');

cd.set('u1');
const cache = new TTLCache<string, number>('5m', 100);

cache.set('k', 1);
const asyncCache = new AsyncCache<string, string>('1m');
const limiter = new RateLimiter(5, '1m', { maxKeys: 1000 });
const asyncLimiter = new AsyncLimiter(5, '1m');
const limitRes = limiter.consume('ip');

const ac = new AntiCrash({
    onError: (_err, source) => {
        const _s: 'uncaughtException' | 'unhandledRejection' | 'uncaughtExceptionMonitor' | 'warning' = source;

        void _s;
    },
});

ac.start({ warn: true }).stop();

async function checkAsync() {
    const res = await retry(() => 42, { attempts: 2, delay: '10ms' });
    const tdkRes = await tdk('kalem');

    return { res, tdkRes, ver, sec, discordTs, parsedMs, timeMsVal, timeStampStr, slug, masked, cc, sim, rounded, med, bytes, hex, picked, omitted, val, merged, envMap, asyncCache, asyncLimiter, limitRes };
}

void checkAsync;