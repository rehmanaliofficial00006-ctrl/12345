'use strict';
const { parseCtx, getSettings, saveSettings } = require('../../lib/phase7kit');
const { folder, DIVIDER } = require('../../lib/fonts');
const MAX_FAVS = 30;
module.exports = {
  name: 'fav', command: ['fav', 'favorite', 'favorites'], category: 'info',
  desc: 'Manage your personal favorite commands quick list',
  usage: '.fav add <command> | .fav list | .fav remove <command>',
  async run(...args) {
    const ctx = parseCtx(args);
    const uid = ctx.senderDigits || ctx.sender || 'anon';
    const tokens = ctx.text.split(/\s+/).filter(Boolean);
    const sub = (tokens[0] || 'list').toLowerCase();
    const s = getSettings();
    const list = Array.isArray(s.favorites[uid]) ? s.favorites[uid] : [];
    if (sub === 'list' || sub === 'show') {
      if (!list.length) return ctx.reply('Your favorites list is empty.\nAdd a command with `.fav add <command>` (example: `.fav add gpt`).');
      return ctx.reply(`${folder('⭐ MY FAVORITES', list, { meta: `(${list.length})`, code: true, prefix: ctx.prefix })}\n${DIVIDER}\nTip: \`.fav remove <command>\``);
    }
    if (sub === 'add') {
      const cmd = (tokens[1] || '').replace(/^\./, '').toLowerCase().trim();
      if (!cmd || !/^[a-z0-9_-]{1,40}$/.test(cmd)) return ctx.reply('Usage: `.fav add <command>`');
      if (list.includes(cmd)) return ctx.reply(`\`${ctx.prefix}${cmd}\` is already in your favorites.`);
      if (list.length >= MAX_FAVS) return ctx.reply(`Favorites limit reached (${MAX_FAVS}).`);
      list.push(cmd); s.favorites[uid] = list; saveSettings(s);
      return ctx.reply(`Added \`${ctx.prefix}${cmd}\` to your favorites (${list.length}/${MAX_FAVS}).`);
    }
    if (sub === 'remove' || sub === 'del' || sub === 'rm') {
      const cmd = (tokens[1] || '').replace(/^\./, '').toLowerCase().trim();
      const idx = list.indexOf(cmd);
      if (idx === -1) return ctx.reply(`\`${ctx.prefix}${cmd}\` is not in your favorites.`);
      list.splice(idx, 1); s.favorites[uid] = list; saveSettings(s);
      return ctx.reply(`Removed \`${ctx.prefix}${cmd}\` from your favorites.`);
    }
    return ctx.reply('Usage: `.fav list` | `.fav add <command>` | `.fav remove <command>`');
  },
};
