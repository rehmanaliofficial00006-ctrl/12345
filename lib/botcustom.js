// cr: Abdul MD
// lib/botcustom.js — Single Live Source of Truth for Bot Branding, Owner Info, Banner & Menu Audio
// Persists in DATA_DIR/database/botcustom.json (survives Railway Volume redeploys)
// Live two-way synced across: WhatsApp commands, Pairing Website, /admin Panel, Main Bot & ALL Sub-Bots!
'use strict'
const fs = require('fs')
const path = require('path')

const st = require('./jstore.js').open('botcustom', {
  botname: '',
  ownername: '',
  ownernumber: '',
  botdesc: '',
  bio: '',
  footer: '',
  menuPromo: '',
  menuWithAudio: null,
  menuAudio: '',
  stickername: '',
  updatedAt: 0
})

let _syncingPhase7 = false

function normDigits(raw) {
  let d = String(raw || '').split('@')[0].split(':')[0].replace(/\D/g, '')
  if (/^03\d{9}$/.test(d)) d = '92' + d.slice(1)
  return d
}

function getConfigSafe() {
  try { return require('../config.js') } catch { return null }
}

function getOwnerNumber() {
  const custom = normDigits(st.data?.ownernumber || '')
  if (custom.length >= 10 && custom.length <= 15) return custom
  const cfg = getConfigSafe()
  return normDigits(cfg?.OWNER_NUMBER || process.env.OWNER_NUMBER || global.OWNER_NUMBER || '')
}

function getLive() {
  const d = st.data || {}
  const cfg = getConfigSafe()
  const botname = String(d.botname || global.botname || global.namaBot || process.env.BOT_NAME || 'Abdul MD').trim()
  const ownername = String(d.ownername || global.ownername || global.namaOwner || 'Abdul MD').trim()
  const ownernumber = getOwnerNumber()
  const botdesc = String(d.botdesc || '').trim()
  const bio = String(d.bio || d.botdesc || '').trim()
  const footer = String(d.footer || global.footer || `© ${botname} • Roman Urdu & English Edition`).trim()
  const menuPromo = String(d.menuPromo || global.menuPromo || '').trim()
  const menuAudio = String(d.menuAudio || global.menuAudio || global.music || '').trim()
  const menuWithAudio = typeof d.menuWithAudio === 'boolean' ? d.menuWithAudio : (global.menuWithAudio !== false)
  const stickername = String(d.stickername || global.packname || botname).trim()
  return {
    botname,
    ownername,
    ownernumber,
    botdesc,
    bio,
    footer,
    menuPromo,
    menuAudio,
    menuWithAudio,
    stickername,
    updatedAt: Number(d.updatedAt || 0)
  }
}

function volumeBannerPath() {
  const root = String(process.env.DATA_DIR || process.env.RAILWAY_VOLUME_MOUNT_PATH || '').trim()
  return root ? path.join(root, 'media', 'menu_banner.jpg') : ''
}

function syncBannerFromVolume() {
  try {
    const vp = volumeBannerPath()
    if (!vp || !fs.existsSync(vp)) return
    const buf = fs.readFileSync(vp)
    if (buf.length < 500) return
    for (const p of [
      path.join(__dirname, '..', 'media', 'thumbnail.jpg'),
      path.join(__dirname, 'media', 'menu_banner.jpg')
    ]) {
      fs.mkdirSync(path.dirname(p), { recursive: true })
      fs.writeFileSync(p, buf)
    }
  } catch {}
}

function apply() {
  syncBannerFromVolume()
  const d = st.data || {}
  if (d.botname) {
    global.botname = d.botname
    global.namaBot = d.botname
    global.wm = d.botname
  }
  if (d.ownername) {
    global.ownername = d.ownername
    global.namaOwner = d.ownername
    global.author = d.ownername
  }
  const ownNum = normDigits(d.ownernumber || '')
  if (ownNum.length >= 10 && ownNum.length <= 15) {
    global.displayOwnerNumber = ownNum
    global.nomorown = ownNum
    global.ownernumber = ownNum
  }
  if (d.stickername) {
    global.packname = d.stickername
  }
  if (d.footer) global.footer = d.footer
  if (d.menuPromo) global.menuPromo = d.menuPromo
  if (typeof d.menuWithAudio === 'boolean') global.menuWithAudio = d.menuWithAudio
  if (typeof d.menuAudio === 'string') {
    const cleanAudio = d.menuAudio.trim()
    if (cleanAudio) {
      global.menuAudio = cleanAudio
      global.music = cleanAudio
      if (d.menuWithAudio === null) global.menuWithAudio = true
    }
  }
}

function syncToPhase7(patch) {
  if (_syncingPhase7) return
  _syncingPhase7 = true
  try {
    const p7 = require('./phase7kit.js')
    const s = p7.getSettings()
    let changed = false
    for (const k of ['ownername', 'ownernumber', 'botdesc', 'stickername', 'menuStyle']) {
      if (patch[k] !== undefined && s.custom[k] !== patch[k]) {
        s.custom[k] = patch[k]
        changed = true
      }
    }
    if (changed) p7.saveSettings(s)
  } catch {} finally {
    _syncingPhase7 = false
  }
}

function savePatch(patch = {}) {
  const clean = { ...patch }
  const prevAudio = st.data.menuAudio || ''

  if (typeof clean.ownernumber === 'string') {
    const digits = normDigits(clean.ownernumber)
    clean.ownernumber = digits
  }
  if (typeof clean.menuAudio === 'string') {
    clean.menuAudio = clean.menuAudio.trim()
    if (/^files\.catbox\.moe\//i.test(clean.menuAudio)) {
      clean.menuAudio = 'https://' + clean.menuAudio
    }
    if (clean.menuAudio && clean.menuAudio !== prevAudio && clean.menuWithAudio === undefined) {
      clean.menuWithAudio = true
    }
    if (clean.menuAudio === '') {
      global.menuAudio = ''
      global.music = ''
    }
  }
  clean.updatedAt = Date.now()

  Object.assign(st.data, clean)
  if (typeof st.flush === 'function') st.flush()
  else st.save()
  apply()
  syncToPhase7(clean)

  if (clean.menuAudio !== undefined) {
    try { require('./menuflow.js').clearAudioCache() } catch {}
  }
  return getLive()
}

function saveBannerBuffer(buf) {
  const targets = [
    path.join(__dirname, '..', 'media', 'thumbnail.jpg'),
    path.join(__dirname, 'media', 'menu_banner.jpg')
  ]
  const vp = volumeBannerPath()
  if (vp) targets.push(vp)
  for (const p of targets) {
    try {
      fs.mkdirSync(path.dirname(p), { recursive: true })
      fs.writeFileSync(p, buf)
    } catch {}
  }
  st.data.updatedAt = Date.now()
  if (typeof st.flush === 'function') st.flush()
  else st.save()
  try { require('./modernmenu.js').clearBannerCache() } catch {}
  try { require('./thumb.js').reset() } catch {}
}

module.exports = { st, apply, savePatch, saveBannerBuffer, volumeBannerPath, getLive, getOwnerNumber, normDigits }
