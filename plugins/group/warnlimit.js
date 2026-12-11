'use strict';

const { parseCtx, isGroupAdmin, getGroupConfig, saveSettings } = require('../../lib/phase7kit');

module.exports = {
  name: 'warnlimit',
  command: ['warnlimit'],
  category: 'group',
  group: true,
  admin: true,
  desc: 'Set maximum auto-warnings before kicking a rule-breaking member (0 = warn only)',
  usage: '.warnlimit <0-10> (default: 3)',
  async run(...args) {
    const ctx = parseCtx(args);
    if (!ctx.isGroup) return ctx.reply('This command works only in groups.');
    if (!(await isGroupAdmin(ctx))) return ctx.reply('Group admins only.');
    const { settings, gc } = getGroupConfig(ctx.from);
    const raw = (ctx.args[0] || '').trim();
    if (!raw) {
      const cur = gc.warnlimit !== undefined ? gc.warnlimit : 3;
      return ctx.reply(`⚠️ Current *WARNLIMIT*: *${cur === 0 ? 'OFF (warn only)' : cur + ' warns → auto-kick'}*\nUsage: \`.warnlimit 3\` or \`.warnlimit 0\``);
    }
    const n = parseInt(raw, 10);
    if (!Number.isFinite(n) || n < 0 || n > 10) {
      return ctx.reply('Enter a number between `0` (disable auto-kick) and `10`.');
    }
    gc.warnlimit = n;
    saveSettings(settings);
    return ctx.reply(n === 0
      ? '⚠️ *WARNLIMIT* set to *0* (warn-only mode, no auto-kick).'
      : `⚠️ *WARNLIMIT* set to *${n}* warnings before auto-kick.`
    );
  },
};
