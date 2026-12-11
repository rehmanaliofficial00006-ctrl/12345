'use strict';
const { parseCtx, resolveDb, readJsonSafe, writeJsonSafe } = require('../../lib/phase7kit');
const TASBEEH_DB = resolveDb('tasbeeh.json');
module.exports = {
  name: 'tasbeeh', command: ['tasbeeh'], category: 'islam',
  desc: 'Personal tasbeeh dhikr counter', usage: '.tasbeeh | .tasbeeh +10 | .tasbeeh reset | .tasbeeh set <dhikr>',
  async run(...args) {
    const ctx = parseCtx(args);
    const uid = ctx.senderDigits || ctx.sender || 'anon';
    const db = readJsonSafe(TASBEEH_DB, {});
    const rec = db[uid] || { count: 0, label: 'SubhanAllah' };
    const sub = (ctx.args[0] || '').toLowerCase();
    if (sub === 'reset') rec.count = 0;
    else if (sub === 'set') {
      const lbl = ctx.args.slice(1).join(' ').trim();
      if (!lbl) return ctx.reply('Usage: `.tasbeeh set <dhikr text>`');
      rec.label = lbl; rec.count = 0;
    } else if (/^\+?\d+$/.test(sub)) {
      rec.count += Math.min(1000, Math.max(1, parseInt(sub, 10)));
    } else {
      rec.count += 1;
    }
    db[uid] = rec;
    writeJsonSafe(TASBEEH_DB, db);
    return ctx.reply(`📿 *TASBEEH*\n├── Dhikr: *${rec.label}*\n└── Count: *${rec.count}*`);
  },
};
