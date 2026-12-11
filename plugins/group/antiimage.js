'use strict';

const { parseCtx, isGroupAdmin, getGroupConfig, saveSettings, parseOnOff } = require('../../lib/phase7kit');

module.exports = {
  name: "antiimage",
  command: ["antiimage"],
  category: 'group',
  group: true,
  admin: true,
  desc: "Delete image messages sent by non-admins in this group",
  usage: ".antiimage on | off",
  async run(...args) {
    const ctx = parseCtx(args);
    if (!ctx.isGroup) return ctx.reply('This command works only in groups.');
    if (!(await isGroupAdmin(ctx))) return ctx.reply('Group admins only.');
    const state = parseOnOff(ctx.args[0]);
    const { settings, gc } = getGroupConfig(ctx.from);
    if (state === null) {
      return ctx.reply(`🛡️ *ANTIIMAGE* is currently *${gc["antiimage"] ? '🟢 ON' : '🔴 OFF'}*.\nUsage: \`.antiimage on | off\``);
    }
    gc["antiimage"] = state;
    saveSettings(settings);
    return ctx.reply(`🛡️ *ANTIIMAGE* is now *${state ? '🟢 ON' : '🔴 OFF'}* for this group.`);
  },
};
