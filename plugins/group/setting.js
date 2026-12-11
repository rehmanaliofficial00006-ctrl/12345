'use strict';

const { parseCtx, getSettings, saveSettings, isOwnerOrSudo, isGroupAdmin, resolveDb, readJsonSafe, parseOnOff } = require('../../lib/phase7kit');
const { folder, DIVIDER } = require('../../lib/fonts');
const menuTree = require('../../lib/menutree');

const badge = (v) => (v ? '🟢 ON' : '🔴 OFF');

function safeReq(rel) {
  try { return require(rel); } catch { return null; }
}

const OWNER_TOGGLES = {
  autotyping: ['auto', 'autotyping', 'Auto Typing'],
  autorecording: ['auto', 'autorecording', 'Auto Recording'],
  alwaysonline: ['auto', 'alwaysonline', 'Always Online'],
  autoread: ['auto', 'autoread', 'Auto Read'],
  autoreact: ['auto', 'autoreact', 'Auto React'],
  statusview: ['auto', 'statusview', 'Status View'],
  autobio: ['auto', 'autobio', 'Auto Bio Uptime'],
  autosticker: ['auto', 'autosticker', 'Auto Sticker'],
  autoreply: ['reply', 'autoreply', 'Auto Reply'],
  statuslike: ['reply', 'statuslike', 'Status Like'],
  mentionreply: ['reply', 'mentionreply', 'Mention Reply'],
  antipm: ['anti', 'antipm', 'Anti-PM (Private Block)'],
  didyoumean: ['custom', 'didyoumean', 'Did You Mean'],
  errorreport: ['custom', 'errorreport', 'Error Report'],
  sessionbackup: ['custom', 'sessionBackupAuto', 'Daily Session Backup'],
  cloudbackup: ['custom', 'sessionBackupCloud', 'Owner Cloud Backup'],
  antibanmode: ['custom', 'antibanmode', 'Anti-Ban Paced Mode'],
};

const GROUP_TOGGLES = {
  welcome: ['welcome', 'Welcome'],
  goodbye: ['goodbye', 'Goodbye'],
  welcomecard: ['welcomecard', 'Welcome Card'],
  slowmode: ['slowmode', 'Slowmode (10s)'],
  antilink: ['antilink', 'Anti-Link'],
  antibot: ['antibot', 'Anti-Bot'],
  antiforeign: ['antiforeign', 'Anti-Foreign'],
  antiviewonce: ['antiviewonce', 'Anti-ViewOnce'],
  antitoxic: ['antitoxic', 'Anti-Toxic'],
  antiraid: ['antiraid', 'Anti-Raid'],
  antiscam: ['antiscam', 'Anti-Scam'],
  antiedit: ['antiedit', 'Anti-Edit'],
  antibug: ['antibug', 'Anti-Bug / Virtex'],
  antihidetag: ['antihidetag', 'Anti-HideTag'],
  antiforward: ['antiforward', 'Anti-Forward'],
  antichannel: ['antichannel', 'Anti-Channel'],
  antistatus: ['antistatus', 'Anti-Status Mention'],
  antiimage: ['antiimage', 'Anti-Image'],
  antivideo: ['antivideo', 'Anti-Video'],
  antiaudio: ['antiaudio', 'Anti-Audio / VN'],
  antidocument: ['antidocument', 'Anti-Document'],
  antisticker: ['antisticker', 'Anti-Sticker'],
  anticontact: ['anticontact', 'Anti-Contact'],
  antilocation: ['antilocation', 'Anti-Location'],
  antipoll: ['antipoll', 'Anti-Poll'],
  anticaps: ['anticaps', 'Anti-Caps Spam'],
  antiemojispam: ['antiemojispam', 'Anti-Emoji Spam'],
  antilongtext: ['antilongtext', 'Anti-LongText'],
};

const GROUP_PRESETS = {
  strict: {
    antilink: true, antiscam: true, antitoxic: true, antibug: true,
    antihidetag: true, antiforward: true, antichannel: true, antistatus: true,
    antiraid: true, antibot: true, antiedit: true, anticaps: true,
    antiemojispam: true, antilongtext: true, warnlimit: 3,
  },
  balanced: {
    antilink: true, antiscam: true, antibug: true, antihidetag: true,
    antichannel: true, antistatus: true, antiedit: true,
    antiimage: false, antivideo: false, antiaudio: false, antisticker: false,
    warnlimit: 3,
  },
  medialock: {
    antiimage: true, antivideo: true, antiaudio: true, antidocument: true,
    antisticker: true, anticontact: true, antilocation: true, antipoll: true,
  },
  off: {
    antilink: false, antibot: false, antiforeign: false, antiviewonce: false,
    antitoxic: false, antiraid: false, antiscam: false, antiedit: false,
    antibug: false, antihidetag: false, antiforward: false, antichannel: false,
    antistatus: false, antiimage: false, antivideo: false, antiaudio: false,
    antidocument: false, antisticker: false, anticontact: false, antilocation: false,
    antipoll: false, anticaps: false, antiemojispam: false, antilongtext: false,
    slowmode: false,
  },
};

module.exports = {
  name: 'setting',
  command: ['setting'],
  category: 'group',
  desc: 'All-in-one interactive settings panel (40+ anti, media lock, auto, reply & bot switches + presets)',
  usage: '.setting | .setting toggle <key> | .setting <key> on|off | .setting preset strict|balanced|medialock|off',
  async run(...args) {
    const ctx = parseCtx(args);
    const s = getSettings();
    const isOwner = isOwnerOrSudo(ctx);

    const a0 = (ctx.args[0] || '').toLowerCase().trim();
    const a1 = (ctx.args[1] || '').toLowerCase().trim();

    if (a0 === 'preset') {
      if (!ctx.isGroup) return ctx.reply('Group presets can only be applied inside a group.');
      if (!(await isGroupAdmin(ctx))) return ctx.reply('Group admins only.');
      const pName = a1.replace(/-/g, '');
      if (!GROUP_PRESETS[pName]) {
        return ctx.reply('Available presets:\n• `.setting preset strict` (full anti-spam & anti-raid)\n• `.setting preset balanced` (essential anti shields)\n• `.setting preset medialock` (block all media/stickers/polls)\n• `.setting preset off` (disable all group anti shields)');
      }
      if (!s.groups[ctx.from]) s.groups[ctx.from] = {};
      Object.assign(s.groups[ctx.from], GROUP_PRESETS[pName]);
      saveSettings(s);
      return ctx.reply(`✅ Applied *${pName.toUpperCase()}* group protection preset! Run \`.setting\` to inspect all active shields.`);
    }

    if (a0 === 'reset') {
      if (!ctx.isGroup) return ctx.reply('Group reset works only inside a group.');
      if (!(await isGroupAdmin(ctx))) return ctx.reply('Group admins only.');
      s.groups[ctx.from] = {};
      saveSettings(s);
      return ctx.reply('🔄 Reset all settings for this group back to default.');
    }

    let toggleKey = '';
    let explicitVal = null;
    if (a0 === 'toggle' || a0 === 'flip') {
      toggleKey = a1;
    } else if (a0 && (OWNER_TOGGLES[a0] || GROUP_TOGGLES[a0] || ['menustyle', 'anticall', 'maint', 'humanchat', 'voiceai'].includes(a0))) {
      toggleKey = a0;
      explicitVal = parseOnOff(a1);
    }

    if (toggleKey) {
      if (toggleKey === 'menustyle') {
        if (!isOwner) return ctx.reply('Owner only.');
        const next = menuTree.getMenuStyle() === 'tree' ? 'classic' : 'tree';
        menuTree.setMenuStyle(next, true);
        return ctx.reply(`🎨 *MENU STYLE* switched to *${next.toUpperCase()}*.`);
      }
      if (toggleKey === 'anticall') {
        if (!isOwner) return ctx.reply('Owner only.');
        const ac = safeReq('../../lib/anticall');
        if (!ac) return ctx.reply('Anti-call module unavailable.');
        const cur = ac.getMode();
        const nextMode = explicitVal === true ? 'reject' : explicitVal === false ? 'off' : (cur === 'off' ? 'reject' : cur === 'reject' ? 'block' : 'off');
        ac.setMode(nextMode);
        return ctx.reply(`📵 *ANTI-CALL* set to *${nextMode.toUpperCase()}* (Owner calls are always allowed).`);
      }
      if (toggleKey === 'maint') {
        if (!isOwner) return ctx.reply('Owner only.');
        const mt = safeReq('../../lib/maint');
        if (!mt) return ctx.reply('Maintenance module unavailable.');
        const st = explicitVal === null ? mt.toggle() : mt.set(explicitVal);
        return ctx.reply(`🛠️ *MAINTENANCE MODE* is now *${st.enabled ? '🟢 ON' : '🔴 OFF'}*.`);
      }
      if (toggleKey === 'humanchat') {
        if (!isOwner) return ctx.reply('Owner only.');
        const hc = safeReq('../../lib/humanchat');
        if (hc && typeof hc.setGlobalEnabled === 'function') {
          const cur = typeof hc.isGlobalEnabled === 'function' ? hc.isGlobalEnabled() : false;
          const next = explicitVal === null ? !cur : explicitVal;
          hc.setGlobalEnabled(next);
          return ctx.reply(`🧠 *HUMAN AI CHAT* is now *${next ? '🟢 ON' : '🔴 OFF'}*.`);
        }
        s.reply.humanchat = explicitVal === null ? !s.reply.humanchat : explicitVal;
        saveSettings(s);
        return ctx.reply(`🧠 *HUMAN AI CHAT* is now *${s.reply.humanchat ? '🟢 ON' : '🔴 OFF'}*.`);
      }
      if (toggleKey === 'voiceai') {
        if (!isOwner) return ctx.reply('Owner only.');
        const va = safeReq('../../lib/voiceai');
        if (va && typeof va.getStatus === 'function' && typeof va.updateConfig === 'function') {
          const st = va.getStatus();
          const next = explicitVal === null ? !st.globalDm : explicitVal;
          va.updateConfig({ globalDm: next });
          return ctx.reply(`🎙️ *VOICE-NOTE AI* is now *${next ? '🟢 ON' : '🔴 OFF'}*.`);
        }
        s.reply.voiceai = explicitVal === null ? !s.reply.voiceai : explicitVal;
        saveSettings(s);
        return ctx.reply(`🎙️ *VOICE-NOTE AI* is now *${s.reply.voiceai ? '🟢 ON' : '🔴 OFF'}*.`);
      }

      if (OWNER_TOGGLES[toggleKey]) {
        if (!isOwner) return ctx.reply('Owner only.');
        const [bucket, field, label] = OWNER_TOGGLES[toggleKey];
        const next = explicitVal === null ? !Boolean(s[bucket][field]) : explicitVal;
        s[bucket][field] = next;
        saveSettings(s);
        return ctx.reply(`⚙️ *${label}* is now *${next ? '🟢 ON' : '🔴 OFF'}*.`);
      }

      if (GROUP_TOGGLES[toggleKey]) {
        if (!ctx.isGroup) return ctx.reply('Group toggles can only be used inside a group.');
        if (!(await isGroupAdmin(ctx))) return ctx.reply('Group admins only.');
        const [field, label] = GROUP_TOGGLES[toggleKey];
        if (!s.groups[ctx.from]) s.groups[ctx.from] = {};
        const cur = Boolean(s.groups[ctx.from][field]);
        const next = explicitVal === null ? !cur : explicitVal;
        s.groups[ctx.from][field] = field === 'slowmode' ? (next ? 10 : false) : next;
        saveSettings(s);
        return ctx.reply(`🛡️ *${label}* is now *${next ? '🟢 ON' : '🔴 OFF'}* for this group.`);
      }

      return ctx.reply(`Unknown setting \`${toggleKey}\`. Open \`.setting\` to browse all 40+ switches.`);
    }

    const gc = ctx.isGroup ? (s.groups[ctx.from] || {}) : {};
    const custom = s.custom || {};
    const legacyGc = ctx.isGroup ? (readJsonSafe(resolveDb('groups.json'), {})[ctx.from] || {}) : {};
    const ggAll = readJsonSafe(resolveDb('groupguard.json'), {});
    const ggGc = ctx.isGroup ? ((ggAll.groups && ggAll.groups[ctx.from]) || {}) : {};
    const adDb = readJsonSafe(resolveDb('antidelete.json'), {});
    const asDb = readJsonSafe(resolveDb('antispam.json'), {});
    const avDb = readJsonSafe(resolveDb('autoview.json'), {});
    const arDb = readJsonSafe(resolveDb('autoreply.json'), {});
    const bcDb = readJsonSafe(resolveDb('botcustom.json'), {});
    const acMod = safeReq('../../lib/anticall');
    const mtMod = safeReq('../../lib/maint');
    const vaMod = safeReq('../../lib/voiceai');
    const hcMod = safeReq('../../lib/humanchat');

    const antilinkOn = Boolean(gc.antilink || (legacyGc.antilink && legacyGc.antilink !== 'off'));
    const antideleteOn = Boolean((ctx.isGroup && adDb.groups && adDb.groups[ctx.from] && adDb.groups[ctx.from] !== 'off') || (adDb.mode && adDb.mode !== 'off'));
    const antispamOn = Boolean(ctx.isGroup && asDb.groups && asDb.groups[ctx.from]);
    const antikudetaOn = Boolean(ggGc.kudeta && ggGc.kudeta.on);
    const antifakeOn = Boolean(ggGc.fake && ggGc.fake.on);
    const autoreplyOn = Boolean(s.reply.autoreply || arDb.enabled);
    const autoviewOn = Boolean(s.auto.statusview || avDb.enabled);
    const anticallMode = acMod ? acMod.getMode() : 'off';
    const maintOn = mtMod ? mtMod.isEnabled() : false;
    const voiceAiOn = vaMod && typeof vaMod.getStatus === 'function' ? Boolean(vaMod.getStatus().globalDm) : Boolean(s.reply.voiceai);
    const humanChatOn = hcMod && typeof hcMod.isGlobalEnabled === 'function' ? Boolean(hcMod.isGlobalEnabled()) : Boolean(s.reply.humanchat);
    const sch = gc.schedule || (ggGc.auto && (ggGc.auto.open || ggGc.auto.close) ? ggGc.auto : null);
    const warnLim = gc.warnlimit !== undefined ? gc.warnlimit : 3;

    const msg = [
      '⚙️ *ABDUL MD — MASTER SETTINGS PANEL*',
      '',
      folder('GENERAL SETTINGS', [
        `welcome: ${badge(gc.welcome ?? legacyGc.welcome)}`,
        `goodbye: ${badge(gc.goodbye ?? legacyGc.leave ?? legacyGc.goodbye)}`,
        `welcomecard: ${badge(gc.welcomecard)}`,
        `slowmode: ${gc.slowmode ? `🟢 ${typeof gc.slowmode === 'number' ? gc.slowmode : 10}s` : '🔴 OFF'}`,
        `warnlimit: ${warnLim > 0 ? `⚠️ ${warnLim} warns → kick` : '🔴 OFF (warn only)'}`,
        `schedule: ${sch ? `🟢 ${sch.open || '-'} / ${sch.close || '-'}` : '🔴 OFF'}`,
      ]),
      '',
      folder('AUTO FEATURES', [
        `autotyping: ${badge(s.auto.autotyping)}`,
        `autorecording: ${badge(s.auto.autorecording)}`,
        `alwaysonline: ${badge(s.auto.alwaysonline)}`,
        `autoread: ${badge(s.auto.autoread)}`,
        `autoreact: ${badge(s.auto.autoreact)}`,
        `statusview: ${badge(autoviewOn)}`,
        `autobio: ${badge(s.auto.autobio)}`,
        `autosticker: ${badge(s.auto.autosticker)}`,
      ]),
      '',
      folder('REPLY SETTINGS', [
        `autoreply: ${badge(autoreplyOn)}`,
        `statuslike: ${badge(s.reply.statuslike)}`,
        `mentionreply: ${badge(s.reply.mentionreply)}`,
        `humanchat: ${badge(humanChatOn)}`,
        `voiceai: ${badge(voiceAiOn)}`,
      ]),
      '',
      folder('ANTI FEATURES (SHIELD)', [
        `antilink: ${badge(antilinkOn)}`,
        `antidelete: ${badge(antideleteOn)}`,
        `antiedit: ${badge(gc.antiedit ?? s.anti.antiedit)}`,
        `antispam: ${badge(antispamOn)}`,
        `antikudeta: ${badge(antikudetaOn)}`,
        `antifake: ${badge(antifakeOn)}`,
        `antibot: ${badge(gc.antibot ?? s.anti.antibot)}`,
        `antiforeign: ${badge(gc.antiforeign ?? s.anti.antiforeign)}`,
        `antiviewonce: ${badge(gc.antiviewonce ?? s.anti.antiviewonce)}`,
        `antitoxic: ${badge(gc.antitoxic ?? s.anti.antitoxic)}`,
        `antiraid: ${badge(gc.antiraid ?? s.anti.antiraid)}`,
        `antiscam: ${badge(gc.antiscam ?? s.anti.antiscam)}`,
        `antibug: ${badge(gc.antibug ?? s.anti.antibug)}`,
        `antihidetag: ${badge(gc.antihidetag)}`,
        `antiforward: ${badge(gc.antiforward)}`,
        `antichannel: ${badge(gc.antichannel)}`,
        `antistatus: ${badge(gc.antistatus)}`,
        `anticall: ${anticallMode === 'off' ? '🔴 OFF' : `🟢 ${anticallMode.toUpperCase()}`}`,
        `antipm: ${badge(s.anti.antipm)}`,
      ]),
      '',
      folder('ANTI MEDIA & SPAM LOCKS', [
        `antiimage: ${badge(gc.antiimage)}`,
        `antivideo: ${badge(gc.antivideo)}`,
        `antiaudio: ${badge(gc.antiaudio)}`,
        `antidocument: ${badge(gc.antidocument)}`,
        `antisticker: ${badge(gc.antisticker)}`,
        `anticontact: ${badge(gc.anticontact)}`,
        `antilocation: ${badge(gc.antilocation)}`,
        `antipoll: ${badge(gc.antipoll)}`,
        `anticaps: ${badge(gc.anticaps)}`,
        `antiemojispam: ${badge(gc.antiemojispam)}`,
        `antilongtext: ${badge(gc.antilongtext)}`,
      ]),
      '',
      folder('BOT CUSTOMIZATION', [
        `menuStyle: ${bcDb.menuStyle || custom.menuStyle || 'tree'}`,
        `antibanmode: ${badge(custom.antibanmode)}`,
        `maint: ${badge(maintOn)}`,
        `ratelimit: ${custom.ratelimit && custom.ratelimit.enabled ? `🟢 ON (${custom.ratelimit.maxPerMin}/min)` : (custom.ratelimit && custom.ratelimit.explicitOff ? '🔴 OFF' : '🟢 DEFAULT')}`,
        `didyoumean: ${badge(custom.didyoumean !== false)}`,
        `errorreport: ${badge(custom.errorreport)}`,
        `sessionbackup: ${badge(custom.sessionBackupAuto)}`,
        `cloudbackup: ${badge(custom.sessionBackupCloud !== false)}`,
        `stickername: ${bcDb.stickername || custom.stickername || 'Abdul MD'}`,
      ]),
      DIVIDER,
      `Tip: Tap *⚡ Quick Toggle* or use \`${ctx.prefix}setting preset strict|balanced|medialock|off\``,
    ].join('\n');

    if (ctx.sock && typeof ctx.sock.sendButtons === 'function') {
      const sections = [];
      if (ctx.isGroup) {
        sections.push({
          title: '🛡️ GROUP ANTI SHIELD (Admins)',
          rows: [
            { header: '', title: `🦠 Anti-Bug / Virtex (${badge(gc.antibug)})`, description: 'Block crash & lag bombs', id: `${ctx.prefix}setting toggle antibug` },
            { header: '', title: `📢 Anti-HideTag (${badge(gc.antihidetag)})`, description: 'Block mass-mentions (>=5)', id: `${ctx.prefix}setting toggle antihidetag` },
            { header: '', title: `🛡️ Anti-Scam (${badge(gc.antiscam)})`, description: 'Block scam & fake giveaways', id: `${ctx.prefix}setting toggle antiscam` },
            { header: '', title: `✏️ Anti-Edit (${badge(gc.antiedit)})`, description: 'Show original vs edited msg', id: `${ctx.prefix}setting toggle antiedit` },
            { header: '', title: `📣 Anti-Channel (${badge(gc.antichannel)})`, description: 'Block channel links/forwards', id: `${ctx.prefix}setting toggle antichannel` },
            { header: '', title: `👁️ Anti-Status (${badge(gc.antistatus)})`, description: 'Block group status mentions', id: `${ctx.prefix}setting toggle antistatus` },
            { header: '', title: `↪️ Anti-Forward (${badge(gc.antiforward)})`, description: 'Block forwarded spam', id: `${ctx.prefix}setting toggle antiforward` },
            { header: '', title: `🌍 Anti-Foreign (${badge(gc.antiforeign)})`, description: 'Only allow chosen country code', id: `${ctx.prefix}setting toggle antiforeign` },
            { header: '', title: `🔗 Anti-Link (${badge(antilinkOn)})`, description: 'Toggle group link guard', id: `${ctx.prefix}setting toggle antilink` },
          ],
        });
        sections.push({
          title: '🎬 GROUP MEDIA & SPAM LOCKS',
          rows: [
            { header: '', title: `🖼️ Anti-Image (${badge(gc.antiimage)})`, description: 'Restrict photos to admins', id: `${ctx.prefix}setting toggle antiimage` },
            { header: '', title: `🎥 Anti-Video (${badge(gc.antivideo)})`, description: 'Restrict videos to admins', id: `${ctx.prefix}setting toggle antivideo` },
            { header: '', title: `🎵 Anti-Audio (${badge(gc.antiaudio)})`, description: 'Restrict audio/VN to admins', id: `${ctx.prefix}setting toggle antiaudio` },
            { header: '', title: `📄 Anti-Document (${badge(gc.antidocument)})`, description: 'Restrict files to admins', id: `${ctx.prefix}setting toggle antidocument` },
            { header: '', title: `🎨 Anti-Sticker (${badge(gc.antisticker)})`, description: 'Disable stickers for members', id: `${ctx.prefix}setting toggle antisticker` },
            { header: '', title: `👤 Anti-Contact (${badge(gc.anticontact)})`, description: 'Block vCard spam', id: `${ctx.prefix}setting toggle anticontact` },
            { header: '', title: `📍 Anti-Location (${badge(gc.antilocation)})`, description: 'Block location sharing', id: `${ctx.prefix}setting toggle antilocation` },
            { header: '', title: `📊 Anti-Poll (${badge(gc.antipoll)})`, description: 'Restrict polls to admins', id: `${ctx.prefix}setting toggle antipoll` },
            { header: '', title: `🔠 Anti-Caps (${badge(gc.anticaps)})`, description: 'Block ALL-CAPS shouting', id: `${ctx.prefix}setting toggle anticaps` },
            { header: '', title: `😂 Anti-Emoji Spam (${badge(gc.antiemojispam)})`, description: 'Block 15+ emoji flood', id: `${ctx.prefix}setting toggle antiemojispam` },
            { header: '', title: `📜 Anti-LongText (${badge(gc.antilongtext)})`, description: 'Block >1500-char walls', id: `${ctx.prefix}setting toggle antilongtext` },
          ],
        });
        sections.push({
          title: '⚡ GROUP GENERAL & PRESETS',
          rows: [
            { header: '', title: `🎨 Welcome Card (${badge(gc.welcomecard)})`, description: 'Image welcome banner on join', id: `${ctx.prefix}setting toggle welcomecard` },
            { header: '', title: `🐢 Slowmode 10s (${badge(gc.slowmode)})`, description: '10s cooldown between msgs', id: `${ctx.prefix}setting toggle slowmode` },
            { header: '', title: '🔒 Preset: STRICT Shield', description: 'Turn ON all core anti shields', id: `${ctx.prefix}setting preset strict` },
            { header: '', title: '⚖️ Preset: BALANCED Shield', description: 'Essential anti shields only', id: `${ctx.prefix}setting preset balanced` },
            { header: '', title: '🚫 Preset: MEDIA LOCK', description: 'Lock all media, stickers & polls', id: `${ctx.prefix}setting preset medialock` },
            { header: '', title: '🔓 Preset: ALL OFF', description: 'Disable all group anti shields', id: `${ctx.prefix}setting preset off` },
          ],
        });
      }
      if (isOwner) {
        sections.push({
          title: '🤖 OWNER AUTO & REPLY',
          rows: [
            { header: '', title: `⌨️ Auto-Typing (${badge(s.auto.autotyping)})`, description: 'Typing presence indicator', id: `${ctx.prefix}setting toggle autotyping` },
            { header: '', title: `🎙️ Auto-Recording (${badge(s.auto.autorecording)})`, description: 'Recording presence indicator', id: `${ctx.prefix}setting toggle autorecording` },
            { header: '', title: `🟢 Always Online (${badge(s.auto.alwaysonline)})`, description: 'Keep bot online 24/7', id: `${ctx.prefix}setting toggle alwaysonline` },
            { header: '', title: `👀 Auto-Read (${badge(s.auto.autoread)})`, description: 'Blue-tick incoming msgs', id: `${ctx.prefix}setting toggle autoread` },
            { header: '', title: `❤️ Auto-React (${badge(s.auto.autoreact)})`, description: 'Auto-react to messages', id: `${ctx.prefix}setting toggle autoreact` },
            { header: '', title: `👁️ Status View (${badge(autoviewOn)})`, description: 'Auto-view statuses', id: `${ctx.prefix}setting toggle statusview` },
            { header: '', title: `💚 Status Like (${badge(s.reply.statuslike)})`, description: 'Auto-react to statuses', id: `${ctx.prefix}setting toggle statuslike` },
            { header: '', title: `🧬 Auto-Bio Uptime (${badge(s.auto.autobio)})`, description: 'Live uptime in WA bio', id: `${ctx.prefix}setting toggle autobio` },
            { header: '', title: `🧠 Human AI Chat (${badge(humanChatOn)})`, description: 'Context-aware AI chat', id: `${ctx.prefix}setting toggle humanchat` },
            { header: '', title: `🗣️ Voice-Note AI (${badge(voiceAiOn)})`, description: 'Auto voice-note replies', id: `${ctx.prefix}setting toggle voiceai` },
          ],
        });
        sections.push({
          title: '👑 OWNER SYSTEM & PROTECTION',
          rows: [
            { header: '', title: `📵 Anti-Call (${anticallMode.toUpperCase()})`, description: 'Cycle OFF → REJECT → BLOCK', id: `${ctx.prefix}setting toggle anticall` },
            { header: '', title: `🚫 Anti-PM (${badge(s.anti.antipm)})`, description: 'Restrict stranger DMs', id: `${ctx.prefix}setting toggle antipm` },
            { header: '', title: `🛡️ Anti-Ban Paced (${badge(custom.antibanmode)})`, description: 'Reduce presence/react load', id: `${ctx.prefix}setting toggle antibanmode` },
            { header: '', title: `🛠️ Maintenance (${badge(maintOn)})`, description: 'Owner-only maintenance mode', id: `${ctx.prefix}setting toggle maint` },
            { header: '', title: `❓ Did-You-Mean (${badge(custom.didyoumean !== false)})`, description: 'Typo command suggestions', id: `${ctx.prefix}setting toggle didyoumean` },
            { header: '', title: `⚠️ Error Report (${badge(custom.errorreport)})`, description: 'Crash alerts to owner chat', id: `${ctx.prefix}setting toggle errorreport` },
            { header: '', title: `☁️ Cloud Session Backup (${badge(custom.sessionBackupCloud !== false)})`, description: 'Send daily backup to WA', id: `${ctx.prefix}setting toggle cloudbackup` },
            { header: '', title: `📁 Menu Style (${menuTree.getMenuStyle()})`, description: 'Switch tree ↔ classic box', id: `${ctx.prefix}setting toggle menustyle` },
          ],
        });
      }

      if (sections.length > 0) {
        try {
          await ctx.sock.sendButtons(
            ctx.from,
            {
              text: msg,
              footer: 'Abdul MD · Interactive Master Settings',
              buttons: [{ title: '⚡ Quick Toggle', sections, icon: 'NONE' }],
            },
            { quoted: ctx.msg || undefined }
          );
          return;
        } catch {}
      }
    }

    return ctx.reply(msg);
  },
};
