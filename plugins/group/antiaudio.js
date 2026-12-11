'use strict';

const { parseCtx, isGroupAdmin, getGroupConfig, saveSettings, parseOnOff } = require('../../lib/phase7kit');

module.exports = {
  name: "antiaudio",
  command: ["antiaudio"],
  category: 'group',
  group: true,
  admin: true,
  desc: "Delete audio & voice-note messages sent by non-admins",
  usage: ".antiaudio on | off",
  async run(...args) {
    const ctx = parseCtx(args);
    if (!ctx.isGroup) return ctx.reply('This command works only in groups.');
    if (!(await isGroupAdmin(ctx))) return ctx.reply('Group admins only.');
    const state = parseOnOff(ctx.args[0]);
    const { settings, gc } = getGroupConfig(ctx.from);
    if (state === null) {
      return ctx.reply(`🛡️ *ANTIAUDIO* is currently *${gc["antiaudio"] ? '🟢 ON' : '🔴 OFF'}*.\nUsage: \`.antiaudio on | off\``);
    }
    gc["antiaudio"] = state;
    saveSettings(settings);
    return ctx.reply(`🛡️ *ANTIAUDIO* is now *${state ? '🟢 ON' : '🔴 OFF'}* for this group.`);
  },
};
