// App Store Connect API yardımcısı (CI içinde çalışır).
// Kullanım: node asc.mjs check   -> Team ID'yi yazdırır, uygulama kaydını kontrol eder
// Ortam: ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_P8, BUNDLE_ID
import crypto from 'node:crypto';

const { ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_P8, BUNDLE_ID = 'com.canart.kirish' } = process.env;
if (!ASC_KEY_ID || !ASC_ISSUER_ID || !ASC_KEY_P8) {
  console.error('ASC_KEY_ID / ASC_ISSUER_ID / ASC_KEY_P8 eksik');
  process.exit(1);
}

const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
function token() {
  const now = Math.floor(Date.now() / 1000);
  const head = b64({ alg: 'ES256', kid: ASC_KEY_ID.trim(), typ: 'JWT' });
  const body = b64({ iss: ASC_ISSUER_ID.trim(), iat: now, exp: now + 1100, aud: 'appstoreconnect-v1' });
  const sig = crypto.sign('sha256', Buffer.from(head + '.' + body), {
    key: ASC_KEY_P8.trim(),
    dsaEncoding: 'ieee-p1363',
  });
  return head + '.' + body + '.' + sig.toString('base64url');
}

async function api(path) {
  const r = await fetch('https://api.appstoreconnect.apple.com' + path, {
    headers: { Authorization: 'Bearer ' + token() },
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    console.error('API hatası', r.status, JSON.stringify(j.errors || j).slice(0, 500));
    process.exit(1);
  }
  return j;
}

const bid = await api('/v1/bundleIds?filter[identifier]=' + encodeURIComponent(BUNDLE_ID));
const b = (bid.data || []).find((x) => x.attributes.identifier === BUNDLE_ID);
if (!b) {
  console.error('Bundle ID bulunamadı: ' + BUNDLE_ID + ' (Apple Developer > Identifiers)');
  process.exit(1);
}
const team = b.attributes.seedId;
console.error('Bundle ID bulundu, Team ID: ' + team);

const apps = await api('/v1/apps?filter[bundleId]=' + encodeURIComponent(BUNDLE_ID));
if (!(apps.data || []).length) {
  console.error('UYARI: App Store Connect’te bu Bundle ID ile uygulama kaydı yok; yükleme başarısız olabilir.');
} else {
  console.error('Uygulama kaydı: ' + apps.data[0].attributes.name);
}
console.log(team);
