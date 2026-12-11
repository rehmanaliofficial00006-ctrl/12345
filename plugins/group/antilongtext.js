'use strict';

const { parseCtx, isGroupAdmin, getGroupConfig, saveSettings, parseOnOff } = require('../../lib/phase7kit');

module.exports = {
  name: "antilongtext",
  command: ["antilongtext"],
  category: 'group',
  group: true,
  admin: true,
  desc: "Block wall-of-text messages over 1,500 chars from non-admins",
  usage: ".antilongtext on | off",
  async run(...args) {
    const ctx = parseCtx(args);
    if (!ctx.isGroup) return ctx.reply('This command works only in groups.');
    if (!(await isGroupAdmin(ctx))) return ctx.reply('Group admins only.');
    const state = parseOnOff(ctx.args[0]);
    const { settings, gc } = getGroupConfig(ctx.from);
    if (state === null) {
      return ctx.reply(`🛡️ *ANTILONGTEXT* is currently *${gc["antilongtext"] ? '🟢 ON' : '🔴 OFF'}*.\nUsage: \`.antilongtext on | off\``);
    }
    gc["antilongtext"] = state;
    saveSettings(settings);
    return ctx.reply(`🛡️ *ANTILONGTEXT* is now *${state ? '🟢 ON' : '🔴 OFF'}* for this group.`);
  },
};
