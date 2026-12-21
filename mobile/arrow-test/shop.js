// Only included in the isolated Android test build.
const goldProducts=__PRODUCTS__;
let goldBusy=false,goldMessage='',goldPrices={},goldQueried=false;
const goldDay=()=>{const d=new Date();return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')};
function goldCount(){
 const a=PR.goldAds;
 return a?.day===goldDay() && Number.isInteger(a.n)?Math.max(0,a.n):0;
}
function goldRender(){
 const text=(tr,en)=>english?en:tr;
 const b=$('#goldWatch'),left=Math.max(0,5-goldCount());
 const plugin=window.Capacitor?.Plugins?.RewardArrow;
 b.disabled=goldBusy||!left||!plugin;
 b.textContent=goldBusy?text('Yükleniyor…','Loading…'):!left?text('Günlük sınır doldu','Daily limit reached'):text('▶  Test reklamı izle  +25 altın','▶  Watch test ad  +25 gold');
 $('#goldLeft').textContent=text('Bugün kalan ','Left today ')+left+'/5';
 $('#goldNotice').textContent=goldMessage;
 $('#goldTitle').textContent=text('Altın paketleri','Gold packs');
 $('#goldInfo').textContent=Object.keys(goldPrices).length?text('Gerçek parayla tek seferlik satın alma','One-time purchase with real money'):text('Paketler şu anda satışa kapalı','Packs currently unavailable');
 $('#goldCards').replaceChildren(...goldProducts.map(p=>{
  const card=document.createElement('button'),value=document.createElement('strong'),price=document.createElement('span');
  value.className='coins';value.textContent=p.amount.toLocaleString(english?'en-US':'tr-TR');
  card.type='button';
  card.disabled=goldBusy||!goldPrices[p.id]||!plugin?.goldOrder;
  price.textContent=goldPrices[p.id]||'—';
  card.onclick=()=>goldOrder(p);
  card.append(value,price);return card;
 }));
 b.onclick=goldWatch;
 if(!goldQueried&&plugin?.catalog){
  goldQueried=true;
  plugin.catalog({ids:goldProducts.map(p=>p.id)}).then(data=>{
    if(data?.prices){goldPrices=data.prices;goldRender();}
  }).catch(()=>{});
 }
}
async function goldWatch(){
 if(goldBusy||goldCount()>=5||$('#shop').classList.contains('hide'))return;
 goldBusy=true;goldMessage='';goldRender();
 const back=$('#shop .back');back.disabled=true;
 let earned=false;
 try{earned=(await window.Capacitor.Plugins.RewardArrow.play({placement:'gold'})).earned===true;}catch{}
 let credited=false;
 if(earned&&goldCount()<5){
   const update={...PR,coins:PR.coins+25,goldAds:{day:goldDay(),n:goldCount()+1}};
   try{
    localStorage.setItem('kiris-prog',JSON.stringify(update));
    Object.assign(PR,update);credited=true;
   }catch{}
 }
 goldBusy=false;back.disabled=false;
 goldMessage=credited?(english?'+25 gold added!':'+25 altın eklendi!'):earned?(english?'Unable to save reward':'Ödül kaydedilemedi'):(english?'Ad unavailable or skipped. No gold added.':'Reklam açılmadı veya tamamlanmadı. Altın eklenmedi.');
 if(credited){
   for(const id of ['#coins0','#coins1','#coins2'])$(id).textContent=PR.coins;
   renderShop();coinBump();buySfx();
 }else goldRender();
}

// Keep receipt and balance in one write. Never consume before durable delivery.
function applyGold(item){
 const product=goldProducts.find(p=>p.id===item.id);
 if(!product||!Number.isSafeInteger(item.quantity)||item.quantity<1||
    !/^[a-zA-Z0-9+/]{43}=$/.test(item.receipt))throw Error('invalid item');
 const history=PR.goldReceipts||[];
 if(history.includes(item.receipt))return 0;
 const delta=product.amount*item.quantity;
 if(!Number.isSafeInteger(PR.coins+delta))throw Error('invalid amount');
 const next={...PR,coins:PR.coins+delta,goldReceipts:[...history,item.receipt]};
 localStorage.setItem('kiris-prog',JSON.stringify(next));
 Object.assign(PR,next);
 return delta;
}
async function goldOrder(pack=null){
 const api=window.Capacitor?.Plugins?.RewardArrow;
 if(goldBusy||!api?.goldOrder)return;
 const text=(tr,en)=>english?en:tr;
 const price=pack&&goldPrices[pack.id];
 if(pack&&(!price||!window.confirm(text(
   pack.amount+' altın için '+price+' ödeyerek Google Play ile satın almak istiyor musun?',
   'Buy '+pack.amount+' gold for '+price+' through Google Play?'))))return;
 goldBusy=true;
 const back=$('#shop .back');
 if(pack){back.disabled=true;goldMessage=text('Google Play açılıyor…','Opening Google Play…');goldRender();}
 let added=0,warning='';
 try{
  const result=await api.goldOrder(pack?{action:'buy',id:pack.id,price}:{action:'restore'});
  if(result.status==='cancel')warning=text('İşlem iptal edildi.','Purchase cancelled.');
  else if(result.status==='pending')warning=text('Ödeme bekleniyor.','Payment pending.');
  else if(result.status==='invalid')warning=text('Makbuz doğrulanamadı.','Receipt verification failed.');
  else if(pack&&result.status!=='paid'){
   warning=text('Satın alma tamamlanmadı. Marketi tekrar aç.','Purchase incomplete. Reopen the shop.');
   goldPrices={};
  }
  if(['paid','pending','invalid'].includes(result.status)){
   for(const item of result.items||[]){
    added+=applyGold(item);
    const ack=await api.goldOrder({action:'consume',receipt:item.receipt});
    if(ack.status!=='consumed')throw Error('retry');
   }
  }
 }catch{
  warning=text('İşlem tekrar kontrol edilecek.','Purchase will be checked again.');
 }finally{
  goldBusy=false;
  if(pack)back.disabled=false;
  if(added||pack||warning)goldMessage=(added?'+'+added+text(' altın eklendi. ',' gold added. '):'')+warning;
  if(added){
   for(const id of ['#coins0','#coins1','#coins2'])$(id).textContent=PR.coins;
   if(!$('#shop').classList.contains('hide')){renderShop();coinBump();buySfx();}
  }else if(!$('#shop').classList.contains('hide'))goldRender();
 }
}
if(window.addEventListener){
 window.addEventListener('load',()=>goldOrder());
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)goldOrder()});
}
