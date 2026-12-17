'use strict';

let warnedAnsiMissing = false;

const plainAnsi = {
    greenBright: (s) => String(s),
    blueBright: (s) => String(s),
    redBright: (s) => String(s),
    red: (s) => String(s),
    yellow: (s) => String(s),
    white: (s) => String(s),
};

function getAnsi(silent = false) {
    try {
        return require('ansi-colors');
    } catch {
        if (!silent && !warnedAnsiMissing) {
            warnedAnsiMissing = true;

            console.warn(
                "[MZRjs] 'ansi-colors' is not installed in your project. Colored console output is disabled. Install it with: npm i ansi-colors\n" +
                "[MZRjs] Projenizde 'ansi-colors' bulunamadı. Renkli konsol çıktısı devre dışı bırakıldı. İndirmek için: npm i ansi-colors"
            );
        };

        return plainAnsi;
    }
}

function completeDate(time) {
    const str = `${time}`;

    return str.length === 1 ? `0${str}` : str;
}

function getDate(date) {
    const ansi = getAnsi(true);

    const [year, month, day, hour, minute, second] = [
        date.getFullYear(),
        date.getMonth() + 1,
        date.getDate(),
        date.getHours(),
        date.getMinutes(),
        date.getSeconds(),
    ].map((time) => completeDate(time));

    const dmy = ansi.greenBright(`${day}.${month}.${year}`);
    const hms = ansi.greenBright(`${hour}:${minute}:${second}`);

    return `[${dmy}] [${hms}]`;
}

function info(...message) {
    const ansi = getAnsi();

    return console.log(`${getDate(new Date())} [${ansi.blueBright('Info')}]: ${message.join(' ')}`);
}

function error(...message) {
    const ansi = getAnsi();

    return console.log(`${getDate(new Date())} [${ansi.redBright('Error')}]: ${message.join(' ')}`);
}

module.exports = { info, error, getAnsi };