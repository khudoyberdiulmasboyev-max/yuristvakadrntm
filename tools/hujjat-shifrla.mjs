// Hujjatni saytga joylash uchun shifrlash: node tools/hujjat-shifrla.mjs <fayl> <id>
// Natija: hujjat-fayl/<id>.enc. Faqat ochiq kalit kerak (hujjat-kalit.pub.pem) - maxfiy kalit Vercel'da.
import crypto from 'node:crypto';
import fs from 'node:fs';
const [, , src, id] = process.argv;
if (!src || !/^[a-z0-9-]+$/.test(id || '')) { console.error('node tools/hujjat-shifrla.mjs <fayl> <id>'); process.exit(1); }
const pub = crypto.createPublicKey(fs.readFileSync(new URL('../hujjat-kalit.pub.pem', import.meta.url)));
const key = crypto.randomBytes(32), iv = crypto.randomBytes(12);
const wrapped = crypto.publicEncrypt({ key: pub, padding: crypto.constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' }, key);
const c = crypto.createCipheriv('aes-256-gcm', key, iv);
const body = Buffer.concat([c.update(fs.readFileSync(src)), c.final()]);
const len = Buffer.alloc(2); len.writeUInt16BE(wrapped.length);
fs.writeFileSync(new URL(`../hujjat-fayl/${id}.enc`, import.meta.url), Buffer.concat([len, wrapped, iv, c.getAuthTag(), body]));
console.log('ok', id, body.length);
