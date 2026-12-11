'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { parseCtx, isOwnerOrSudo, ROOT, resolveDb, getSettings, saveSettings } = require('../../lib/phase7kit');
const BACKUP_ROOT = resolveDb('session-backups');
const MAX_KEEP = 7;

function findSessionDir() {
  for (const name of ['session', 'sessions', 'auth_info_baileys', 'baileys_session']) {
    const p = path.join(ROOT, name);
    if (fs.existsSync(p) && fs.statSync(p).isDirectory()) return p;
  }
  return null;
}

function runSessionBackupNow() {
  const sessDir = findSessionDir();
  if (!sessDir) return { ok: false, error: 'Session folder not found.' };
  fs.mkdirSync(BACKUP_ROOT, { recursive: true });
  const files = {};
  for (const e of fs.readdirSync(sessDir, { withFileTypes: true })) {
    if (e.isFile() && e.name.endsWith('.json')) files[e.name] = fs.readFileSync(path.join(sessDir, e.name), 'utf8');
  }
  const outName = `session-${new Date().toISOString().replace(/[:.]/g, '-')}.json.gz`;
  const fullPath = path.join(BACKUP_ROOT, outName);
  fs.writeFileSync(fullPath, zlib.gzipSync(Buffer.from(JSON.stringify(files), 'utf8')));
  const all = fs.readdirSync(BACKUP_ROOT).filter((f) => f.endsWith('.json.gz')).sort().reverse();
  for (const old of all.slice(MAX_KEEP)) fs.unlinkSync(path.join(BACKUP_ROOT, old));
  return { ok: true, file: outName, fullPath, kept: Math.min(all.length, MAX_KEEP) };
}

module.exports = {
  name: 'sessionbackup',
  command: ['sessionbackup'],
  category: 'owner',
  owner: true,
  desc: 'Run or toggle automatic daily session backups + owner WhatsApp cloud delivery (keeps last 7)',
  usage: '.sessionbackup now | on | off | cloud on|off | send | list',
  runSessionBackupNow,
  async run(...args) {
    const ctx = parseCtx(args);
    if (!isOwnerOrSudo(ctx)) return ctx.reply('Owner only.');
    const sub = (ctx.args[0] || 'now').toLowerCase();
    const s = getSettings();

    if (sub === 'on' || sub === 'off') {
      s.custom.sessionBackupAuto = sub === 'on';
      saveSettings(s);
      return ctx.reply(`Daily automatic session backup is now *${sub.toUpperCase()}* (keeps last ${MAX_KEEP}).`);
    }
    if (sub === 'cloud') {
      const st = (ctx.args[1] || '').toLowerCase();
      if (st !== 'on' && st !== 'off') {
        return ctx.reply(`Cloud backup to Owner chat is *${s.custom.sessionBackupCloud !== false ? 'ON' : 'OFF'}*.\nUsage: \`.sessionbackup cloud on | off\``);
      }
      s.custom.sessionBackupCloud = st === 'on';
      saveSettings(s);
      return ctx.reply(`☁️ Owner WhatsApp cloud backup delivery is now *${st.toUpperCase()}*.`);
    }
    if (sub === 'list') {
      const list = fs.existsSync(BACKUP_ROOT) ? fs.readdirSync(BACKUP_ROOT).filter((f) => f.endsWith('.json.gz')).sort().reverse() : [];
      return ctx.reply(list.length ? `📦 *SESSION BACKUPS (${list.length}/${MAX_KEEP})*\n` + list.map((f) => `• ${f}`).join('\n') : 'No session backups yet.');
    }

    const res = runSessionBackupNow();
    if (!res.ok) return ctx.reply(res.error);
    if (sub === 'send' || s.custom.sessionBackupCloud !== false) {
      await ctx.reply({
        document: fs.readFileSync(res.fullPath),
        fileName: res.file,
        mimetype: 'application/gzip',
        caption: `☁️ Session backup saved: \`${res.file}\` (${res.kept}/${MAX_KEEP}).`,
      });
      return;
    }
    return ctx.reply(`✅ Session backup saved: \`${res.file}\` (keeping last ${res.kept}/${MAX_KEEP}).`);
  },
};
