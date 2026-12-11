'use strict';

const { parseCtx, isOwnerOrSudo } = require('../../lib/phase7kit');
const bc = require('../../lib/botcustom');

module.exports = {
  name: 'ownernumber',
  command: ['ownernumber'],
  category: 'owner',
  owner: true,
  desc: 'Set the bot owner display/contact number (live-synced to Website, Pairing Portal & all Sub-Bots)',
  usage: '.ownernumber <923XXXXXXXXX>',
  async run(...args) {
    const ctx = parseCtx(args);
    if (!isOwnerOrSudo(ctx)) return ctx.reply('Owner only.');
    const raw = ctx.text.trim();
    if (!raw) {
      const cur = bc.getOwnerNumber() || '(not set)';
      return ctx.reply(`📞 Current *Owner Number*: *+${cur}*\nUsage: \`.ownernumber 923XXXXXXXXX\``);
    }
    const digits = bc.normDigits(raw);
    if (!digits || digits.length < 10 || digits.length > 15) {
      return ctx.reply('❌ Invalid phone number. Country code ke sath 10–15 digits dein (example: `.ownernumber 923001234567`).');
    }
    bc.savePatch({ ownernumber: digits });
    return ctx.reply(`✅ *Owner Number* ab *+${digits}* set ho gaya hai!\n_Bot, Pairing Website, /admin aur sab paired users par foran live update ho gaya hai._`);
  },
};
