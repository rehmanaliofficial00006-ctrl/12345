'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

// Isolate DATA_DIR so test never mutates real database files
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'abdulmd-sync-'));
process.env.DATA_DIR = tmpDir;
process.env.OWNER_NUMBER = '923001112223';

const config = require('../config.js');
const bc = require('../lib/botcustom.js');
const pv = require('../lib/pairverify.js');
const hm = require('../lib/haimiyamenu.js');
const p7 = require('../lib/phase7kit.js');

try {
  // Step 1: Change botname, ownername, ownernumber, botmusic BEFORE a user pairs
  bc.savePatch({
    botname: 'Rehman Pro MD',
    ownername: 'Rehman Ali',
    ownernumber: '03114257759',
    menuAudio: 'https://files.catbox.moe/sample1.mp3',
    menuWithAudio: true,
    footer: '© Rehman Pro MD',
  });

  const live1 = bc.getLive();
  assert.strictEqual(live1.botname, 'Rehman Pro MD');
  assert.strictEqual(live1.ownername, 'Rehman Ali');
  assert.strictEqual(live1.ownernumber, '923114257759');
  assert.strictEqual(live1.menuAudio, 'https://files.catbox.moe/sample1.mp3');
  assert.strictEqual(live1.menuWithAudio, true);

  // Verify config.js dynamic getters, pairverify, haimiyamenu, and phase7kit all reflect live values immediately
  assert.strictEqual(config.botName, 'Rehman Pro MD');
  assert.strictEqual(config.ownerName, 'Rehman Ali');
  assert.strictEqual(config.ownerNumber, '923114257759');
  assert.strictEqual(config.menuAudio, 'https://files.catbox.moe/sample1.mp3');
  assert.strictEqual(pv.getOwnerVerifyNumber(), '923114257759');
  assert.strictEqual(hm.footer(), '© Rehman Pro MD');
  assert.strictEqual(p7.getSettings().custom.ownernumber, '923114257759');

  // Step 2: Change them AGAIN later -> existing & future paired users see updated values immediately!
  bc.savePatch({
    botname: 'Abdul Ultra MD',
    ownername: 'Abdul Tech',
    ownernumber: '+923554604588',
    menuAudio: 'https://files.catbox.moe/sample2.mp3',
    menuWithAudio: false,
  });

  const live2 = bc.getLive();
  assert.strictEqual(live2.botname, 'Abdul Ultra MD');
  assert.strictEqual(live2.ownername, 'Abdul Tech');
  assert.strictEqual(live2.ownernumber, '923554604588');
  assert.strictEqual(live2.menuAudio, 'https://files.catbox.moe/sample2.mp3');
  assert.strictEqual(live2.menuWithAudio, false);
  assert.strictEqual(config.botName, 'Abdul Ultra MD');
  assert.strictEqual(config.ownerName, 'Abdul Tech');
  assert.strictEqual(config.ownerNumber, '923554604588');
  assert.strictEqual(pv.getOwnerVerifyNumber(), '923554604588');
  assert.strictEqual(config.links.wa, 'wa.me/923554604588');

  console.log('[PASS] test/botcustom-sync.test.js — all live 2-way sync assertions passed.');
} finally {
  try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
}
