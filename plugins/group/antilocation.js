'use strict';

const { parseCtx, isGroupAdmin, getGroupConfig, saveSettings, parseOnOff } = require('../../lib/phase7kit');

module.exports = {
  name: "antilocation",
  command: ["antilocation"],
  category: 'group',
  group: true,
  admin: true,
  desc: "Block location & live-location sharing from non-admins",
  usage: ".antilocation on | off",
  async run(...args) {
    const ctx = parseCtx(args);
    if (!ctx.isGroup) return ctx.reply('This command works only in groups.');
    if (!(await isGroupAdmin(ctx))) return ctx.reply('Group admins only.');
    const state = parseOnOff(ctx.args[0]);
    const { settings, gc } = getGroupConfig(ctx.from);
    if (state === null) {
      return ctx.reply(`🛡️ *ANTILOCATION* is currently *${gc["antilocation"] ? '🟢 ON' : '🔴 OFF'}*.\nUsage: \`.antilocation on | off\``);
    }
    gc["antilocation"] = state;
    saveSettings(settings);
    return ctx.reply(`🛡️ *ANTILOCATION* is now *${state ? '🟢 ON' : '🔴 OFF'}* for this group.`);
  },
};
