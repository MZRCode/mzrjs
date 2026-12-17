'use strict';

let randomIndex;
let randomBytes;

function getRandomBytes(size) {
  if (typeof globalThis !== 'undefined' && globalThis.crypto && typeof globalThis.crypto.getRandomValues === 'function') {
    const buf = new Uint8Array(size);

    globalThis.crypto.getRandomValues(buf);
    return buf;
  };

  return require('crypto').randomBytes(size);
}

function randomValue() {
  if (randomIndex === undefined || randomIndex >= randomBytes.length) {
    randomIndex = 0;
    randomBytes = getRandomBytes(256);
  };

  const result = randomBytes[randomIndex];
  randomIndex += 1;

  return result;
}

function randomNumber(max) {
  let rand = randomValue();

  while (rand >= 256 - (256 % max)) {
    rand = randomValue();
  }

  return rand % max;
}

function generate(length, words) {
  let password = '';
  const poolLength = words.length;

  for (let i = 0; i < length; i++) {
    password += words[randomNumber(poolLength)];
  }

  return password;
}

const s = 1000;
const m = s * 60;
const h = m * 60;
const d = h * 24;
const w = d * 7;
const mo = d * 30;
const y = d * 365;
const yAccurate = d * 365.2425;

const DEFAULT_UNITS = [
  'y', 'year', 'years', 'yr', 'yrs', 'yıl', 'yil',
  'mo', 'month', 'months', 'ay',
  'w', 'week', 'weeks', 'hafta', 'hf',
  'd', 'day', 'days', 'gün', 'gun', 'g',
  'h', 'hour', 'hours', 'saat', 'sa',
  'm', 'minute', 'minutes', 'dakika', 'dk',
  's', 'second', 'seconds', 'saniye', 'sn',
  'ms', 'millisecond', 'milliseconds', 'milisaniye',
];

const UNIT_ALTS = 'milliseconds?|milisaniye?|msecs?|ms|seconds?|saniye?|secs?|sn|minutes?|dakika?|mins?|dk|hours?|saat?|hrs?|sa|days?|gün?|gun?|gn|weeks?|hafta?|hf|months?|month|mo|ay|years?|yıl?|yil?|yrs?|yr|s|m|h|d|g|w|y';
const UNIT_TOKEN_REGEX = new RegExp(`^(-?(?:\\d+)?\\.?\\d+)\\s*(${UNIT_ALTS})?$`, 'i');
const MULTI_UNIT_REGEX = new RegExp(`(-?(?:\\d+)?\\.?\\d+)\\s*(${UNIT_ALTS})`, 'gi');

function parseUnitMultiplier(type, options = {}) {
  switch (type) {
    case 'years':
    case 'year':
    case 'yıl':
    case 'yil':
    case 'yrs':
    case 'yr':
    case 'y':
      return options.accurateYear ? yAccurate : y;
    case 'months':
    case 'month':
    case 'mo':
    case 'ay':
      return mo;
    case 'weeks':
    case 'hafta':
    case 'week':
    case 'hf':
    case 'w':
      return w;
    case 'days':
    case 'day':
    case 'gün':
    case 'gun':
    case 'gn':
    case 'd':
    case 'g':
      return d;
    case 'hours':
    case 'hour':
    case 'saat':
    case 'hrs':
    case 'hr':
    case 'sa':
    case 'h':
      return h;
    case 'minutes':
    case 'minute':
    case 'dakika':
    case 'mins':
    case 'min':
    case 'dk':
    case 'm':
      return m;
    case 'seconds':
    case 'second':
    case 'saniye':
    case 'secs':
    case 'sec':
    case 'sn':
    case 's':
      return s;
    case 'milliseconds':
    case 'millisecond':
    case 'milisaniye':
    case 'msecs':
    case 'msec':
    case 'ms':
      return 1;
    default:
      return undefined;
  }
}

function ayıkla(string, options = {}) {
  string = String(string).trim();

  if (string.length === 0 || string.length > 100) return undefined;

  const singleMatch = UNIT_TOKEN_REGEX.exec(string);
  if (singleMatch) {
    const n = parseFloat(singleMatch[1]);
    const type = (singleMatch[2] || 'ms').toLowerCase();
    const mult = parseUnitMultiplier(type, options);

    return mult !== undefined ? n * mult : undefined;
  };

  const tokens = [];
  let matchedLength = 0;
  let match;

  MULTI_UNIT_REGEX.lastIndex = 0;

  while ((match = MULTI_UNIT_REGEX.exec(string)) !== null) {
    tokens.push(match);
    matchedLength += match[0].length;
  }

  if (tokens.length > 1 && string.replace(/\s+/g, '').length === tokens.map((t) => t[0].replace(/\s+/g, '')).join('').length) {
    let total = 0;

    for (const token of tokens) {
      const n = parseFloat(token[1]);
      const type = token[2].toLowerCase();
      const mult = parseUnitMultiplier(type, options);

      if (mult === undefined || Number.isNaN(n)) return undefined;
      total += n * mult;
    }

    return total;
  };

  return undefined;
}

function sEkle(count, nameTr, nameEn, lang) {
  if (lang === 'en') return `${count} ${nameEn}${count !== 1 ? 's' : ''}`;

  return `${count} ${nameTr}`;
}

function sEkleme(count, nameTr, nameEn, lang) {
  if (lang === 'en') return `${count}${nameEn}`;

  return `${count}${nameTr}`;
}

function formatDuration(msValue, lang, largest, units, isShort, hasCustomUnits) {
  const msAbs = Math.abs(msValue);

  if (largest === undefined) largest = Infinity;
  if (units === undefined) units = DEFAULT_UNITS;

  if (msAbs === 0) {
    if (isShort) return '0ms';

    return lang === 'en' ? '0 milliseconds' : '0 milisaniye';
  };

  const hasUnit = (aliases) => aliases.some((alias) => units.includes(alias));

  let remaining = msAbs;
  const parts = [];

  const unitDefs = [
    ...(hasCustomUnits ? [
      { ms: y, aliases: ['y', 'year', 'years', 'yr', 'yrs', 'yıl', 'yil'], trLong: 'yıl', enLong: 'year', trShort: 'y', enShort: 'y' },
      { ms: mo, aliases: ['mo', 'month', 'months', 'ay'], trLong: 'ay', enLong: 'month', trShort: 'ay', enShort: 'mo' },
      { ms: w, aliases: ['w', 'week', 'weeks', 'hafta', 'hf'], trLong: 'hafta', enLong: 'week', trShort: 'hf', enShort: 'w' },
    ] : []),
    { ms: d, aliases: ['d', 'day', 'days', 'gün', 'gun', 'g'], trLong: 'gün', enLong: 'day', trShort: 'g', enShort: 'd' },
    { ms: h, aliases: ['h', 'hour', 'hours', 'saat', 'sa'], trLong: 'saat', enLong: 'hour', trShort: 'sa', enShort: 'h' },
    { ms: m, aliases: ['m', 'minute', 'minutes', 'dakika', 'dk'], trLong: 'dakika', enLong: 'minute', trShort: 'dk', enShort: 'm' },
    { ms: s, aliases: ['s', 'second', 'seconds', 'saniye', 'sn'], trLong: 'saniye', enLong: 'second', trShort: 'sn', enShort: 's' },
    { ms: 1, aliases: ['ms', 'millisecond', 'milliseconds', 'milisaniye'], trLong: 'milisaniye', enLong: 'millisecond', trShort: 'ms', enShort: 'ms' },
  ];

  for (const def of unitDefs) {
    if (largest <= 0) break;
    if (!hasUnit(def.aliases)) continue;

    const count = def.ms === 1 ? remaining : Math.floor(remaining / def.ms);
    if (count > 0) {
      remaining = def.ms === 1 ? 0 : remaining % def.ms;
      const formatted = isShort
        ? sEkleme(count, def.trShort, def.enShort, lang)
        : sEkle(count, def.trLong, def.enLong, lang);

      parts.push(formatted);
      largest--;
    };
  }

  return parts.join(' ');
}

const DISCORD_TIMESTAMP_STYLES = new Set(['t', 'T', 'd', 'D', 'f', 'F', 'R']);

module.exports = {
  calculate: function (value, value2) {
    if (value2 === 0) throw new TypeError('Second value cannot be "0" for percentage calculation.');

    return (value / value2) * 100;
  },

  random: function (min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  },

  shortNumber: function (number, locale = 'en-US') {
    return Intl.NumberFormat(locale, {
      notation: 'compact',
      maximumFractionDigits: 2,
    }).format(number);
  },

  mcmotd: function (ip) {
    if (typeof ip !== 'string' || ip.length < 10) throw new Error('The typed Minecraft ip cannot be shorter than "10" characters.');

    return `http://status.mclive.eu/${ip}/${ip}/25565/banner.png`;
  },

  formatNumber: function (number) {
    const formattedNumber = number.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    if (formattedNumber.length > 21) throw new Error('The number is bigger than "21" digits!');

    return formattedNumber;
  },

  get slashBuilder() {
    return console.log(`▀████▄     ▄███▀  ██▀▀▀████  ██▀▀▀██▄   ╋ Proje: YouTube için Altyapı\n  ████    ████   █▀   ███    ██   ▀██▄  ╋ Sahip: MZR\n  █ ██   ▄█ ██   ▀   ███     ██   ▄██   ╋ Kanal: MZR Development\n  █  ██  █▀ ██      ███      ███████    ╋ Copyright (c) 2023-2024. All rights reserved.\n  █  ██▄█▀  ██     ███   ▄   ██  ██▄    ╋ Bu kod mzrdev'in mülkiyetindedir ve paylaşılamaz ve sahiplenilemez.\n  █  ▀██▀   ██    ███   ▄█   ██   ▀██▄  ╋ Daha fazla bilgi için bizimle iletişime geçin\n▄███▄ ▀▀  ▄████  ▄█████████  ███▄ ▄███▄ ╋ https://discord.gg/ktVdQYrtXF`);
  },

  timestamp: function (time = Date.now(), style) {
    const rawMs = time instanceof Date ? time.getTime() : Number(time);
    if (!Number.isFinite(rawMs)) throw new TypeError('Invalid date or timestamp value.');

    const seconds = Math.floor(rawMs / 1000);

    if (style !== undefined) {
      if (!DISCORD_TIMESTAMP_STYLES.has(style)) throw new RangeError(`Invalid Discord timestamp style "${style}". Expected one of: t, T, d, D, f, F, R.`);

      return `<t:${seconds}:${style}>`;
    };

    return seconds;
  },

  ms: function (value, options = {}) {
    options = options || {};
    const type = typeof value;
    const lang = options.lang || 'en';
    const largest = options.largest ?? Infinity;
    const hasCustomUnits = Array.isArray(options.units);
    const units = options.units || ['y', 'year', 'years', 'yr', 'yrs', 'mo', 'month', 'months', 'ay', 'w', 'week', 'weeks', 'hafta', 'hf', 'd', 'day', 'days', 'gün', 'g', 'h', 'hour', 'hours', 'saat', 'sa', 'm', 'minute', 'minutes', 'dakika', 'dk', 's', 'second', 'seconds', 'saniye', 'sn'];

    if (largest < 1) throw new Error("The minimum 'largest' must be 1!");

    if (type === 'string' && value.length > 0) return ayıkla(value, options);
    if (type === 'number' && Number.isFinite(value)) {
      const shorts = options.short ?? false;

      return formatDuration(value, lang, largest, units, shorts, hasCustomUnits);
    };

    throw new Error('value is not a non-empty string or a valid number! value = ' + JSON.stringify(value));
  },

  generatePassword: function (options = {}, _minLength = 2) {
    options = options || {};
    const length = options.length !== undefined ? parseFloat(options.length) : 15;
    const number = options.numbers ?? false;
    const lowercase = options.lowercase ?? true;
    const uppercase = options.uppercase ?? true;
    const symbol = options.symbols ?? false;
    const excludeSimilarCharacter = options.excludeSimilarCharacters ?? false;
    const allLowercase = options.allLowercase ?? false;
    const allUppercase = options.allUppercase ?? false;

    const lowercases = 'abcdefghijklmnopqrstuvwxyz';
    const uppercases = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const numbers = '0123456789';
    const symbols = '!@#$%^&*()+_-=}{[]|:;"/?.><,`~';
    const excludeSimilarCharacters = /[ilLI|`oO0]/g;

    if (!Number.isFinite(length)) throw new Error('Password length is not a non-empty string or a valid number!');
    if (length < _minLength) throw new Error(`The password length must be at least ${_minLength} character long.`);

    let words = '';
    if (number) words += numbers;
    if (lowercase) words += lowercases;
    if (uppercase) words += uppercases;

    if (symbol) words += typeof symbol === 'string' ? symbol : symbols;
    if (!words) throw new TypeError('At least one rule for pools must be true.');
    if (allLowercase && allUppercase) throw new TypeError('Are you serious? Just activate either All Lowercase or All Uppercase');

    if (allLowercase) words = words.toLowerCase();
    if (allUppercase) words = words.toUpperCase();
    if (excludeSimilarCharacter) words = words.replace(excludeSimilarCharacters, '');

    return generate(Math.floor(length), words);
  },

  generateCode: function (options = {}) {
    options = options || {};
    const length = options.length !== undefined ? parseFloat(options.length) : 16;
    const range = options.range !== undefined ? parseFloat(options.range) : 4;
    const numbers = options.numbers ?? false;
    const lowercase = options.lowercase ?? (options.uppercase === undefined ? true : false);
    const uppercase = options.uppercase ?? (options.lowercase === undefined ? true : false);
    const excludeSimilarCharacters = options.excludeSimilarCharacters ?? false;
    const symbol = options.symbol ?? '-';
    const allLowercase = options.allLowercase ?? false;
    const allUppercase = options.allUppercase ?? !allLowercase;

    if (!Number.isFinite(length) || !Number.isFinite(range)) throw new Error('Code length is not a non-empty string or a valid number!');
    if (length < 1) throw new Error('The code length must be at least 1 character long.');
    if (range < 1) throw new Error('The code range must be at least 1.');

    const totalLength = Math.floor(length);
    const step = Math.floor(range);
    const str = this.generatePassword({
      length: totalLength,
      numbers,
      lowercase,
      uppercase,
      excludeSimilarCharacters,
      allLowercase,
      allUppercase,
    }, 1);

    let result = '';

    for (let i = 0; i < str.length; i += step) {
      result += str.slice(i, i + step) + (i < str.length - step ? symbol : '');
    }

    return result;
  },
};