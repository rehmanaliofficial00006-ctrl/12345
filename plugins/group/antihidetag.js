'use strict';

const { parseCtx, isGroupAdmin, getGroupConfig, saveSettings, parseOnOff } = require('../../lib/phase7kit');

module.exports = {
  name: "antihidetag",
  command: ["antihidetag"],
  category: 'group',
  group: true,
  admin: true,
  desc: "Block mass-mention / hidetag spam from non-admins",
  usage: ".antihidetag on | off",
  async run(...args) {
    const ctx = parseCtx(args);
    if (!ctx.isGroup) return ctx.reply('This command works only in groups.');
    if (!(await isGroupAdmin(ctx))) return ctx.reply('Group admins only.');
    const state = parseOnOff(ctx.args[0]);
    const { settings, gc } = getGroupConfig(ctx.from);
    if (state === null) {
      return ctx.reply(`🛡️ *ANTIHIDETAG* is currently *${gc["antihidetag"] ? '🟢 ON' : '🔴 OFF'}*.\nUsage: \`.antihidetag on | off\``);
    }
    gc["antihidetag"] = state;
    saveSettings(settings);
    return ctx.reply(`🛡️ *ANTIHIDETAG* is now *${state ? '🟢 ON' : '🔴 OFF'}* for this group.`);
  },
};
