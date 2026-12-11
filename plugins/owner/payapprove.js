'use strict';

const { parseCtx, isOwnerOrSudo, resolveDb, readJsonSafe, writeJsonSafe } = require('../../lib/phase7kit');
const premx = require('../../lib/premx');

const PAY_DB = resolveDb('payments.json');

module.exports = {
  name: 'payapprove',
  command: ['payapprove', 'payreject'],
  category: 'owner',
  owner: true,
  desc: 'Approve (grant VIP days) or reject a user payment verification request',
  usage: '.payapprove <number> [days=30] [reqId] | .payreject <number> [reason]',
  async run(...args) {
    const ctx = parseCtx(args);
    if (!isOwnerOrSudo(ctx)) return ctx.reply('Owner only.');

    const targetDigits = String(ctx.args[0] || '').replace(/\D/g, '');
    if (!targetDigits || targetDigits.length < 10) {
      return ctx.reply('Usage: `.payapprove <number> [days=30]` or `.payreject <number> [reason]`');
    }
    const targetJid = `${targetDigits}@s.whatsapp.net`;
    const db = readJsonSafe(PAY_DB, { list: [] });

    if (ctx.command === 'payreject') {
      const reason = ctx.args.slice(1).join(' ').replace(/_/g, ' ').trim() || 'Could not verify transaction ID';
      const rec = (db.list || []).find((x) => x.user === targetDigits && x.status === 'pending');
      if (rec) { rec.status = 'rejected'; rec.reason = reason; rec.reviewedAt = new Date().toISOString(); writeJsonSafe(PAY_DB, db); }
      if (ctx.sock) {
        await ctx.sock.sendMessage(targetJid, {
          text: `❌ *Payment Verification Rejected*\nReason: ${reason}\nPlease double-check your screenshot & TRX ID or contact the owner.`,
        }).catch(() => {});
      }
      return ctx.reply(`❌ Rejected payment for +${targetDigits} and notified the user.`);
    }

    const days = Math.max(1, Math.min(3650, parseInt(ctx.args[1], 10) || 30));
    const expTs = premx.give(targetJid, days);
    const rec = (db.list || []).find((x) => x.user === targetDigits && x.status === 'pending');
    if (rec) { rec.status = 'approved'; rec.days = days; rec.reviewedAt = new Date().toISOString(); writeJsonSafe(PAY_DB, db); }

    if (ctx.sock) {
      await ctx.sock.sendMessage(targetJid, {
        text: `🎉 *VIP PREMIUM ACTIVATED!*\n├── Duration: *${days} days*\n├── Expires: ${new Date(expTs).toLocaleDateString()}\n└── Enjoy all 💎 Premium commands on Abdul MD!`,
      }).catch(() => {});
    }
    return ctx.reply(`✅ Approved +${targetDigits} for *${days} days* of VIP Premium (user notified).`);
  },
};
