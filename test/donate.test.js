'use strict';

process.env.OWNER_NUMBER = process.env.OWNER_NUMBER || '923000000000';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const donate = require('../lib/donate');
const donatePlugin = require('../plugins/info/donate');
const donateAdminPlugin = require('../plugins/owner/donateadmin');

async function runTests() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'abdulmd-donate-'));
  const tmpDb = path.join(tmpDir, 'donate.json');

  const logged = [];
  const origLog = console.log;
  console.log = (...a) => logged.push(a.join(' '));

  const realDb = donate.DEFAULT_DB_PATH;
  const hadRealDb = fs.existsSync(realDb);
  const realBackup = hadRealDb ? fs.readFileSync(realDb, 'utf8') : null;
  if (hadRealDb) fs.unlinkSync(realDb);

  try {
    donate.resetCooldowns();
    let out = '';
    await donatePlugin.run({ sender: '923111111111@s.whatsapp.net', reply: (t) => { out = t; } });
    assert.strictEqual(out, 'Donation details are not set yet.');

    let nonAdminOut = '';
    await donateAdminPlugin.run({
      sender: '923222222222@s.whatsapp.net',
      isOwner: false,
      isSudo: false,
      text: 'jazzcash 03001234567 Test User',
      reply: (t) => { nonAdminOut = t; },
    });
    assert.strictEqual(nonAdminOut, 'Admins only.');

    const bad1 = donate.setJazzCash('12345', 'Test User', tmpDb);
    assert.strictEqual(bad1.ok, false);
    assert.ok(bad1.error.includes('03001234567'));

    const bad2 = donate.setEasypaisa('+447911123456', 'Test User', tmpDb);
    assert.strictEqual(bad2.ok, false);

    let adminOut = '';
    const adminCtx = (text) => ({ sender: '923000000000@s.whatsapp.net', isOwner: true, text, reply: (t) => { adminOut = t; } });
    await donateAdminPlugin.run(adminCtx('jazzcash 03001234567 Rehman Ali'));
    assert.ok(adminOut.includes('saved'));
    await donateAdminPlugin.run(adminCtx('easypaisa +923121234567 Rehman Ali'));
    assert.ok(adminOut.includes('saved'));
    await donateAdminPlugin.run(adminCtx('bank Meezan PK12MEZN0001234567890123 Rehman Ali'));
    assert.ok(adminOut.includes('saved'));
    await donateAdminPlugin.run(adminCtx('note JazakAllah for supporting Abdul MD!'));
    assert.ok(adminOut.includes('saved'));

    donate.resetCooldowns();
    let afterOut = '';
    await donatePlugin.run({ sender: '923333333333@s.whatsapp.net', reply: (t) => { afterOut = t; } });
    assert.ok(afterOut.includes('📁 *DONATE*'));
    assert.ok(afterOut.includes('├── JazzCash: 03001234567 (Rehman Ali)'));
    assert.ok(afterOut.includes('├── Easypaisa: +923121234567 (Rehman Ali)'));
    assert.ok(afterOut.includes('└── Bank: Meezan • PK12MEZN0001234567890123 • (Rehman Ali)'));
    assert.ok(afterOut.includes('JazakAllah for supporting Abdul MD!'));

    let cdOut = '';
    await donatePlugin.run({ sender: '923333333333@s.whatsapp.net', reply: (t) => { cdOut = t; } });
    assert.ok(/wait \d+s/i.test(cdOut));

    await donateAdminPlugin.run(adminCtx('clear'));
    assert.ok(adminOut.includes('clear confirm'));
    assert.strictEqual(donate.hasAnyDetails(donate.loadDonate()), true);

    await donateAdminPlugin.run(adminCtx('clear confirm'));
    assert.strictEqual(donate.hasAnyDetails(donate.loadDonate()), false);

    const allLogs = logged.join('\n');
    assert.strictEqual(allLogs.includes('03001234567'), false);
    assert.strictEqual(allLogs.includes('+923121234567'), false);

    console.log = origLog;
    console.log('[PASS] test/donate.test.js — all 8 assertions passed.');
  } finally {
    console.log = origLog;
    if (hadRealDb) fs.writeFileSync(realDb, realBackup, 'utf8');
    else if (fs.existsSync(realDb)) fs.unlinkSync(realDb);
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

runTests().catch((err) => { console.error('[FAIL] test/donate.test.js:', err); process.exit(1); });
