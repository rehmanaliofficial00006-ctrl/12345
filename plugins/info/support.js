'use strict';
const { parseCtx } = require('../../lib/phase7kit');
const { folder } = require('../../lib/fonts');
module.exports = {
  name: 'support', command: ['support'], category: 'info',
  desc: 'Show official bot support group and channel links', usage: '.support',
  async run(...args) {
    const ctx = parseCtx(args);
    const groupUrl = process.env.SUPPORT_GROUP_URL || 'Not configured (set SUPPORT_GROUP_URL in .env)';
    const channelUrl = process.env.CHANNEL_URL || '';
    const rows = [`Support Group: ${groupUrl}`];
    if (channelUrl) rows.push(`Channel: ${channelUrl}`);
    return ctx.reply(folder('SUPPORT', rows));
  },
};
