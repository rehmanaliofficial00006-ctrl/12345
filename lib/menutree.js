'use strict';

const fs = require('fs');
const path = require('path');
const { DIVIDER, folder } = require('./fonts');
const menuGroups = require('./menugroups');

const BOTCUSTOM_PATH = path.resolve(__dirname, '..', 'database', 'botcustom.json');
let _runtimeStyle = null;

function readBotCustom() {
  try {
    if (fs.existsSync(BOTCUSTOM_PATH)) return JSON.parse(fs.readFileSync(BOTCUSTOM_PATH, 'utf8'));
  } catch {}
  return {};
}

function getMenuStyle() {
  if (_runtimeStyle) return _runtimeStyle;
  if (process.env.MENU_STYLE) return String(process.env.MENU_STYLE).toLowerCase() === 'classic' ? 'classic' : 'tree';
  const cfg = readBotCustom();
  if (cfg && typeof cfg.menuStyle === 'string') return cfg.menuStyle.toLowerCase() === 'classic' ? 'classic' : 'tree';
  return 'tree';
}

function setMenuStyle(style, persist = true) {
  const norm = String(style || '').toLowerCase() === 'classic' ? 'classic' : 'tree';
  _runtimeStyle = norm;
  if (persist) {
    try {
      const bc = require('./botcustom');
      if (bc && typeof bc.savePatch === 'function') bc.savePatch({ menuStyle: norm });
    } catch {}
  }
  return norm;
}

function renderTreeSection(category, cmds = [], prefix = '.', opts = {}, defaultPageSize = 150) {
  const o = (opts && typeof opts === 'object') ? opts : {};
  const page = Math.max(1, Number(o.page) || 1);
  const pageSize = Math.max(1, Number(o.pageSize) || defaultPageSize);
  const clean = [...new Set((cmds || []).map((c) => String(c || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  if (!clean.length) return '';

  const groupId = menuGroups.resolveMenuGroup(category) || String(category || '').toLowerCase();
  const icon = menuGroups.iconOf(groupId);
  const label = menuGroups.labelOf(groupId);
  const title = `${icon} ${label}`;

  // Group `set` (ANTI & BOT SETTINGS) renders each section as its own folder A-Z
  if (groupId === 'set') {
    const sections = menuGroups.groupSetCommands(clean);
    const flat = [];
    for (const sec of sections) {
      for (const cmd of sec.commands) flat.push({ section: sec.title, cmd });
    }
    const totalPages = o.all ? 1 : Math.max(1, Math.ceil(flat.length / pageSize));
    const curPage = Math.min(page, totalPages);
    const slice = o.all ? flat : flat.slice((curPage - 1) * pageSize, curPage * pageSize);

    const pageBuckets = [];
    const bucketMap = new Map();
    for (const row of slice) {
      if (!bucketMap.has(row.section)) {
        const b = { title: row.section, commands: [] };
        bucketMap.set(row.section, b);
        pageBuckets.push(b);
      }
      bucketMap.get(row.section).commands.push(row.cmd);
    }

    const pageTag = (!o.all && totalPages > 1) ? ` • page ${curPage}/${totalPages}` : '';
    const blocks = pageBuckets.map((b) => folder(b.title, b.commands, { code: true, prefix }));
    const out = [`📁 *${title}* (${flat.length})${pageTag}`, '', blocks.join('\n\n')];
    if (!o.noBack) {
      out.push(DIVIDER);
      out.push(`↩️ \`${prefix}menu\``);
    }
    return out.join('\n');
  }

  const totalPages = o.all ? 1 : Math.max(1, Math.ceil(clean.length / pageSize));
  const curPage = Math.min(page, totalPages);
  const slice = o.all ? clean : clean.slice((curPage - 1) * pageSize, curPage * pageSize);
  const meta = (!o.all && totalPages > 1) ? `(${clean.length}) • page ${curPage}/${totalPages}` : `(${clean.length})`;

  const block = folder(title, slice, { meta, code: true, prefix });
  if (o.noBack) return block;
  return `${block}\n${DIVIDER}\n↩️ \`${prefix}menu\``;
}

module.exports = { getMenuStyle, setMenuStyle, renderTreeSection };
