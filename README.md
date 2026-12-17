<div align="center">
  <p>
    <a href="https://js.mzrdev.com/" target="_blank"><img width="460" src="https://www.mzrdev.com/modules/MZRjs.png" alt="MZRjs"></a>
  </p>
  <p>
    <strong>Zero-dependency JavaScript &amp; Node.js utility toolkit.</strong><br>
    CommonJS, ESM &amp; Browser ready &middot; TypeScript definitions included.
  </p>
  <p>
    <a href="https://nodei.co/npm/mzrjs/"><img src="https://nodei.co/npm/mzrjs.png?downloads=true&stars=true" alt="NPM info" /></a>
  </p>
  <p>
    <img src="https://img.shields.io/npm/dt/mzrjs?style=for-the-badge" alt="Total Downloads">
    <img src="https://img.shields.io/npm/dw/mzrjs?style=for-the-badge" alt="Weekly Downloads">
    <img src="https://img.shields.io/npm/dm/mzrjs?style=for-the-badge" alt="Monthly Downloads">
  </p>
  <p>
    <img src="https://img.shields.io/npm/v/mzrjs?style=for-the-badge" alt="Version">
    <img src="https://img.shields.io/npm/l/mzrjs?style=for-the-badge" alt="License">
    <a href="https://js.mzrdev.com/" target="_blank"><img alt="Docs" src="https://img.shields.io/badge/Docs-js.mzrdev.com-5865F2?style=for-the-badge"></a>
    <a href="https://discord.gg/ktVdQYrtXF" target="_blank"><img alt="Discord" src="https://img.shields.io/badge/Discord-%20Support%20Server-7289da?style=for-the-badge&logo=discord"></a>
  </p>
</div>

---

## Install & Import

```bash
npm install mzrjs
```

```js
// CommonJS
const mzr = require('mzrjs');
const { ms, retry, slugify, AntiCrash } = require('mzrjs');

// ES Modules & Subpaths
import mzr, { ms, retry, slugify, TTLCache } from 'mzrjs';
import { ms, timestamp } from 'mzrjs/time';
import { pick, get, set } from 'mzrjs/object';
```

Subpaths: `mzrjs/time`, `mzrjs/async`, `mzrjs/string`, `mzrjs/math`, `mzrjs/object` · CLI: `npx mzrjs --help` · Docs: [js.mzrdev.com](https://js.mzrdev.com/)

# Features

```js
const mzr = require('mzrjs');
const { AntiCrash } = require('mzrjs');

mzr.version // '1.2.1'

// Time & Async
mzr.ms('1h 30m') // 5400000 (supports EN & TR)
mzr.timestamp(Date.now(), 'R') // '<t:1706218589:R>'
mzr.timeAgo(Date.now() - 120000) // '2 minutes ago' (EN & TR)
await mzr.wait('500ms') // Async sleep
await mzr.retry(fn, { attempts: 3, delay: '200ms' }) // Auto-retry
new mzr.Cooldown('10s') // Key cooldown tracker
new mzr.TTLCache('5m', 500) // In-memory TTL + LRU cache
new mzr.RateLimiter(5, '1m') // Sliding-window rate limiter

// Strings, Validation & HTML
mzr.slugify('Şeker Portakalı 2026!') // 'seker-portakali-2026'
mzr.mask('mzrdev@custom.io') // 'mz****@custom.io'
mzr.similarity('hello', 'hallo') // 0.8
mzr.progressBar(45, 100) // '███████░░░░░░░░ 45%'
mzr.isEmail('dev@example.com') // true

// Math, Bytes & Colors
mzr.calculate(20, 200) // 10
mzr.shortNumber(112394) // '112.39K'
mzr.formatBytes(1048576) // '1 MB'
mzr.rgbToHex(255, 136, 0) // '#ff8800'

// Objects, Arrays & Env
mzr.get(user, 'profile.tags[0]', 'none') // Safe nested read
mzr.paginate(items, 2, 10) // Paginated slice + metadata
mzr.parseEnv('PORT=3000') // { PORT: '3000' }

// Security, Node.js & Discord
mzr.generatePassword({ length: 16, numbers: true }) // Secure password
mzr.generateCode({ length: 16, range: 4 }) // 'UHAP-SAQX-ZNVT-QWJS'
mzr.uuid() // RFC 4122 v4 UUID
new AntiCrash().start() // Prevents unhandled errors from crashing
mzr.analyzeModuleUsage() // Finds used and unused modules
mzr.tdk('kelime') // Turkish TDK dictionary lookup
```

If you have any questions, you can join our [Discord server](https://discord.gg/ktVdQYrtXF).

# Examples

## Time & Duration

```js
const { ms, timestamp, timeAgo } = require('mzrjs'); // or 'mzrjs/time'

// EN units: ms, s, m, h, d, w, mo, y
// TR units: ms, sn, dk, sa, g, hf, ay, y
ms('1.5m') // 90000
ms('1h 30m 10s') // 5410000
ms('1sa 30dk') // 5400000
ms('1y', { accurateYear: true }) // 31556952000

ms(90300) // '1 minute 30 seconds'
ms(90300, { short: true }) // '1m 30s'
ms(90300, { lang: 'tr' }) // '1 dakika 30 saniye'
ms(90300, { lang: 'tr', short: true }) // '1dk 30sn'
ms(90300, { units: ['ms', 's', 'm'] }) // '1 minute 30 seconds 300 milliseconds'
ms(2682061000, { short: true, largest: 2 }) // '31d 1h'

// Unix seconds & Discord timestamps (styles: t, T, d, D, f, F, R)
timestamp(1706218589689) // 1706218589
timestamp(1706218589689, 'R') // '<t:1706218589:R>'

// Relative time (EN & TR)
timeAgo(Date.now() - 120000) // '2 minutes ago'
timeAgo(Date.now() - 120000, 'tr') // '2 dakika önce'
```

## Async, Cache & Rate Control

```js
const {
  wait, retry, withTimeout, debounce, throttle, mapLimit,
  Cooldown, TTLCache, RateLimiter
} = require('mzrjs'); // or 'mzrjs/async'

await wait('500ms'); // or wait(500)

const data = await retry(() => fetchData(), {
  attempts: 3, // default: 3
  delay: '200ms', // default: 0
  backoff: 2 // exponential multiplier, default: 1
});

const result = await withTimeout(longTask(), '5s', 'Timed out');

const onInput = debounce((q) => search(q), '300ms');
onInput.cancel(); // cancel pending call

const onClick = throttle(() => submit(), '1s');
const responses = await mapLimit(urls, 3, (url) => fetch(url));

// Per-key cooldown tracker
const cd = new Cooldown('10s');
cd.set('user_1');
cd.has('user_1'); // true
cd.remaining('user_1'); // remaining ms

// In-memory cache with TTL & LRU eviction (maxSize: 500)
const cache = new TTLCache('5m', 500);
cache.set('session:1', { role: 'admin' }).get('session:1');

// Sliding-window rate limiter (default maxKeys: 10000)
const limiter = new RateLimiter(5, '1m', { maxKeys: 10000 });
const { allowed, remaining, resetIn } = limiter.consume('ip_1');
```

## Strings, Validation & HTML

```js
const {
  slugify, camelCase, pascalCase, snakeCase, kebabCase,
  capitalize, truncate, similarity, mask,
  splitMessage, progressBar, isEmail, isUrl,
  escapeHtml, unescapeHtml, stripHtml
} = require('mzrjs'); // or 'mzrjs/string'

slugify('Şeker Portakalı 2026!'); // 'seker-portakali-2026'
camelCase('hello_world-app'); // 'helloWorldApp'
pascalCase('hello_world-app'); // 'HelloWorldApp'
snakeCase('helloWorldApp'); // 'hello_world_app'
kebabCase('helloWorldApp'); // 'hello-world-app'
capitalize('istanbul', 'tr-TR'); // 'İstanbul'
truncate('Merhaba dünya', 10); // 'Merhaba...'

// Levenshtein similarity (0 to 1)
similarity('hello', 'hallo'); // 0.8
similarity('Hello', 'hello', { caseSensitive: false }); // 1

// Mask emails (any domain) or general strings
mask('mzrdev@custom.io'); // 'mz****@custom.io'
mask('mzrdev@custom.io', { start: 1, char: '#' }); // 'm#####@custom.io'
mask('1234567890', 2, 2); // '12******90'

// Messaging & progress bar
splitMessage('aaa\nbbb\nccc', { maxLength: 7, char: '\n' }); // ['aaa\nbbb', 'ccc']
progressBar(45, 100); // '███████░░░░░░░░ 45%'

// Validation & HTML
isEmail('dev@example.com'); // true
isUrl('https://js.mzrdev.com'); // true
escapeHtml('<script>"hi"</script>'); // '&lt;script&gt;&quot;hi&quot;&lt;/script&gt;'
unescapeHtml('&lt;b&gt;Hi&lt;/b&gt;'); // '<b>Hi</b>'
stripHtml('<p>Hello <b>world</b></p>'); // 'Hello world'
```

## Math, Bytes & Colors

```js
const {
  calculate, random, clamp, round,
  sum, average, min, max, median,
  shortNumber, formatNumber, formatBytes, parseBytes,
  randomHex, hexToRgb, rgbToHex
} = require('mzrjs'); // or 'mzrjs/math'

calculate(20, 200); // 10 (percentage of 20 in 200)
random(5, 10); // inclusive random integer between 5 and 10
clamp(150, 0, 100); // 100
round(0.1 + 0.2, 2); // 0.3

sum([1, 2, 3, 4]); // 10
average([2, 4, 6]); // 4
min([5, 1, 9]); // 1
max([5, 1, 9]); // 9
median([10, 2, 6]); // 6

shortNumber(112394); // '112.39K'
formatNumber(12381248125); // '12.381.248.125'
formatBytes(1048576); // '1 MB'
parseBytes('10 MB'); // 10485760

randomHex(); // '#3a9f1c'
hexToRgb('#ff8800'); // { r: 255, g: 136, b: 0 }
rgbToHex(255, 136, 0); // '#ff8800'
rgbToHex({ r: 0, g: 170, b: 255 }); // '#00aaff'
```

## Objects, Arrays & Env

```js
const {
  get, set, pick, omit, deepClone, deepMerge,
  groupBy, unique, chunk, shuffle, randomItem, weightedRandom, paginate,
  safeJsonParse, parseEnv, loadEnv
} = require('mzrjs'); // all except loadEnv also in 'mzrjs/object'

const user = { profile: { tags: ['js', 'node'] }, password: 'secret' };

get(user, 'profile.tags[0]', 'none'); // 'js'
set(user, 'profile.role', 'admin'); // safely sets nested path
pick(user, ['profile']); // { profile: { tags: ['js', 'node'], role: 'admin' } }
omit(user, ['password']); // { profile: { tags: ['js', 'node'], role: 'admin' } }

const copy = deepClone(user);
const merged = deepMerge({ a: { x: 1 } }, { a: { y: 2 } }); // { a: { x: 1, y: 2 } }

groupBy([{ role: 'admin' }, { role: 'user' }], 'role');
unique([{ id: 1 }, { id: 1 }, { id: 2 }], 'id'); // [{ id: 1 }, { id: 2 }]
chunk([1, 2, 3, 4, 5], 2); // [[1, 2], [3, 4], [5]]
shuffle([1, 2, 3, 4]); // non-mutating random order
randomItem(['a', 'b', 'c']); // random element
weightedRandom([{ item: 'Common', weight: 80 }, { item: 'Rare', weight: 20 }]);

paginate([1, 2, 3, 4, 5], 2, 2);
// { items: [3, 4], page: 2, perPage: 2,
//   totalItems: 5, totalPages: 3, hasNext: true, hasPrev: true }

safeJsonParse('invalid', { ok: false }); // { ok: false }
parseEnv('PORT=3000\nHOST=localhost # comment'); // { PORT: '3000', HOST: 'localhost' }
loadEnv('.env', { override: false }); // Node.js: populates process.env
```

## Security & Generators

```js
const { generatePassword, generateCode, uuid, hash } = require('mzrjs');

// generatePassword defaults:
// { length: 15, numbers: false, symbols: false, lowercase: true,
//   uppercase: true, excludeSimilarCharacters: false,
//   allLowercase: false, allUppercase: false }
generatePassword(); // 'uHApSAqxZnVTQwJ'
generatePassword({ length: 16, numbers: true, symbols: true });
generatePassword({ length: 8, numbers: true, lowercase: false, uppercase: false });
generatePassword({ length: 16, excludeSimilarCharacters: true, allLowercase: true });

// generateCode defaults:
// { length: 16, range: 4, symbol: '-', numbers: false,
//   lowercase: true, uppercase: true, allUppercase: true }
generateCode(); // 'UHAP-SAQX-ZNVT-QWJS'
generateCode({ length: 16, range: 4, numbers: true }); // 'AHE7-7FEX-1DWG-6PHQ'
generateCode({ length: 8, range: 2, symbol: '/', allLowercase: true }); // 'as/ws/oy/ku'

uuid(); // '550e8400-e29b-41d4-a716-446655440000' (RFC 4122 v4)
hash('mzrjs', 'sha256'); // Node.js: SHA-256 hex digest
```

## Node.js, Discord & TDK

```js
const { AntiCrash, analyzeModuleUsage, mcmotd, tdk } = require('mzrjs');

// AntiCrash: catches uncaughtException, unhandledRejection, warning
// Zero deps for console / onError; optional ansi-colors & discord.js
const guard = new AntiCrash().start(); // console logging only
new AntiCrash({ onError: (err, src) => myLogger(src, err) }).start();
new AntiCrash({ url: 'DISCORD_WEBHOOK_URL' }).setShow().start(); // console + webhook
new AntiCrash({ url: 'DISCORD_WEBHOOK_URL' })
  .setHide('console')
  .setShow('webhook')
  .start(); // webhook only
guard.stop(); // detach process listeners

// Scan project dependencies (CJS & ESM, zero external deps)
const usages = analyzeModuleUsage();
// { usedModules, hiddenModules, unusedModules, hiddenUnusedModules }

// Minecraft server banner URL
mcmotd('play.example.net');
// 'http://status.mclive.eu/play.example.net/play.example.net/25565/banner.png'

// Turkish TDK word lookup (sozluk.gov.tr)
const res = await tdk('kelime');
// { onay: true, not: null, kelime: 'kelime',
//   ilkHarf: 'k', sonHarf: 'e', lisan: 'Arapça kelime' }
```

## CLI

```bash
npx mzrjs --help
npx mzrjs analyze            # find used & unused dependencies
npx mzrjs pass 20            # generate 20-char password
npx mzrjs code 16 4          # grouped code (e.g. AHE7-7FEX-1DWG-6PHQ)
npx mzrjs uuid               # RFC 4122 v4 UUID
npx mzrjs ms "1h 30m"        # 5400000
npx mzrjs timestamp R        # <t:...:R>
npx mzrjs hash sha256 hello  # SHA-256 hex digest
```


## Contact & Support

Full documentation: [js.mzrdev.com](https://js.mzrdev.com/) &middot; Support: [Discord server](https://discord.gg/ktVdQYrtXF)

[![Discord Server](https://api.weblutions.com/discord/invite/ktVdQYrtXF)](https://discord.gg/ktVdQYrtXF)