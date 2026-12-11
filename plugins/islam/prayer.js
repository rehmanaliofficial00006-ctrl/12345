'use strict';
const { parseCtx, fetchJsonSafe } = require('../../lib/phase7kit');
const { folder } = require('../../lib/fonts');
module.exports = {
  name: 'prayer', command: ['prayer'], category: 'islam',
  desc: 'Show daily Islamic prayer times for a city', usage: '.prayer <city> [country]',
  async run(...args) {
    const ctx = parseCtx(args);
    const parts = ctx.text.split(/[,\s]+/).filter(Boolean);
    const city = parts[0] || 'Lahore';
    const country = parts.slice(1).join(' ') || 'Pakistan';
    try {
      const res = await fetchJsonSafe(`https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(city)}&country=${encodeURIComponent(country)}&method=1`);
      const t = res.ok && res.json && res.json.data && res.json.data.timings;
      if (!t) return ctx.reply(`Could not find prayer times for "${city}, ${country}".`);
      return ctx.reply(folder(`🕌 PRAYER TIMES — ${city.toUpperCase()}`, [
        `Fajr: ${t.Fajr}`, `Sunrise: ${t.Sunrise}`, `Dhuhr: ${t.Dhuhr}`, `Asr: ${t.Asr}`, `Maghrib: ${t.Maghrib}`, `Isha: ${t.Isha}`,
      ]));
    } catch (e) {
      return ctx.reply(`Failed to fetch prayer times: ${e.message}`);
    }
  },
};
