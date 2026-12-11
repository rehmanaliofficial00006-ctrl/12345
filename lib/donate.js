'use strict';

const { resolveDb, readJsonSafe, writeJsonSafe } = require('./phase7kit');
const { folder } = require('./fonts');

const DEFAULT_DB_PATH = resolveDb('donate.json');
const PK_MOBILE_RE = /^(?:03\d{9}|\+923\d{9})$/;
const COOLDOWN_MS = 10 * 1000;
const CLEAR_CONFIRM_TTL_MS = 60 * 1000;

const _cooldowns = new Map();
const _pendingClear = new Map();
let _donateCache = null;

function emptyDonateData() {
  return { jazzcash: null, easypaisa: null, bank: null, note: '' };
}

function getDbPath(customPath) {
  return customPath || DEFAULT_DB_PATH;
}

function loadDonate(customPath) {
  if (!customPath && _donateCache) return _donateCache;
  const saved = readJsonSafe(getDbPath(customPath), null);
  const out = (!saved || typeof saved !== 'object') ? emptyDonateData() : {
    jazzcash: saved.jazzcash || null,
    easypaisa: saved.easypaisa || null,
    bank: saved.bank || null,
    note: typeof saved.note === 'string' ? saved.note : '',
  };
  if (!customPath) _donateCache = out;
  return out;
}

function saveDonate(data, customPath) {
  if (!customPath) _donateCache = data;
  writeJsonSafe(getDbPath(customPath), data);
}

function validatePkMobile(rawNumber) {
  const trimmed = String(rawNumber || '').trim();
  if (!PK_MOBILE_RE.test(trimmed)) {
    return {
      ok: false,
      error: 'Invalid Pakistani mobile number. Use format `03XXXXXXXXX` or `+923XXXXXXXXX` (example: `03001234567` or `+923001234567`).',
    };
  }
  return { ok: true, value: trimmed };
}

function hasAnyDetails(data) {
  return Boolean(data && (data.jazzcash || data.easypaisa || data.bank));
}

function formatDonateMessage(data) {
  if (!hasAnyDetails(data)) {
    return 'Donation details are not set yet.';
  }

  const lines = [];
  if (data.jazzcash) lines.push(`JazzCash: ${data.jazzcash.number} (${data.jazzcash.name})`);
  if (data.easypaisa) lines.push(`Easypaisa: ${data.easypaisa.number} (${data.easypaisa.name})`);
  if (data.bank) {
    const bankDetails = [data.bank.bankName, data.bank.account, data.bank.name ? `(${data.bank.name})` : '']
      .filter(Boolean)
      .join(' • ');
    lines.push(`Bank: ${bankDetails}`);
  }

  const block = folder('DONATE', lines);
  if (data.note && data.note.trim()) return `${block}\n\n${data.note.trim()}`;
  return block;
}

function checkCooldown(userId, now = Date.now()) {
  const key = String(userId || 'anon');
  const last = _cooldowns.get(key) || 0;
  const elapsed = now - last;
  if (elapsed < COOLDOWN_MS) {
    return { allowed: false, waitSec: Math.ceil((COOLDOWN_MS - elapsed) / 1000) };
  }
  _cooldowns.set(key, now);
  return { allowed: true, waitSec: 0 };
}

function resetCooldowns() {
  _cooldowns.clear();
  _pendingClear.clear();
  _donateCache = null;
}

function setJazzCash(number, accountName, customPath) {
  const check = validatePkMobile(number);
  if (!check.ok) return check;
  const name = String(accountName || '').trim();
  if (!name) return { ok: false, error: 'Usage: `.donateadmin jazzcash <number> <account name>`' };
  const data = loadDonate(customPath);
  data.jazzcash = { number: check.value, name };
  saveDonate(data, customPath);
  return { ok: true, data };
}

function setEasypaisa(number, accountName, customPath) {
  const check = validatePkMobile(number);
  if (!check.ok) return check;
  const name = String(accountName || '').trim();
  if (!name) return { ok: false, error: 'Usage: `.donateadmin easypaisa <number> <account name>`' };
  const data = loadDonate(customPath);
  data.easypaisa = { number: check.value, name };
  saveDonate(data, customPath);
  return { ok: true, data };
}

function setBank(bankName, accountOrIban, accountName, customPath) {
  const b = String(bankName || '').trim();
  const acc = String(accountOrIban || '').trim();
  const holder = String(accountName || '').trim();
  if (!b || !acc || !holder) {
    return { ok: false, error: 'Usage: `.donateadmin bank <bank name> <account number or IBAN> <account name>`' };
  }
  const data = loadDonate(customPath);
  data.bank = { bankName: b, account: acc, name: holder };
  saveDonate(data, customPath);
  return { ok: true, data };
}

function setNote(message, customPath) {
  const note = String(message || '').trim();
  if (!note) return { ok: false, error: 'Usage: `.donateadmin note <thank-you message>`' };
  const data = loadDonate(customPath);
  data.note = note;
  saveDonate(data, customPath);
  return { ok: true, data };
}

function removeField(field, customPath) {
  const key = String(field || '').trim().toLowerCase();
  if (!['jazzcash', 'easypaisa', 'bank', 'note'].includes(key)) {
    return { ok: false, error: 'Usage: `.donateadmin remove <jazzcash|easypaisa|bank|note>`' };
  }
  const data = loadDonate(customPath);
  data[key] = key === 'note' ? '' : null;
  saveDonate(data, customPath);
  return { ok: true, field: key, data };
}

function requestClear(adminId, confirmed = false, customPath, now = Date.now()) {
  const key = String(adminId || 'admin');
  const pendingAt = _pendingClear.get(key);
  if (confirmed && pendingAt && now - pendingAt <= CLEAR_CONFIRM_TTL_MS) {
    _pendingClear.delete(key);
    saveDonate(emptyDonateData(), customPath);
    return { ok: true, cleared: true, message: 'All donation details have been cleared.' };
  }
  _pendingClear.set(key, now);
  return {
    ok: true,
    cleared: false,
    message: 'Are you sure you want to clear ALL donation details? Reply with `.donateadmin clear confirm` within 60 seconds.',
  };
}

module.exports = {
  DEFAULT_DB_PATH,
  PK_MOBILE_RE,
  COOLDOWN_MS,
  loadDonate,
  saveDonate,
  validatePkMobile,
  hasAnyDetails,
  formatDonateMessage,
  checkCooldown,
  resetCooldowns,
  setJazzCash,
  setEasypaisa,
  setBank,
  setNote,
  removeField,
  requestClear,
};
