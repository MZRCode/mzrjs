'use strict';

const path = require('path');
const fs = require('fs');

function findProjectRoot() {
    let currentDir = process.cwd();
    if (fs.existsSync(path.join(currentDir, 'package.json'))) return { dirname: currentDir, jsonPath: path.join(currentDir, 'package.json') };

    currentDir = __dirname;

    while (!fs.existsSync(path.join(currentDir, 'package.json')) || currentDir.includes('node_modules')) {
        const parentDir = path.resolve(currentDir, '..');
        if (parentDir === currentDir) throw new Error(`package.json file not found at: ${currentDir}`);

        currentDir = parentDir;
    }

    return { dirname: currentDir, jsonPath: path.join(currentDir, 'package.json') };
}

function collectJsFiles(dir, results = []) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });

    for (const entry of entries) {
        if (entry.name === 'node_modules' || entry.name === '.git') continue;

        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) collectJsFiles(fullPath, results);
        else if (entry.isFile() && /\.(js|cjs|mjs)$/.test(entry.name)) results.push(fullPath);
    }

    return results;
}

function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function analyzeModuleUsage(returns = 'normal', projectRoot = null) {
    const { dirname, jsonPath } = findProjectRoot();

    if (!projectRoot) projectRoot = dirname;
    else if (!fs.existsSync(projectRoot)) throw new Error(`The specified project root does not exist: ${projectRoot}`);

    const effectivePkgPath = fs.existsSync(path.join(projectRoot, 'package.json'))
        ? path.join(projectRoot, 'package.json')
        : jsonPath;

    const packageJson = JSON.parse(fs.readFileSync(effectivePkgPath, 'utf8'));
    const installedModules = Object.keys(packageJson.dependencies || {});
    const builtInModules = new Set([
        'fs', 'path', 'http', 'https', 'url', 'util', 'zlib', 'os', 'stream', 'crypto',
        'events', 'net', 'tls', 'dns', 'assert', 'child_process', 'cluster', 'dgram',
        'readline', 'repl', 'vm', 'worker_threads', 'v8', 'querystring', 'punycode',
        'timers', 'string_decoder', 'buffer', 'async_hooks', 'perf_hooks',
    ]);

    const allModules = [...installedModules, ...Array.from(builtInModules)];
    const files = collectJsFiles(projectRoot);
    const usedModules = new Set();

    const fileContents = files.map((file) => fs.readFileSync(file, 'utf8').split('\n'));

    const modulePatterns = allModules.reduce((acc, mod) => {
        const escaped = escapeRegExp(mod);

        acc[mod] = new RegExp(
            `(?:require\\s*\\(\\s*['"\`](?:node:)?${escaped}(?:\\/[^'"\`]*)?['"\`]\\s*\\)|from\\s+['"\`](?:node:)?${escaped}(?:\\/[^'"\`]*)?['"\`]|import\\s*\\(\\s*['"\`](?:node:)?${escaped}(?:\\/[^'"\`]*)?['"\`]\\s*\\))`
        );

        return acc;
    }, {});

    for (let i = 0; i < fileContents.length; i++) {
        const lines = fileContents[i];

        for (let j = 0; j < allModules.length; j++) {
            const mod = allModules[j];
            const pattern = modulePatterns[mod];

            for (let k = 0; k < lines.length; k++) {
                const line = lines[k];

                if (pattern.test(line) && !line.trim().startsWith('//')) usedModules.add(mod);
            }
        }
    }

    const unusedModules = installedModules.filter((mod) => !usedModules.has(mod));
    const hiddenModules = [];
    const hiddenUnusedModules = [];

    for (let i = 0; i < fileContents.length; i++) {
        const lines = fileContents[i];

        for (let j = 0; j < allModules.length; j++) {
            const mod = allModules[j];
            const pattern = modulePatterns[mod];

            for (let k = 0; k < lines.length; k++) {
                const line = lines[k];

                if (pattern.test(line) && line.trim().startsWith('//')) {
                    if (unusedModules.includes(mod)) hiddenUnusedModules.push(`${mod} - ${files[i]}:${k + 1}`);
                    else if (usedModules.has(mod)) hiddenModules.push(`${mod} - ${files[i]}:${k + 1}`);
                };
            }
        }
    }

    if (returns === 'console') {
        return {
            usedModules: JSON.stringify(Array.from(usedModules), null, 2),
            unusedModules: JSON.stringify(unusedModules, null, 2),
            hiddenUnusedModules: JSON.stringify(hiddenUnusedModules, null, 2),
            hiddenModules: JSON.stringify(hiddenModules, null, 2),
        };
    };

    return {
        usedModules: Array.from(usedModules),
        unusedModules,
        hiddenUnusedModules,
        hiddenModules,
    };
}

module.exports = { analyzeModuleUsage };