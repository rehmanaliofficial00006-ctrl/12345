'use strict';

const { parseCtx, callAbdulTool } = require('../../lib/phase7kit');

module.exports = {
  name: 'spotify',
  command: ['spotify'],
  category: 'downloader',
  desc: 'Download a track from Spotify by URL or song title',
  usage: '.spotify <spotify url or song name>',
  async run(...args) {
    const ctx = parseCtx(args);
    if (!ctx.text) return ctx.reply('Usage: `.spotify <spotify track url or song name>`');

    const res = await callAbdulTool('spotify', { url: ctx.text, q: ctx.text });
    if (!res.ok) return ctx.reply(res.error);

    const d = (res.data && (res.data.result || res.data.data || res.data)) || {};
    const audioUrl = d.download || d.audio || d.url;
    if (!audioUrl) return ctx.reply('Could not resolve an audio stream for that Spotify track.');

    const title = (d.title || 'spotify-track').slice(0, 70);
    const caption = `🎵 *${title}*${d.artist ? `\n👤 ${d.artist}` : ''}${d.duration ? `\n⏱️ ${d.duration}` : ''}`;
    await ctx.reply(caption);
    return ctx.reply({
      audio: { url: audioUrl },
      mimetype: 'audio/mpeg',
      fileName: `${title.replace(/[\\/:*?"<>|]/g, '_')}.mp3`,
    });
  },
};
