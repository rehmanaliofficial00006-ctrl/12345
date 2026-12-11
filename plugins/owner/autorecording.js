'use strict';

const { parseCtx, isOwnerOrSudo, getSettings, saveSettings, parseOnOff } = require('../../lib/phase7kit');

module.exports = {
  name: "autorecording",
  command: ["autorecording"],
  category: 'owner',
  owner: true,
  desc: "Toggle automatic voice-recording presence indicator",
  usage: ".autorecording on | off",
  async run(...args) {
    const ctx = parseCtx(args);
    if (!isOwnerOrSudo(ctx)) return ctx.reply('Owner only.');
    const s = getSettings();
    const state = parseOnOff(ctx.args[0]);
    if (state === null) {
      return ctx.reply(`*AUTORECORDING* is currently *${s["auto"]["autorecording"] ? 'ON' : 'OFF'}*.\nUsage: \`.autorecording on | off\``);
    }
    s["auto"]["autorecording"] = state;
    saveSettings(s);
    return ctx.reply(`*AUTORECORDING* set to *${state ? 'ON' : 'OFF'}*.`);
  },
};
