'use strict';
const { parseCtx } = require('../../lib/phase7kit');
const activeVotes = new Map();
module.exports = {
  name: 'vote', command: ['vote'], category: 'group', group: true,
  desc: 'Start or participate in a quick yes/no group vote',
  usage: '.vote <topic> | .vote yes | .vote no | .vote status | .vote end',
  async run(...args) {
    const ctx = parseCtx(args);
    if (!ctx.isGroup) return ctx.reply('This command works only in groups.');
    const arg = ctx.text.trim();
    const low = arg.toLowerCase();
    const cur = activeVotes.get(ctx.from);
    if (!arg) return ctx.reply('Usage: `.vote <topic>` | `.vote yes` | `.vote no` | `.vote status` | `.vote end`');
    if (low === 'status') {
      if (!cur) return ctx.reply('No active vote in this group.');
      return ctx.reply(`🗳️ *VOTE:* ${cur.topic}\n├── 👍 Yes: ${cur.yes.size}\n└── 👎 No: ${cur.no.size}`);
    }
    if (low === 'end') {
      if (!cur) return ctx.reply('No active vote to end.');
      activeVotes.delete(ctx.from);
      return ctx.reply(`🗳️ *VOTE ENDED:* ${cur.topic}\n├── 👍 Yes: ${cur.yes.size}\n└── 👎 No: ${cur.no.size}`);
    }
    if (low === 'yes' || low === 'no') {
      if (!cur) return ctx.reply('No active vote. Start one with `.vote <topic>`.');
      cur.yes.delete(ctx.senderDigits); cur.no.delete(ctx.senderDigits); cur[low].add(ctx.senderDigits);
      return ctx.reply(`Vote recorded (${low.toUpperCase()}). Tally — 👍 ${cur.yes.size} | 👎 ${cur.no.size}`);
    }
    if (cur) return ctx.reply(`A vote is already running: "${cur.topic}". Use \`.vote end\` first.`);
    activeVotes.set(ctx.from, { topic: arg, yes: new Set(), no: new Set() });
    return ctx.reply(`🗳️ *NEW VOTE STARTED*\nTopic: *${arg}*\n\nVote with \`.vote yes\` or \`.vote no\`. End with \`.vote end\`.`);
  },
};
