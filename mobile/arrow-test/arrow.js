let arrowExtra=0, arrowSession=0, arrowPaid=0;
function offerArrow(st){
 const b=$('#extraArrow'), native=window.Capacitor?.Plugins?.RewardArrow;
 const token=arrowSession;
 b.style.display='none';
 if(!native || free || arrowExtra || st===3 || L().kind==='apple' || L().kind==='bounce') return;
 const text=english?'Watch a test ad for 1 extra arrow':'Test reklamı izle · 1 ek ok';
 b.textContent=text;
 b.style.display='block'; b.disabled=false;
 b.onclick=async()=>{
  if(b.disabled || arrowSession!==token || arrowExtra || state!=='end')return;
  b.disabled=true;
  b.textContent=english?'Loading…':'Yükleniyor…';
  const controls=[...$('#end').querySelectorAll('button')].filter(e=>e!==b&&!e.disabled);
  controls.forEach(e=>e.disabled=true);
  let earned=false;
  try { earned=(await native.play()).earned===true; }catch{}
  finally { controls.forEach(e=>e.disabled=false); }
  if(token!==arrowSession || arrowExtra || state!=='end')return;
  if(!earned){
   b.textContent=english?'No reward · Retry for 1 arrow':'Ödül alınmadı · 1 ok için tekrar dene';
   b.disabled=false;return;
  }
  arrowExtra=1;b.style.display='none';
  endTm.forEach(clearTimeout);endTm=[];endFin=null;
  show(null);state='back';resT=0;nock();hud();
 };
}
