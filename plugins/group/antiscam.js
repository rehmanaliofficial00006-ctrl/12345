'use strict';

const { parseCtx, isGroupAdmin, getGroupConfig, saveSettings, parseOnOff } = require('../../lib/phase7kit');

module.exports = {
  name: "antiscam",
  command: ["antiscam"],
  category: 'group',
  group: true,
  admin: true,
  desc: "Warn and block known scam or fake-giveaway links",
  usage: ".antiscam on | off",
  async run(...args) {
    const ctx = parseCtx(args);
    if (!ctx.isGroup) return ctx.reply('This command works only in groups.');
    if (!(await isGroupAdmin(ctx))) return ctx.reply('Group admins only.');
    const state = parseOnOff(ctx.args[0]);
    const { settings, gc } = getGroupConfig(ctx.from);
    if (state === null) {
      return ctx.reply(`*ANTISCAM* is currently *${gc["antiscam"] ? 'ON' : 'OFF'}*.\nUsage: \`.antiscam on | off\``);
    }
    gc["antiscam"] = state;
    saveSettings(settings);
    return ctx.reply(`*ANTISCAM* is now *${state ? 'ON' : 'OFF'}* for this group.`);
  },
};
