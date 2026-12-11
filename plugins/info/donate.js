'use strict';

const { parseCtx } = require('../../lib/phase7kit');
const donate = require('../../lib/donate');

module.exports = {
  name: 'donate',
  command: ['donate'],
  category: 'info',
  desc: 'Show bot donation details',
  usage: '.donate',
  async run(...args) {
    const ctx = parseCtx(args);
    const cd = donate.checkCooldown(ctx.senderDigits || ctx.sender || ctx.from);
    if (!cd.allowed) {
      return ctx.reply(`Please wait ${cd.waitSec}s before using \`.donate\` again.`);
    }
    const data = donate.loadDonate();
    return ctx.reply(donate.formatDonateMessage(data));
  },
};
