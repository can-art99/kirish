/* SVG feedback for an arcade game. Coordinates are in the overlay's viewBox. */
(function(scope){
 const clamp=(n)=>Math.min(1,Math.max(0,n));
 const fmt=n=>Number(n).toFixed(2);
 const group=(x,y,content)=>'<g transform="translate('+fmt(x)+' '+fmt(y)+')">'+content+'</g>';
 const path=(d,fill,stroke='',width=1)=>'<path d="'+d+'" fill="'+fill+'" '+(stroke?'stroke="'+stroke+'" stroke-width="'+width+'" stroke-linejoin="round" stroke-linecap="round"':'')+'/>';
 function sight(x,y){
  let p='';
  for(const a of [0,120,240]){
   p+='<g transform="rotate('+a+')">'+path('M -3.5 -12 L 0 -9.4 L 3.5 -12','none','#172a31',3.5)+path('M -3.5 -12 L 0 -9.4 L 3.5 -12','none','#eff3dd',1.6)+'</g>';
  }
  return group(x,y,p);
 }
 function embedded(x,y,age,still=false){
  const shake=still?0:Math.sin(age*48)*Math.exp(-age*10)*10;
  const a=-32+shake;
  const shape=path('M 0 0 L 1.2 2 L 1.5 21 L -.8 22 L -.7 3 Z','#ba8753','#423832',.8)+path('M .3 16 L 3.9 19.1 L 4.9 24.5 L .5 22 Z','#e9bc68','#614c3e',.7)+path('M -.5 17 L -3.5 19.8 L -3.6 25 L -.3 22 Z','#90beaf','#324b4b',.7);
  return group(x,y,'<g transform="rotate('+fmt(a)+')">'+shape+'</g>');
 }
 function label(text,sub,life,perfect){
  const c=perfect?'#ffdc8c':'#c8e5d7';
  return '<g opacity="'+fmt(life)+'"><rect x="-48" y="-16" width="96" height="30" rx="15" fill="#192d35" stroke="'+c+'" stroke-width="1.2"/>'+
   '<text x="0" y="5" text-anchor="middle" font-family="DejaVu Sans,sans-serif" font-weight="bold" font-size="17" fill="'+c+'">'+text+'</text>'+
   (sub?'<rect x="-44" y="16" width="88" height="19" rx="9.5" fill="#253039"/><text x="0" y="29" text-anchor="middle" font-family="DejaVu Sans,sans-serif" font-weight="bold" font-size="10" letter-spacing=".7" fill="#ffdd98">'+sub+'</text>':'')+'</g>';
 }
 function impact(x,y,age,points,still=false,center=points===10){
  const perfect=center,col=perfect?'#ffda81':'#c1ebd8';let out='';
  const dur=perfect?1.05:.61;
  if(!still&&age>=0&&age<dur){
   const f=clamp(age/dur),expand=1-Math.pow(1-f,3),r=(perfect?9:4)+(perfect?34:13)*expand;
   let sparks='';
   if(perfect){
    for(let i=0;i<4;i++)sparks+='<g transform="rotate('+i*90+')">'+path('M '+fmt(-.52*r)+' '+fmt(-.85*r)+' Q 0 '+fmt(-1.16*r)+' '+fmt(.52*r)+' '+fmt(-.85*r),'none',col,1.5)+'</g>';
   }
   for(let i=0;i<(perfect?12:5);i++){
    const a=(i*2.39996)-1.4,dist=(perfect?15:7)+expand*(perfect?39+(i%3)*6:14+(i%3)*3),xx=Math.cos(a)*dist,yy=Math.sin(a)*dist+f*f*6,h=i%3===0?3.9:2.1;
    sparks+=group(xx,yy,path('M 0 -'+h+' L '+(.45*h)+' 0 L 0 '+h+' L -'+(.45*h)+' 0 Z',i%4===0?'#fff6d5':col));
   }
   out+=group(x,y,'<g opacity="'+fmt(Math.pow(1-f,1.15))+'">'+sparks+'</g>');
  }
  const op=clamp((1.5-age)/.28)*clamp(age/.075);
  if(age>=0&&age<1.5)out+=group(x,y-(perfect?77:46)-(still?0:4*clamp(age/.25)),label('+'+points,perfect?'TAM İSABET':'',op,perfect));
  return out;
 }
 function mount(svg){
  const ns='http://www.w3.org/2000/svg',layer=document.createElementNS(ns,'g');layer.style.pointerEvents='none';svg.appendChild(layer);
  let shot=null,aim=null,frame=0;const history=[];const reduce=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function draw(now=performance.now()){
   cancelAnimationFrame(frame);frame=0;
   let content=history.map(s=>embedded(s.x,s.y,2,true)).join('');
   if(shot){const a=Math.max(0,(now-shot.time)/1000);content+=embedded(shot.x,shot.y,a,reduce())+impact(shot.x,shot.y,a,shot.points,reduce());
    if(a<1.52)frame=requestAnimationFrame(draw);else{history.push(shot);if(history.length>8)history.shift();shot=null}}
   if(aim)content+=sight(aim.x,aim.y);layer.innerHTML=content;
  }
  return {aim(x,y){aim={x,y};draw()},hideAim(){aim=null;draw()},hit(x,y,points){if(!Number.isInteger(points)||points<0||points>10)return;if(shot){history.push(shot);if(history.length>8)history.shift()}shot={x,y,points,time:performance.now()};aim=null;draw()},reset(){history.length=0;shot=null;aim=null;draw()},destroy(){cancelAnimationFrame(frame);layer.remove()}};
 }
 scope.EsintiFX={sight,embedded,impact,mount};
})(typeof window==='undefined'?globalThis:window);
