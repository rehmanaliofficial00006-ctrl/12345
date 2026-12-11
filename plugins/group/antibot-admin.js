// cr: Abdul MD
// .antibot — group mein sirf wahi bot kaam kare jo us group mein ADMIN ho.
// Jo bot admin nahi, wo commands, guards, welcome/leave sab par chup rehta hai (gate: bot.js).
//
//   .antibot on        -> mode ON  (sirf admin bot jawab dega)
//   .antibot off       -> mode OFF (sab bots pehle jaisa)
//   .antibot status    -> halat + is bot ka admin status
//   .antibot msg ...   -> purani feature (doosre bots ke messages delete/warn/kick), jaise pehle thi
const { getGroup, setGroup } = require('../../lib/groups')

module.exports = {
  name: 'antibot',
  command: ['antibot', 'adminbot', 'onlyadminbot'],
  category: 'group',
  desc: 'Group mein sirf admin wala bot kaam kare, baqi bots chup rahen',
  usage: 'on|off|status  (purani: antibot msg on|off|kick|warn)',
  group: true,
  admin: true,
  override: true,
  __ported: 99, // guard.js (rank 9) ke baad load ho taake 'antibot' naam meri taraf aaye
  run: async (ctx) => {
    const { from, args = [], prefix = '.', reply, plugins = [], isBotAdmin } = ctx
    const sub = String(args[0] || '').toLowerCase()

    // Purani antibot feature (doosre bot ke messages) — pass-through
    if (sub === 'msg' || sub === 'kick' || sub === 'warn') {
      const rest = sub === 'msg' ? args.slice(1) : args
      const legacy = plugins.find((p) => p !== module.exports && [].concat(p.command || []).map((c) => String(c).toLowerCase()).includes('guard') && typeof p.run === 'function')
      if (!legacy) return reply('⚠️ Purani antibot (message delete) feature is build mein nahi mili.')
      return legacy.run({ ...ctx, command: 'antibot', args: rest, text: rest.join(' ') })
    }

    const on = !!getGroup(from).antibotAdmin

    if (sub === 'on' || sub === 'enable') {
      if (isBotAdmin === false) {
        return reply('⚠️ Pehle is bot ko group *admin* banayein, warna ON karne par ye bot bhi chup ho jayega.')
      }
      setGroup(from, { antibotAdmin: true })
      return reply('✅ *ANTIBOT ON*\nAb is group mein sirf wahi bot jawab dega jo *admin* hai. Admin na hone wale bots chup rahenge.\nBand karne ke liye: ' + prefix + 'antibot off')
    }
    if (sub === 'off' || sub === 'disable') {
      setGroup(from, { antibotAdmin: false })
      return reply('❎ *ANTIBOT OFF*\nAb sab bots pehle ki tarah kaam karenge.')
    }

    return reply([
      `🤖 *ANTIBOT* : ${on ? 'ON ✅' : 'OFF ❎'}`,
      `🛡️ Ye bot admin hai: ${isBotAdmin ? 'Haan' : 'Nahi'}`,
      '',
      `${prefix}antibot on  — sirf admin bot jawab de`,
      `${prefix}antibot off — sab bots normal`,
      `${prefix}antibot msg on|off|kick|warn — doosre bots ke messages delete (purani feature)`
    ].join('\n'))
  }
}
