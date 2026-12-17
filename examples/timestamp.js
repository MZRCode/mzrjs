const { timestamp } = require('mzrjs');

const myTimes = Date.now();

console.log(timestamp(myTimes));
console.log(timestamp(myTimes, 'R'));
console.log(timestamp(myTimes, 'F'));