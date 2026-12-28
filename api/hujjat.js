// «Yurist va Kadr» - pullik hujjat namunalarini yuklab berish (Vercel funksiyasi).
// Hujjatlar repoda shifrlangan holda turadi: hujjat-fayl/<id>.enc (RSA-OAEP + AES-256-GCM).
// Har bir mijozga bitta parol beriladi. Parol birinchi kirilgan IP manzilga bogʻlanadi
// va boshqa IP'dan ishlamaydi (admin sahifada IP'ni tozalash mumkin).
//
// Vercel → Settings → Environment Variables:
//   HUJJAT_KALIT - shifrni ochuvchi maxfiy kalit
//   HUJJAT_ADMIN - menejer admin sahifasiga kiradigan parol
// Vercel → Storage → Blob (Private) - parollar roʻyxati saqlanadi (BLOB_READ_WRITE_TOKEN avtomatik).
//
// POST {amal:'kirish', parol}                                  -> mijoz kirishi, sessiya tokeni
// GET  /api/hujjat?t=TOKEN                                     -> sessiya holati
// GET  /api/hujjat?t=TOKEN&id=X                                -> hujjatni yuklab berish
// POST {amal:'admin', parol}                                   -> admin parolini tekshirish
// POST {amal:'yangi', admin, ism, ids, kun}                    -> mijozga yangi parol
// POST {amal:'royxat', admin}                                  -> berilgan parollar
// POST {amal:'ip', admin, h} | {amal:'uzaytir', admin, h, kun} | {amal:'ochir', admin, h}

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { put, get } from '@vercel/blob';
import { blobAuth, blobEnvNames } from './_blob.js';

const ROOT = process.cwd();
const STORE = 'hujjat-parol/index.json';
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const SESSION_H = 12;
const b64u = (b) => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = (s) => Buffer.from(String(s).replace(/-/g, '+').replace(/_/g, '/'), 'base64');
const clean = (v, max) => String(v ?? '').trim().replace(/[\x00-\x1F\x7F~|]/g, ' ').slice(0, max);
const normPw = (p) => String(p || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function secret() {
  const k = (process.env.HUJJAT_KALIT || '').trim();
  return k ? { priv: k, mac: crypto.createHash('sha256').update('yk-kod:' + k).digest() } : null;
}
const hmac = (mac, s) => b64u(crypto.createHmac('sha256', mac).update(s).digest());
const pwHash = (mac, pw) => hmac(mac, 'pw:' + normPw(pw)).slice(0, 24);
function safeEq(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}
function clientIp(req) {
  const h = req.headers || {};
  return String(h['x-real-ip'] || String(h['x-forwarded-for'] || '').split(',')[0] || '').trim() || 'nomaʼlum';
}
const now = () => Date.now();
const fmt = (ms) => { if (!ms) return ''; const d = new Date(ms + 5 * 3600e3); const p = (n) => String(n).padStart(2, '0'); return `${p(d.getUTCDate())}.${p(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}`; };
const fmtT = (ms) => { if (!ms) return ''; const d = new Date(ms + 5 * 3600e3); const p = (n) => String(n).padStart(2, '0'); return `${fmt(ms)} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`; };
function newPassword() {
  const b = crypto.randomBytes(8);
  const s = [...b].map((x) => ABC[x % ABC.length]).join('');
  return s.slice(0, 4) + '-' + s.slice(4);
}

// --- Parollar ombori (Vercel Blob, private) ---
async function readStore() {
  const r = await get(STORE, { access: 'private', useCache: false, ...blobAuth() }).catch((e) => {
    if (/not.?found|404/i.test(String(e && (e.message || e.name)))) return null;
    throw e;
  });
  if (!r) return { parollar: {} };
  return JSON.parse(await new Response(r.stream).text());
}
async function writeStore(db) {
  await put(STORE, JSON.stringify(db), { access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json', cacheControlMaxAge: 0, ...blobAuth() });
}

// --- Sessiya tokeni: h~ip~tugash + imzo ---
function makeToken(mac, h, ip, exp) { const p = `${h}~${ip}~${exp}`; return b64u(p) + '.' + hmac(mac, 'tk:' + p).slice(0, 22); }
function readToken(mac, t) {
  const [p, s] = String(t || '').split('.');
  if (!p || !s) return null;
  const payload = unb64u(p).toString('utf8');
  if (!safeEq(hmac(mac, 'tk:' + payload).slice(0, 22), s)) return null;
  const [h, ip, exp] = payload.split('~');
  return { h, ip, exp: +exp };
}

async function catalog() { return JSON.parse(await fs.readFile(path.join(ROOT, 'hujjatlar.json'), 'utf8')); }
const allowed = (ids, h) => ids.includes('*') || ids.includes(h.id) || ids.includes('y:' + h.yonalish);

async function decrypt(id, privB64) {
  const buf = await fs.readFile(path.join(ROOT, 'hujjat-fayl', id + '.enc'));
  const kl = buf.readUInt16BE(0);
  const priv = crypto.createPrivateKey({ key: Buffer.from(privB64, 'base64'), format: 'der', type: 'pkcs8' });
  const key = crypto.privateDecrypt({ key: priv, padding: crypto.constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' }, buf.subarray(2, 2 + kl));
  const d = crypto.createDecipheriv('aes-256-gcm', key, buf.subarray(2 + kl, 14 + kl));
  d.setAuthTag(buf.subarray(14 + kl, 30 + kl));
  return Buffer.concat([d.update(buf.subarray(30 + kl)), d.final()]);
}
const MIME = { docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', doc: 'application/msword', pdf: 'application/pdf', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', zip: 'application/zip' };

// Sessiyani tekshirish: imzo, muddat, IP va parol hali amalda ekanini
async function session(S, req, t) {
  const tk = readToken(S.mac, t);
  if (!tk) return { xato: 'Qaytadan kiring.', kod: 401 };
  if (now() > tk.exp) return { xato: 'Sessiya tugadi, parolni qayta kiriting.', kod: 401 };
  if (tk.ip !== clientIp(req)) return { xato: 'IP manzilingiz oʻzgardi. Parolni qayta kiriting.', kod: 401 };
  const db = await readStore();
  const r = db.parollar[tk.h];
  if (!r) return { xato: 'Parol bekor qilingan. Menejerga murojaat qiling.', kod: 403 };
  if (r.tugash && now() > r.tugash) return { xato: 'Parol muddati tugagan. Uzaytirish uchun menejerga yozing.', kod: 403 };
  if (r.ip && r.ip !== tk.ip) return { xato: 'Bu parol boshqa IP manzilga bogʻlangan.', kod: 403 };
  return { r, h: tk.h, db };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  const S = secret();
  if (!S) return res.status(503).json({ ok: false, xato: 'Yuklab olish hali sozlanmagan.' });
  if (!blobAuth()) { console.error('hujjat: Blob topilmadi, env:', blobEnvNames().join(',')); return res.status(503).json({ ok: false, xato: 'Parollar ombori (Vercel Blob) ulanmagan.', env: blobEnvNames() }); }

  try {
    if (req.method === 'GET') {
      const s = await session(S, req, req.query.t);
      if (s.xato) return res.status(s.kod).json({ ok: false, xato: s.xato });
      const id = clean(req.query.id, 80);
      if (!id) return res.json({ ok: true, ids: s.r.ids, ism: s.r.ism, tugash: fmt(s.r.tugash) });
      const C = await catalog();
      const h = C.hujjatlar.find((x) => x.id === id);
      if (!h || !/^[a-z0-9-]+$/.test(id)) return res.status(404).json({ ok: false, xato: 'Hujjat topilmadi' });
      if (!allowed(s.r.ids, h)) return res.status(403).json({ ok: false, xato: 'Bu hujjat sizga ochilmagan' });
      const file = await decrypt(id, S.priv);
      s.r.yuklashlar = (s.r.yuklashlar || 0) + 1; s.r.oxirgi = now();
      await writeStore(s.db).catch(() => {});
      const tur = (h.tur || 'docx').toLowerCase();
      const name = (h.fayl || h.nomi || id).replace(/[\\/:*?"<>|]/g, '').slice(0, 120) + '.' + tur;
      res.setHeader('Content-Type', MIME[tur] || 'application/octet-stream');
      res.setHeader('Content-Disposition', `attachment; filename="${id}.${tur}"; filename*=UTF-8''${encodeURIComponent(name)}`);
      res.setHeader('Content-Length', file.length);
      return res.status(200).send(file);
    }
    if (req.method !== 'POST') return res.status(405).json({ ok: false, xato: 'Faqat GET/POST' });

    let data = req.body;
    if (typeof data === 'string') { try { data = JSON.parse(data); } catch { data = null; } }
    if (!data || typeof data !== 'object') return res.status(400).json({ ok: false, xato: 'Notoʻgʻri soʻrov' });

    // --- Mijoz kirishi ---
    if (data.amal === 'kirish') {
      const pw = normPw(data.parol);
      if (pw.length < 8) { await wait(600); return res.status(401).json({ ok: false, xato: 'Parol notoʻgʻri.' }); }
      const h = pwHash(S.mac, pw), ip = clientIp(req);
      const db = await readStore();
      const r = db.parollar[h];
      if (!r) { await wait(800); return res.status(401).json({ ok: false, xato: 'Parol notoʻgʻri.' }); }
      if (r.tugash && now() > r.tugash) return res.status(403).json({ ok: false, xato: 'Parol muddati tugagan. Uzaytirish uchun menejerga yozing.' });
      if (r.ip && r.ip !== ip) {
        r.rad = (r.rad || 0) + 1; r.radIp = ip; r.radVaqt = now();
        await writeStore(db).catch(() => {});
        return res.status(403).json({ ok: false, xato: 'Bu parol boshqa IP manzildan faollashtirilgan. Internetingiz oʻzgargan boʻlsa, menejerga yozing - qayta ochib beradi.' });
      }
      if (!r.vada && data.vada !== true) return res.status(400).json({ ok: false, xato: 'Kirish uchun «Vaʼda beraman» belgisini qoʻying.' });
      if (!r.vada) r.vada = now();
      if (!r.ip) { r.ip = ip; r.faol = now(); }
      r.kirish = now();
      await writeStore(db);
      const exp = Math.min(r.tugash || Infinity, now() + SESSION_H * 3600e3);
      return res.json({ ok: true, t: makeToken(S.mac, h, ip, exp), ids: r.ids, ism: r.ism, tugash: fmt(r.tugash) });
    }

    // --- Admin amallari ---
    const ADMIN = (process.env.HUJJAT_ADMIN || '').trim();
    if (!ADMIN || !safeEq(String(data.admin ?? data.parol ?? '').trim(), ADMIN)) {
      await wait(800);
      return res.status(401).json({ ok: false, xato: ADMIN ? 'Parol notoʻgʻri' : 'HUJJAT_ADMIN sozlanmagan' });
    }
    if (data.amal === 'admin') return res.json({ ok: true });

    const db = await readStore();
    const H = clean(data.h, 40);
    if (data.amal === 'royxat') {
      const list = Object.entries(db.parollar).map(([h, r]) => ({
        h, ism: r.ism, oxiri: r.oxiri, ids: r.ids, yaratildi: fmtT(r.yaratildi), tugash: fmt(r.tugash), muddati_otgan: !!(r.tugash && now() > r.tugash),
        ip: r.ip || '', faol: fmtT(r.faol), vada: fmtT(r.vada), kirish: fmtT(r.kirish), yuklashlar: r.yuklashlar || 0, rad: r.rad || 0, radIp: r.radIp || '', radVaqt: fmtT(r.radVaqt),
      })).sort((a, b) => (db.parollar[b.h].yaratildi || 0) - (db.parollar[a.h].yaratildi || 0));
      return res.json({ ok: true, list });
    }
    if (data.amal === 'yangi') {
      const C = await catalog();
      const valid = new Set(['*', ...C.hujjatlar.map((h) => h.id), ...C.yonalishlar.map((y) => 'y:' + y.id)]);
      const ids = [...new Set((Array.isArray(data.ids) ? data.ids : []).map((x) => clean(x, 80)).filter((x) => valid.has(x)))];
      if (!ids.length) return res.status(400).json({ ok: false, xato: 'Hujjat tanlanmagan' });
      const kun = Math.max(0, Math.min(3650, parseInt(data.kun, 10) || 0));
      let pw, h;
      do { pw = newPassword(); h = pwHash(S.mac, pw); } while (db.parollar[h]);
      db.parollar[h] = { ism: clean(data.ism, 60), ids, oxiri: pw.slice(-4), yaratildi: now(), tugash: kun ? now() + kun * 86400e3 : 0, ip: '' };
      await writeStore(db);
      return res.json({ ok: true, parol: pw, tugash: fmt(db.parollar[h].tugash) });
    }
    const r = db.parollar[H];
    if (!r) return res.status(404).json({ ok: false, xato: 'Parol topilmadi' });
    if (data.amal === 'ip') { r.ip = ''; r.rad = 0; r.radIp = ''; }
    else if (data.amal === 'uzaytir') {
      const kun = Math.max(1, Math.min(3650, parseInt(data.kun, 10) || 30));
      r.tugash = Math.max(now(), r.tugash || now()) + kun * 86400e3;
    } else if (data.amal === 'ochir') delete db.parollar[H];
    else return res.status(400).json({ ok: false, xato: 'Notoʻgʻri amal' });
    await writeStore(db);
    return res.json({ ok: true });
  } catch (e) {
    console.error('hujjat', e);
    const m = String(e && e.message || e);
    if (/private/i.test(m) && /public/i.test(m)) return res.status(500).json({ ok: false, xato: 'Blob ombori «Private» boʻlishi kerak.' });
    if (/credentials|token/i.test(m)) return res.status(503).json({ ok: false, xato: 'Parollar ombori (Vercel Blob) ulanmagan.', env: blobEnvNames() });
    return res.status(500).json({ ok: false, xato: 'Server xatosi. Birozdan soʻng urinib koʻring.' });
  }
}
