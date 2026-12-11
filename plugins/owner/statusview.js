'use strict';

const { parseCtx, isOwnerOrSudo, getSettings, saveSettings, parseOnOff } = require('../../lib/phase7kit');

module.exports = {
  name: "statusview",
  command: ["statusview"],
  category: 'owner',
  owner: true,
  desc: "Automatically view WhatsApp statuses",
  usage: ".statusview on | off",
  async run(...args) {
    const ctx = parseCtx(args);
    if (!isOwnerOrSudo(ctx)) return ctx.reply('Owner only.');
    const s = getSettings();
    const state = parseOnOff(ctx.args[0]);
    if (state === null) {
      return ctx.reply(`*STATUSVIEW* is currently *${s["auto"]["statusview"] ? 'ON' : 'OFF'}*.\nUsage: \`.statusview on | off\``);
    }
    s["auto"]["statusview"] = state;
    saveSettings(s);
    return ctx.reply(`*STATUSVIEW* set to *${state ? 'ON' : 'OFF'}*.`);
  },
};
