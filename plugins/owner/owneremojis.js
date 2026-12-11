'use strict';

const { parseCtx, isOwnerOrSudo, getSettings, updateBotCustomField } = require('../../lib/phase7kit');

module.exports = {
  name: "owneremojis",
  command: ["owneremojis"],
  category: 'owner',
  owner: true,
  desc: "Set reaction emojis for owner messages",
  usage: ".owneremojis \ud83d\udc51,\u26a1",
  async run(...args) {
    const ctx = parseCtx(args);
    if (!isOwnerOrSudo(ctx)) return ctx.reply('Owner only.');
    const val = ctx.text.trim();
    if (!val) {
      const cur = getSettings().custom["owneremojis"] || '(not set)';
      return ctx.reply(`Current *owneremojis*: ${cur}\nUsage: \`.owneremojis 👑,⚡\``);
    }
    updateBotCustomField("owneremojis", val);
    return ctx.reply(`Updated *owneremojis* to: ${val}`);
  },
};
