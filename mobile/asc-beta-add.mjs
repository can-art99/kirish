// TestFlight dış test: "Kirish Test" grubunu (herkese açık bağlantılı) kurar, beta bilgilerini doldurur,
// build'i gruba ekler, "Neyi test etmeli" yazar ve BETA incelemesine gönderir. Mağaza incelemesine göndermez.
// Telefon iş akışı girdisinden okunur, loglara yazılmaz.
import crypto from 'node:crypto';
import { readFileSync } from 'node:fs';
const { ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_P8, BUNDLE_ID = 'com.canart.kirish', GITHUB_EVENT_PATH } = process.env;
const GROUP = 'Kirish Herkes';
const IN = (GITHUB_EVENT_PATH ? JSON.parse(readFileSync(GITHUB_EVENT_PATH, 'utf8')) : {}).inputs || {};
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
const token = () => { const n = Math.floor(Date.now() / 1000), h = b64({ alg: 'ES256', kid: ASC_KEY_ID.trim(), typ: 'JWT' }), b = b64({ iss: ASC_ISSUER_ID.trim(), iat: n, exp: n + 1100, aud: 'appstoreconnect-v1' });
  return h + '.' + b + '.' + crypto.sign('sha256', Buffer.from(h + '.' + b), { key: ASC_KEY_P8.trim(), dsaEncoding: 'ieee-p1363' }).toString('base64url'); };
async function api(method, p, body) {
  const r = await fetch('https://api.appstoreconnect.apple.com' + p, { method, headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  if (r.status === 204) return {};
  const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch (e) {}
  if (!r.ok) console.log('HATA', method, p.replace(/\?.*/, ''), r.status, JSON.stringify(j.errors || t).slice(0, 500));
  return r.ok ? j : null;
}
const app = (await api('GET', '/v1/apps?filter[bundleId]=' + BUNDLE_ID)).data[0];

const desc = { tr: 'Kirish, telefona özel 3D okçuluk oyunu. Yayı parmağınla çek, kaydırıp nişan al, bırak. 23 bölüm, 6 bölge.', 'en-US': 'Kirish is a 3D archery game made for your phone. Pull the bow, swipe to aim, release. 23 levels across 6 regions.' };
const bal = (await api('GET', `/v1/apps/${app.id}/betaAppLocalizations`))?.data || [];
for (const loc of Object.keys(desc)) {
  const attrs = { description: desc[loc], feedbackEmail: 'tursucuerolcan2@gmail.com', privacyPolicyUrl: 'https://can-art99.github.io/kirish/privacy.html' };
  const l = bal.find((x) => x.attributes.locale === loc);
  const r = l ? await api('PATCH', `/v1/betaAppLocalizations/${l.id}`, { data: { type: 'betaAppLocalizations', id: l.id, attributes: attrs } })
    : await api('POST', '/v1/betaAppLocalizations', { data: { type: 'betaAppLocalizations', attributes: { locale: loc, ...attrs }, relationships: { app: { data: { type: 'apps', id: app.id } } } } });
  console.log(r ? `✓ beta bilgisi [${loc}]` : `✗ beta bilgisi [${loc}]`);
}
const phone = (IN.phone || '').replace(/[^\d+]/g, '');
const rd = (await api('GET', `/v1/apps/${app.id}/betaAppReviewDetail`))?.data;
if (rd) {
  const a = { contactFirstName: 'Erol Can', contactLastName: 'Turşucu', contactEmail: 'tursucuerolcan2@gmail.com', demoAccountRequired: false,
    notes: 'Offline archery game. No login, no ads, no data collection. Drag the bow down to draw, swipe to aim, release to shoot.' };
  if (phone) a.contactPhone = phone.startsWith('+') ? phone : '+90' + phone.replace(/^0/, '');
  const r = await api('PATCH', `/v1/betaAppReviewDetails/${rd.id}`, { data: { type: 'betaAppReviewDetails', id: rd.id, attributes: a } });
  console.log(r ? `✓ beta inceleme iletişimi (telefon:${phone ? 'girildi' : 'YOK'})` : '✗ beta inceleme iletişimi');
}
let g = ((await api('GET', `/v1/apps/${app.id}/betaGroups`))?.data || []).find((x) => x.attributes.name === GROUP && !x.attributes.isInternalGroup);
if (!g) { g = (await api('POST', '/v1/betaGroups', { data: { type: 'betaGroups', attributes: { name: GROUP, publicLinkEnabled: true, publicLinkLimitEnabled: false, feedbackEnabled: true }, relationships: { app: { data: { type: 'apps', id: app.id } } } } }))?.data; console.log(g ? '✓ dış grup oluşturuldu: ' + GROUP : '✗ dış grup oluşturulamadı'); }
else if (!g.attributes.publicLinkEnabled) { await api('PATCH', `/v1/betaGroups/${g.id}`, { data: { type: 'betaGroups', id: g.id, attributes: { publicLinkEnabled: true, publicLinkLimitEnabled: false } } }); }
if (!g) process.exit(1);
const want = (IN.build || '').trim();
const builds = (await api('GET', `/v1/builds?filter[app]=${app.id}&sort=-uploadedDate&limit=10`)).data;
const bd = want ? builds.find((b) => b.attributes.version === want) : builds[0];
if (!bd) { console.log('✗ build bulunamadı'); process.exit(1); }
console.log('Build:', bd.attributes.version, bd.attributes.processingState);
if (bd.attributes.processingState !== 'VALID') { console.log('Build henüz işleniyor, sonra tekrar dene'); process.exit(0); }
console.log(await api('POST', `/v1/betaGroups/${g.id}/relationships/builds`, { data: [{ type: 'builds', id: bd.id }] }) !== null ? '✓ build gruba eklendi' : '✗ build gruba eklenemedi');
const txt = 'Yayı çek, nişan al, bırak. Bölümleri oyna; takıldığın, hata gördüğün ya da zor gelen yerleri ekran görüntüsüyle bildir. Yeni: bölüm sonu yıldız animasyonu ve titreşim.';
const locs = (await api('GET', `/v1/builds/${bd.id}/betaBuildLocalizations`))?.data || [];
const tr = locs.find((l) => l.attributes.locale === 'tr');
if (tr && tr.attributes.whatsNew) console.log('Build notu zaten var, korunuyor');
else if (tr) await api('PATCH', `/v1/betaBuildLocalizations/${tr.id}`, { data: { type: 'betaBuildLocalizations', id: tr.id, attributes: { whatsNew: txt } } });
else await api('POST', '/v1/betaBuildLocalizations', { data: { type: 'betaBuildLocalizations', attributes: { locale: 'tr', whatsNew: txt }, relationships: { build: { data: { type: 'builds', id: bd.id } } } } });
console.log('✓ "Neyi test etmeli" yazıldı');
const prevSub = (await api('GET', `/v1/builds/${bd.id}/betaAppReviewSubmission`))?.data;
const sub = prevSub ? { data: prevSub } : await api('POST', '/v1/betaAppReviewSubmissions', { data: { type: 'betaAppReviewSubmissions', relationships: { build: { data: { type: 'builds', id: bd.id } } } } });
console.log(sub ? '✓ BETA incelemesine gönderildi: ' + sub.data.attributes.betaReviewState : '✗ beta incelemesine gönderilemedi (yukarıdaki hataya bak)');
const gg = (await api('GET', `/v1/betaGroups/${g.id}`))?.data;
console.log('Herkese açık bağlantı:', gg?.attributes.publicLink || 'beta onayından sonra açılır');
console.log('Mağaza incelemesine hiçbir şey gönderilmedi.');
