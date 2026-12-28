// «Yurist va Kadr» - pullik hujjat namunalarini yuklab berish (Vercel funksiyasi).
// Hujjatlar repoda shifrlangan holda turadi: hujjat-fayl/<id>.enc (RSA-OAEP + AES-256-GCM).
// Vercel → Settings → Environment Variables:
//   HUJJAT_KALIT - shifrni ochuvchi maxfiy kalit (bir marta beriladi, hech kimga koʻrsatilmaydi)
//   HUJJAT_ADMIN - menejer admin sahifasiga kiradigan parol (oʻzingiz oʻylab topasiz)
//
// GET  /api/hujjat?kod=K           -> kod haqiqiymi, qaysi hujjatlar ochiq
// GET  /api/hujjat?kod=K&id=X      -> hujjatni yuklab berish
// POST /api/hujjat {amal:'kirish', parol}                -> parolni tekshirish
// POST /api/hujjat {amal:'kod', parol, ids, kun, ism}    -> mijoz uchun shaxsiy havola yaratish

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const SITE = 'https://www.yuristvakadr.uz';
const b64u = (b) => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s) => Buffer.from(String(s).replace(/-/g, '+').replace(/_/g, '/'), 'base64');
const clean = (v, max) => String(v ?? '').trim().replace(/[\x00-\x1F\x7F~|]/g, ' ').slice(0, max);

function secret() {
  const k = (process.env.HUJJAT_KALIT || '').trim();
  if (!k) return null;
  return { priv: k, mac: crypto.createHash('sha256').update('yk-kod:' + k).digest() };
}

function sign(payload, mac) { return b64u(crypto.createHmac('sha256', mac).update(payload).digest()).slice(0, 22); }

function safeEq(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

function tashkentToday() {
  const d = new Date(Date.now() + 5 * 3600 * 1000);
  return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
}
function addDays(n) {
  const d = new Date(Date.now() + 5 * 3600 * 1000 + n * 86400000);
  return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
}
const fmtDate = (n) => { const s = String(n); return `${s.slice(6, 8)}.${s.slice(4, 6)}.${s.slice(0, 4)}`; };

// kod = base64url("ids~tugash~ism") + "." + imzo
function readCode(kod, mac) {
  const [p, s] = String(kod || '').split('.');
  if (!p || !s) return { xato: 'Havola notoʻgʻri.' };
  let payload;
  try { payload = unb64u(p).toString('utf8'); } catch { return { xato: 'Havola notoʻgʻri.' }; }
  if (!safeEq(sign(payload, mac), s)) return { xato: 'Havola notoʻgʻri.' };
  const [ids, exp, ism] = payload.split('~');
  const tugash = +exp || 0;
  if (tugash && tashkentToday() > tugash) return { xato: 'Havolaning muddati tugagan.' };
  return { ok: true, ids: ids.split(',').filter(Boolean), tugash, ism: ism || '' };
}

async function catalog() {
  return JSON.parse(await fs.readFile(path.join(ROOT, 'hujjatlar.json'), 'utf8'));
}

function allowed(ids, h) { return ids.includes('*') || ids.includes(h.id) || ids.includes('y:' + h.yonalish); }

async function decrypt(id, privB64) {
  const buf = await fs.readFile(path.join(ROOT, 'hujjat-fayl', id + '.enc'));
  const kl = buf.readUInt16BE(0);
  const priv = crypto.createPrivateKey({ key: Buffer.from(privB64, 'base64'), format: 'der', type: 'pkcs8' });
  const key = crypto.privateDecrypt({ key: priv, padding: crypto.constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' }, buf.subarray(2, 2 + kl));
  const iv = buf.subarray(2 + kl, 14 + kl), tag = buf.subarray(14 + kl, 30 + kl);
  const d = crypto.createDecipheriv('aes-256-gcm', key, iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(buf.subarray(30 + kl)), d.final()]);
}

const MIME = { docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', doc: 'application/msword', pdf: 'application/pdf', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', zip: 'application/zip' };

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  const S = secret();
  if (!S) return res.status(503).json({ ok: false, xato: 'Yuklab olish hali sozlanmagan.' });

  if (req.method === 'POST') {
    let data = req.body;
    if (typeof data === 'string') { try { data = JSON.parse(data); } catch { data = null; } }
    if (!data || typeof data !== 'object') return res.status(400).json({ ok: false, xato: 'Notoʻgʻri soʻrov' });
    const ADMIN = (process.env.HUJJAT_ADMIN || '').trim();
    if (!ADMIN || !safeEq(String(data.parol || ''), ADMIN)) {
      await new Promise((r) => setTimeout(r, 800));
      return res.status(401).json({ ok: false, xato: ADMIN ? 'Parol notoʻgʻri' : 'HUJJAT_ADMIN sozlanmagan' });
    }
    if (data.amal === 'kirish') return res.json({ ok: true });
    if (data.amal !== 'kod') return res.status(400).json({ ok: false, xato: 'Notoʻgʻri amal' });
    const C = await catalog();
    const valid = new Set(['*', ...C.hujjatlar.map((h) => h.id), ...C.yonalishlar.map((y) => 'y:' + y.id)]);
    const ids = [...new Set((Array.isArray(data.ids) ? data.ids : []).map((x) => clean(x, 80)).filter((x) => valid.has(x)))];
    if (!ids.length) return res.status(400).json({ ok: false, xato: 'Hujjat tanlanmagan' });
    const kun = Math.max(0, Math.min(3650, parseInt(data.kun, 10) || 0));
    const tugash = kun ? addDays(kun) : 0;
    const payload = `${ids.join(',')}~${tugash}~${clean(data.ism, 60)}`;
    const kod = b64u(payload) + '.' + sign(payload, S.mac);
    return res.json({ ok: true, kod, havola: `${SITE}/hujjatlar.html?kod=${kod}`, tugash: tugash ? fmtDate(tugash) : '' });
  }

  if (req.method !== 'GET') return res.status(405).json({ ok: false, xato: 'Faqat GET/POST' });
  const r = readCode(req.query.kod, S.mac);
  if (!r.ok) return res.status(403).json({ ok: false, xato: r.xato });

  const id = clean(req.query.id, 80);
  if (!id) return res.json({ ok: true, ids: r.ids, ism: r.ism, tugash: r.tugash ? fmtDate(r.tugash) : '' });

  const C = await catalog();
  const h = C.hujjatlar.find((x) => x.id === id);
  if (!h || !/^[a-z0-9-]+$/.test(id)) return res.status(404).json({ ok: false, xato: 'Hujjat topilmadi' });
  if (!allowed(r.ids, h)) return res.status(403).json({ ok: false, xato: 'Bu hujjat sizga ochilmagan' });
  let file;
  try { file = await decrypt(id, S.priv); } catch (e) { return res.status(500).json({ ok: false, xato: 'Faylni ochib boʻlmadi' }); }
  const tur = (h.tur || 'docx').toLowerCase();
  const name = (h.fayl || h.nomi || id).replace(/[\\/:*?"<>|]/g, '').slice(0, 120) + '.' + tur;
  res.setHeader('Content-Type', MIME[tur] || 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename="${id}.${tur}"; filename*=UTF-8''${encodeURIComponent(name)}`);
  res.setHeader('Content-Length', file.length);
  return res.status(200).send(file);
}
