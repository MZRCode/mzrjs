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

// ES Modules & Subpath imports
import { ms, retry, slugify, TTLCache } from 'mzrjs';
import { ms, timestamp } from 'mzrjs/time';
import { pick, get, set } from 'mzrjs/object';
```

> **Subpaths available:** `mzrjs/time`, `mzrjs/async`, `mzrjs/string`, `mzrjs/math`, `mzrjs/object` &middot; **CLI:** `npx mzrjs --help` &middot; **Docs:** [js.mzrdev.com](https://js.mzrdev.com/)

---

## Quick Reference
Click any category below to view examples and options.

<details open>
<summary><strong>Time, Async &amp; Rate Control</strong> - <code>ms</code>, <code>timestamp</code>, <code>timeAgo</code>, <code>wait</code>, <code>retry</code>, <code>withTimeout</code>, <code>debounce</code>, <code>throttle</code>, <code>mapLimit</code>, <code>Cooldown</code>, <code>TTLCache</code>, <code>RateLimiter</code></summary>

| API | Description | Example |
|---|---|---|
| `ms(val, opts?)` | Parse or format durations (`en` / `tr`) | `mzr.ms('1h 30m')` → `5400000` |
| `timestamp(ms?, style?)` | Unix seconds or Discord `<t:...:style>` | `mzr.timestamp(Date.now(), 'R')` |
| `timeAgo(date, lang?)` | Human-readable relative time (`en` / `tr`) | `mzr.timeAgo(Date.now() - 120000)` → `'2 minutes ago'` |
| `wait(duration)` | Async sleep (`ms` number or duration string) | `await mzr.wait('500ms')` |
| `retry(fn, opts?)` | Retry sync/async calls with backoff | `await mzr.retry(fn, { attempts: 3, delay: '200ms', backoff: 2 })` |
| `withTimeout(p, dur, msg?)` | Reject promise if it exceeds duration | `await mzr.withTimeout(task, '5s')` |
| `debounce(fn, delay)` | Delay execution until calls settle (`.cancel()`) | `const d = mzr.debounce(fn, '300ms')` |
| `throttle(fn, delay)` | Limit execution frequency | `const t = mzr.throttle(fn, '1s')` |
| `mapLimit(arr, n, fn)` | Run async mapper with max concurrency | `await mzr.mapLimit(urls, 3, fetchUrl)` |
| `Cooldown` | In-memory key cooldown tracker | `const cd = new mzr.Cooldown('10s')` |
| `TTLCache` | In-memory cache with TTL & LRU `maxSize` | `const cache = new mzr.TTLCache('5m', 500)` |
| `RateLimiter` | Sliding-window rate limiter | `const rl = new mzr.RateLimiter(5, '1m')` |

```js
// ms() examples
mzr.ms('1.5m') // 90000
mzr.ms('1y', { accurateYear: true }) // 31556952000
mzr.ms(90300) // '1 minute 30 seconds'
mzr.ms(90300, { short: true }) // '1m 30s'
mzr.ms(2682061000, { short: true, largest: 2 }) // '31d 1h'
mzr.ms(90300, { lang: 'tr', short: true }) // '1dk 30sn'

// timestamp() examples
mzr.timestamp(1706218589689) // 1706218589
mzr.timestamp(1706218589689, 'R') // '<t:1706218589:R>' (styles: t, T, d, D, f, F, R)

// Cooldown, TTLCache & RateLimiter
const cd = new mzr.Cooldown('10s');
cd.set('user_1'); cd.has('user_1'); cd.remaining('user_1');

const cache = new mzr.TTLCache('5m', 100);
cache.set('key', { ok: true }).get('key');

const limiter = new mzr.RateLimiter(5, '1m', { maxKeys: 10000 });
const { allowed, remaining, resetIn } = limiter.consume('ip_1');
```

</details>

<details>
<summary><strong>String, Validation &amp; HTML</strong> - <code>slugify</code>, <code>camelCase</code>, <code>pascalCase</code>, <code>snakeCase</code>, <code>kebabCase</code>, <code>similarity</code>, <code>capitalize</code>, <code>truncate</code>, <code>mask</code>, <code>splitMessage</code>, <code>progressBar</code>, <code>isEmail</code>, <code>isUrl</code>, <code>escapeHtml</code>, <code>unescapeHtml</code>, <code>stripHtml</code></summary>

| API | Description | Example |
|---|---|---|
| `slugify(str)` | URL-friendly slug (normalizes accents) | `mzr.slugify('Hello World 2026!')` → `'hello-world-2026'` |
| `camelCase(str)` | Convert to camelCase | `mzr.camelCase('hello_world-app')` → `'helloWorldApp'` |
| `pascalCase(str)` | Convert to PascalCase | `mzr.pascalCase('hello_world')` → `'HelloWorld'` |
| `snakeCase(str)` | Convert to snake_case | `mzr.snakeCase('helloWorld')` → `'hello_world'` |
| `kebabCase(str)` | Convert to kebab-case | `mzr.kebabCase('helloWorld')` → `'hello-world'` |
| `similarity(a, b, opts?)` | Levenshtein similarity score (`0` to `1`) | `mzr.similarity('hello', 'hallo')` → `0.8` |
| `capitalize(str, locale?)` | Uppercase first character | `mzr.capitalize('hello')` → `'Hello'` |
| `truncate(str, len?, suffix?)` | Truncate text cleanly | `mzr.truncate('Hello world', 8)` → `'Hello...'` |
| `mask(str, optsOrStart?, end?, char?)` | Mask emails (any domain) or strings | `mzr.mask('mzrdev@custom.io')` → `'mz****@custom.io'` |
| `splitMessage(str, opts?)` | Split long text without breaking lines | `mzr.splitMessage(text, { maxLength: 2000 })` |
| `progressBar(cur, total, opts?)` | Render text progress bar | `mzr.progressBar(45, 100)` → `'███████░░░░░░░░ 45%'` |
| `isEmail(str)` / `isUrl(str)` | Validate email / HTTP(S) URL | `mzr.isEmail('dev@example.com')` → `true` |
| `escapeHtml` / `unescapeHtml` / `stripHtml` | Sanitize, decode, or strip HTML | `mzr.stripHtml('<p>Hello</p>')` → `'Hello'` |

</details>

<details>
<summary><strong>Math, Stats, Bytes &amp; Colors</strong> - <code>calculate</code>, <code>random</code>, <code>clamp</code>, <code>round</code>, <code>sum</code>, <code>average</code>, <code>min</code>, <code>max</code>, <code>median</code>, <code>shortNumber</code>, <code>formatNumber</code>, <code>formatBytes</code>, <code>parseBytes</code>, <code>randomHex</code>, <code>hexToRgb</code>, <code>rgbToHex</code></summary>

| API | Description | Example |
|---|---|---|
| `calculate(a, b)` | Percentage of `a` in `b` | `mzr.calculate(20, 200)` → `10` |
| `random(min, max)` | Inclusive random integer | `mzr.random(5, 10)` → `7` |
| `clamp(val, min, max)` | Clamp number within bounds | `mzr.clamp(150, 0, 100)` → `100` |
| `round(val, decimals?)` | Precision-safe decimal rounding | `mzr.round(0.1 + 0.2, 2)` → `0.3` |
| `sum` / `average` / `min` / `max` / `median` | Numeric array statistics | `mzr.median([10, 2, 6])` → `6` |
| `shortNumber(n, locale?)` | Compact number notation | `mzr.shortNumber(112394)` → `'112.39K'` |
| `formatNumber(n)` | Dot-separated thousands | `mzr.formatNumber(12381248125)` → `'12.381.248.125'` |
| `formatBytes(b, dec?)` | Bytes to readable size | `mzr.formatBytes(1048576)` → `'1 MB'` |
| `parseBytes(str)` | Size string to bytes | `mzr.parseBytes('10 MB')` → `10485760` |
| `randomHex()` | Random `#rrggbb` color | `mzr.randomHex()` → `'#3a9f1c'` |
| `hexToRgb(hex)` / `rgbToHex(r, g, b)` | Convert between HEX and RGB | `mzr.rgbToHex(255, 136, 0)` → `'#ff8800'` |

</details>

<details>
<summary><strong>Objects, Arrays &amp; Env</strong> - <code>get</code>, <code>set</code>, <code>pick</code>, <code>omit</code>, <code>groupBy</code>, <code>unique</code>, <code>chunk</code>, <code>shuffle</code>, <code>randomItem</code>, <code>weightedRandom</code>, <code>paginate</code>, <code>deepClone</code>, <code>deepMerge</code>, <code>safeJsonParse</code>, <code>parseEnv</code>, <code>loadEnv</code></summary>

| API | Description | Example |
|---|---|---|
| `get(obj, path, fallback?)` | Safe nested dot/bracket read | `mzr.get(user, 'profile.tags[0]', 'none')` |
| `set(obj, path, value)` | Safe nested dot/bracket write | `mzr.set(cfg, 'server.port', 3000)` |
| `pick(obj, keys)` / `omit(obj, keys)` | Select or exclude object keys | `mzr.omit(user, ['password'])` |
| `groupBy(arr, keyOrFn)` | Group array items | `mzr.groupBy(items, 'category')` |
| `unique(arr, keyOrFn?)` | Deduplicate primitives or objects | `mzr.unique(users, 'id')` |
| `chunk(arr, size)` | Split array into chunks | `mzr.chunk([1, 2, 3, 4], 2)` → `[[1, 2], [3, 4]]` |
| `shuffle(arr)` / `randomItem(arr)` | Non-mutating shuffle / random pick | `mzr.randomItem(['a', 'b', 'c'])` |
| `weightedRandom(items)` | Weighted random selection | `mzr.weightedRandom([{ item: 'A', weight: 80 }, { item: 'B', weight: 20 }])` |
| `paginate(arr, page?, perPage?)` | Paginate array with metadata | `mzr.paginate(list, 2, 10)` |
| `deepClone(val)` / `deepMerge(t, ...s)` | Deep copy & prototype-safe merge | `mzr.deepMerge(defaults, userConfig)` |
| `safeJsonParse(str, fallback?)` | Non-throwing `JSON.parse` | `mzr.safeJsonParse(raw, {})` |
| `parseEnv(str)` / `loadEnv(path?, opts?)` | Parse or load `.env` without `dotenv` | `mzr.loadEnv('.env')` |

</details>

<details>
<summary><strong>Security &amp; Generators</strong> - <code>generatePassword</code>, <code>generateCode</code>, <code>uuid</code>, <code>hash</code></summary>

| Option (`generatePassword` / `generateCode`) | Description | Default |
|---|---|---|
| `length` | Output character length | `15` / `16` |
| `range` *(code only)* | Group interval length | `4` |
| `symbol` *(code only)* | Group separator | `'-'` |
| `numbers` | Include digits `0-9` | `false` |
| `lowercase` / `uppercase` | Include `a-z` / `A-Z` | `true` / `true` |
| `symbols` *(password only)* | Boolean or custom symbol string | `false` |
| `excludeSimilarCharacters` | Exclude `i, l, L, I, |, `, o, O, 0` | `false` |
| `allLowercase` / `allUppercase` | Force entire output casing | `false` / `false` (`true` in code) |

```js
mzr.generatePassword({ length: 16, numbers: true, symbols: true });
mzr.generateCode({ length: 16, range: 4, numbers: true }); // 'AHE7-7FEX-1DWG-6PHQ'
mzr.uuid(); // RFC 4122 v4 UUID
mzr.hash('mzrjs', 'sha256'); // SHA-256 hex digest (Node.js)
```

</details>

<details>
<summary><strong>Node.js, Discord &amp; Regional Tools</strong> - <code>AntiCrash</code>, <code>analyzeModuleUsage</code>, <code>mcmotd</code>, <code>tdk</code></summary>

#### AntiCrash
Catches `uncaughtException`, `unhandledRejection`, `uncaughtExceptionMonitor`, and `warning` so your app stays online.
- Works out of the box with zero dependencies (`new mzr.AntiCrash().start()`).
- Optional `ansi-colors` for colored logs (`npm i ansi-colors`) and `discord.js` for webhook embeds (`npm i discord.js`).

```js
const { AntiCrash } = require('mzrjs');

const guard = new AntiCrash().start(); // Console logging only (call guard.stop() to detach listeners)
new AntiCrash({ onError: (err, source) => myLogger(source, err) }).start(); // Custom error callback
new AntiCrash({ url: 'DISCORD_WEBHOOK_URL' }).setHide().start(); // Console + Webhook
new AntiCrash({ url: 'DISCORD_WEBHOOK_URL' }).setHide('console').setShow('webhook').start(); // Webhook only
```

#### Analyze Module Usage &amp; Minecraft
```js
const usages = mzr.analyzeModuleUsage(); // { usedModules, hiddenModules, unusedModules, hiddenUnusedModules }
mzr.mcmotd('play.example.net'); // Minecraft server banner URL
```

#### TDK Word Lookup *(Turkish)*
```js
mzr.tdk('kelime').then((res) => {
  console.log(res); // { onay: true, not: null, kelime: 'kelime', ilkHarf: 'k', sonHarf: 'e', lisan: 'Arapça kelime' }
});
```

</details>

---

If you have any questions or feedback, join our [Discord server](https://discord.gg/ktVdQYrtXF).