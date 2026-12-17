#!/usr/bin/env node
'use strict';

process.env.MZR_NO_UPDATE_CHECK = '1';

const path = require('path');
const mzr = require('..');

const args = process.argv.slice(2);
const cmd = args[0];

function printHelp() {
    console.log(`MZRjs CLI (v${mzr.version})

Usage:
  mzrjs <command> [options]

Commands:
  analyze [dir]         Analyze module usage in a project (default: cwd)
  pass [length]         Generate a random password (default length: 16)
  code [length] [range] Generate a grouped code (default: 16, range: 4)
  uuid                  Generate an RFC 4122 v4 UUID
  ms <value>            Convert duration string to ms or ms number to text
  timestamp [style]     Print current Unix timestamp or Discord <t:...:style>
  hash <alg> <text>     Hash text (e.g. sha256 hello)
  version, -v           Show package version
  help, -h              Show this help message`);
}

try {
    switch (cmd) {
        case undefined:
        case 'help':
        case '--help':
        case '-h':
            printHelp();

            break;
        case 'version':
        case '--version':
        case '-v':
            console.log(mzr.version);

            break;
        case 'analyze': {
            const target = args[1] ? path.resolve(args[1]) : process.cwd();
            const result = mzr.analyzeModuleUsage('json', target);

            console.log(JSON.stringify(result, null, 2));

            break;
        }

        case 'pass':
        case 'password': {
            const length = args[1] ? Number(args[1]) : 16;
            console.log(mzr.generatePassword({ length, numbers: true }));

            break;
        }

        case 'code': {
            const length = args[1] ? Number(args[1]) : 16;
            const range = args[2] ? Number(args[2]) : 4;

            console.log(mzr.generateCode({ length, range, numbers: true }));

            break;
        }

        case 'uuid':
            console.log(mzr.uuid());

            break;

        case 'ms': {
            const input = args.slice(1).join(' ').trim();
            if (!input) {
                console.error('Usage: mzrjs ms <duration|milliseconds>');

                process.exitCode = 1;

                break;
            };

            const asNumber = Number(input);
            const value = Number.isFinite(asNumber) && String(asNumber) === input ? asNumber : input;

            console.log(String(mzr.ms(value)));

            break;
        }

        case 'timestamp': {
            const style = args[1];

            console.log(String(style ? mzr.timestamp(Date.now(), style) : mzr.timestamp()));

            break;
        }

        case 'hash': {
            const alg = args[1];
            const text = args.slice(2).join(' ');

            if (!alg || !text) {
                console.error('Usage: mzrjs hash <algorithm> <text>');

                process.exitCode = 1;

                break;
            };

            console.log(mzr.hash(text, alg));

            break;
        }

        default:
            console.error(`Unknown command: ${cmd}\nRun "mzrjs --help" for usage.`);

            process.exitCode = 1;
    }
} catch (err) {
    console.error(`Error: ${err.message}`);

    process.exitCode = 1;
}