'use strict';

function loadDiscordJs() {
    try {
        return require('discord.js');
    } catch (err) {
        throw new Error(
            "[MZRjs] 'discord.js' is required for AntiCrash Discord webhooks. Install it with: npm i discord.js\n" +
            "[MZRjs] AntiCrash Discord webhook bildirimleri için 'discord.js' gereklidir. İndirmek için: npm i discord.js\n" +
            `Original Error: ${err.message}`
        );
    }
}

function truncateText(text, maxLength) {
    const str = String(text ?? '');
    if (str.length <= maxLength) return str;

    return `${str.slice(0, maxLength - 3)}...`;
}

class AntiCrash {
    constructor(options) {
        this.hiddenConsole = false;
        this.hiddenWebhook = true;
        this._started = false;
        this._listeners = [];
        this.url = null;
        this.hook = null;
        this.onError = null;

        if (options) {
            if (typeof options === 'object' && typeof options.onError === 'function') this.onError = options.onError;

            const url = typeof options === 'string' ? options : options.url;
            if (url) {
                const { WebhookClient } = loadDiscordJs();

                this.url = url;
                this.hook = new WebhookClient({ url: this.url });
            };
        };
    }

    setHide(hidden) {
        if (hidden) {
            if (hidden === 'webhook') this.hiddenWebhook = true;
            else this.hiddenConsole = true;
        } else {
            this.hiddenWebhook = true;
            this.hiddenConsole = true;
        };

        return this;
    }

    setShow(show) {
        const { getAnsi } = require('../Utils/consoleTools');
        const ansi = getAnsi();

        const missingWebhookError = () =>
            new Error(
                `${ansi.red(`You must enter the Discord Webhook URL!\n${ansi.white('Info:')} ${ansi.blueBright('For support: https://discord.gg/ktVdQYrtXF')}`)}`
            );

        if (show) {
            if (show === 'webhook') {
                if (!this.hook) throw missingWebhookError();

                loadDiscordJs();

                this.hiddenWebhook = false;
            } else {
                this.hiddenConsole = false;
            };
        } else {
            if (!this.hook) throw missingWebhookError();

            loadDiscordJs();

            this.hiddenWebhook = false;
            this.hiddenConsole = false;
        };

        return this;
    }

    start(options = {}) {
        if (this._started) return this;
        this._started = true;

        const { info, error, getAnsi } = require('../Utils/consoleTools');
        if (!this.hiddenConsole) info('The AntiCrash system is running.');

        const notifyCallback = async (err, source) => {
            if (!this.onError) return;

            try {
                await this.onError(err, source);
            } catch { }
        };

        const sendWebhookEmbed = async ({ authorName, iconURL, description, fieldValue, color }) => {
            if (this.hiddenWebhook || !this.hook) return;

            const { EmbedBuilder, codeBlock } = loadDiscordJs();
            const embed = new EmbedBuilder()
                .setAuthor({ name: authorName, iconURL })
                .setDescription(truncateText(description, 4000))
                .setColor(color)
                .setTimestamp();

            if (fieldValue) {
                embed.addFields({
                    name: '\u200B',
                    value: codeBlock('js', truncateText(fieldValue, 1000)),
                    inline: false,
                });
            };

            try {
                await this.hook.send({ embeds: [embed] });
            } catch { }
        };

        const register = (event, handler) => {
            this._listeners.push([event, handler]);

            process.on(event, handler);
        };

        register('uncaughtException', async (err) => {
            const message = err?.message ?? String(err);
            const name = err?.name ?? 'Error';

            if (!this.hiddenConsole) error(message);
            await notifyCallback(err, 'uncaughtException');

            if (!this.hiddenWebhook) {
                const { codeBlock } = loadDiscordJs();
                const ansi = getAnsi();

                await sendWebhookEmbed({
                    authorName: 'Unhandled Exception',
                    iconURL: 'https://cdn.discordapp.com/emojis/1098632292378886224.png',
                    description: codeBlock('ansi', `[${ansi.red(name)}] : ${message}`),
                    fieldValue: err?.stack,
                    color: 'Red',
                });
            };
        });

        register('unhandledRejection', async (err) => {
            if (!this.hiddenConsole) error(`${err}`);

            await notifyCallback(err, 'unhandledRejection');

            if (!this.hiddenWebhook) {
                const { codeBlock } = loadDiscordJs();

                const ansi = getAnsi();
                const knownErrors = [TypeError, ReferenceError, SyntaxError, RangeError, EvalError];
                const matched = knownErrors.find((ErrType) => err instanceof ErrType);
                const name = matched ? matched.name : (err?.name || 'Error');

                await sendWebhookEmbed({
                    authorName: 'Unhandled Rejection',
                    iconURL: 'https://cdn.discordapp.com/emojis/1098632292378886224.png',
                    description: codeBlock('ansi', `[${ansi.red(name)}] : ${err}`),
                    fieldValue: err?.stack,
                    color: 'Red',
                });
            };
        });

        register('uncaughtExceptionMonitor', async (err) => {
            const message = err?.message ?? String(err);
            const name = err?.name ?? 'Error';

            if (!this.hiddenConsole) error(message);
            await notifyCallback(err, 'uncaughtExceptionMonitor');

            if (!this.hiddenWebhook) {
                const { codeBlock } = loadDiscordJs();
                const ansi = getAnsi();

                await sendWebhookEmbed({
                    authorName: 'Uncaught Exception Monitor',
                    iconURL: 'https://cdn.discordapp.com/emojis/1098632292378886224.png',
                    description: codeBlock('ansi', `[${ansi.red(name)}] : ${message}`),
                    fieldValue: err?.stack,
                    color: 'Red',
                });
            };
        });

        register('warning', async (err) => {
            const message = err?.message ?? String(err);
            if (!this.hiddenConsole) error(message);

            await notifyCallback(err, 'warning');
            if (options?.warn === true) return;

            if (!this.hiddenWebhook) {
                const { codeBlock } = loadDiscordJs();
                const ansi = getAnsi();

                await sendWebhookEmbed({
                    authorName: 'Warning',
                    iconURL: 'https://images.emojiterra.com/twitter/512px/26a0.png',
                    description: codeBlock('ansi', `[${ansi.yellow('Warn')}] : ${message}`),
                    fieldValue: err?.stack,
                    color: 'Yellow',
                });
            };
        });

        return this;
    }

    stop() {
        if (!this._started) return this;

        for (const [event, handler] of this._listeners) {
            process.off(event, handler);
        }

        this._listeners = [];
        this._started = false;

        return this;
    }
}

module.exports = { AntiCrash };