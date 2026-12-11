'use strict';

const TRAITS = ['smart', 'cool', 'lucky', 'cute', 'funny', 'loyal', 'savage', 'toxic', 'rich', 'pro', 'genius', 'legend'];

module.exports = {
  name: 'rate',
  command: ['rate'],
  category: 'fun',
  desc: 'Rate a person on any trait with a fun random score',
  usage: '.rate <trait> [name/@tag] | .rate list',
  async run(ctx) {
    const raw = String((ctx && ctx.text) || '').trim();
    const parts = raw.split(/\s+/).filter(Boolean);
    const first = (parts[0] || '').toLowerCase();

    if (!first || first === 'list' || first === 'help') {
      const { hexList } = require('../../lib/fonts');
      return ctx.reply(`📁 *RATE TRAITS* (${TRAITS.length})\nUsage: \`.rate <trait> <name>\`\n\n${hexList(TRAITS)}`);
    }

    const target = parts.slice(1).join(' ').trim() || (ctx.msg && ctx.msg.pushName) || 'You';
    const score = Math.floor(Math.random() * 101);
    const filled = Math.round(score / 10);
    const bar = '█'.repeat(filled) + '░'.repeat(10 - filled);
    return ctx.reply(`🎯 *${first.toUpperCase()} RATE*\nTarget: *${target}*\nScore: *${score}%*\n[${bar}]`);
  },
};
