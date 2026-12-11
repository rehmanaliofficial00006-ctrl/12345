'use strict';

const { parseCtx, isGroupAdmin, getGroupConfig, saveSettings, parseOnOff } = require('../../lib/phase7kit');

module.exports = {
  name: "anticontact",
  command: ["anticontact"],
  category: 'group',
  group: true,
  admin: true,
  desc: "Block contact card (vCard) sharing from non-admins",
  usage: ".anticontact on | off",
  async run(...args) {
    const ctx = parseCtx(args);
    if (!ctx.isGroup) return ctx.reply('This command works only in groups.');
    if (!(await isGroupAdmin(ctx))) return ctx.reply('Group admins only.');
    const state = parseOnOff(ctx.args[0]);
    const { settings, gc } = getGroupConfig(ctx.from);
    if (state === null) {
      return ctx.reply(`🛡️ *ANTICONTACT* is currently *${gc["anticontact"] ? '🟢 ON' : '🔴 OFF'}*.\nUsage: \`.anticontact on | off\``);
    }
    gc["anticontact"] = state;
    saveSettings(settings);
    return ctx.reply(`🛡️ *ANTICONTACT* is now *${state ? '🟢 ON' : '🔴 OFF'}* for this group.`);
  },
};
