'use strict';

const { parseCtx, isOwnerOrSudo, getSettings, saveSettings, parseOnOff } = require('../../lib/phase7kit');

module.exports = {
  name: "mentionreply",
  command: ["mentionreply"],
  category: 'owner',
  owner: true,
  desc: "Automatically reply when the bot is mentioned",
  usage: ".mentionreply on | off",
  async run(...args) {
    const ctx = parseCtx(args);
    if (!isOwnerOrSudo(ctx)) return ctx.reply('Owner only.');
    const s = getSettings();
    const state = parseOnOff(ctx.args[0]);
    if (state === null) {
      return ctx.reply(`*MENTIONREPLY* is currently *${s["reply"]["mentionreply"] ? 'ON' : 'OFF'}*.\nUsage: \`.mentionreply on | off\``);
    }
    s["reply"]["mentionreply"] = state;
    saveSettings(s);
    return ctx.reply(`*MENTIONREPLY* set to *${state ? 'ON' : 'OFF'}*.`);
  },
};
