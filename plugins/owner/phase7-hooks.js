'use strict';

const { getSettings, digitsOf } = require('../../lib/phase7kit');
const rt = require('../../lib/phase7-runtime');

let _alwaysOnlineTimer = null;
let _sessionBackupTimer = null;
let _autoBioTimer = null;
let _activeSock = null;

const _msgTextCache = new Map();
const _slowmodeLast = new Map();
const _autoWarnCount = new Map();
const _pmWarnedAt = new Map();

const ZERO_WIDTH_RE = /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g;
const EMOJI_RE = /(?:\p{Extended_Pictographic}|\u200D|\uFE0F)/gu;
const CHANNEL_LINK_RE = /(?:https?:\/\/)?(?:www\.)?whatsapp\.com\/channel\/[A-Za-z0-9_-]+/i;

function pickEmoji(csv, fallback) {
  const arr = String(csv || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!arr.length) return fallback;
  return arr[Math.floor(Math.random() * arr.length)];
}

function unwrapMsg(m) {
  let cur = m || {};
  for (let i = 0; i < 4; i++) {
    const next = cur.ephemeralMessage?.message || cur.viewOnceMessage?.message || cur.viewOnceMessageV2?.message || cur.documentWithCaptionMessage?.message;
    if (!next) break;
    cur = next;
  }
  return cur;
}

function cacheMsgText(id, chat, sender, text) {
  if (!id || !text) return;
  if (_msgTextCache.size > 500) {
    const first = _msgTextCache.keys().next().value;
    if (first !== undefined) _msgTextCache.delete(first);
  }
  _msgTextCache.set(id, { text: String(text).slice(0, 600), sender, chat });
}

async function isSenderGroupAdmin(sock, groupJid, sender) {
  try {
    const meta = await require('../../lib/speedcache').getGroupMetadata(sock, groupJid);
    if (!meta || !Array.isArray(meta.participants)) return false;
    const d = digitsOf(sender);
    const p = meta.participants.find((u) => digitsOf(u.id || u.jid) === d);
    return Boolean(p && (p.admin === 'admin' || p.admin === 'superadmin'));
  } catch {
    return false;
  }
}

async function enforceGroupViolation(sock, msg, from, sender, gc, ruleLabel, reasonText) {
  sock.sendMessage(from, { delete: msg.key }).catch(() => {});

  const limit = gc.warnlimit !== undefined ? Number(gc.warnlimit) : 3;
  const uid = digitsOf(sender);
  const wKey = `${from}:${uid}`;
  const count = (_autoWarnCount.get(wKey) || 0) + 1;
  _autoWarnCount.set(wKey, count);
  if (_autoWarnCount.size > 2000) _autoWarnCount.clear();

  const warnTag = limit > 0 ? ` (Warn ${count}/${limit})` : '';
  await sock.sendMessage(from, {
    text: `🛡️ *${ruleLabel}*${warnTag}\n@${uid} — ${reasonText}`,
    mentions: [sender],
  }).catch(() => {});

  if (limit > 0 && count >= limit) {
    _autoWarnCount.delete(wKey);
    await sock.sendMessage(from, {
      text: `🚫 @${uid} reached ${limit}/${limit} warnings and has been removed.`,
      mentions: [sender],
    }).catch(() => {});
    await sock.groupParticipantsUpdate(from, [sender], 'remove').catch(() => {});
  }
  return true;
}

module.exports = {
  name: 'phase7-hooks',
  hook: true,

  init(sock) {
    _activeSock = sock;

    if (!_alwaysOnlineTimer) {
      _alwaysOnlineTimer = setInterval(() => {
        try {
          const s = getSettings();
          if (s.auto && s.auto.alwaysonline && !(s.custom && s.custom.antibanmode) && _activeSock && typeof _activeSock.sendPresenceUpdate === 'function') {
            _activeSock.sendPresenceUpdate('available').catch(() => {});
          }
        } catch {}
      }, 55000);
      if (_alwaysOnlineTimer.unref) _alwaysOnlineTimer.unref();
    }

    if (!_sessionBackupTimer) {
      _sessionBackupTimer = setInterval(() => rt.maybeRunDailySessionBackup(_activeSock), 30 * 60 * 1000);
      if (_sessionBackupTimer.unref) _sessionBackupTimer.unref();
      setTimeout(() => rt.maybeRunDailySessionBackup(_activeSock), 15000);
    }

    if (!_autoBioTimer) {
      _autoBioTimer = setInterval(() => {
        try {
          const s = getSettings();
          if (s.auto && s.auto.autobio && _activeSock && typeof _activeSock.updateProfileStatus === 'function') {
            const upSec = Math.floor(process.uptime());
            const h = Math.floor(upSec / 3600);
            const m = Math.floor((upSec % 3600) / 60);
            _activeSock.updateProfileStatus(`⚡ Abdul MD Online • Uptime: ${h}h ${m}m`).catch(() => {});
          }
        } catch {}
      }, 15 * 60 * 1000);
      if (_autoBioTimer.unref) _autoBioTimer.unref();
    }
  },

  async passive({ sock, msg, from, sender, isGroup, body, prefix, isOwner }) {
    if (!msg || !msg.key || msg.key.fromMe) return false;
    const s = getSettings();
    const raw = unwrapMsg(msg.message);
    const antiBan = Boolean(s.custom && s.custom.antibanmode);

    // 0. Anti-PM guard
    if (!isGroup && !isOwner && s.anti && s.anti.antipm) {
      const uid = digitsOf(sender);
      const now = Date.now();
      if (now - (_pmWarnedAt.get(uid) || 0) > 60000) {
        _pmWarnedAt.set(uid, now);
        await sock.sendMessage(from, {
          text: '🚫 *ANTI-PM ACTIVE*\nPrivate chat commands are restricted by the bot owner. Please use the bot inside authorized groups.',
        }, { quoted: msg }).catch(() => {});
      }
      return true;
    }

    // 1. Auto-Read
    if (s.auto && s.auto.autoread && typeof sock.readMessages === 'function') {
      sock.readMessages([msg.key]).catch(() => {});
    }

    // 2. Presence indicators (suppressed if Anti-Ban Paced Mode is ON)
    if (!antiBan && typeof sock.sendPresenceUpdate === 'function') {
      if (s.auto && s.auto.autotyping) {
        sock.sendPresenceUpdate('composing', from).catch(() => {});
      } else if (s.auto && s.auto.autorecording) {
        sock.sendPresenceUpdate('recording', from).catch(() => {});
      }
    }

    // 3. Auto-React
    if (!antiBan && s.auto && s.auto.autoreact) {
      const emoji = isOwner
        ? pickEmoji(s.custom && s.custom.owneremojis, '👑')
        : pickEmoji(s.custom && s.custom.reactemojis, '❤️');
      sock.sendMessage(from, { react: { text: emoji, key: msg.key } }).catch(() => {});
    }

    // 4. Group Anti-Edit detection + ring cache
    if (isGroup) {
      const gc = (s.groups && s.groups[from]) || {};
      const editProt = raw.protocolMessage && raw.protocolMessage.type === 14 && raw.protocolMessage.editedMessage;
      const editWrap = raw.editedMessage && raw.editedMessage.message;
      if ((gc.antiedit || (s.anti && s.anti.antiedit)) && (editProt || editWrap)) {
        const origKeyId = (raw.protocolMessage && raw.protocolMessage.key && raw.protocolMessage.key.id) || '';
        const oldRec = origKeyId ? _msgTextCache.get(origKeyId) : null;
        const editedObj = editProt || editWrap;
        const newText =
          editedObj?.conversation ||
          editedObj?.extendedTextMessage?.text ||
          editedObj?.imageMessage?.caption ||
          editedObj?.videoMessage?.caption ||
          '';
        if (oldRec && newText && oldRec.text !== newText) {
          sock.sendMessage(from, {
            text: `✏️ *ANTI-EDIT DETECTED*\n├── User: @${digitsOf(sender)}\n├── Before: ${oldRec.text}\n└── After: ${newText}`,
            mentions: [sender],
          }).catch(() => {});
        }
        if (origKeyId && newText) cacheMsgText(origKeyId, from, sender, newText);
        return false;
      }
      if (body && msg.key.id) cacheMsgText(msg.key.id, from, sender, body);
    }

    // 5. Mention Reply in Groups
    if (isGroup && s.reply && s.reply.mentionreply) {
      const ci = raw.extendedTextMessage?.contextInfo || {};
      const mentioned = Array.isArray(ci.mentionedJid) ? ci.mentionedJid : [];
      const botDigits = digitsOf(sock.user && sock.user.id);
      const botLid = digitsOf(sock.user && sock.user.lid);
      const botMentioned = mentioned.some((j) => {
        const d = digitsOf(j);
        return d && (d === botDigits || (botLid && d === botLid));
      });
      if (botMentioned && !String(body || '').startsWith(prefix || '.')) {
        sock.sendMessage(
          from,
          { text: `👋 Ji! Main hazir hoon. Commands dekhne ke liye \`${prefix || '.'}menu\` likhein.` },
          { quoted: msg }
        ).catch(() => {});
      }
    }

    // 6. Group Anti-Shield Suite (non-owner, non-admin only)
    if (isGroup && !isOwner) {
      const gc = (s.groups && s.groups[from]) || {};
      const hasAnyGuard = Boolean(
        gc.antiscam || gc.antibug || (s.anti && s.anti.antibug) ||
        gc.antihidetag || gc.antichannel || gc.antistatus || gc.antiforward ||
        gc.antiimage || gc.antivideo || gc.antiaudio || gc.antidocument || gc.antisticker ||
        gc.anticontact || gc.antilocation || gc.antipoll ||
        gc.anticaps || gc.antiemojispam || gc.antilongtext || gc.slowmode
      );

      if (hasAnyGuard) {
        const admin = await isSenderGroupAdmin(sock, from, sender);
        if (!admin) {
          const textStr = String(body || '');
          const extCi =
            raw.extendedTextMessage?.contextInfo ||
            raw.imageMessage?.contextInfo ||
            raw.videoMessage?.contextInfo ||
            raw.audioMessage?.contextInfo ||
            raw.documentMessage?.contextInfo ||
            raw.stickerMessage?.contextInfo ||
            {};

          if (gc.antibug || (s.anti && s.anti.antibug)) {
            const zwCount = (textStr.match(ZERO_WIDTH_RE) || []).length;
            if (textStr.length > 4500 || zwCount > 120) {
              return enforceGroupViolation(sock, msg, from, sender, gc, 'ANTI-BUG / VIRTEX', 'Crash/lag payload blocked.');
            }
          }
          if (gc.antiscam && textStr && rt.isScamText(textStr)) {
            return enforceGroupViolation(sock, msg, from, sender, gc, 'ANTI-SCAM', 'Scam or fake-giveaway message removed.');
          }
          if (gc.antihidetag) {
            const mentions = Array.isArray(extCi.mentionedJid) ? extCi.mentionedJid : [];
            if (mentions.length >= 5) {
              return enforceGroupViolation(sock, msg, from, sender, gc, 'ANTI-HIDETAG', 'Mass-mentioning members is not allowed.');
            }
          }
          if (gc.antichannel) {
            const isNewsletterFwd = Boolean(extCi.forwardedNewsletterMessageInfo);
            if (isNewsletterFwd || CHANNEL_LINK_RE.test(textStr)) {
              return enforceGroupViolation(sock, msg, from, sender, gc, 'ANTI-CHANNEL', 'WhatsApp Channel links & forwards are disabled.');
            }
          }
          if (gc.antistatus && (raw.groupStatusMentionMessage || raw.statusMentionMessage)) {
            return enforceGroupViolation(sock, msg, from, sender, gc, 'ANTI-STATUS', 'Tagging this group in statuses is disabled.');
          }
          if (gc.antiforward && (extCi.isForwarded || Number(extCi.forwardingScore || 0) >= 1)) {
            return enforceGroupViolation(sock, msg, from, sender, gc, 'ANTI-FORWARD', 'Forwarded messages are disabled in this group.');
          }
          if (gc.antiimage && raw.imageMessage) {
            return enforceGroupViolation(sock, msg, from, sender, gc, 'ANTI-IMAGE', 'Images are restricted to admins only.');
          }
          if (gc.antivideo && raw.videoMessage) {
            return enforceGroupViolation(sock, msg, from, sender, gc, 'ANTI-VIDEO', 'Videos are restricted to admins only.');
          }
          if (gc.antiaudio && raw.audioMessage) {
            return enforceGroupViolation(sock, msg, from, sender, gc, 'ANTI-AUDIO', 'Audio & voice notes are restricted to admins.');
          }
          if (gc.antidocument && raw.documentMessage) {
            return enforceGroupViolation(sock, msg, from, sender, gc, 'ANTI-DOCUMENT', 'Documents are restricted to admins only.');
          }
          if (gc.antisticker && raw.stickerMessage) {
            return enforceGroupViolation(sock, msg, from, sender, gc, 'ANTI-STICKER', 'Stickers are disabled in this group.');
          }
          if (gc.anticontact && (raw.contactMessage || raw.contactsArrayMessage)) {
            return enforceGroupViolation(sock, msg, from, sender, gc, 'ANTI-CONTACT', 'Contact cards are disabled in this group.');
          }
          if (gc.antilocation && (raw.locationMessage || raw.liveLocationMessage)) {
            return enforceGroupViolation(sock, msg, from, sender, gc, 'ANTI-LOCATION', 'Location sharing is disabled in this group.');
          }
          if (gc.antipoll && (raw.pollCreationMessage || raw.pollCreationMessageV2 || raw.pollCreationMessageV3)) {
            return enforceGroupViolation(sock, msg, from, sender, gc, 'ANTI-POLL', 'Creating polls is restricted to admins.');
          }
          if (gc.anticaps && textStr.length >= 25) {
            const letters = textStr.replace(/[^A-Za-z]/g, '');
            const upper = textStr.replace(/[^A-Z]/g, '');
            if (letters.length >= 20 && upper.length / letters.length >= 0.75) {
              return enforceGroupViolation(sock, msg, from, sender, gc, 'ANTI-CAPS', 'Please avoid shouting in ALL CAPS.');
            }
          }
          if (gc.antiemojispam && textStr) {
            const emojis = textStr.match(EMOJI_RE) || [];
            if (emojis.length >= 15) {
              return enforceGroupViolation(sock, msg, from, sender, gc, 'ANTI-EMOJI SPAM', 'Too many emojis in one message.');
            }
          }
          if (gc.antilongtext && textStr.length > 1500) {
            return enforceGroupViolation(sock, msg, from, sender, gc, 'ANTI-LONGTEXT', 'Message exceeds 1,500 character limit.');
          }
          if (gc.slowmode) {
            const sec = typeof gc.slowmode === 'number' && gc.slowmode > 0 ? gc.slowmode : 10;
            const sk = `${from}:${digitsOf(sender)}`;
            const now = Date.now();
            const prev = _slowmodeLast.get(sk) || 0;
            if (now - prev < sec * 1000) {
              sock.sendMessage(from, { delete: msg.key }).catch(() => {});
              return true;
            }
            _slowmodeLast.set(sk, now);
            if (_slowmodeLast.size > 3000) _slowmodeLast.clear();
          }
        }
      }
    }

    return false;
  },

  async onParticipants(sock, ev) {
    try {
      if (!ev || !ev.id || !String(ev.id).endsWith('@g.us') || ev.action !== 'add') return;
      const s = getSettings();
      const gc = (s.groups && s.groups[ev.id]) || {};
      const participants = Array.isArray(ev.participants) ? ev.participants : [];
      const allowedCode = String(gc.allowedCountryCode || '92').replace(/^\+/, '');

      for (const jid of participants) {
        const d = digitsOf(jid);
        if (gc.antiforeign && d && !d.startsWith(allowedCode)) {
          try { if (require('../../lib/owners').isOwner(jid)) continue; } catch {}
          await sock.sendMessage(ev.id, {
            text: `🚫 *ANTI-FOREIGN*\nRemoving @${d} (only +${allowedCode} numbers allowed in this group).`,
            mentions: [jid],
          }).catch(() => {});
          await sock.groupParticipantsUpdate(ev.id, [jid], 'remove').catch(() => {});
          continue;
        }
        if (gc.welcomecard) {
          await rt.sendWelcomeCardIfEnabled(sock, ev.id, jid);
        }
      }
    } catch {}
  },
};
