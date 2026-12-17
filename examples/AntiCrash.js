const { AntiCrash } = require('mzrjs');

new AntiCrash().start();
new AntiCrash({ url: 'DISCORD_WEBHOOK_URL' }).setHide().start();
new AntiCrash({ url: 'DISCORD_WEBHOOK_URL' }).setHide('console').setShow('webhook').start();

new AntiCrash({
    onError: (err, source) => {
        console.error(`[${source}]`, err);
    },
}).start();