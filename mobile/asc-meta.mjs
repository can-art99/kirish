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
  if (!r.ok) { console.log('HATA', method, path, r.status, JSON.stringify(j.errors || j).slice(0, 700)); throw Error('App Store Connect '+r.status); }
  return j;
}
const SITE = 'https://can-art99.github.io/kirish/';
const TEXT = {
  "tr": {
    "subtitle": "3D okçuluk ve serbest atış",
    "promotionalText": "Cam Ev’in son penceresini kırabilecek misin? 8 bölgede 32 bölümü keşfet ya da Serbest Mod’da 60 saniyede kendi rekorunu geç.",
    "description": "Vadide ilk hedefin sabit bir tahta. Birkaç bölüm sonra rüzgâr yön değiştiriyor, balonlar yükseliyor ve hedefler ağaçların ardında kayboluyor. Kirish’te her bölüm sana yeni bir atış fırsatı sunuyor.\n\n8 bölgede 96 yıldız  \nGündüzden geceye uzanan 32 bölümde bardak kulelerini devir, zıplayan topları havada yakala ve Cam Ev’in pencerelerini tek tek kır. Üç yıldızını tamamlamak için istediğin bölüme geri dön.\n\nSerbest Mod’da 60 saniye  \nSüre ilk atışınla başlar. Tahta, balonlar ve toplar farklı mesafelerde belirir. Vurduğun hedef yeni bir mesafede geri gelir. Yakındaki hedefle puanını artırabilir ya da daha değerli altın balonu bekleyebilirsin.\n\nKendi ekipmanını seç  \nKazandığın altınlarla yay, ok ve hedef görünümlerini aç. Satın aldığın geliştirmeleri dilediğin zaman kapatıp yeniden etkinleştir.\n\nTürkçe ve İngilizce arasında Ayarlar’dan geçiş yapabilirsin.",
    "keywords": "yay,ok,hedef,spor,balon,nişan,rüzgar,refleks,beceri,puan,top,rekor,vadi"
  },
  "en-US": {
    "subtitle": "3D archery against the clock",
    "promotionalText": "Can you break the last window in the Glass House? Explore 32 levels across 8 regions or beat your personal best in 60 seconds of Free Mode.",
    "description": "Your first target in the valley stands still. A few levels later, the wind shifts, balloons rise and targets disappear behind trees. Each level of Kirish gives you a new challenge.\n\n96 stars across 8 regions  \nPlay through 32 levels by day and by night. Topple stacks of cups, catch bouncing balls in midair and shatter the windows of the Glass House one by one. Replay a level to earn all three stars.\n\n60 seconds in Free Mode  \nYour first shot starts the clock. The board, balloons and balls each appear at their own distance. Every target you hit returns at a new distance. Go for the nearest one or wait for the golden balloon to score more points.\n\nChoose your gear  \nSpend coins you earn on new looks for your bow, arrows and target. Switch upgrades off and back on whenever you like without buying them again.\n\nChoose English or Turkish in Settings.",
    "keywords": "bow,arrow,target,sports,balloon,wind,skill,aim,score,casual,precision,reflex,arcade,valley"
  }
};
const COMMON = { supportUrl: SITE + 'support.html', marketingUrl: SITE };
const PRIVACY = SITE + 'privacy.html';
const SHOTDIR = { tr: 'tr', 'en-US': 'en' };

const app = (await api('GET', '/v1/apps?filter[bundleId]=' + BUNDLE_ID))?.data?.[0];
if (!app) { console.log('Uygulama bulunamadı: ' + BUNDLE_ID); process.exit(1); }
console.log('Uygulama:', app.attributes.name, '· ana dil:', app.attributes.primaryLocale, DRY ? '· DENEME (değişiklik yok)' : '');

// --- Sürüm (1.0) ve dilleri
const vers = await api('GET', `/v1/apps/${app.id}/appStoreVersions?filter[platform]=IOS&limit=5`);
const ver = (vers?.data || []).find((v) => ['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED'].includes(v.attributes.appStoreState));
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

// Keep the old images until their replacements are processed. No release or review actions.
const get=async path=>(await api('GET','/v1/'+path)).data;
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const dir=join(ROOT,'store');
const state=x=>x.attributes.assetDeliveryState?.state;
async function complete(id){
 for(let i=0;i<45;i++){
  const x=await get('appScreenshots/'+id);
  if(state(x)==='COMPLETE')return x;
  if(state(x)==='FAILED')throw Error('Apple rejected '+x.attributes.fileName+' '+JSON.stringify(x.attributes.assetDeliveryState.errors));
  await wait(3000);
 }
 throw Error('Processing timeout '+id)
}
for(const [loc,prefix] of Object.entries(SHOTDIR)){
 const l=vlocs.find(x=>x.attributes.locale===loc);
 const sets=await get('appStoreVersionLocalizations/'+l.id+'/appScreenshotSets');
 const set=sets.find(x=>x.attributes.screenshotDisplayType==='APP_IPHONE_67');
 if(!set)throw Error('Missing iPhone set '+loc);
 const list=()=>get('appScreenshotSets/'+set.id+'/appScreenshots');
 const files=Array.from({length:6},(_,i)=>'kirish-'+prefix+'-0'+(i+1)+'.jpg');
 const images=files.map(f=>readFileSync(join(dir,f)));
 const checksums=images.map(b=>crypto.createHash('md5').update(b).digest('hex'));
 let current=await list();
 if(!NOSHOTS&&!DRY){
  const old=current.filter(x=>!files.includes(x.attributes.fileName));
  if(old.some(x=>!/^appstore-iphone-\d+\.png$/.test(x.attributes.fileName)))throw Error('Unexpected existing screenshots '+old.map(x=>x.attributes.fileName));
  for(const [i,f] of files.entries()){
   const buf=images[i],md5=checksums[i];
   let item=current.find(x=>x.attributes.fileName===f);
   if(item&&state(item)==='FAILED'){
    await api('DELETE','/v1/appScreenshots/'+item.id);item=null;
   }
   if(!item){
    const res=await api('POST','/v1/appScreenshots',{data:{type:'appScreenshots',attributes:{fileName:f,fileSize:buf.length},relationships:{appScreenshotSet:{data:{type:'appScreenshotSets',id:set.id}}}}});
    item=res.data;
    for(const op of item.attributes.uploadOperations){
     const headers=Object.fromEntries((op.requestHeaders||[]).map(h=>[h.name,h.value]));
     const put=await fetch(op.url,{method:op.method,headers,body:buf.subarray(op.offset,op.offset+op.length)});
     if(!put.ok)throw Error('Upload '+put.status);
    }
    await api('PATCH','/v1/appScreenshots/'+item.id,{data:{type:'appScreenshots',id:item.id,attributes:{uploaded:true,sourceFileChecksum:md5}}});
   }
   const x=await complete(item.id);
   if(x.attributes.sourceFileChecksum&&x.attributes.sourceFileChecksum!==md5)throw Error('Checksum mismatch '+f);
   console.log(f,'COMPLETE');
   const prev=old.find(x=>x.attributes.fileName==='appstore-iphone-'+(i+1)+'.png');
   if(prev)await api('DELETE','/v1/appScreenshots/'+prev.id);
  }
  current=await list();
 }
 const matches=current.length===6&&current.every((x,i)=>state(x)==='COMPLETE'&&x.attributes.fileName===files[i]&&(!x.attributes.sourceFileChecksum||x.attributes.sourceFileChecksum===checksums[i]));
 const v=await get('appStoreVersionLocalizations/'+l.id);
 const il=await get('appInfoLocalizations/'+ilocs.find(x=>x.attributes.locale===loc).id);
 const same=Object.entries(TEXT[loc]).every(([k,val])=>(k==='subtitle'?il:v).attributes[k]?.replaceAll('\r','')===val);
 console.log(loc,'metadata match',same,'6 screenshots match',matches,current.map(x=>x.attributes.fileName).join(','));
 if(!DRY&&(!same||(!NOSHOTS&&!matches)))process.exitCode=1;
}
const linked=await get('appStoreVersions/'+ver.id+'/build');
console.log('App',app.id,'build',linked?.attributes.version,linked?.attributes.processingState,'release',ver.attributes.releaseType,ver.attributes.appStoreState);
console.log('İncelemeye gönderilmedi.');

