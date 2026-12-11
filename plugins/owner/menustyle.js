'use strict';

const { parseCtx, isOwnerOrSudo } = require('../../lib/phase7kit');
const menuTree = require('../../lib/menutree');

module.exports = {
  name: 'menustyle',
  command: ['menustyle'],
  category: 'owner',
  owner: true,
  desc: 'Switch category menu display between tree style and classic box style',
  usage: '.menustyle tree | .menustyle classic',
  async run(...args) {
    const ctx = parseCtx(args);
    if (!isOwnerOrSudo(ctx)) return ctx.reply('Owner only.');
    const arg = (ctx.args[0] || '').toLowerCase().trim();
    if (!arg) {
      return ctx.reply(`Current menu style: *${menuTree.getMenuStyle()}*\nSwitch with \`.menustyle tree\` or \`.menustyle classic\`.`);
    }
    if (arg !== 'tree' && arg !== 'classic') {
      return ctx.reply('Usage: `.menustyle tree` or `.menustyle classic`');
    }
    const saved = menuTree.setMenuStyle(arg, true);
    return ctx.reply(`✅ Menu style switched to *${saved}* (saved persistently).`);
  },
};
