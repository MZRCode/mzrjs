const { wait, retry, TTLCache, RateLimiter, slugify, similarity, mask, get, set, parseBytes, formatBytes, parseEnv } = require('mzrjs');

async function main() {
    const data = await retry(async () => 'ok', { attempts: 3, delay: '100ms', backoff: 2 });
    console.log('Retry:', data);

    const cache = new TTLCache('5m', 100);
    cache.set('user:1', { name: 'MZR' });

    console.log('Cache:', cache.get('user:1'));

    const limiter = new RateLimiter(5, '1m', { maxKeys: 5000 });
    console.log('Rate limit:', limiter.consume('127.0.0.1'));
    console.log('Slug:', slugify('Hello World 2026!'));
    console.log('Similarity:', similarity('command', 'commnd'));
    console.log('Mask:', mask('mzrdev@customdomain.com'));

    const config = {};
    set(config, 'server.port', 3000);

    console.log('Port:', get(config, 'server.port'));
    console.log('Bytes:', parseBytes('10 MB'), formatBytes(10485760));
    console.log('Env:', parseEnv('PORT=3000\nNODE_ENV=production'));

    await wait('10ms');
}

main();