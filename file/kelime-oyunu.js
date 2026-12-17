'use strict';

const { getJson } = require('../Utils/http');

const ALLOWED_NON_TURKISH_ORIGINS = ['Farsça', 'Fransızca', 'Arapça', 'İngilizce', 'Çince'];
const INVALID_PREFIX_CHARS = new Set([
    '.', ',', '-', '_', '*', '!', "'", '^', '#', '$', '+', '%', '&', '/', '=', '?', ';', ':', '<', '>', '|', '`', '"'
]);

module.exports = {
    tdk: async function (kelime) {
        if (typeof kelime !== 'string' || kelime.trim().length === 0) {
            return {
                onay: false,
                kelime: kelime ?? '',
                ilkHarf: '',
                sonHarf: '',
                lisan: null,
                not: 'Geçerli bir kelime giriniz',
            };
        };

        const mesaj = kelime.trim().toLocaleLowerCase('tr-TR');
        const ilkHarf = mesaj.charAt(0);
        const sonHarf = mesaj.charAt(mesaj.length - 1);
        const kontrol = mesaj.split(/\s+/);

        if (mesaj.length > 70) {
            return {
                onay: false,
                kelime,
                ilkHarf,
                sonHarf,
                lisan: null,
                not: 'Türkçede kullanılmış en uzun cüme 70 harflidir',
            };
        };

        if (kontrol.length > 1) {
            return {
                onay: false,
                kelime,
                ilkHarf,
                sonHarf,
                lisan: null,
                not: 'Kelime boşluk içeriyor',
            };
        };

        if (mesaj.length < 2) {
            return {
                onay: false,
                kelime,
                ilkHarf,
                sonHarf,
                lisan: null,
                not: 'Kelime 1 harf ya da 1 harften küçük olamaz',
            };
        };

        if (INVALID_PREFIX_CHARS.has(ilkHarf)) {
            return {
                onay: false,
                kelime,
                ilkHarf,
                sonHarf,
                lisan: null,
                not: 'Kelimenin başında bir sembol var',
            };
        };

        try {
            const veri = await getJson(`https://sozluk.gov.tr/gts?ara=${encodeURIComponent(mesaj)}`);
            if (Array.isArray(veri) && veri[0]) {
                const entry = veri[0];

                if (!entry.lisan) {
                    if (sonHarf === 'ğ') {
                        return {
                            onay: true,
                            not: 'Son harf Ğ olduğundan dolayı oyun bitti',
                            kelime,
                            ilkHarf,
                            sonHarf,
                            lisan: null,
                        };
                    };

                    return {
                        onay: true,
                        not: null,
                        kelime: mesaj,
                        ilkHarf,
                        sonHarf,
                        lisan: 'Türkçe',
                    };
                };

                if (entry.lisan.includes('Türkçe')) {
                    if (sonHarf === 'ğ') {
                        return {
                            onay: true,
                            not: 'Son harf Ğ olduğundan dolayı oyun bitti',
                            kelime,
                            ilkHarf,
                            sonHarf,
                            lisan: null,
                        };
                    };

                    return {
                        onay: true,
                        not: null,
                        kelime: mesaj,
                        ilkHarf,
                        sonHarf,
                        lisan: 'Türkçe',
                    };
                };

                if (ALLOWED_NON_TURKISH_ORIGINS.some((origin) => entry.lisan.includes(origin))) {
                    return {
                        onay: true,
                        not: null,
                        kelime: mesaj,
                        ilkHarf,
                        sonHarf,
                        lisan: entry.lisan,
                    };
                };

                return {
                    onay: false,
                    kelime,
                    ilkHarf,
                    sonHarf,
                    not: 'Kelimenin kökeni Türkçe değil',
                    lisan: entry.lisan,
                };
            };

            return {
                onay: false,
                kelime,
                ilkHarf,
                sonHarf,
                lisan: null,
                not: "TDK'de böyle bir kelime bulunmuyor",
            };
        } catch (error) {
            console.error(error);

            return {
                onay: false,
                kelime,
                ilkHarf,
                sonHarf,
                lisan: null,
                not: "Bir problem çıktı ve TDK'den veri çekemiyorum",
            };
        }
    },
};