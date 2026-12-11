'use strict';

const { parseCtx, isOwnerOrSudo, getSettings, saveSettings, parseOnOff } = require('../../lib/phase7kit');

module.exports = {
  name: "didyoumean",
  command: ["didyoumean"],
  category: 'owner',
  owner: true,
  desc: "Toggle closest-command suggestions for typos",
  usage: ".didyoumean on | off",
  async run(...args) {
    const ctx = parseCtx(args);
    if (!isOwnerOrSudo(ctx)) return ctx.reply('Owner only.');
    const s = getSettings();
    const state = parseOnOff(ctx.args[0]);
    if (state === null) {
      return ctx.reply(`*DIDYOUMEAN* is currently *${s["custom"]["didyoumean"] ? 'ON' : 'OFF'}*.\nUsage: \`.didyoumean on | off\``);
    }
    s["custom"]["didyoumean"] = state;
    saveSettings(s);
    return ctx.reply(`*DIDYOUMEAN* set to *${state ? 'ON' : 'OFF'}*.`);
  },
};
