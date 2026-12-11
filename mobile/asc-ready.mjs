// Sürüm 1.0'a en yeni geçerli build'i bağlar ve inceleme iletişim bilgilerini doldurur.
// Telefon numarası iş akışı girdisinden (olay dosyasından) okunur, loglara yazılmaz.
// İncelemeye HİÇBİR ŞEY göndermez.
import crypto from 'node:crypto';
import { readFileSync } from 'node:fs';
const { ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_P8, BUNDLE_ID = 'com.canart.kirish', GITHUB_EVENT_PATH } = process.env;
const ev = GITHUB_EVENT_PATH ? JSON.parse(readFileSync(GITHUB_EVENT_PATH, 'utf8')) : {};
const IN = ev.inputs || {};
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
const token = () => { const n = Math.floor(Date.now() / 1000), h = b64({ alg: 'ES256', kid: ASC_KEY_ID.trim(), typ: 'JWT' }), b = b64({ iss: ASC_ISSUER_ID.trim(), iat: n, exp: n + 1100, aud: 'appstoreconnect-v1' });
  return h + '.' + b + '.' + crypto.sign('sha256', Buffer.from(h + '.' + b), { key: ASC_KEY_P8.trim(), dsaEncoding: 'ieee-p1363' }).toString('base64url'); };
async function api(method, path, body) {
  const r = await fetch('https://api.appstoreconnect.apple.com' + path, { method, headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  if (r.status === 204) return {};
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { console.log('HATA', method, path.replace(/\?.*/, ''), r.status, JSON.stringify(j.errors || j).slice(0, 600)); return null; }
  return j;
}
const app = (await api('GET', '/v1/apps?filter[bundleId]=' + BUNDLE_ID))?.data?.[0];
if (!app) { console.log('Uygulama yok'); process.exit(1); }
const vers = await api('GET', `/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=5`);
const ver = (vers?.data || []).find((v) => ['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED'].includes(v.attributes.appStoreState));
if (!ver) { console.log('Düzenlenebilir sürüm yok'); process.exit(1); }

// --- Build
const want = (IN.build || '').trim();
const builds = (await api('GET', `/v1/builds?filter[app]=${app.id}&filter[processingState]=VALID&sort=-uploadedDate&limit=10`))?.data || [];
const bd = want ? builds.find((b) => b.attributes.version === want) : builds[0];
if (!bd) console.log('✗ geçerli build bulunamadı', want || '');
else {
  const r = await api('PATCH', `/v1/appStoreVersions/${ver.id}/relationships/build`, { data: { type: 'builds', id: bd.id } });
  console.log(r ? `✓ sürüm ${ver.attributes.versionString} ← build ${bd.attributes.version}` : '✗ build bağlanamadı');
  const enc = bd.attributes.usesNonExemptEncryption;
  console.log('Şifreleme beyanı:', enc === false ? 'tamam (yok)' : enc === true ? 'VAR olarak işaretli' : 'cevaplanmamış');
}

// --- İnceleme bilgileri
const phone = (IN.phone || '').replace(/[^\d+]/g, '');
const attrs = {
  contactFirstName: 'Erol Can', contactLastName: 'Turşucu', contactEmail: 'tursucuerolcan2@gmail.com',
  demoAccountRequired: false,
  notes: 'Offline archery game. No login, no account, no ads, no data collection. Drag the bow down to draw, swipe sideways to aim, release to shoot. In levels with trees, swipe once while the arrow flies to curve it.',
};
if (phone) attrs.contactPhone = phone.startsWith('+') ? phone : '+90' + phone.replace(/^0/, '');
const cur = await api('GET', `/v1/appStoreVersions/${ver.id}/appStoreReviewDetail`);
const r = cur?.data
  ? await api('PATCH', `/v1/appStoreReviewDetails/${cur.data.id}`, { data: { type: 'appStoreReviewDetails', id: cur.data.id, attributes: attrs } })
  : await api('POST', '/v1/appStoreReviewDetails', { data: { type: 'appStoreReviewDetails', attributes: attrs, relationships: { appStoreVersion: { data: { type: 'appStoreVersions', id: ver.id } } } } });
console.log(r ? `✓ inceleme bilgileri (ad, e-posta, telefon:${phone ? 'girildi' : 'YOK'}, giriş gerekmez, not)` : '✗ inceleme bilgileri');
console.log('Bitti. İncelemeye hiçbir şey gönderilmedi.');
