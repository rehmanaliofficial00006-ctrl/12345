'use strict';
const { parseCtx, isGroupAdmin, getGroupConfig, saveSettings, parseOnOff } = require('../../lib/phase7kit');
module.exports = {
  name: 'antiforeign', command: ['antiforeign'], category: 'group', group: true, admin: true,
  desc: 'Remove joining numbers outside allowed country codes', usage: '.antiforeign on [code] | .antiforeign off',
  async run(...args) {
    const ctx = parseCtx(args);
    if (!ctx.isGroup) return ctx.reply('This command works only in groups.');
    if (!(await isGroupAdmin(ctx))) return ctx.reply('Group admins only.');
    const { settings, gc } = getGroupConfig(ctx.from);
    const state = parseOnOff(ctx.args[0]);
    if (state === null) {
      return ctx.reply(`*ANTIFOREIGN* is *${gc.antiforeign ? 'ON' : 'OFF'}* (allowed: +${gc.allowedCountryCode || '92'}).\nUsage: \`.antiforeign on 92\` or \`.antiforeign off\``);
    }
    gc.antiforeign = state;
    gc.allowedCountryCode = (ctx.args[1] && /^\+?\d{1,4}$/.test(ctx.args[1])) ? ctx.args[1].replace(/^\+/, '') : (gc.allowedCountryCode || '92');
    saveSettings(settings);
    return ctx.reply(`*ANTIFOREIGN* is now *${state ? 'ON' : 'OFF'}* (allowed prefix: +${gc.allowedCountryCode}).`);
  },
};
