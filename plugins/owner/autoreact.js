'use strict';

const { parseCtx, isOwnerOrSudo, getSettings, saveSettings, parseOnOff } = require('../../lib/phase7kit');

module.exports = {
  name: "autoreact",
  command: ["autoreact"],
  category: 'owner',
  owner: true,
  desc: "Automatically react to incoming messages",
  usage: ".autoreact on | off",
  async run(...args) {
    const ctx = parseCtx(args);
    if (!isOwnerOrSudo(ctx)) return ctx.reply('Owner only.');
    const s = getSettings();
    const state = parseOnOff(ctx.args[0]);
    if (state === null) {
      return ctx.reply(`*AUTOREACT* is currently *${s["auto"]["autoreact"] ? 'ON' : 'OFF'}*.\nUsage: \`.autoreact on | off\``);
    }
    s["auto"]["autoreact"] = state;
    saveSettings(s);
    return ctx.reply(`*AUTOREACT* set to *${state ? 'ON' : 'OFF'}*.`);
  },
};
