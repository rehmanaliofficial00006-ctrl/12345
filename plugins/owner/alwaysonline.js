'use strict';

const { parseCtx, isOwnerOrSudo, getSettings, saveSettings, parseOnOff } = require('../../lib/phase7kit');

module.exports = {
  name: "alwaysonline",
  command: ["alwaysonline"],
  category: 'owner',
  owner: true,
  desc: "Keep the bot presence always online",
  usage: ".alwaysonline on | off",
  async run(...args) {
    const ctx = parseCtx(args);
    if (!isOwnerOrSudo(ctx)) return ctx.reply('Owner only.');
    const s = getSettings();
    const state = parseOnOff(ctx.args[0]);
    if (state === null) {
      return ctx.reply(`*ALWAYSONLINE* is currently *${s["auto"]["alwaysonline"] ? 'ON' : 'OFF'}*.\nUsage: \`.alwaysonline on | off\``);
    }
    s["auto"]["alwaysonline"] = state;
    saveSettings(s);
    return ctx.reply(`*ALWAYSONLINE* set to *${state ? 'ON' : 'OFF'}*.`);
  },
};
