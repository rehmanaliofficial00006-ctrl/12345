'use strict';

process.env.OWNER_NUMBER = process.env.OWNER_NUMBER || '923000000000';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const PLUGINS_DIR = path.join(ROOT, 'plugins');
const SKIP_DIRS = new Set(['node_modules', '.git', '_removed', '_merged', '_phase_backups', '.tmp-webadmin-test']);

const PART5_REMOVED = [
  'loli', 'imageloli', 'shota',
  'jokowi-ai', 'prabowo-ai', 'ttsprabowo', 'jokowi', 'pakjokowi', 'prabowoi',
  'test', 'testall', 'testplugin', 'teswelcome', 'tesgoodbye',
  'listdemo', 'a2uidemo', 'dummytext', 'tesautopostch',
];

const PART7_RENAMES = [
  ['tambahhari', 'addhari'], ['hapusabsen', 'delabsen'], ['hapusdata', 'deldata'], ['hapussaluran', 'delsaluran'],
  ['carianime', 'findanime'], ['cariloker', 'findloker'], ['carimusik', 'findmusik'], ['carinamaplugin', 'findnamaplugin'],
  ['buatgrup', 'makegrup'], ['buathadiah', 'makehadiah'], ['buatquotes', 'makequotes'], ['buatsaluran', 'makesaluran'],
  ['berita', 'news'], ['kirimpesangc', 'sendpesangc'], ['jadikomik', 'tokomik'],
];

function walkJs(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(e.name)) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walkJs(full, out);
    else if (e.isFile() && e.name.endsWith('.js')) out.push(full);
  }
  return out;
}

function parseStrings(raw) {
  const out = [];
  const re = /['"`]([^'"`\r\n]+)['"`]/g;
  let m;
  while ((m = re.exec(raw)) !== null) {
    const v = m[1].trim().toLowerCase();
    if (v) out.push(v);
  }
  return out;
}

function scanPlugins() {
  const dispatch = require(path.join(ROOT, 'lib/merged-dispatch.js'));
  const plugins = [];
  for (const full of walkJs(PLUGINS_DIR)) {
    const rel = path.relative(ROOT, full).replace(/\\/g, '/');
    const folder = rel.split('/')[1] || 'root';
    const src = fs.readFileSync(full, 'utf8');
    if (/\bhook\s*:\s*true\b/.test(src) && !/"?command"?\s*:\s*\[/.test(src)) continue;
    const cmds = [];
    const seen = new Set();
    const add = (v) => { const c = String(v || '').trim().toLowerCase(); if (c && !seen.has(c)) { seen.add(c); cmds.push(c); } };

    const mc = src.match(/getAliases\(\s*['"`]([a-z0-9_-]+)['"`]/i);
    if (mc) {
      for (const t of dispatch.getAliases(mc[1], true)) add(t);
    } else {
      let metaSrc = src;
      if (src.includes('__meta')) {
        const mm = src.match(/const\s+__meta\s*=\s*\{[\s\S]*?\n\}/);
        if (mm) metaSrc = mm[0];
      }
      let m;
      const arrRe = /(?:"?(?:command|commands|cmd)"?\s*:\s*)\[([\s\S]*?)\]/g;
      while ((m = arrRe.exec(metaSrc)) !== null) for (const s of parseStrings(m[1])) add(s);
      const strRe = /(?:"?(?:command|cmd)"?\s*:\s*)['"`]([a-zA-Z0-9_-]{1,45})['"`]/g;
      while ((m = strRe.exec(metaSrc)) !== null) add(m[1]);
      const alRe = /(?:"?(?:alias|aliases)"?\s*:\s*)\[([\s\S]*?)\]/g;
      while ((m = alRe.exec(metaSrc)) !== null) for (const s of parseStrings(m[1])) add(s);
      if (!cmds.length) {
        const regRe = /\.command\s*=\s*\/\^?\(?([a-zA-Z0-9_| -]+)\)?\$?\/i?/g;
        while ((m = regRe.exec(src)) !== null) for (const p of m[1].split('|')) if (/^[a-z0-9_-]+$/.test(p.trim())) add(p.trim());
      }
      const bm = src.match(/bridge\(\s*require\(\s*['"`]([^'"`]+)['"`]\s*\)/);
      if (bm) {
        let tf = path.resolve(path.dirname(full), bm[1]);
        if (!tf.endsWith('.js') && fs.existsSync(tf + '.js')) tf += '.js';
        if (fs.existsSync(tf)) {
          const ts = fs.readFileSync(tf, 'utf8');
          const r2 = /(?:"?(?:command|commands|cmd|alias|aliases)"?\s*:\s*)\[([\s\S]*?)\]/g;
          while ((m = r2.exec(ts)) !== null) for (const s of parseStrings(m[1])) add(s);
          const r3 = /\.command\s*=\s*\[([\s\S]*?)\]/g;
          while ((m = r3.exec(ts)) !== null) for (const s of parseStrings(m[1])) add(s);
        }
      }
    }
    const catM = src.match(/"?category"?\s*:\s*['"`]([^'"`\r\n]+)['"`]/);
    const cat = (catM ? catM[1] : folder).toLowerCase();
    plugins.push({ rel, folder, commands: cmds, primary: cmds[0] || path.basename(rel, '.js').toLowerCase(), category: cat, isOwner: folder === 'owner' || /\b"?owner"?\s*:\s*true\b/.test(src) });
  }
  return plugins;
}

async function run() {
  const plugins = scanPlugins();
  const trigMap = new Map();
  for (const p of plugins) {
    for (const c of p.commands) {
      if (!trigMap.has(c)) trigMap.set(c, []);
      trigMap.get(c).push(p);
    }
  }

  // 1. node --check on changed/new core files
  for (const rel of ['bot.js', 'lib/fonts.js', 'lib/menugroups.js', 'lib/menutree.js', 'lib/haimiyamenu.js', 'lib/modernmenu.js', 'lib/ui.js', 'lib/merged-dispatch.js', 'lib/phase7kit.js', 'lib/donate.js', 'plugins/info/menu.js', 'plugins/info/donate.js', 'plugins/owner/donateadmin.js', 'plugins/info/fav.js', 'plugins/info/help.js', 'plugins/group/setting.js']) {
    const r = spawnSync(process.execPath, ['--check', path.join(ROOT, rel)], { encoding: 'utf8' });
    assert.strictEqual(r.status, 0, `Syntax error in ${rel}: ${r.stderr}`);
  }

  // 2. Every command in exactly 1 group
  const mg = require(path.join(ROOT, 'lib/menugroups.js'));
  const valid = new Set(mg.groupOrder);
  const counts = Object.fromEntries(mg.groupOrder.map((id) => [id, 0]));
  for (const p of plugins) {
    const g = mg.menuGroupOf(p.primary, p.category, { owner: p.isOwner }).group;
    assert.ok(valid.has(g), `Ungrouped command ${p.primary} -> ${g}`);
    counts[g]++;
  }
  console.log('Group counts:', counts);

  // 3. Owner & premium gates intact (including owner cmds in `set`)
  const cats = require(path.join(ROOT, 'lib/categories.js'));
  assert.strictEqual(cats.canon('owner'), 'owner');
  assert.strictEqual(cats.canon('premium'), 'premium');
  const da = require(path.join(ROOT, 'plugins/owner/donateadmin.js'));
  let denied = '';
  await da.run({ sender: '923999999999@s.whatsapp.net', isOwner: false, isSudo: false, text: 'list', reply: (t) => { denied = t; } });
  assert.strictEqual(denied, 'Admins only.');

  // 4. sendMainMenu buttons & Top 100 removed
  const mm = require(path.join(ROOT, 'lib/modernmenu.js'));
  const btns = mm.buildMainMenuButtons();
  const ids = btns.map((b) => JSON.parse(b.buttonParamsJson).id).filter(Boolean);
  assert.deepStrictEqual(ids, ['.menu list', '.htmlgames', '.dashboard', '.allmenu']);

  // 5. sendMenuList structure + legacy aliases
  assert.strictEqual(mg.getSelectSections().length, 4);
  assert.strictEqual(mg.resolveMenuGroup('game'), 'play');
  assert.strictEqual(mg.resolveMenuGroup('downloader'), 'dl');
  assert.strictEqual(mg.resolveMenuGroup('premium'), 'vip');

  // 6. Tree style & sectionClassic fallback
  const hm = require(path.join(ROOT, 'lib/haimiyamenu.js'));
  assert.strictEqual(typeof hm.sectionClassic, 'function');
  const aiTree = hm.section('ai', ['gpt', 'gemini'], '.', { all: true });
  assert.ok(aiTree.includes('📁 *🤖 AI* (2)') && aiTree.includes('├── `.gemini`') && aiTree.includes('└── `.gpt`'));

  // 7. PART 5 removed
  for (const t of PART5_REMOVED) assert.strictEqual(trigMap.has(t), false, `Removed trigger still active: ${t}`);

  // 8. PART 7 renames respond under both names
  for (const [oldN, newN] of PART7_RENAMES) {
    assert.ok(trigMap.has(newN), `Missing renamed primary: ${newN}`);
    assert.ok(trigMap.has(oldN), `Missing preserved alias: ${oldN}`);
    assert.strictEqual(trigMap.get(newN)[0].rel, trigMap.get(oldN)[0].rel);
    assert.strictEqual(trigMap.get(newN)[0].primary, newN);
  }

  // 9. Zero duplicate triggers
  const dups = [...trigMap.entries()].filter(([, list]) => list.length > 1);
  assert.strictEqual(dups.length, 0, `Duplicate triggers found: ${dups.slice(0, 10).map(([k]) => k).join(', ')}`);

  // 10. cleanup-report.md exists
  assert.ok(fs.existsSync(path.join(ROOT, 'cleanup-report.md')));

  console.log('[PASS] test/phase9-verify.test.js — ALL CHECKS PASSED.');
}

run().catch((e) => { console.error('[FAIL] phase9-verify:', e); process.exit(1); });
