// Hujjat sahifa-rasmlarini shifrlash: node tools/sahifa-shifrla.mjs <rasmlar_papkasi> <id>
// <papka>/1.webp, 2.webp ... -> hujjat-sahifa/<id>/1.enc ... (RSA-OAEP + AES-256-GCM, ochiq kalit bilan)
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
const [, , dir, id] = process.argv;
if (!dir || !/^[a-z0-9-]+$/.test(id || '')) { console.error('node tools/sahifa-shifrla.mjs <papka> <id>'); process.exit(1); }
const pub = crypto.createPublicKey(fs.readFileSync(new URL('../hujjat-kalit.pub.pem', import.meta.url)));
const out = new URL(`../hujjat-sahifa/${id}/`, import.meta.url);
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const files = fs.readdirSync(dir).filter((f) => /^\d+\.webp$/.test(f)).sort((a, b) => parseInt(a) - parseInt(b));
for (const f of files) {
  const key = crypto.randomBytes(32), iv = crypto.randomBytes(12);
  const wrapped = crypto.publicEncrypt({ key: pub, padding: crypto.constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' }, key);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const body = Buffer.concat([c.update(fs.readFileSync(path.join(dir, f))), c.final()]);
  const len = Buffer.alloc(2); len.writeUInt16BE(wrapped.length);
  fs.writeFileSync(new URL(parseInt(f) + '.enc', out), Buffer.concat([len, wrapped, iv, c.getAuthTag(), body]));
}
console.log(id, files.length);
