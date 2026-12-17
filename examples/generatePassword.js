const { generatePassword } = require('mzrjs');

generatePassword({ length: 16 })
generatePassword({ length: 16, numbers: true })
generatePassword({ length: 16, lowercase: true })
generatePassword({ length: 16, uppercase: true })
generatePassword({ length: 16, symbols: true })
generatePassword({ length: 16, excludeSimilarCharacters: true })
generatePassword({ length: 16, allLowercase: true })
generatePassword({ length: 16, allUppercase: true })