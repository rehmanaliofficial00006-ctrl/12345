'use strict';

const fs = require('fs');
const path = require('path');
const { getSettings, saveSettings, callAbdulTool, digitsOf, resolveDb } = require('./phase7kit');

const _lastScheduleFire = new Map();
const _scamPatterns = [
  /\b(?:free\s+(?:uc|diamonds?|robux|nitro|iphone)|claim\s+free\s+(?:uc|gift|prize|airdrop))\b/i,
  /(?:whatsapp-?prize|free-?uc-|claim-?airdrop|crypto-?doubler|earn-?1000-?daily)/i,
  /\b(?:send\s+\d+\s+to\s+get\s+\d+|double\s+your\s+(?:money|btc|usdt))\b/i,
];

async function handleStatus(sock, msg) {
  try {
    if (!msg || !msg.key || msg.key.fromMe) return;
    const s = getSettings();
    if (s.auto && s.auto.statusview && typeof sock.readMessages === 'function') {
      sock.readMessages([msg.key]).catch(() => {});
    }
    if (s.reply && s.reply.statuslike) {
      const emoji = (s.custom && s.custom.statusemoji) || '💚';
      const participant = msg.key.participant || msg.participant;
      if (participant && typeof sock.sendMessage === 'function') {
        sock.sendMessage(
          'status@broadcast',
          { react: { key: msg.key, text: emoji } },
          { statusJidList: [participant] }
        ).catch(() => {});
      }
    }
  } catch {}
}

async function reportCommandError(sock, command, err) {
  try {
    const s = getSettings();
    if (!s.custom || !s.custom.errorreport) return;
    const alerts = require('./owneralerts');
    const summary = String((err && (err.message || err)) || 'Unknown error').slice(0, 300);
    await alerts.sendAlert(
      `cmd_err_${command}`,
      `⚠️ *ERROR REPORT*\nCommand: \`${command}\`\nError: ${summary}\nTime: ${new Date().toISOString()}`,
      sock
    );
  } catch {}
}

async function tickGroupSchedules(sock) {
  try {
    if (!sock || typeof sock.groupSettingUpdate !== 'function') return;
    const s = getSettings();
    const groups = s.groups || {};
    const now = new Date();
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: process.env.TZ || 'Asia/Karachi',
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour12: false,
    }).formatToParts(now);
    const get = (t) => (parts.find((p) => p.type === t) || {}).value || '';
    const hhmm = `${get('hour')}:${get('minute')}`;
    const dayKey = `${get('year')}-${get('month')}-${get('day')}-${hhmm}`;

    for (const [jid, gc] of Object.entries(groups)) {
      if (!jid.endsWith('@g.us') || !gc || !gc.schedule) continue;
      if (gc.schedule.open === hhmm && _lastScheduleFire.get(`${jid}:open`) !== dayKey) {
        _lastScheduleFire.set(`${jid}:open`, dayKey);
        await sock.groupSettingUpdate(jid, 'not_announcement').catch(() => {});
        await sock.sendMessage(jid, { text: `🔓 Scheduled open (${hhmm}) — group is now open.` }).catch(() => {});
      }
      if (gc.schedule.close === hhmm && _lastScheduleFire.get(`${jid}:close`) !== dayKey) {
        _lastScheduleFire.set(`${jid}:close`, dayKey);
        await sock.groupSettingUpdate(jid, 'announcement').catch(() => {});
        await sock.sendMessage(jid, { text: `🔒 Scheduled close (${hhmm}) — only admins can chat now.` }).catch(() => {});
      }
    }
  } catch {}
}

function isScamText(body) {
  const txt = String(body || '');
  if (txt.length < 8) return false;
  return _scamPatterns.some((re) => re.test(txt));
}

async function maybeRunDailySessionBackup(sock) {
  try {
    const s = getSettings();
    if (!s.custom || !s.custom.sessionBackupAuto) return;
    const last = Number(s.custom.lastSessionBackupAt || 0);
    const DAY_MS = 24 * 60 * 60 * 1000;
    if (Date.now() - last < DAY_MS) return;
    const sb = require('../plugins/owner/sessionbackup');
    if (sb && typeof sb.runSessionBackupNow === 'function') {
      const res = sb.runSessionBackupNow();
      if (res && res.ok) {
        s.custom.lastSessionBackupAt = Date.now();
        saveSettings(s);
        // Optional Cloud Delivery straight to Owner's private WhatsApp chat
        if (s.custom.sessionBackupCloud !== false && res.fullPath && fs.existsSync(res.fullPath)) {
          const activeSock = sock || global.sock;
          const cfg = require('../config');
          let vNum = ''; try { vNum = require('./pairverify.js').getVerifyNumber() } catch {}
          const ownerNum = vNum || String(cfg.OWNER_NUMBER || process.env.OWNER_NUMBER || '').replace(/\D/g, '');
          if (activeSock && ownerNum) {
            await activeSock.sendMessage(`${ownerNum}@s.whatsapp.net`, {
              document: fs.readFileSync(res.fullPath),
              fileName: res.file,
              mimetype: 'application/gzip',
              caption: `☁️ *DAILY SESSION CLOUD BACKUP*\nFile: \`${res.file}\`\nKept on disk: ${res.kept}/7`,
            }).catch(() => {});
          }
        }
      }
    }
  } catch {}
}

/**
 * Local dark glassmorphism Welcome Card rendered via @napi-rs/canvas (zero external dependency fallback)
 */
async function renderLocalWelcomeCard({ username, groupName, memberCount, avatarUrl }) {
  try {
    const { createCanvas, loadImage } = require('@napi-rs/canvas');
    const W = 900, H = 420;
    const canvas = createCanvas(W, H);
    const ctx = canvas.getContext('2d');

    // Deep obsidian-emerald + sapphire aurora backdrop
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#040814');
    bg.addColorStop(0.55, '#0b1838');
    bg.addColorStop(1, '#071d26');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Glow orbs
    const g1 = ctx.createRadialGradient(160, 90, 10, 160, 90, 260);
    g1.addColorStop(0, 'rgba(16,185,129,0.42)');
    g1.addColorStop(1, 'rgba(16,185,129,0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);

    const g2 = ctx.createRadialGradient(760, 340, 10, 760, 340, 290);
    g2.addColorStop(0, 'rgba(56,189,248,0.40)');
    g2.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);

    // Frosted glass panel
    ctx.fillStyle = 'rgba(12, 22, 46, 0.72)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(38, 38, W - 76, H - 76, 26);
    ctx.fill();
    ctx.stroke();

    // Top neon accent bar
    const bar = ctx.createLinearGradient(80, 0, W - 80, 0);
    bar.addColorStop(0, '#10B981');
    bar.addColorStop(0.5, '#38BDF8');
    bar.addColorStop(1, '#8B5CF6');
    ctx.fillStyle = bar;
    ctx.fillRect(90, 38, W - 180, 5);

    // Circular Avatar (or stylish initial badge)
    const cx = 175, cy = H / 2, r = 82;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    let drewImg = false;
    if (avatarUrl) {
      try {
        const res = await fetch(avatarUrl, { signal: AbortSignal.timeout(5000) });
        if (res.ok) {
          const img = await loadImage(Buffer.from(await res.arrayBuffer()));
          ctx.drawImage(img, cx - r, cy - r, r * 2, r * 2);
          drewImg = true;
        }
      } catch {}
    }
    if (!drewImg) {
      const avBg = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
      avBg.addColorStop(0, '#10B981');
      avBg.addColorStop(1, '#2563EB');
      ctx.fillStyle = avBg;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 64px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(username || 'U').slice(0, 2).toUpperCase(), cx, cy + 4);
    }
    ctx.restore();

    // Text Content
    ctx.textAlign = 'left';
    ctx.fillStyle = '#10B981';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('✦ WELCOME TO THE GROUP', 295, 130);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText(`@${String(username || 'Member').slice(0, 22)}`, 295, 192);

    ctx.fillStyle = '#94A8C9';
    ctx.font = '600 24px sans-serif';
    ctx.fillText(String(groupName || 'WhatsApp Group').slice(0, 34), 295, 240);

    // Member pill
    ctx.fillStyle = 'rgba(56,189,248,0.18)';
    ctx.strokeStyle = 'rgba(56,189,248,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(295, 272, 230, 42, 21);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38BDF8';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText(`Member #${memberCount || 1}  •  Abdul MD`, 316, 299);

    return canvas.toBuffer('image/png');
  } catch {
    return null;
  }
}

async function sendWelcomeCardIfEnabled(sock, groupJid, participantJid) {
  try {
    const s = getSettings();
    const gc = (s.groups && s.groups[groupJid]) || {};
    if (!gc.welcomecard) return;
    let meta = null;
    try { meta = await require('./speedcache').getGroupMetadata(sock, groupJid); } catch {}
    const groupName = (meta && meta.subject) || 'the group';
    const num = digitsOf(participantJid);
    const memberCount = (meta && meta.participants && meta.participants.length) || 1;
    let avatar = '';
    try { avatar = await sock.profilePictureUrl(participantJid, 'image'); } catch {}

    // 1. Try ABDUL X TECH API first
    const apiRes = await callAbdulTool('welcome-goodbye-image', {
      type: 'welcome',
      username: num,
      guildName: groupName,
      memberCount,
      avatar,
    });
    if (apiRes.ok && apiRes.data && (apiRes.data.url || apiRes.data.image)) {
      const imgUrl = apiRes.data.url || apiRes.data.image;
      await sock.sendMessage(groupJid, {
        image: { url: imgUrl },
        caption: `🎉 Welcome @${num} to *${groupName}*! (Member #${memberCount})`,
        mentions: [participantJid],
      }).catch(() => {});
      return;
    }

    // 2. Local @napi-rs/canvas dark glassmorphism fallback (always sends an image!)
    const localBuf = await renderLocalWelcomeCard({ username: num, groupName, memberCount, avatarUrl: avatar });
    if (localBuf) {
      await sock.sendMessage(groupJid, {
        image: localBuf,
        caption: `🎉 Welcome @${num} to *${groupName}*! (Member #${memberCount})`,
        mentions: [participantJid],
      }).catch(() => {});
      return;
    }

    // 3. Last-resort styled text card
    await sock.sendMessage(groupJid, {
      text: `╭───〔 🎉 *WELCOME* 〕───╮\n│ 👋 Salam @${num}!\n│ 📌 Group: *${groupName}*\n│ 👥 Member #${memberCount}\n╰────────────────────╯`,
      mentions: [participantJid],
    }).catch(() => {});
  } catch {}
}

module.exports = {
  handleStatus,
  reportCommandError,
  tickGroupSchedules,
  isScamText,
  maybeRunDailySessionBackup,
  renderLocalWelcomeCard,
  sendWelcomeCardIfEnabled,
};
