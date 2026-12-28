// Vercel Blob ulanishini aniqlash: eski usul (BLOB_READ_WRITE_TOKEN), yangi usul (OIDC + BLOB_STORE_ID)
// yoki ombor ulanayotganda boshqa prefiks tanlangan bo'lsa (masalan HUJJATLAR_READ_WRITE_TOKEN).
export function blobAuth() {
  const env = process.env;
  if (env.BLOB_READ_WRITE_TOKEN) return {};
  const tk = Object.keys(env).find((k) => /_READ_WRITE_TOKEN$/.test(k) && /^vercel_blob_rw_/.test(env[k] || ''));
  if (tk) return { token: env[tk] };
  if (env.BLOB_STORE_ID) return {};
  const sid = Object.keys(env).find((k) => /_STORE_ID$/.test(k) && /^store_/.test(env[k] || ''));
  if (sid) return { storeId: env[sid] };
  return null;
}
export function blobEnvNames() {
  return Object.keys(process.env).filter((k) => /BLOB|STORE_ID|READ_WRITE_TOKEN|OIDC/.test(k)).sort();
}
