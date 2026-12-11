'use strict';

const { parseCtx, isOwnerOrSudo, getSettings, updateBotCustomField } = require('../../lib/phase7kit');

module.exports = {
  name: "stickername",
  command: ["stickername"],
  category: 'owner',
  owner: true,
  desc: "Set default sticker pack name",
  usage: ".stickername <pack name>",
  async run(...args) {
    const ctx = parseCtx(args);
    if (!isOwnerOrSudo(ctx)) return ctx.reply('Owner only.');
    const val = ctx.text.trim();
    if (!val) {
      const cur = getSettings().custom["stickername"] || '(not set)';
      return ctx.reply(`Current *stickername*: ${cur}\nUsage: \`.stickername <pack name>\``);
    }
    updateBotCustomField("stickername", val);
    return ctx.reply(`Updated *stickername* to: ${val}`);
  },
};
