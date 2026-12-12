// TestFlight "Neyi test etmeli" notunu bir build'e yazar. Build henüz işlenmediyse 30 dakikaya kadar bekler.
// Girdiler: BUILD ve NOTES ortam değişkenleri ya da iş akışı girdileri (build, notes).
import crypto from 'node:crypto';
import { readFileSync } from 'node:fs';
const { ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_P8, BUNDLE_ID = 'com.canart.kirish', GITHUB_EVENT_PATH } = process.env;
const IN = (GITHUB_EVENT_PATH ? JSON.parse(readFileSync(GITHUB_EVENT_PATH, 'utf8')) : {}).inputs || {};
const BUILD = (process.env.BUILD || IN.build || '').trim(), NOTES = (process.env.NOTES || IN.notes || '').trim();
if (!BUILD || !NOTES) { console.log('build ve not gerekli'); process.exit(1); }
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
const token = () => { const n = Math.floor(Date.now() / 1000), h = b64({ alg: 'ES256', kid: ASC_KEY_ID.trim(), typ: 'JWT' }), b = b64({ iss: ASC_ISSUER_ID.trim(), iat: n, exp: n + 1100, aud: 'appstoreconnect-v1' });
  return h + '.' + b + '.' + crypto.sign('sha256', Buffer.from(h + '.' + b), { key: ASC_KEY_P8.trim(), dsaEncoding: 'ieee-p1363' }).toString('base64url'); };
async function api(method, p, body) {
  const r = await fetch('https://api.appstoreconnect.apple.com' + p, { method, headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  if (r.status === 204) return {};
  const j = await r.json().catch(() => ({}));
  if (!r.ok) console.log('HATA', method, p.replace(/\?.*/, ''), r.status, JSON.stringify(j.errors || j).slice(0, 400));
  return r.ok ? j : null;
}
const app = (await api('GET', '/v1/apps?filter[bundleId]=' + BUNDLE_ID)).data[0];
let bd = null;
for (let i = 0; i < 60; i++) {
  bd = (await api('GET', `/v1/builds?filter[app]=${app.id}&filter[version]=${BUILD}&limit=1`))?.data?.[0];
  if (bd && bd.attributes.processingState !== 'PROCESSING') break;
  console.log(`build ${BUILD} ${bd ? 'işleniyor' : 'henüz görünmüyor'}, bekleniyor…`);
  await new Promise((r) => setTimeout(r, 30000));
}
if (!bd) { console.log('✗ build bulunamadı'); process.exit(1); }
const locs = (await api('GET', `/v1/builds/${bd.id}/betaBuildLocalizations`))?.data || [];
const tr = locs.find((l) => l.attributes.locale === 'tr');
const r = tr ? await api('PATCH', `/v1/betaBuildLocalizations/${tr.id}`, { data: { type: 'betaBuildLocalizations', id: tr.id, attributes: { whatsNew: NOTES } } })
  : await api('POST', '/v1/betaBuildLocalizations', { data: { type: 'betaBuildLocalizations', attributes: { locale: 'tr', whatsNew: NOTES }, relationships: { build: { data: { type: 'builds', id: bd.id } } } } });
console.log(r ? `✓ build ${BUILD} notu yazıldı` : `✗ build ${BUILD} notu yazılamadı`);
