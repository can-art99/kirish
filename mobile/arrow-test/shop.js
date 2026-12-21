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
 $('#goldInfo').textContent=text('Önizleme · Satış henüz açık değil','Preview · Purchases unavailable');
 $('#goldCards').replaceChildren(...goldProducts.map(p=>{
  const card=document.createElement('div'),value=document.createElement('strong'),price=document.createElement('span');
  value.className='coins';value.textContent=p.amount.toLocaleString(english?'en-US':'tr-TR');
  price.textContent=goldPrices[p.id]||new Intl.NumberFormat(english?'en-US':'tr-TR',{style:'currency',currency:'TRY'}).format(p.tryKurus/100);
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
