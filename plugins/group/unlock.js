'use strict';
const { parseCtx, isGroupAdmin } = require('../../lib/phase7kit');
module.exports = {
  name: 'unlock', command: ['unlock'], category: 'group', group: true, admin: true, botAdmin: true,
  desc: 'Unlock group settings so members can edit group info', usage: '.unlock',
  async run(...args) {
    const ctx = parseCtx(args);
    if (!ctx.isGroup) return ctx.reply('This command works only in groups.');
    if (!(await isGroupAdmin(ctx))) return ctx.reply('Group admins only.');
    try {
      await ctx.sock.groupSettingUpdate(ctx.from, 'unlocked');
      return ctx.reply('🔓 Group info unlocked — members can now edit group info.');
    } catch (e) {
      return ctx.reply(`Failed to unlock group (make sure the bot is admin): ${e.message}`);
    }
  },
};
