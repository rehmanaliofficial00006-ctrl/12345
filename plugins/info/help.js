'use strict';

const fs = require('fs');
const path = require('path');
const { parseCtx, ROOT } = require('../../lib/phase7kit');
const { folder } = require('../../lib/fonts');
const menuGroups = require('../../lib/menugroups');

let _helpIndex = null;

function buildHelpIndex() {
  const index = new Map();
  const stack = [path.join(ROOT, 'plugins')];
  while (stack.length) {
    const dir = stack.pop();
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { continue; }
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) { stack.push(full); continue; }
      if (!e.name.endsWith('.js')) continue;
      let src;
      try { src = fs.readFileSync(full, 'utf8'); } catch { continue; }
      if (/\bhook\s*:\s*true\b/.test(src) && !/"?command"?\s*:\s*\[/.test(src)) continue;

      let metaSrc = src;
      if (src.includes('__meta')) {
        const mm = src.match(/const\s+__meta\s*=\s*\{[\s\S]*?\n\}/);
        if (mm) metaSrc = mm[0];
      }

      const cmds = [];
      const seen = new Set();
      const add = (v) => { const c = String(v || '').trim().toLowerCase(); if (c && !seen.has(c)) { seen.add(c); cmds.push(c); } };

      const arrRe = /(?:"?(?:command|commands|cmd|alias|aliases)"?\s*:\s*)\[([\s\S]*?)\]/g;
      let m;
      while ((m = arrRe.exec(metaSrc)) !== null) {
        const sre = /['"`]([^'"`\r\n]+)['"`]/g;
        let sm;
        while ((sm = sre.exec(m[1])) !== null) add(sm[1]);
      }
      const strRe = /(?:"?(?:command|cmd)"?\s*:\s*)['"`]([a-zA-Z0-9_-]{1,45})['"`]/g;
      while ((m = strRe.exec(metaSrc)) !== null) add(m[1]);

      if (!cmds.length) add(path.basename(full, '.js').toLowerCase());

      const desc = (metaSrc.match(/"?(?:desc|description)"?\s*:\s*['"`]([^'"`\r\n]+)['"`]/) || [])[1] || 'No description available.';
      const usage = (metaSrc.match(/"?usage"?\s*:\s*['"`]([^'"`\r\n]+)['"`]/) || [])[1] || `.${cmds[0]}`;
      const cat = (metaSrc.match(/"?category"?\s*:\s*['"`]([^'"`\r\n]+)['"`]/) || [])[1] || path.basename(path.dirname(full));
      const record = { primary: cmds[0], aliases: cmds.slice(1), desc, usage, cat };

      for (const trig of cmds) {
        if (!index.has(trig)) index.set(trig, record);
      }
    }
  }
  return index;
}

function getHelpIndex(force = false) {
  if (!_helpIndex || force) _helpIndex = buildHelpIndex();
  return _helpIndex;
}

module.exports = {
  name: 'help',
  command: ['help'],
  category: 'info',
  desc: 'Show description, usage, and example for any command (cached)',
  usage: '.help <command> | .help --refresh',
  async run(...args) {
    const ctx = parseCtx(args);
    const raw = (ctx.args[0] || '').trim().toLowerCase();
    if (!raw) return ctx.reply('Usage: `.help <command>` (example: `.help donate`)');
    if (raw === '--refresh' || raw === 'refresh') {
      const idx = getHelpIndex(true);
      return ctx.reply(`✅ Help index refreshed (${idx.size} triggers cached).`);
    }

    const q = raw.replace(/^\./, '');
    const info = getHelpIndex().get(q);
    if (!info) return ctx.reply(`Command \`${q}\` not found. Try \`.menu\` to browse categories.`);

    const grp = menuGroups.menuGroupOf(info.primary, info.cat);
    const rows = [
      `Description: ${info.desc}`,
      `Usage: ${info.usage}`,
      `Example: ${info.usage.split('|')[0].trim()}`,
      `Group: ${menuGroups.iconOf(grp.group)} ${menuGroups.labelOf(grp.group)}`,
      ...(info.aliases.length ? [`Aliases: ${info.aliases.slice(0, 6).join(', ')}`] : []),
    ];
    return ctx.reply(folder(`HELP: .${info.primary}`, rows));
  },
};
