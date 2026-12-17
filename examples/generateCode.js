const { generateCode } = require('mzrjs');

generateCode({ length: 16 })
generateCode({ length: 16, range: 2 })
generateCode({ length: 16, numbers: true })
generateCode({ length: 16, lowercase: true })
generateCode({ length: 16, uppercase: true })
generateCode({ length: 16, excludeSimilarCharacters: true })
generateCode({ length: 16, symbol: '/' })
generateCode({ length: 16, allLowercase: true })
generateCode({ length: 16, allUppercase: true })