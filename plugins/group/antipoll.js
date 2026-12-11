'use strict';

const { parseCtx, isGroupAdmin, getGroupConfig, saveSettings, parseOnOff } = require('../../lib/phase7kit');

module.exports = {
  name: "antipoll",
  command: ["antipoll"],
  category: 'group',
  group: true,
  admin: true,
  desc: "Block poll creation spam from non-admins",
  usage: ".antipoll on | off",
  async run(...args) {
    const ctx = parseCtx(args);
    if (!ctx.isGroup) return ctx.reply('This command works only in groups.');
    if (!(await isGroupAdmin(ctx))) return ctx.reply('Group admins only.');
    const state = parseOnOff(ctx.args[0]);
    const { settings, gc } = getGroupConfig(ctx.from);
    if (state === null) {
      return ctx.reply(`🛡️ *ANTIPOLL* is currently *${gc["antipoll"] ? '🟢 ON' : '🔴 OFF'}*.\nUsage: \`.antipoll on | off\``);
    }
    gc["antipoll"] = state;
    saveSettings(settings);
    return ctx.reply(`🛡️ *ANTIPOLL* is now *${state ? '🟢 ON' : '🔴 OFF'}* for this group.`);
  },
};
