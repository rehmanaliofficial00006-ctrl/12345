// cr: Abdul MD
// lib/modernmenu.js — Clean & Sequenced Abdul MD Menu (Roman Urdu + English Edition)
'use strict'
const fs = require('fs')
const path = require('path')
const catsLib = require('./categories.js')
const menuGroups = require('./menugroups.js')
const { sc } = require('./fonts.js')

const btn = {
  reply: (text, id) => ({ name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: text, id }) }),
  url: (text, url) => ({ name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: text, url, merchant_url: url }) })
}

function channelCtxLib() {
  try { return require('./channelctx.js') } catch { return null }
}

const BANNER = path.join(__dirname, 'media', 'menu_banner.jpg')
const FALLBACK_BANNER = path.join(__dirname, '..', 'media', 'thumbnail.jpg')
let _banner = null
const clearBannerCache = () => { _banner = null }
const banner = () => {
  if (_banner) return _banner
  try { _banner = fs.readFileSync(BANNER); return _banner } catch {}
  try { _banner = fs.readFileSync(FALLBACK_BANNER); return _banner } catch {}
  return null
}

const SECTION_GROUPS = menuGroups.selectSections.map((s) => ({ title: s.title, cats: s.ids }))

function getCustom() {
  try { return require('./botcustom.js').st.data || {} } catch { return {} }
}

async function sendMainMenu(sock, m, { isOwner, isPremium, name, greet, totalCmds, limitText, botVersion }) {
  const bc = getCustom()
  const botname = bc.botname || global.botname || 'Abdul MD'
  const ownername = bc.ownername || global.ownername || 'Abdul MD'
  const desc = (bc.botdesc || '').trim()
  const bio = (bc.bio || '').trim()
  const footerTxt = (bc.footer || '').trim() || `© ${botname} • Roman Urdu & English Edition`
  const status = isOwner ? '👑 Owner' : isPremium ? '💎 Premium' : '👤 User'

  const botInfoLines = [
    `╭─〔 🤖 *${sc('bot ki maloomat')}* 〕`,
    `│ ◈ *${sc('bot')}*      : ${botname}`,
    `│ ◈ *${sc('version')}*  : v${botVersion}`,
    `│ ◈ *${sc('mode')}*     : Public`,
    `│ ◈ *${sc('commands')}* : ${totalCmds} Active`,
    `│ ◈ *${sc('owner')}*    : ${ownername}`,
    ...(desc ? [`│ ◈ *${sc('desc')}*     : ${desc}`] : []),
    ...(bio && bio !== desc ? [`│ ◈ *${sc('bio')}*      : ${bio}`] : []),
    `╰──────────────────────────`
  ]

  const body = [
    `╭───〔 ✦ *${sc(botname)}* ✦ 〕───╮`,
    `│ ✨ Assalam-o-Alaikum *${name}*!`,
    `│ ${greet} 👋`,
    `╰──────────────────────────╯`,
    '',
    ...botInfoLines,
    '',
    `╭─〔 👤 *${sc('aap ki profile')}* 〕`,
    `│ ◈ *${sc('naam')}*     : ${name}`,
    `│ ◈ *${sc('status')}*   : ${status}`,
    `│ ◈ *${sc('limit')}*    : ${limitText}`,
    `╰──────────────────────────`,
    '',
    `_${sc('neeche diye gaye buttons se menu kholein ya seedha command likhein.')}_`
  ].join('\n')

  const buttons = [
    btn.reply('☰ Menu List', '.menu list'),
    btn.reply('🎮 HTML Games', '.htmlgames'),
    btn.reply('📊 Dashboard', '.dashboard'),
    btn.reply('📖 Sab Commands', '.allmenu')
  ]
  const chCtx = channelCtxLib()
  const chSet = chCtx ? chCtx.getSettings() : null
  const defCh = chCtx ? chCtx.getDefaultChannel() : null
  if (chSet && chSet.showMenuButton && defCh && defCh.link) {
    buttons.push(btn.url('📢 View Channel', defCh.link))
  }

  const contextInfo = chCtx ? chCtx.channelContext({ mentionedJid: [] }, { isMenu: true }) : { mentionedJid: [] }

  await sock.sendButtons(m.chat, {
    image: banner(),
    text: body,
    footer: footerTxt,
    contextInfo,
    __menuHandled: true,
    buttons
  }, { quoted: m })
  return true
}

function buildMainMenuButtons() {
  const buttons = [
    btn.reply('☰ Menu List', '.menu list'),
    btn.reply('🎮 HTML Games', '.htmlgames'),
    btn.reply('📊 Dashboard', '.dashboard'),
    btn.reply('📖 Sab Commands', '.allmenu')
  ]
  const chCtx = channelCtxLib()
  const chSet = chCtx ? chCtx.getSettings() : null
  const defCh = chCtx ? chCtx.getDefaultChannel() : null
  if (chSet && chSet.showMenuButton && defCh && defCh.link) {
    buttons.push(btn.url('📢 View Channel', defCh.link))
  }
  return buttons
}

async function sendMenuList(sock, m, { categories, totalCmds }) {
  const bc = getCustom()
  const botname = bc.botname || global.botname || 'Abdul MD'
  const footerTxt = (bc.footer || '').trim() || `© ${botname} • Roman Urdu & English Edition`

  const merged = {}
  for (const [rawId, cmds] of Object.entries(categories || {})) {
    if (!cmds || !cmds.length) continue
    for (const item of cmds) {
      const cmdName = typeof item === 'string' ? item : (Array.isArray(item) ? item[0] : (item && (Array.isArray(item.cmd) ? item.cmd[0] : item.cmd || item.command)))
      const id = cmdName ? menuGroups.menuGroupOf(cmdName, rawId).group : menuGroups.resolveMenuGroup(rawId)
      if (!merged[id]) merged[id] = []
      merged[id].push(item)
    }
  }
  const orderedIds = menuGroups.sortGroups(Object.keys(merged))

  const makeRow = (id) => ({
    header: '',
    title: `${catsLib.iconOf(id)} .menu ${id} (${merged[id].length})`,
    description: catsLib.descOf(id),
    id: `.menu ${id}`
  })

  const used = new Set()
  const sections = [
    {
      title: '⭐ QUICK ACCESS',
      rows: [
        { header: '', title: '⭐ .fav list (My Favorites)', description: 'Apne favorite commands ki quick list dekhein', id: '.fav list' },
        { header: '', title: `📖 .menu all (${totalCmds})`, description: `Tamam ${totalCmds} commands category-wise dekhein`, id: '.menu all' },
        { header: '', title: '🎮 HTML GAMES HUB', description: 'WhatsApp ke andar khelne wale HTML5 games', id: '.htmlgames' }
      ]
    }
  ]

  for (const grp of SECTION_GROUPS) {
    const rows = grp.cats.filter((id) => orderedIds.includes(id)).map((id) => { used.add(id); return makeRow(id) })
    if (rows.length) sections.push({ title: grp.title, rows })
  }

  const extra = orderedIds.filter((id) => !used.has(id)).map(makeRow)
  if (extra.length) sections.push({ title: '5️⃣ OTHER CATEGORIES', rows: extra })

  const chCtx = channelCtxLib()
  const contextInfo = chCtx ? chCtx.channelContext({ mentionedJid: [] }, { isMenu: true }) : { mentionedJid: [] }

  await sock.sendButtons(m.chat, {
    image: banner(),
    text: `╭───〔 ✦ *${botname}* — ${orderedIds.length} Categories ✦ 〕\n│ ◈ *${totalCmds}* Active Commands\n╰──────────────────────────\n_Neeche se apni pasand ki category chunein:_`,
    footer: footerTxt,
    contextInfo,
    __menuHandled: true,
    buttons: [{
      title: '☰ Category Chunein',
      sections,
      icon: 'NONE'
    }]
  }, { quoted: m })
  return true
}

module.exports = { sendMainMenu, sendMenuList, clearBannerCache, buildMainMenuButtons, btn }
