const { tdk } = require('mzrjs');

tdk('kelime').then((veri) => {
    console.log(veri.onay);
    console.log(veri.not);
    console.log(veri.kelime);
    console.log(veri.ilkHarf);
    console.log(veri.sonHarf);
    console.log(veri.lisan);
});