'use strict';
const { parseCtx } = require('../../lib/phase7kit');
const { folder } = require('../../lib/fonts');
module.exports = {
  name: 'repo', command: ['repo'], category: 'info',
  desc: 'Show the bot repository / source code link', usage: '.repo',
  async run(...args) {
    const ctx = parseCtx(args);
    const repoUrl = process.env.BOT_REPO_URL || process.env.REPO_URL || 'Not configured (set BOT_REPO_URL in .env)';
    return ctx.reply(folder('BOT REPOSITORY', ['Name: Abdul MD', `Source: ${repoUrl}`]));
  },
};
