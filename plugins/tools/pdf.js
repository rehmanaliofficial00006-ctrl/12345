'use strict';
const { parseCtx } = require('../../lib/phase7kit');
const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const queues = new Map();
module.exports = {
  name: 'pdf', command: ['pdf'], category: 'tools',
  desc: 'Convert images to PDF or merge queued images into one PDF',
  usage: '.pdf add (reply image) | .pdf build [filename] | .pdf clear',
  async run(...args) {
    const ctx = parseCtx(args);
    const uid = ctx.senderDigits || ctx.from;
    const sub = (ctx.args[0] || '').toLowerCase();
    if (sub === 'clear') { queues.delete(uid); return ctx.reply('Cleared your PDF image queue.'); }
    if (sub === 'add') {
      const qm = ctx.msg?.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      if (!qm) return ctx.reply('Reply to an image with `.pdf add`.');
      const buf = await downloadMediaMessage({ key: ctx.msg.key, message: qm }, 'buffer', {});
      const arr = queues.get(uid) || [];
      if (arr.length >= 20) return ctx.reply('Maximum 20 images per PDF. Run `.pdf build`.');
      arr.push(buf); queues.set(uid, arr);
      return ctx.reply(`Added page #${arr.length}. Reply to more images or run \`.pdf build [name]\`.`);
    }
    if (sub === 'build' || sub === 'done') {
      const arr = queues.get(uid) || [];
      if (!arr.length) return ctx.reply('Your PDF queue is empty. Reply to an image with `.pdf add` first.');
      const { PDFDocument } = require('pdf-lib');
      const doc = await PDFDocument.create();
      for (const buf of arr) {
        let img;
        try { img = await doc.embedJpg(buf); } catch { img = await doc.embedPng(buf); }
        const page = doc.addPage([img.width, img.height]);
        page.drawImage(img, { x: 0, y: 0, width: img.width, height: img.height });
      }
      const pdfBytes = Buffer.from(await doc.save());
      queues.delete(uid);
      const name = (ctx.args.slice(1).join('_').replace(/[^a-zA-Z0-9_-]/g, '') || 'abdulmd-doc') + '.pdf';
      return ctx.reply({ document: pdfBytes, fileName: name, mimetype: 'application/pdf' });
    }
    return ctx.reply('Usage: `.pdf add` (reply to image) | `.pdf build [name]` | `.pdf clear`');
  },
};
