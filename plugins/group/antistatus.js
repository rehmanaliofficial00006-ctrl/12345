'use strict';

const { parseCtx, isGroupAdmin, getGroupConfig, saveSettings, parseOnOff } = require('../../lib/phase7kit');

module.exports = {
  name: "antistatus",
  command: ["antistatus"],
  category: 'group',
  group: true,
  admin: true,
  desc: "Block group status mentions from non-admins",
  usage: ".antistatus on | off",
  async run(...args) {
    const ctx = parseCtx(args);
    if (!ctx.isGroup) return ctx.reply('This command works only in groups.');
    if (!(await isGroupAdmin(ctx))) return ctx.reply('Group admins only.');
    const state = parseOnOff(ctx.args[0]);
    const { settings, gc } = getGroupConfig(ctx.from);
    if (state === null) {
      return ctx.reply(`🛡️ *ANTISTATUS* is currently *${gc["antistatus"] ? '🟢 ON' : '🔴 OFF'}*.\nUsage: \`.antistatus on | off\``);
    }
    gc["antistatus"] = state;
    saveSettings(settings);
    return ctx.reply(`🛡️ *ANTISTATUS* is now *${state ? '🟢 ON' : '🔴 OFF'}* for this group.`);
  },
};
