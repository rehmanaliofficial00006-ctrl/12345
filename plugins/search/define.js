'use strict';
const { parseCtx, fetchJsonSafe } = require('../../lib/phase7kit');
const { folder } = require('../../lib/fonts');
module.exports = {
  name: 'define', command: ['define'], category: 'search',
  desc: 'Look up the English dictionary meaning of a word', usage: '.define <word>',
  async run(...args) {
    const ctx = parseCtx(args);
    const word = (ctx.args[0] || '').trim();
    if (!word) return ctx.reply('Usage: `.define <word>`');
    try {
      const res = await fetchJsonSafe(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`);
      if (!res.ok || !Array.isArray(res.json) || !res.json[0]) return ctx.reply(`No definition found for "${word}".`);
      const entry = res.json[0];
      const items = [];
      for (const m of (entry.meanings || []).slice(0, 3)) {
        const def = m.definitions && m.definitions[0];
        if (def && def.definition) items.push(`(${m.partOfSpeech}) ${def.definition}`);
      }
      return ctx.reply(folder(`DEFINE: ${entry.word.toUpperCase()}`, items));
    } catch (e) {
      return ctx.reply(`Dictionary lookup failed: ${e.message}`);
    }
  },
};
