// App Store Connect: Kirish mağaza sayfasını doldurur (Türkçe + İngilizce).
// Metinler, alt başlık, gizlilik adresi, kategori, telif satırı ve iPhone 6,9" ekran görüntüleri.
// İncelemeye HİÇBİR ŞEY göndermez. CI'da çalışır (ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_P8).
// Kullanım: node mobile/asc-meta.mjs [--dry] [--no-shots]
import crypto from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_P8, BUNDLE_ID = 'com.canart.kirish' } = process.env;
const DRY = process.argv.includes('--dry'), NOSHOTS = process.argv.includes('--no-shots');
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
function token() {
  const now = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: ASC_KEY_ID.trim(), typ: 'JWT' }), b = b64({ iss: ASC_ISSUER_ID.trim(), iat: now, exp: now + 1100, aud: 'appstoreconnect-v1' });
  return h + '.' + b + '.' + crypto.sign('sha256', Buffer.from(h + '.' + b), { key: ASC_KEY_P8.trim(), dsaEncoding: 'ieee-p1363' }).toString('base64url');
}
async function api(method, path, body) {
  const r = await fetch('https://api.appstoreconnect.apple.com' + path, { method, headers: { Authorization: 'Bearer ' + token(), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  if (r.status === 204) return {};
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { console.log('HATA', method, path, r.status, JSON.stringify(j.errors || j).slice(0, 700)); return null; }
  return j;
}
const SITE = 'https://can-art99.github.io/kirish/';
const TEXT = {
  tr: {
    subtitle: 'Kirişi ger, hedefi tuttur',
    promotionalText: 'Kirişi ger, rüzgârı oku, bırak! Bardak devir, balon patlat, seken topları havada vur.',
    keywords: 'okçuluk,ok,yay,hedef,nişan,atış,balon,bardak,falso,rüzgar,okçu,archery,bow,arrow,3d',
    description: `Kirish, telefonuna özel tasarlanmış sade ve keyifli bir 3D okçuluk oyunu.

Parmağınla yayı aşağı çek, yana kaydırıp nişan al ve bırak. Ne kadar iyi gerersen ok o kadar isabetli gider. Ağaçlı bölümlerde ok uçarken bir kez kaydır, falso ver ve engelin etrafından dolan.

• 23 bölüm, 6 bölge: Açıklık, Sık orman, Gece, Panayır, Ay ışığı, Seken toplar
• Hedef tahtası, bardak dizisi, balonlar, sallanan hedef, tek ok hakkıyla elma, bardak kulesi ve havada seken toplar
• Rüzgâr, hareketli hedefler ve uzun menziller
• Yıldız topla, altın kazan, ekipmanını geliştir
• Farklı yay, ok ve hedef görünümleri
• Gündüz ve gece sahneleri
• İnternetsiz oynanır, reklam yok, veri toplanmaz`,
  },
  'en-US': {
    subtitle: 'Draw, aim and hit the target',
    promotionalText: 'Draw the string, read the wind, let go! Topple cups, pop balloons and hit bouncing balls in mid-air.',
    keywords: 'archery,bow,arrow,target,aim,shoot,bullseye,balloon,cups,wind,curve,range,3d,shooting',
    description: `Kirish is a simple, relaxing 3D archery game made for your phone.

Pull the bow down with your finger, swipe sideways to aim and let go. The better you draw, the truer the arrow flies. In levels with trees, swipe once while the arrow is in the air to curve it around the obstacle.

• 23 levels across 6 regions: Clearing, Deep forest, Night, Fair, Moonlight, Bouncing balls
• Target boards, rows of cups, balloons, a swinging target, a one-arrow apple shot, cup towers and balls bouncing in mid-air
• Wind, moving targets and long range shots
• Collect stars, earn coins and upgrade your gear
• Different bows, arrows and target styles
• Day and night scenes
• Plays offline, no ads, no data collected`,
  },
};
const COMMON = { supportUrl: SITE + 'support.html', marketingUrl: SITE };
const PRIVACY = SITE + 'privacy.html';
const SHOTDIR = { tr: 'store/tr', 'en-US': 'store/en' };

const app = (await api('GET', '/v1/apps?filter[bundleId]=' + BUNDLE_ID))?.data?.[0];
if (!app) { console.log('Uygulama bulunamadı: ' + BUNDLE_ID); process.exit(1); }
console.log('Uygulama:', app.attributes.name, '· ana dil:', app.attributes.primaryLocale, DRY ? '· DENEME (değişiklik yok)' : '');

// --- Sürüm (1.0) ve dilleri
const vers = await api('GET', `/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=5`);
const ver = (vers?.data || []).find((v) => ['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED'].includes(v.attributes.appStoreState)) || vers?.data?.[0];
if (!ver) { console.log('Düzenlenebilir sürüm yok'); process.exit(1); }
console.log('Sürüm:', ver.attributes.versionString, ver.attributes.appStoreState);
let vlocs = (await api('GET', `/v1/appStoreVersions/${ver.id}/appStoreVersionLocalizations`)).data;
for (const loc of Object.keys(TEXT)) {
  const attrs = { description: TEXT[loc].description, keywords: TEXT[loc].keywords, promotionalText: TEXT[loc].promotionalText, ...COMMON };
  let l = vlocs.find((x) => x.attributes.locale === loc);
  if (DRY) {
    if (!l) { console.log(`[${loc}] dil YOK`); continue; }
    const x = l.attributes, sets = (await api('GET', `/v1/appStoreVersionLocalizations/${l.id}/appScreenshotSets?include=appScreenshots`))?.data || [];
    console.log(`[${loc}] açıklama:${(x.description || '').length} kr, anahtar:${x.keywords ? 'var' : 'YOK'}, tanıtım:${x.promotionalText ? 'var' : 'YOK'}, destek:${x.supportUrl ? 'var' : 'YOK'}, görseller: ${sets.map((t) => t.attributes.screenshotDisplayType + '=' + (t.relationships?.appScreenshots?.data?.length ?? '?')).join(', ') || 'YOK'}`);
    continue;
  }
  if (l) { const r = await api('PATCH', `/v1/appStoreVersionLocalizations/${l.id}`, { data: { type: 'appStoreVersionLocalizations', id: l.id, attributes: attrs } }); console.log(r ? `✓ [${loc}] açıklama, anahtar kelime, tanıtım metni, destek adresi` : `✗ [${loc}] sürüm metinleri`); }
  else { const r = await api('POST', '/v1/appStoreVersionLocalizations', { data: { type: 'appStoreVersionLocalizations', attributes: { locale: loc, ...attrs }, relationships: { appStoreVersion: { data: { type: 'appStoreVersions', id: ver.id } } } } }); console.log(r ? `✓ [${loc}] dil eklendi ve dolduruldu` : `✗ [${loc}] dil eklenemedi`); if (r) vlocs.push(r.data); }
}
if (!DRY) { const r = await api('PATCH', `/v1/appStoreVersions/${ver.id}`, { data: { type: 'appStoreVersions', id: ver.id, attributes: { copyright: '2026 Kirish' } } }); console.log(r ? '✓ telif: 2026 Kirish' : '✗ telif'); }

if (DRY) {
  const bd = await api('GET', `/v1/appStoreVersions/${ver.id}/build`);
  console.log('Sürüme bağlı build:', bd?.data ? bd.data.attributes.version : 'YOK', '· telif:', ver.attributes.copyright || 'YOK');
  const rev = await api('GET', `/v1/appStoreVersions/${ver.id}/appStoreReviewDetail`);
  const r = rev?.data?.attributes; console.log('İnceleme bilgisi:', r ? `${r.contactFirstName || '-'} ${r.contactLastName || '-'}, tel:${r.contactPhone ? 'var' : 'YOK'}, e-posta:${r.contactEmail ? 'var' : 'YOK'}, giriş gerekli:${r.demoAccountRequired}` : 'YOK');
  const pr = await api('GET', `/v1/apps/${app.id}/appPriceSchedule`); console.log('Fiyat planı:', pr?.data ? 'var' : 'YOK');
}
// --- Uygulama bilgisi: ad, alt başlık, gizlilik, kategori
const infos = await api('GET', `/v1/apps/${app.id}/appInfos`);
const info = (infos?.data || []).find((i) => !['READY_FOR_DISTRIBUTION', 'REPLACED_WITH_NEW_INFO'].includes(i.attributes.appStoreState || i.attributes.state)) || infos?.data?.[0];
const ilocs = (await api('GET', `/v1/appInfos/${info.id}/appInfoLocalizations`)).data;
for (const loc of Object.keys(TEXT)) {
  const attrs = { subtitle: TEXT[loc].subtitle, privacyPolicyUrl: PRIVACY };
  const l = ilocs.find((x) => x.attributes.locale === loc);
  if (DRY) { console.log(`[${loc}] ad:${l?.attributes.name || 'YOK'}, alt başlık:${l?.attributes.subtitle || 'YOK'}, gizlilik:${l?.attributes.privacyPolicyUrl ? 'var' : 'YOK'}`); continue; }
  if (l) { const r = await api('PATCH', `/v1/appInfoLocalizations/${l.id}`, { data: { type: 'appInfoLocalizations', id: l.id, attributes: attrs } }); console.log(r ? `✓ [${loc}] alt başlık ve gizlilik adresi` : `✗ [${loc}] alt başlık`); }
  else { const r = await api('POST', '/v1/appInfoLocalizations', { data: { type: 'appInfoLocalizations', attributes: { locale: loc, name: app.attributes.name, ...attrs }, relationships: { appInfo: { data: { type: 'appInfos', id: info.id } } } } }); console.log(r ? `✓ [${loc}] uygulama bilgisi eklendi` : `✗ [${loc}] uygulama bilgisi`); }
}
if (!DRY) { const r = await api('PATCH', `/v1/appInfos/${info.id}`, { data: { type: 'appInfos', id: info.id, relationships: {
  primaryCategory: { data: { type: 'appCategories', id: 'GAMES' } }, primarySubcategoryOne: { data: { type: 'appCategories', id: 'GAMES_SPORTS' } }, primarySubcategoryTwo: { data: { type: 'appCategories', id: 'GAMES_CASUAL' } } } } }); console.log(r ? '✓ kategori: Oyunlar › Spor, Sıradan' : '✗ kategori'); }

// --- Ekran görüntüleri (iPhone 6,9" = APP_IPHONE_67)
if (!NOSHOTS && !DRY) {
  vlocs = (await api('GET', `/v1/appStoreVersions/${ver.id}/appStoreVersionLocalizations`)).data;
  for (const loc of Object.keys(SHOTDIR)) {
    const l = vlocs.find((x) => x.attributes.locale === loc); if (!l) continue;
    const dir = join(ROOT, SHOTDIR[loc]);
    const files = readdirSync(dir).filter((f) => /^appstore-iphone-\d+\.png$/.test(f)).sort();
    const sets = (await api('GET', `/v1/appStoreVersionLocalizations/${l.id}/appScreenshotSets?include=appScreenshots`))?.data || [];
    let set = sets.find((s) => s.attributes.screenshotDisplayType === 'APP_IPHONE_67');
    if (set) { for (const s of set.relationships?.appScreenshots?.data || []) await api('DELETE', `/v1/appScreenshots/${s.id}`); }
    else { set = (await api('POST', '/v1/appScreenshotSets', { data: { type: 'appScreenshotSets', attributes: { screenshotDisplayType: 'APP_IPHONE_67' }, relationships: { appStoreVersionLocalization: { data: { type: 'appStoreVersionLocalizations', id: l.id } } } } }))?.data; }
    if (!set) { console.log(`✗ [${loc}] görsel seti oluşturulamadı`); continue; }
    let ok = 0;
    for (const f of files) {
      const buf = readFileSync(join(dir, f));
      const res = await api('POST', '/v1/appScreenshots', { data: { type: 'appScreenshots', attributes: { fileName: f, fileSize: buf.length }, relationships: { appScreenshotSet: { data: { type: 'appScreenshotSets', id: set.id } } } } });
      if (!res) continue;
      for (const op of res.data.attributes.uploadOperations) {
        const headers = Object.fromEntries((op.requestHeaders || []).map((h) => [h.name, h.value]));
        const put = await fetch(op.url, { method: op.method, headers, body: buf.subarray(op.offset, op.offset + op.length) });
        if (!put.ok) console.log('yükleme hatası', f, put.status);
      }
      const md5 = crypto.createHash('md5').update(buf).digest('hex');
      const done = await api('PATCH', `/v1/appScreenshots/${res.data.id}`, { data: { type: 'appScreenshots', id: res.data.id, attributes: { uploaded: true, sourceFileChecksum: md5 } } });
      if (done) ok++;
    }
    console.log(`✓ [${loc}] ${ok}/${files.length} ekran görüntüsü yüklendi`);
  }
}
console.log('Bitti. İncelemeye hiçbir şey gönderilmedi.');
