'use strict';

const { parseCtx, isOwnerOrSudo, getSettings, updateBotCustomField } = require('../../lib/phase7kit');

module.exports = {
  name: "statusemoji",
  command: ["statusemoji"],
  category: 'owner',
  owner: true,
  desc: "Set emoji used for status reactions",
  usage: ".statusemoji <emoji>",
  async run(...args) {
    const ctx = parseCtx(args);
    if (!isOwnerOrSudo(ctx)) return ctx.reply('Owner only.');
    const val = ctx.text.trim();
    if (!val) {
      const cur = getSettings().custom["statusemoji"] || '(not set)';
      return ctx.reply(`Current *statusemoji*: ${cur}\nUsage: \`.statusemoji <emoji>\``);
    }
    updateBotCustomField("statusemoji", val);
    return ctx.reply(`Updated *statusemoji* to: ${val}`);
  },
};
