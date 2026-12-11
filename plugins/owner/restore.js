'use strict';
const zlib = require('zlib');
const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const { parseCtx, isOwnerOrSudo, resolveDb, writeJsonSafe } = require('../../lib/phase7kit');
module.exports = {
  name: 'restore', command: ['restore'], category: 'owner', owner: true,
  desc: 'Restore bot database JSON files from a backup archive',
  usage: '.restore (reply to abdulmd-backup-*.json.gz)',
  async run(...args) {
    const ctx = parseCtx(args);
    if (!isOwnerOrSudo(ctx)) return ctx.reply('Owner only.');
    const qm = ctx.msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    if (!qm) return ctx.reply('Reply to a `.json.gz` backup archive with `.restore`.');
    try {
      const buf = await downloadMediaMessage({ key: ctx.msg.key, message: qm }, 'buffer', {});
      const parsed = JSON.parse(zlib.gunzipSync(buf).toString('utf8'));
      if (!parsed || !parsed.files || typeof parsed.files !== 'object') return ctx.reply('Invalid backup archive.');
      let restored = 0;
      for (const [name, content] of Object.entries(parsed.files)) {
        if (!/^[a-zA-Z0-9._ -]+\.json$/.test(name)) continue;
        writeJsonSafe(resolveDb(name), typeof content === 'string' ? JSON.parse(content) : content);
        restored++;
      }
      return ctx.reply(`✅ Restored ${restored} database file(s) from backup.`);
    } catch (e) {
      return ctx.reply(`Restore failed: ${e.message}`);
    }
  },
};
