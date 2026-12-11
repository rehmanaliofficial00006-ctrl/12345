'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const atomic = require('./atomic');
const owners = require('./owners');

function resolveDb(name) {
  return atomic.resolveDbPath(name);
}

function readJsonSafe(filePath, fallback = {}) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf8');
    return raw.trim() ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJsonSafe(filePath, data) {
  atomic.writeJsonSync(filePath, data, 2);
}

function digitsOf(jidOrNum) {
  return String(jidOrNum || '').split('@')[0].split(':')[0].replace(/\D/g, '');
}

function parseCtx(args) {
  // Supports native Abdul MD `run(ctx)` and legacy `(sock, m, extra)` calls in tests
  let ctx = {};
  if (args.length === 1 && args[0] && typeof args[0] === 'object') {
    ctx = args[0];
  } else {
    let sock = null, m = null, extra = {};
    for (const a of args) {
      if (!a || typeof a !== 'object') continue;
      if (!sock && typeof a.sendMessage === 'function') sock = a;
      else if (!m && (a.key || a.chat || a.sender || typeof a.reply === 'function')) m = a;
      else extra = a;
    }
    ctx = { ...extra, sock: extra.sock || sock, msg: extra.msg || m };
  }

  const sock = ctx.sock || null;
  const msg = ctx.msg || null;
  const from = ctx.from || (msg && (msg.chat || (msg.key && msg.key.remoteJid))) || '';
  const isGroup = typeof ctx.isGroup === 'boolean' ? ctx.isGroup : String(from).endsWith('@g.us');
  const sender = ctx.sender || (msg && (msg.sender || (msg.key && (msg.key.participant || msg.key.remoteJid)))) || '';
  const text = String(ctx.text ?? ctx.q ?? (Array.isArray(ctx.args) ? ctx.args.join(' ') : '')).trim();
  const cmdArgs = Array.isArray(ctx.args) && ctx.args.length ? ctx.args.map(String) : (text ? text.split(/\s+/) : []);
  const prefix = String(ctx.prefix || '.');
  const command = String(ctx.command || '').toLowerCase();

  const reply = async (content, opts = {}) => {
    const payload = typeof content === 'string' ? { text: content } : content;
    if (typeof content === 'string' && typeof ctx.reply === 'function' && !opts.jid) {
      return ctx.reply(content);
    }
    const targetJid = opts.jid || from;
    if (sock && targetJid) {
      return sock.sendMessage(targetJid, payload, { quoted: opts.noQuote ? undefined : (msg || undefined) });
    }
    return payload;
  };

  const replyPrivate = async (txt) => {
    const d = digitsOf(sender);
    const dmJid = sender.includes('@s.whatsapp.net') ? sender : (d ? `${d}@s.whatsapp.net` : from);
    if (sock && dmJid) return sock.sendMessage(dmJid, { text: txt });
    return reply(txt);
  };

  return {
    raw: ctx,
    sock,
    msg,
    from,
    isGroup,
    sender,
    senderDigits: digitsOf(sender),
    text,
    args: cmdArgs,
    prefix,
    command,
    isOwner: Boolean(ctx.isOwner),
    isSudo: Boolean(ctx.isSudo),
    isAdmin: Boolean(ctx.isAdmin),
    reply,
    replyPrivate,
  };
}

function isOwnerOrSudo(c) {
  if (c.isOwner || c.isSudo) return true;
  if (c.msg && c.msg.key && c.msg.key.fromMe) return true;
  if (c.sender && owners.isOwner(c.sender)) return true;
  if (c.msg && owners.isOwnerMsg(c.msg)) return true;
  return false;
}

async function isGroupAdmin(c) {
  if (!c.isGroup) return false;
  if (c.isAdmin || isOwnerOrSudo(c)) return true;
  if (!c.sock || typeof c.sock.groupMetadata !== 'function') return false;
  try {
    const meta = await c.sock.groupMetadata(c.from);
    const p = (meta.participants || []).find((u) => digitsOf(u.id || u.jid) === c.senderDigits);
    return Boolean(p && (p.admin === 'admin' || p.admin === 'superadmin'));
  } catch {
    return false;
  }
}

const SETTINGS_FILE = resolveDb('phase7-settings.json');
let _settingsCache = null;

function getSettings(forceReload = false) {
  if (_settingsCache && !forceReload) return _settingsCache;
  const base = {
    general: {},
    auto: { autotyping: false, autorecording: false, alwaysonline: false, autoread: false, autoreact: false, statusview: false, autobio: false, autosticker: false },
    reply: { autoreply: false, statuslike: false, mentionreply: false },
    anti: { antibot: false, antiforeign: false, antiviewonce: false, antitoxic: false, antiraid: false, antiscam: false, antipm: false, antibug: false, antiedit: false },
    custom: {
      ownername: '',
      ownernumber: '',
      botdesc: '',
      stickername: 'Abdul MD',
      statusemoji: '💚',
      reactemojis: '❤️,🔥,👍',
      owneremojis: '👑',
      ratelimit: { enabled: false, maxPerMin: 15 },
      didyoumean: true,
      errorreport: false,
      antibanmode: false,
      sessionBackupAuto: false,
      sessionBackupCloud: true,
      menuStyle: 'tree',
    },
    groups: {},
    userLang: {},
    favorites: {},
  };
  const saved = readJsonSafe(SETTINGS_FILE, {});
  _settingsCache = {
    ...base,
    ...saved,
    general: { ...base.general, ...(saved.general || {}) },
    auto: { ...base.auto, ...(saved.auto || {}) },
    reply: { ...base.reply, ...(saved.reply || {}) },
    anti: { ...base.anti, ...(saved.anti || {}) },
    custom: { ...base.custom, ...(saved.custom || {}) },
    groups: saved.groups || {},
    userLang: saved.userLang || {},
    favorites: saved.favorites || {},
  };
  return _settingsCache;
}

function saveSettings(data) {
  _settingsCache = data;
  writeJsonSafe(SETTINGS_FILE, data);
}

function updateBotCustomField(key, value) {
  try {
    const bc = require('./botcustom');
    if (bc && typeof bc.savePatch === 'function') {
      bc.savePatch({ [key]: value });
    }
  } catch {}
  const s = getSettings();
  s.custom[key] = value;
  saveSettings(s);
}

function getGroupConfig(groupJid) {
  const s = getSettings();
  if (!s.groups[groupJid]) s.groups[groupJid] = {};
  return { settings: s, gc: s.groups[groupJid] };
}

function parseOnOff(arg) {
  const v = String(arg || '').trim().toLowerCase();
  if (['on', 'enable', 'enabled', '1', 'true', 'yes'].includes(v)) return true;
  if (['off', 'disable', 'disabled', '0', 'false', 'no'].includes(v)) return false;
  return null;
}

async function fetchJsonSafe(url, opts = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs || 15000);
  try {
    const res = await fetch(url, { ...opts, signal: controller.signal });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch {}
    return { ok: res.ok, status: res.status, json, text };
  } finally {
    clearTimeout(timer);
  }
}

function getAbdulApiConfig() {
  const baseUrl = String(process.env.ABDUL_API_URL || '').trim().replace(/\/+$/, '');
  const apiKey = String(process.env.ABDUL_API_KEY || '').split(/[\r\n,]+/)[0].trim();
  return { baseUrl, apiKey, configured: Boolean(baseUrl && apiKey) };
}

async function callAbdulTool(toolName, queryParams = {}) {
  const cfg = getAbdulApiConfig();
  if (!cfg.configured) {
    return {
      ok: false,
      missingKey: true,
      error: `External API not configured. Set \`ABDUL_API_URL\` and \`ABDUL_API_KEY\` in \`.env\` (endpoint: \`/api/${toolName}\`).`,
    };
  }
  const url = new URL(`${cfg.baseUrl}/api/${toolName}`);
  url.searchParams.set('apikey', cfg.apiKey);
  for (const [k, v] of Object.entries(queryParams)) {
    if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
  }
  try {
    const res = await fetchJsonSafe(url.toString(), {
      headers: { 'x-api-key': cfg.apiKey, Accept: 'application/json' },
    });
    if (!res.ok) {
      return { ok: false, error: `ABDUL API (/api/${toolName}) returned HTTP ${res.status}.` };
    }
    return { ok: true, data: res.json || res.text };
  } catch (err) {
    return { ok: false, error: `API request failed: ${err.name === 'AbortError' ? 'timed out' : err.message}` };
  }
}

module.exports = {
  ROOT,
  resolveDb,
  readJsonSafe,
  writeJsonSafe,
  digitsOf,
  parseCtx,
  isOwnerOrSudo,
  isGroupAdmin,
  getSettings,
  saveSettings,
  updateBotCustomField,
  getGroupConfig,
  parseOnOff,
  fetchJsonSafe,
  getAbdulApiConfig,
  callAbdulTool,
};
