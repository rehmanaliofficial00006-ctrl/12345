'use strict';

const { parseCtx, isGroupAdmin, getGroupConfig, saveSettings, parseOnOff } = require('../../lib/phase7kit');

module.exports = {
  name: "anticaps",
  command: ["anticaps"],
  category: 'group',
  group: true,
  admin: true,
  desc: "Block excessive ALL-CAPS shouting spam from non-admins",
  usage: ".anticaps on | off",
  async run(...args) {
    const ctx = parseCtx(args);
    if (!ctx.isGroup) return ctx.reply('This command works only in groups.');
    if (!(await isGroupAdmin(ctx))) return ctx.reply('Group admins only.');
    const state = parseOnOff(ctx.args[0]);
    const { settings, gc } = getGroupConfig(ctx.from);
    if (state === null) {
      return ctx.reply(`🛡️ *ANTICAPS* is currently *${gc["anticaps"] ? '🟢 ON' : '🔴 OFF'}*.\nUsage: \`.anticaps on | off\``);
    }
    gc["anticaps"] = state;
    saveSettings(settings);
    return ctx.reply(`🛡️ *ANTICAPS* is now *${state ? '🟢 ON' : '🔴 OFF'}* for this group.`);
  },
};
