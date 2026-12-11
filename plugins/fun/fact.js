'use strict';
const { parseCtx, fetchJsonSafe } = require('../../lib/phase7kit');
const FALLBACK = [
  'Honey never spoils; jars over 3,000 years old have been found still edible.',
  'Octopuses have three hearts and blue blood.',
  'A day on Venus is longer than a year on Venus.',
  'Bananas are botanically berries, while strawberries are not.',
];
module.exports = {
  name: 'fact', command: ['fact'], category: 'fun',
  desc: 'Get a random interesting fact', usage: '.fact',
  async run(...args) {
    const ctx = parseCtx(args);
    try {
      const res = await fetchJsonSafe('https://uselessfacts.jsph.pl/api/v2/facts/random?language=en', { timeoutMs: 8000 });
      if (res.ok && res.json && res.json.text) return ctx.reply(`💡 *RANDOM FACT*\n${res.json.text}`);
    } catch {}
    return ctx.reply(`💡 *RANDOM FACT*\n${FALLBACK[Math.floor(Math.random() * FALLBACK.length)]}`);
  },
};
