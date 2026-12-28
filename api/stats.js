// «Yurist va Kadr» - bosh sahifadagi raqamlarni avtomatik hisoblaydi (Vercel funksiyasi).
//   tinglovchi - 10 000 (asos) + «Guruhlar» sahifasidagi (guruhlar.json) tinglovchilar soni
//   hamkor     - 200 (asos) + hamkorlar.html ro'yxatiga keyin qo'shilgan tashkilotlar
//   ustoz      - 15 (asos) + bosh sahifaga keyin qo'shilgan ustozlar
//   obunachi   - @yuristkadr Telegram kanalining haqiqiy obunachilari soni
// Natija Vercel CDN'da 1 soat saqlanadi.
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const BASE = { tinglovchi: 10000, hamkor: 200, hamkorRoyxat: 102, ustoz: 15, ustozRoyxat: 12, obunachi: 56900 };
const CHANNEL = 'yuristkadr';

const read = (f) => fs.readFile(path.join(ROOT, f), 'utf8');

async function tinglovchi() {
  const j = JSON.parse(await read('guruhlar.json'));
  return BASE.tinglovchi + (j.guruhlar || []).reduce((s, g) => s + (g.tinglovchilar || []).length, 0);
}
async function hamkor() {
  const h = await read('hamkorlar.html');
  const m = h.match(/const P=\[(.*?)\]\],\s*CAT=/s);
  const n = m ? (m[1].match(/\["/g) || []).length : BASE.hamkorRoyxat;
  return BASE.hamkor + Math.max(0, n - BASE.hamkorRoyxat);
}
async function ustoz() {
  const h = await read('index.html');
  const n = (h.match(/<article class="teacher"/g) || []).length;
  return BASE.ustoz + Math.max(0, n - BASE.ustozRoyxat);
}
async function obunachi() {
  const num = (s) => parseInt(String(s).replace(/[^\d]/g, ''), 10) || 0;
  try {
    const r = await fetch('https://t.me/' + CHANNEL, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; YuristVaKadrBot/1.0)' }, signal: AbortSignal.timeout(6000) });
    const h = await r.text();
    const m = h.match(/tgme_page_extra">\s*([\d\s\u00a0,.]+)\s*(subscribers|подписчик|obunachi)/i);
    if (m && num(m[1]) > 1000) return num(m[1]);
  } catch (e) { /* zaxira */ }
  try {
    const r = await fetch('https://t.me/s/' + CHANNEL, { signal: AbortSignal.timeout(6000) });
    const h = await r.text();
    const m = h.match(/counter_value">([\d.,]+)([KM]?)<\/span>\s*<span class="counter_type">(subscribers|подписчик)/i);
    if (m) { const v = parseFloat(m[1].replace(',', '.')) * (m[2] === 'M' ? 1e6 : m[2] === 'K' ? 1e3 : 1); if (v > 1000) return Math.round(v); }
  } catch (e) { /* zaxira */ }
  return null;
}

export default async function handler(req, res) {
  const [t, h, u, o] = await Promise.allSettled([tinglovchi(), hamkor(), ustoz(), obunachi()]);
  const v = (x, d) => (x.status === 'fulfilled' && x.value ? x.value : d);
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  res.json({ tinglovchi: v(t, BASE.tinglovchi), hamkor: v(h, BASE.hamkor), ustoz: v(u, BASE.ustoz), obunachi: v(o, BASE.obunachi), vaqt: new Date().toISOString() });
}
