const { ms } = require('mzrjs');

const myTime = 2682061000;

ms('1.5m')
ms('1y')
ms('1y', { accurateYear: true })
ms(90300)
ms(90300, { short: true })
ms(90300, { units: ['ms', 's', 'm'] })
ms(90300, { short: true, units: ['ms', 's', 'm'] })
ms(myTime, { short: true, largest: 2 })

const { ms } = require('mzrjs');

const zaman = 2682061000;

ms('1.5m')
ms('1y')
ms('1y', { accurateYear: true })
ms(90300, { lang: 'tr' })
ms(90300, { short: true, lang: 'tr' })
ms(90300, { units: ['ms', 's', 'm'], lang: 'tr' })
ms(90300, { short: true, units: ['ms', 's', 'm'], lang: 'tr' })
ms(zaman, { short: true, largest: 2, lang: 'tr' })