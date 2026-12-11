'use strict';

const { parseCtx, isOwnerOrSudo } = require('../../lib/phase7kit');
const donate = require('../../lib/donate');

const HELP_TEXT = [
  '📁 *DONATE ADMIN*',
  '├── `.donateadmin jazzcash <number> <account name>`',
  '├── `.donateadmin easypaisa <number> <account name>`',
  '├── `.donateadmin bank <bank name> <account or IBAN> <account name>`',
  '├── `.donateadmin note <thank-you message>`',
  '├── `.donateadmin remove <jazzcash|easypaisa|bank|note>`',
  '├── `.donateadmin list`',
  '└── `.donateadmin clear`',
].join('\n');

module.exports = {
  name: 'donateadmin',
  command: ['donateadmin'],
  category: 'owner',
  owner: true,
  desc: 'Configure bot donation payment details (owner/sudo only)',
  usage: '.donateadmin <jazzcash|easypaisa|bank|note|remove|list|clear>',
  async run(...args) {
    const ctx = parseCtx(args);
    if (!isOwnerOrSudo(ctx)) return ctx.reply('Admins only.');

    const tokens = ctx.text.split(/\s+/).filter(Boolean);
    const sub = (tokens[0] || '').toLowerCase();

    if (!sub || sub === 'help') return ctx.reply(HELP_TEXT);

    if (sub === 'jazzcash') {
      const res = donate.setJazzCash(tokens[1] || '', tokens.slice(2).join(' ').trim());
      return ctx.reply(res.ok ? 'JazzCash donation details saved.' : res.error);
    }
    if (sub === 'easypaisa') {
      const res = donate.setEasypaisa(tokens[1] || '', tokens.slice(2).join(' ').trim());
      return ctx.reply(res.ok ? 'Easypaisa donation details saved.' : res.error);
    }
    if (sub === 'bank') {
      const res = donate.setBank(tokens[1] || '', tokens[2] || '', tokens.slice(3).join(' ').trim());
      return ctx.reply(res.ok ? 'Bank donation details saved.' : res.error);
    }
    if (sub === 'note') {
      const res = donate.setNote(tokens.slice(1).join(' ').trim());
      return ctx.reply(res.ok ? 'Donation thank-you note saved.' : res.error);
    }
    if (sub === 'remove') {
      const res = donate.removeField(tokens[1] || '');
      return ctx.reply(res.ok ? `Removed \`${res.field}\` from donation details.` : res.error);
    }
    if (sub === 'list') {
      const body = donate.formatDonateMessage(donate.loadDonate());
      await ctx.replyPrivate(body);
      if (ctx.isGroup) return ctx.reply('Donation details sent to your private chat.');
      return;
    }
    if (sub === 'clear') {
      const confirmed = (tokens[1] || '').toLowerCase() === 'confirm';
      const res = donate.requestClear(ctx.senderDigits || ctx.sender, confirmed);
      return ctx.reply(res.message);
    }
    return ctx.reply(HELP_TEXT);
  },
};
