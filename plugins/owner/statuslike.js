'use strict';

const { parseCtx, isOwnerOrSudo, getSettings, saveSettings, parseOnOff } = require('../../lib/phase7kit');

module.exports = {
  name: "statuslike",
  command: ["statuslike"],
  category: 'owner',
  owner: true,
  desc: "Automatically react to viewed WhatsApp statuses",
  usage: ".statuslike on | off",
  async run(...args) {
    const ctx = parseCtx(args);
    if (!isOwnerOrSudo(ctx)) return ctx.reply('Owner only.');
    const s = getSettings();
    const state = parseOnOff(ctx.args[0]);
    if (state === null) {
      return ctx.reply(`*STATUSLIKE* is currently *${s["reply"]["statuslike"] ? 'ON' : 'OFF'}*.\nUsage: \`.statuslike on | off\``);
    }
    s["reply"]["statuslike"] = state;
    saveSettings(s);
    return ctx.reply(`*STATUSLIKE* set to *${state ? 'ON' : 'OFF'}*.`);
  },
};
