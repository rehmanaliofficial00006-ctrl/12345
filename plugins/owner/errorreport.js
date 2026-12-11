'use strict';

const { parseCtx, isOwnerOrSudo, getSettings, saveSettings, parseOnOff } = require('../../lib/phase7kit');

module.exports = {
  name: "errorreport",
  command: ["errorreport"],
  category: 'owner',
  owner: true,
  desc: "Send crash and error summaries to the owner chat",
  usage: ".errorreport on | off",
  async run(...args) {
    const ctx = parseCtx(args);
    if (!isOwnerOrSudo(ctx)) return ctx.reply('Owner only.');
    const s = getSettings();
    const state = parseOnOff(ctx.args[0]);
    if (state === null) {
      return ctx.reply(`*ERRORREPORT* is currently *${s["custom"]["errorreport"] ? 'ON' : 'OFF'}*.\nUsage: \`.errorreport on | off\``);
    }
    s["custom"]["errorreport"] = state;
    saveSettings(s);
    return ctx.reply(`*ERRORREPORT* set to *${state ? 'ON' : 'OFF'}*.`);
  },
};
