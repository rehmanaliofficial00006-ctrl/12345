'use strict';

const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const { parseCtx, resolveDb, readJsonSafe, writeJsonSafe } = require('../../lib/phase7kit');
const config = require('../../config');

const PAY_DB = resolveDb('payments.json');

module.exports = {
  name: 'verifypay',
  command: ['verifypay'],
  category: 'info',
  desc: 'Submit a JazzCash/Easypaisa payment screenshot & TRX ID for VIP approval',
  usage: '.verifypay <TRX_ID> [JazzCash|Easypaisa|Bank] (reply to payment screenshot)',
  async run(...args) {
    const ctx = parseCtx(args);
    const trxId = String(ctx.args[0] || '').trim();
    const method = String(ctx.args.slice(1).join(' ') || 'JazzCash/Easypaisa').trim();

    const qm = ctx.msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const isDirectImg = Boolean(ctx.msg?.message?.imageMessage);
    const mediaMsg = qm || (isDirectImg ? ctx.msg.message : null);

    if (!trxId || !mediaMsg) {
      return ctx.reply(
        `💳 *PAYMENT VERIFICATION*\n\nReply to your JazzCash / Easypaisa payment screenshot with:\n\`${ctx.prefix}verifypay <TRX_ID> [JazzCash|Easypaisa]\`\n\nNeed payment details first? Run \`${ctx.prefix}donate\`.`
      );
    }

    let imgBuf = null;
    try {
      imgBuf = await downloadMediaMessage({ key: ctx.msg.key, message: mediaMsg }, 'buffer', {});
    } catch {
      return ctx.reply('Could not download the payment screenshot. Please reply directly to the image.');
    }

    const reqId = `PAY-${Date.now().toString(36).toUpperCase()}`;
    const db = readJsonSafe(PAY_DB, { list: [] });
    if (!Array.isArray(db.list)) db.list = [];
    db.list.unshift({
      id: reqId,
      user: ctx.senderDigits,
      jid: ctx.sender,
      name: (ctx.msg && ctx.msg.pushName) || ctx.senderDigits,
      trxId,
      method,
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
    db.list = db.list.slice(0, 200);
    writeJsonSafe(PAY_DB, db);

    const ownerNum = String(config.OWNER_NUMBER || process.env.OWNER_NUMBER || '').replace(/\D/g, '');
    const ownerJid = ownerNum ? `${ownerNum}@s.whatsapp.net` : '';
    if (!ownerJid || !ctx.sock) {
      return ctx.reply(`✅ Payment request \`${reqId}\` logged. Owner will review shortly.`);
    }

    const caption = [
      `💳 *NEW PAYMENT VERIFICATION (${reqId})*`,
      `├── User: +${ctx.senderDigits} (${(ctx.msg && ctx.msg.pushName) || 'User'})`,
      `├── Method: ${method}`,
      `├── TRX ID: \`${trxId}\``,
      `└── Quick Commands: \`${ctx.prefix}payapprove ${ctx.senderDigits} 30\` | \`${ctx.prefix}payreject ${ctx.senderDigits}\``,
    ].join('\n');

    try {
      if (typeof ctx.sock.sendButtons === 'function') {
        await ctx.sock.sendButtons(ownerJid, {
          image: imgBuf,
          caption,
          footer: 'Abdul MD · VIP Payment Gate',
          buttons: [
            { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '✅ Approve (30d VIP)', id: `${ctx.prefix}payapprove ${ctx.senderDigits} 30 ${reqId}` }) },
            { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '❌ Reject', id: `${ctx.prefix}payreject ${ctx.senderDigits} Invalid_proof ${reqId}` }) },
          ],
        });
      } else {
        await ctx.sock.sendMessage(ownerJid, { image: imgBuf, caption });
      }
    } catch {
      await ctx.sock.sendMessage(ownerJid, { image: imgBuf, caption }).catch(() => {});
    }

    return ctx.reply(
      `✅ *Payment Proof Submitted!*\n├── Request ID: \`${reqId}\`\n├── TRX ID: \`${trxId}\`\n└── Status: Sent to Owner for approval. You will be notified automatically once approved.`
    );
  },
};
