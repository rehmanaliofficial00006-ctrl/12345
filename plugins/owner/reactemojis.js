'use strict';

const { parseCtx, isOwnerOrSudo, getSettings, updateBotCustomField } = require('../../lib/phase7kit');

module.exports = {
  name: "reactemojis",
  command: ["reactemojis"],
  category: 'owner',
  owner: true,
  desc: "Set comma-separated auto-react emojis",
  usage: ".reactemojis \u2764\ufe0f,\ud83d\udd25,\ud83d\udc4d",
  async run(...args) {
    const ctx = parseCtx(args);
    if (!isOwnerOrSudo(ctx)) return ctx.reply('Owner only.');
    const val = ctx.text.trim();
    if (!val) {
      const cur = getSettings().custom["reactemojis"] || '(not set)';
      return ctx.reply(`Current *reactemojis*: ${cur}\nUsage: \`.reactemojis ❤️,🔥,👍\``);
    }
    updateBotCustomField("reactemojis", val);
    return ctx.reply(`Updated *reactemojis* to: ${val}`);
  },
};
