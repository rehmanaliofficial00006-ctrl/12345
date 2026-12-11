'use strict';

const { parseCtx, isGroupAdmin, getGroupConfig, saveSettings, parseOnOff } = require('../../lib/phase7kit');

module.exports = {
  name: "antichannel",
  command: ["antichannel"],
  category: 'group',
  group: true,
  admin: true,
  desc: "Block WhatsApp Channel links & newsletter cards from non-admins",
  usage: ".antichannel on | off",
  async run(...args) {
    const ctx = parseCtx(args);
    if (!ctx.isGroup) return ctx.reply('This command works only in groups.');
    if (!(await isGroupAdmin(ctx))) return ctx.reply('Group admins only.');
    const state = parseOnOff(ctx.args[0]);
    const { settings, gc } = getGroupConfig(ctx.from);
    if (state === null) {
      return ctx.reply(`🛡️ *ANTICHANNEL* is currently *${gc["antichannel"] ? '🟢 ON' : '🔴 OFF'}*.\nUsage: \`.antichannel on | off\``);
    }
    gc["antichannel"] = state;
    saveSettings(settings);
    return ctx.reply(`🛡️ *ANTICHANNEL* is now *${state ? '🟢 ON' : '🔴 OFF'}* for this group.`);
  },
};
