'use strict';
const { parseCtx } = require('../../lib/phase7kit');
module.exports = {
  name: 'getdp', command: ['getdp'], category: 'tools',
  desc: 'Fetch the WhatsApp profile picture of a mentioned, quoted, or numbered user',
  usage: '.getdp [@user | reply | 923XXXXXXXXX]',
  async run(...args) {
    const ctx = parseCtx(args);
    const ci = ctx.msg?.message?.extendedTextMessage?.contextInfo || {};
    const mentioned = ci.mentionedJid && ci.mentionedJid[0];
    const quotedSender = ci.participant || null;
    const rawNum = ctx.text.replace(/\D/g, '');
    const target = mentioned || quotedSender || (rawNum.length >= 10 ? `${rawNum}@s.whatsapp.net` : ctx.sender);
    try {
      const ppUrl = await ctx.sock.profilePictureUrl(target, 'image');
      return ctx.reply({ image: { url: ppUrl }, caption: `🖼️ Profile picture for @${target.split('@')[0]}`, mentions: [target] });
    } catch {
      return ctx.reply('Could not fetch profile picture (user may have privacy enabled or no DP).');
    }
  },
};
