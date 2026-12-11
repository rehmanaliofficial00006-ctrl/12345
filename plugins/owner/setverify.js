// cr: Abdul MD
// .setverify <number> — verification + sab notifications is number par jayengi
'use strict'

const pairverify = require('../../lib/pairverify.js')
const config = require('../../config.js')

module.exports = {
  name: 'setverify',
  command: ['setverify', 'setverifynumber'],
  category: 'owner',
  owner: true,
  emoji: '🔐',
  desc: 'Verification number set karein: verification aur sab notifications isi number par jayengi (Owner Only)',
  usage: '<923XXXXXXXXX>',
  run: async ({ text, reply, prefix }) => {
    const p = prefix || config.prefix || '.'
    const arg = String(text || '').trim()
    const cur = pairverify.getVerifyNumber()

    if (!arg) {
      return reply([
        '🔐 *VERIFY NUMBER*',
        cur ? `Abhi set: *+${cur}*` : 'Abhi koi number set nahi hai.',
        '',
        `Set karne ke liye: *${p}setverify 923XXXXXXXXX*`,
        '_Country code ke sath, bina + ya space ke._'
      ].join('\n'))
    }

    const digits = config.toDigits(arg)
    if (!digits || digits.length < 10 || digits.length > 15) {
      return reply(`❌ Number ghalat hai.\nMisaal: *${p}setverify 923XXXXXXXXX*`)
    }

    pairverify.setVerifyNumber(digits)
    return reply([
      `✅ *Verify number set ho gaya: +${digits}*`,
      '',
      '• Verification links/VERIFY messages ab isi number par jayenge',
      '• Alerts, watchdog aur daily backup bhi isi number par jayenge',
      '• Auto-verify tab hoga jab *is number ka bot* connected ho (pair kiya hua)',
      `• Test: *${p}verifylink*`
    ].join('\n'))
  }
}
