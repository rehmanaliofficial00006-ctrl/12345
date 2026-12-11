'use strict';

const { parseCtx, isGroupAdmin, getGroupConfig, saveSettings, parseOnOff } = require('../../lib/phase7kit');

module.exports = {
  name: "antibug",
  command: ["antibug"],
  category: 'group',
  group: true,
  admin: true,
  desc: "Auto-delete crash / virtex / zero-width bomb payloads from non-admins",
  usage: ".antibug on | off",
  async run(...args) {
    const ctx = parseCtx(args);
    if (!ctx.isGroup) return ctx.reply('This command works only in groups.');
    if (!(await isGroupAdmin(ctx))) return ctx.reply('Group admins only.');
    const state = parseOnOff(ctx.args[0]);
    const { settings, gc } = getGroupConfig(ctx.from);
    if (state === null) {
      return ctx.reply(`🛡️ *ANTIBUG* is currently *${gc["antibug"] ? '🟢 ON' : '🔴 OFF'}*.\nUsage: \`.antibug on | off\``);
    }
    gc["antibug"] = state;
    saveSettings(settings);
    return ctx.reply(`🛡️ *ANTIBUG* is now *${state ? '🟢 ON' : '🔴 OFF'}* for this group.`);
  },
};
