'use strict';

const { parseCtx, isGroupAdmin, getGroupConfig, saveSettings, parseOnOff } = require('../../lib/phase7kit');

module.exports = {
  name: "antiemojispam",
  command: ["antiemojispam"],
  category: 'group',
  group: true,
  admin: true,
  desc: "Block messages flooded with 15+ emojis from non-admins",
  usage: ".antiemojispam on | off",
  async run(...args) {
    const ctx = parseCtx(args);
    if (!ctx.isGroup) return ctx.reply('This command works only in groups.');
    if (!(await isGroupAdmin(ctx))) return ctx.reply('Group admins only.');
    const state = parseOnOff(ctx.args[0]);
    const { settings, gc } = getGroupConfig(ctx.from);
    if (state === null) {
      return ctx.reply(`🛡️ *ANTIEMOJISPAM* is currently *${gc["antiemojispam"] ? '🟢 ON' : '🔴 OFF'}*.\nUsage: \`.antiemojispam on | off\``);
    }
    gc["antiemojispam"] = state;
    saveSettings(settings);
    return ctx.reply(`🛡️ *ANTIEMOJISPAM* is now *${state ? '🟢 ON' : '🔴 OFF'}* for this group.`);
  },
};
