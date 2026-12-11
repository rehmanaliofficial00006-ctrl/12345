'use strict';

const { parseCtx, isGroupAdmin, getGroupConfig, saveSettings, parseOnOff } = require('../../lib/phase7kit');

module.exports = {
  name: "welcomecard",
  command: ["welcomecard"],
  category: 'group',
  group: true,
  admin: true,
  desc: "Toggle image welcome cards with the joining member name",
  usage: ".welcomecard on | off",
  async run(...args) {
    const ctx = parseCtx(args);
    if (!ctx.isGroup) return ctx.reply('This command works only in groups.');
    if (!(await isGroupAdmin(ctx))) return ctx.reply('Group admins only.');
    const state = parseOnOff(ctx.args[0]);
    const { settings, gc } = getGroupConfig(ctx.from);
    if (state === null) {
      return ctx.reply(`*WELCOMECARD* is currently *${gc["welcomecard"] ? 'ON' : 'OFF'}*.\nUsage: \`.welcomecard on | off\``);
    }
    gc["welcomecard"] = state;
    saveSettings(settings);
    return ctx.reply(`*WELCOMECARD* is now *${state ? 'ON' : 'OFF'}* for this group.`);
  },
};
