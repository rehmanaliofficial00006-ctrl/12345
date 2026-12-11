'use strict';

const { parseCtx, isOwnerOrSudo, getSettings, saveSettings, parseOnOff } = require('../../lib/phase7kit');

module.exports = {
  name: 'antibanmode',
  command: ['antibanmode'],
  category: 'owner',
  owner: true,
  desc: 'Toggle safe anti-ban paced mode (reduces spammy presence/react bursts)',
  usage: '.antibanmode on | off',
  async run(...args) {
    const ctx = parseCtx(args);
    if (!isOwnerOrSudo(ctx)) return ctx.reply('Owner only.');
    const s = getSettings();
    const state = parseOnOff(ctx.args[0]);
    if (state === null) {
      return ctx.reply(`🛡️ *ANTIBAN MODE* is currently *${s.custom.antibanmode ? '🟢 ON' : '🔴 OFF'}*.\nUsage: \`.antibanmode on | off\``);
    }
    s.custom.antibanmode = state;
    saveSettings(s);
    return ctx.reply(`🛡️ *ANTIBAN MODE* set to *${state ? '🟢 ON (Safe Paced)' : '🔴 OFF'}*.`);
  },
};
