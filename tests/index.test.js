'use strict';

const { execFileSync } = require('node:child_process');
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');

process.env.MZR_NO_UPDATE_CHECK = '1';

const mzr = require('..');
const pkg = require('../package.json');

describe('MZRjs core utilities', () => {
    it('exports version matching package.json', () => {
        assert.equal(mzr.version, pkg.version);
    });

    it('calculate computes percentage and throws on zero divisor', () => {
        assert.equal(mzr.calculate(20, 200), 10);
        assert.throws(() => mzr.calculate(10, 0), TypeError);
    });

    it('random generates inclusive bounds', () => {
        for (let i = 0; i < 50; i++) {
            const val = mzr.random(5, 10);

            assert.ok(val >= 5 && val <= 10);
        }
    });

    it('shortNumber, formatNumber, timestamp, mcmotd work as expected', () => {
        assert.equal(mzr.shortNumber(112000), '112K');
        assert.equal(mzr.formatNumber(12381248125), '12.381.248.125');
        assert.throws(() => mzr.formatNumber('1'.repeat(22)));
        assert.equal(mzr.timestamp(1706218589689), 1706218589);
        assert.equal(mzr.timestamp(1706218604000, 'R'), '<t:1706218604:R>');
        assert.equal(mzr.timestamp(new Date(1706218604000), 'F'), '<t:1706218604:F>');
        assert.throws(() => mzr.timestamp(Date.now(), 'X'), RangeError);
        assert.equal(
            mzr.mcmotd('play.example.net'),
            'http://status.mclive.eu/play.example.net/play.example.net/25565/banner.png'
        );

        assert.throws(() => mzr.mcmotd('short'));
    });

    it('ms parses single and multi-unit durations and formats accurately', () => {
        assert.equal(mzr.ms('1.5m'), 90000);
        assert.equal(mzr.ms('1.5dk'), 90000);
        assert.equal(mzr.ms('1y'), 31536000000);
        assert.equal(mzr.ms('1y', { accurateYear: true }), 31556952000);
        assert.equal(mzr.ms('1sa 30dk'), 5400000);
        assert.equal(mzr.ms('1h 30m 10s'), 5410000);

        assert.equal(mzr.ms(90300), '1 minute 30 seconds');
        assert.equal(mzr.ms(90300, { short: true }), '1m 30s');
        assert.equal(mzr.ms(90300, { lang: 'tr' }), '1 dakika 30 saniye');
        assert.equal(mzr.ms(90300, { short: true, lang: 'tr' }), '1dk 30sn');
        assert.equal(mzr.ms(90300, { units: ['ms', 's', 'm'] }), '1 minute 30 seconds 300 milliseconds');
        assert.equal(mzr.ms(2682061000, { short: true, lang: 'en', largest: 2 }), '31d 1h');
        assert.equal(mzr.ms(2682061000, { short: true, lang: 'tr', largest: 3 }), '31g 1sa 1dk');
        assert.equal(mzr.ms(0, { short: true }), '0ms');
    });

    it('generatePassword and generateCode respect defaults and explicit flags', () => {
        const defaultPass = mzr.generatePassword();
        assert.equal(defaultPass.length, 15);

        const digitsOnly = mzr.generatePassword({
            length: 12,
            numbers: true,
            lowercase: false,
            uppercase: false,
        });

        assert.match(digitsOnly, /^[0-9]{12}$/);

        const defaultCode = mzr.generateCode();
        assert.match(defaultCode, /^[A-Z]{4}-[A-Z]{4}-[A-Z]{4}-[A-Z]{4}$/);

        const lowerCode = mzr.generateCode({ length: 8, range: 2, allLowercase: true, symbol: '/' });
        assert.match(lowerCode, /^[a-z]{2}\/[a-z]{2}\/[a-z]{2}\/[a-z]{2}$/);

        const singleCode = mzr.generateCode({ length: 1, range: 1 });
        assert.equal(singleCode.length, 1);
    });

    it('tdk validates malformed inputs without hitting network', async () => {
        const empty = await mzr.tdk('');
        assert.equal(empty.onay, false);

        const spaced = await mzr.tdk('iki kelime');
        assert.equal(spaced.onay, false);
        assert.equal(spaced.not, 'Kelime boşluk içeriyor');

        const shortWord = await mzr.tdk('a');
        assert.equal(shortWord.onay, false);

        const symbolWord = await mzr.tdk('!test');
        assert.equal(symbolWord.onay, false);
    });
});

describe('AntiCrash optional dependencies and safety', () => {
    it('warns cleanly when ansi-colors is absent and runs without discord.js when no webhook is set', () => {
        const warnings = [];
        const logs = [];
        const origWarn = console.warn;
        const origLog = console.log;

        console.warn = (msg) => warnings.push(String(msg));
        console.log = (msg) => logs.push(String(msg));

        try {
            const ac = new mzr.AntiCrash();

            ac.start();

            assert.ok(warnings.some((w) => w.includes('npm i ansi-colors')));
            assert.ok(logs.some((l) => l.includes('The AntiCrash system is running.')));

            ac.stop();
        } finally {
            console.warn = origWarn;
            console.log = origLog;
        }
    });

    it('throws helpful bilingual error when webhook is requested without discord.js', () => {
        assert.throws(
            () => new mzr.AntiCrash({ url: 'https://discord.com/api/webhooks/1/abc' }),
            /npm i discord\.js/
        );
    });

    it('invokes custom onError callback safely and detaches on stop()', async () => {
        const captured = [];
        const ac = new mzr.AntiCrash({
            onError: (err, source) => {
                captured.push({ message: err?.message, source });
            },
        }).setHide();

        ac.start();
        process.emit('warning', new Error('test-anticrash-warning'));

        await mzr.wait(10);

        assert.equal(captured.length, 1);
        assert.equal(captured[0].source, 'warning');
        assert.equal(captured[0].message, 'test-anticrash-warning');

        ac.stop();
        process.emit('warning', new Error('after-stop-warning'));

        await mzr.wait(10);
        assert.equal(captured.length, 1);
    });
});

describe('analyzeModuleUsage without external glob', () => {
    it('detects CJS and ESM module usage in a temporary project', () => {
        const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mzrjs-test-'));

        try {
            fs.writeFileSync(
                path.join(tmpDir, 'package.json'),
                JSON.stringify({
                    name: 'sample',
                    dependencies: {
                        'used-pkg': '1.0.0',
                        'unused-pkg': '1.0.0',
                    },
                })
            );

            fs.writeFileSync(
                path.join(tmpDir, 'app.js'),
                [
                    "const fs = require('fs');",
                    "const u = require('used-pkg');",
                    "// const x = require('unused-pkg');",
                    "// const y = require('used-pkg');",
                ].join('\n')
            );

            fs.writeFileSync(
                path.join(tmpDir, 'mod.mjs'),
                "import path from 'node:path';\n"
            );

            const result = mzr.analyzeModuleUsage('json', tmpDir);

            assert.ok(result.usedModules.includes('fs'));
            assert.ok(result.usedModules.includes('path'));
            assert.ok(result.usedModules.includes('used-pkg'));
            assert.deepEqual(result.unusedModules, ['unused-pkg']);
            assert.equal(result.hiddenModules.length, 1);
            assert.equal(result.hiddenUnusedModules.length, 1);
        } finally {
            fs.rmSync(tmpDir, { recursive: true, force: true });
        }
    });
});

describe('New global JS & Discord helpers', () => {
    it('wait resolves after duration string or number', async () => {
        const start = Date.now();

        await mzr.wait('25ms');
        assert.ok(Date.now() - start >= 15);
    });

    it('retry, withTimeout, debounce, throttle, and mapLimit work', async () => {
        let count = 0;
        const retried = await mzr.retry(() => {
            count++;

            if (count < 3) throw new Error('fail');
            return 'ok';
        }, { attempts: 3, delay: '10ms' });
        assert.equal(retried, 'ok');
        assert.equal(count, 3);

        await assert.rejects(
            () => mzr.withTimeout(mzr.wait(100), '15ms', 'too slow'),
            /too slow/
        );

        let debouncedCount = 0;
        const dFn = mzr.debounce(() => { debouncedCount++; }, '20ms');

        dFn();
        dFn();

        await mzr.wait(40);
        assert.equal(debouncedCount, 1);

        let throttledCount = 0;
        const tFn = mzr.throttle(() => { throttledCount++; }, '50ms');

        tFn();
        tFn();
        assert.equal(throttledCount, 1);

        let active = 0;
        let maxActive = 0;
        const mapped = await mzr.mapLimit([1, 2, 3, 4, 5], 2, async (n) => {
            active++;
            maxActive = Math.max(maxActive, active);

            await mzr.wait(10);
            active--;

            return n * 10;
        });

        assert.deepEqual(mapped, [10, 20, 30, 40, 50]);
        assert.ok(maxActive <= 2);
    });

    it('object, validation, security, and timeAgo helpers work accurately', () => {
        assert.deepEqual(mzr.pick({ a: 1, b: 2, c: 3 }, ['a', 'c']), { a: 1, c: 3 });
        assert.deepEqual(mzr.omit({ a: 1, secret: 'x' }, ['secret']), { a: 1 });
        assert.deepEqual(
            mzr.groupBy([{ t: 'a', v: 1 }, { t: 'b', v: 2 }, { t: 'a', v: 3 }], 't'),
            { a: [{ t: 'a', v: 1 }, { t: 'a', v: 3 }], b: [{ t: 'b', v: 2 }] }
        );
        assert.deepEqual(mzr.unique([1, 1, 2, 3, 2]), [1, 2, 3]);
        assert.deepEqual(
            mzr.unique([{ id: 1 }, { id: 1 }, { id: 2 }], 'id'),
            [{ id: 1 }, { id: 2 }]
        );

        const orig = { a: { b: 1 } };
        const cloned = mzr.deepClone(orig);

        cloned.a.b = 99;
        assert.equal(orig.a.b, 1);

        const merged = mzr.deepMerge({ a: { x: 1 }, b: 2 }, { a: { y: 3 } });
        assert.deepEqual(merged, { a: { x: 1, y: 3 }, b: 2 });

        assert.equal(mzr.clamp(150, 0, 100), 100);
        assert.equal(mzr.clamp(-5, 0, 100), 0);
        assert.deepEqual(mzr.safeJsonParse('{"ok":true}'), { ok: true });
        assert.deepEqual(mzr.safeJsonParse('{bad', { fallback: true }), { fallback: true });

        assert.match(mzr.uuid(), /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
        assert.equal(mzr.hash('mzrjs').length, 64);
        assert.equal(mzr.mask('mzrdev@ozeldomain.com'), 'mz****@ozeldomain.com');
        assert.equal(mzr.mask('a@x.com'), '*@x.com');
        assert.equal(mzr.mask('ab@x.com'), 'a*@x.com');
        assert.equal(mzr.mask('1234567890'), '12******90');
        assert.equal(mzr.mask('1234567890', 3, 2, '#'), '123#####90');
        assert.equal(mzr.mask('mzrdev@x.com', { start: 1, char: '#' }), 'm#####@x.com');
        assert.equal(mzr.mask('mzrdev@x.com', { start: 2, end: 2, email: false }), 'mz********om');

        assert.equal(mzr.timeAgo(Date.now() - 120000), '2 minutes ago');
        assert.equal(mzr.timeAgo(Date.now() - 120000, 'tr'), '2 dakika önce');
        assert.equal(mzr.timeAgo(Date.now() - 120000, 'en'), '2 minutes ago');
        assert.equal(mzr.isEmail('dev@example.com'), true);
        assert.equal(mzr.isEmail('not-an-email'), false);
        assert.equal(mzr.isUrl('https://github.com/MZRCode/mzrjs'), true);
        assert.equal(mzr.isUrl('ftp://example.com'), false);
        assert.equal(mzr.escapeHtml('<script>"test"</script>'), '&lt;script&gt;&quot;test&quot;&lt;/script&gt;');
        assert.equal(mzr.unescapeHtml('&lt;b&gt;Hi &amp; Bye&lt;/b&gt;'), '<b>Hi & Bye</b>');
        assert.equal(mzr.stripHtml('<p>Hello <b>world</b></p>'), 'Hello world');
    });

    it('TTLCache, RateLimiter, stats, get/set, round, rgbToHex, parseEnv/loadEnv work', async () => {
        const cache = new mzr.TTLCache('40ms', 2);

        cache.set('a', 1).set('b', 2);
        assert.equal(cache.get('a'), 1);

        cache.set('c', 3);

        assert.equal(cache.has('b'), false);
        assert.equal(cache.get('a'), 1);
        assert.equal(cache.get('c'), 3);

        await mzr.wait(50);
        assert.equal(cache.get('a'), undefined);
        assert.equal(cache.size, 0);

        const limiter = new mzr.RateLimiter(2, '60ms');

        assert.equal(limiter.consume('ip1').allowed, true);
        const second = limiter.consume('ip1');

        assert.equal(second.allowed, true);
        assert.equal(second.remaining, 0);
        const third = limiter.consume('ip1');

        assert.equal(third.allowed, false);
        assert.ok(third.resetIn > 0);
        assert.equal(limiter.isLimited('ip1'), true);

        await mzr.wait(70);
        assert.equal(limiter.consume('ip1').allowed, true);

        const boundedLimiter = new mzr.RateLimiter(2, '1s', { maxKeys: 2 });

        boundedLimiter.consume('k1');
        boundedLimiter.consume('k2');
        boundedLimiter.consume('k3');
        assert.equal(boundedLimiter.size, 2);
        assert.equal(boundedLimiter.isLimited('k1'), false);

        assert.equal(mzr.sum([1, 2, 3, 4]), 10);
        assert.equal(mzr.sum([]), 0);
        assert.equal(mzr.average([2, 4, 6]), 4);
        assert.equal(mzr.min([5, 1, 9]), 1);
        assert.equal(mzr.max([5, 1, 9]), 9);
        assert.equal(mzr.median([10, 2, 6]), 6);
        assert.equal(mzr.median([1, 2, 3, 4]), 2.5);
        assert.equal(mzr.round(0.1 + 0.2, 2), 0.3);
        assert.equal(mzr.round(1.005, 2), 1.01);

        const obj = { user: { items: [{ name: 'A' }] } };

        assert.equal(mzr.get(obj, 'user.items[0].name'), 'A');
        assert.equal(mzr.get(obj, 'user.missing', 'fallback'), 'fallback');

        mzr.set(obj, 'user.items[1].name', 'B');

        assert.equal(obj.user.items[1].name, 'B');
        assert.throws(() => mzr.set({}, '__proto__.polluted', true));

        assert.equal(mzr.rgbToHex(255, 136, 0), '#ff8800');
        assert.equal(mzr.rgbToHex({ r: 0, g: 170, b: 255 }), '#00aaff');

        const envParsed = mzr.parseEnv('# comment\nPORT=3000\nexport API_KEY="abc\\n123"\nHOST=localhost # inline');
        assert.deepEqual(envParsed, { PORT: '3000', API_KEY: 'abc\n123', HOST: 'localhost' });

        const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mzrjs-env-'));

        try {
            const envPath = path.join(tmpDir, '.env');

            fs.writeFileSync(envPath, 'MZR_TEST_VAR=hello_env\n');
            const loaded = mzr.loadEnv(envPath);

            assert.equal(loaded.MZR_TEST_VAR, 'hello_env');
            assert.equal(process.env.MZR_TEST_VAR, 'hello_env');
        } finally {
            delete process.env.MZR_TEST_VAR;

            fs.rmSync(tmpDir, { recursive: true, force: true });
        }
    });

    it('Cooldown tracks keys and expires', async () => {
        const cd = new mzr.Cooldown('40ms');

        assert.equal(cd.has('u1'), false);
        cd.set('u1');
        assert.equal(cd.has('u1'), true);
        assert.ok(cd.remaining('u1') > 0);
        assert.equal(cd.size, 1);

        await mzr.wait(50);

        assert.equal(cd.has('u1'), false);
        assert.equal(cd.remaining('u1'), 0);
        assert.equal(cd.size, 0);
    });

    it('string and formatting helpers work with Turkish characters', () => {
        assert.equal(mzr.slugify('Şeker Portakalı 2026!'), 'seker-portakali-2026');
        assert.equal(mzr.camelCase('hello_world-app 2'), 'helloWorldApp2');
        assert.equal(mzr.pascalCase('hello_world-app'), 'HelloWorldApp');
        assert.equal(mzr.snakeCase('helloWorldApp'), 'hello_world_app');
        assert.equal(mzr.kebabCase('helloWorldApp'), 'hello-world-app');
        assert.equal(mzr.similarity('hello', 'hello'), 1);
        assert.equal(mzr.similarity('hello', 'hallo'), 0.8);
        assert.equal(mzr.similarity('Hello', 'hello', { caseSensitive: false }), 1);
        assert.equal(mzr.capitalize('hello'), 'Hello');
        assert.equal(mzr.capitalize('istanbul', 'tr-TR'), 'İstanbul');
        assert.equal(mzr.truncate('Merhaba dünya', 10), 'Merhaba...');
        assert.equal(mzr.formatBytes(0), '0 B');
        assert.equal(mzr.formatBytes(1048576), '1 MB');
        assert.equal(mzr.parseBytes('10 MB'), 10485760);
        assert.equal(mzr.parseBytes('1.5 KB'), 1536);
        assert.equal(mzr.progressBar(50, 100, { length: 10 }), '█████░░░░░ 50%');
        assert.deepEqual(mzr.splitMessage('aaa\nbbb\nccc', { maxLength: 7 }), ['aaa\nbbb', 'ccc']);
    });

    it('array and color helpers work accurately', () => {
        assert.deepEqual(mzr.chunk([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);

        const original = [1, 2, 3, 4, 5];
        const shuffled = mzr.shuffle(original);

        assert.equal(shuffled.length, 5);
        assert.deepEqual([...shuffled].sort(), [1, 2, 3, 4, 5]);
        assert.ok(original.includes(mzr.randomItem(original)));

        const picked = mzr.weightedRandom([
            { item: 'never', weight: 0 },
            { item: 'always', weight: 10 },
        ]);

        assert.equal(picked, 'always');

        const page = mzr.paginate([1, 2, 3, 4, 5], 2, 2);
        assert.deepEqual(page, {
            items: [3, 4],
            page: 2,
            perPage: 2,
            totalItems: 5,
            totalPages: 3,
            hasNext: true,
            hasPrev: true,
        });

        assert.match(mzr.randomHex(), /^#[0-9a-f]{6}$/);
        assert.deepEqual(mzr.hexToRgb('#ff8800'), { r: 255, g: 136, b: 0 });
        assert.deepEqual(mzr.hexToRgb('0af'), { r: 0, g: 170, b: 255 });
    });

    it('supports ESM, subpath exports, and browser entry', async () => {
        const esm = await import('../file/export.mjs');

        assert.equal(esm.default.version, pkg.version);
        assert.equal(esm.slugify('Çalışma'), 'calisma');
        assert.equal(esm.timestamp(1706218604000, 'R'), '<t:1706218604:R>');
        assert.equal(typeof esm.Cooldown, 'function');
        assert.equal(typeof esm.TTLCache, 'function');
        assert.equal(typeof esm.RateLimiter, 'function');
        assert.equal(typeof esm.retry, 'function');

        const timeCjs = require(`${pkg.name}/time`);
        const asyncEsm = await import(`${pkg.name}/async`);
        const stringEsm = await import(`${pkg.name}/string`);
        const mathEsm = await import(`${pkg.name}/math`);
        const objectEsm = await import(`${pkg.name}/object`);

        assert.equal(timeCjs.ms('1m'), 60000);
        assert.equal(typeof asyncEsm.RateLimiter, 'function');
        assert.equal(stringEsm.camelCase('hello_world'), 'helloWorld');
        assert.equal(mathEsm.parseBytes('1 KB'), 1024);
        assert.equal(objectEsm.get({ a: { b: 42 } }, 'a.b'), 42);

        const browserCjs = require('../file/browser.js');
        const browserEsm = await import('../file/browser.mjs');

        assert.equal(browserCjs.AntiCrash, undefined);
        assert.equal(browserCjs.loadEnv, undefined);
        assert.equal(browserCjs.ms('2s'), 2000);
        assert.equal(browserEsm.rgbToHex(255, 0, 0), '#ff0000');
    });

    it('versionCheck caches checks for 1 hour', async () => {
        const { versionCheck, VERSION_CHECK_INTERVAL_MS } = require('../Utils/versionCheck');
        assert.equal(VERSION_CHECK_INTERVAL_MS, 3600000);

        const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mzrjs-vc-'));
        const cacheFile = path.join(tmpDir, 'cache.json');
        let fetchCount = 0;

        try {
            const fetcher = async () => {
                fetchCount++;

                return { version: '9.9.9' };
            };

            const origWarn = console.warn;
            const warns = [];

            console.warn = (msg) => warns.push(String(msg));

            try {
                const t0 = 1_700_000_000_000;
                const didCheck1 = await versionCheck('1.2.0', { force: true, cacheFile, fetcher, now: t0 });

                assert.equal(didCheck1, true);
                assert.equal(fetchCount, 1);
                assert.equal(warns.length, 1);

                const didCheck2 = await versionCheck('1.2.0', { force: true, cacheFile, fetcher, now: t0 + 30 * 60 * 1000 });

                assert.equal(didCheck2, false);
                assert.equal(fetchCount, 1);

                const didCheck3 = await versionCheck('1.2.0', { force: true, cacheFile, fetcher, now: t0 + 61 * 60 * 1000 });

                assert.equal(didCheck3, true);
                assert.equal(fetchCount, 2);
            } finally {
                console.warn = origWarn;
            }
        } finally {
            fs.rmSync(tmpDir, { recursive: true, force: true });
        }
    });

    it('CLI runs core commands cleanly', () => {
        const cliPath = path.join(__dirname, '..', 'bin', 'cli.js');
        const runCli = (args) => execFileSync(process.execPath, [cliPath, ...args], { encoding: 'utf8' }).trim();

        assert.equal(runCli(['--version']), pkg.version);
        assert.equal(runCli(['ms', '1h 30m']), '5400000');
        assert.match(runCli(['uuid']), /^[0-9a-f-]{36}$/i);
        assert.equal(runCli(['pass', '12']).length, 12);
        assert.match(runCli(['code', '8', '4']), /^[A-Z0-9]{4}-[A-Z0-9]{4}$/);
        assert.equal(runCli(['hash', 'sha256', 'mzrjs']).length, 64);
    });
});