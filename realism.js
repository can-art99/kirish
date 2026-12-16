'use strict';
/* Kiriş — only rendering resources. Coordinates, collision and animation come from the game. */
// Winter Valley, local calendar. Re-evaluate after sleep and across midnight.
function winterActive(now=new Date()){
 return now>=new Date(2026,11,16) && now<new Date(2027,0,16);
}
function installWinterMenu(){
 const menu=document.getElementById('menu');
 const style=document.createElement('style');
 style.textContent=`
 #menu .festive{display:none;pointer-events:none}
 #menu.winter .festive{display:block}
 #menu.winter>:not(.festive){position:relative}
 #menu .frostTop,#menu .frostBase{position:fixed;left:0;width:100%;z-index:0}
 #menu .frostTop{top:0;height:calc(env(safe-area-inset-top,0px) + 37px);max-height:108px}
 #menu .frostBase{bottom:0;height:clamp(48px,11vh,124px)}
 #menu.winter .hero{background:radial-gradient(ellipse at 50% 34%,#354d80,#23355a);box-shadow:inset 0 1px 2px #bedcff45,0 14px 30px #030e2845}
 #menu.winter .coins{padding:7px 12px;border-radius:25px;background:#233459}
 #menu.winter .tiles{padding-bottom:16px}
 #menu.winter .hero svg{overflow:visible}
 @media(max-height:740px){#menu.winter .frostBase{height:40px}}
 `;
 document.head.append(style);
 const sprig=Array.from({length:16},(_,i)=>{
  const x=i*9,y=34-i*2.8;
  return `<g transform="translate(${x} ${y}) rotate(${-18+Math.sin(i)*8})">
   <path fill="#113639" d="M-24 -20L28 3 6 6 29 16 0 12 11 28 -23 2Z"/>
   <path fill="#24534a" d="M-9 -11L24 0 3 2 21 12 0 7 8 22 -17 0Z"/>
   <path stroke="#478067" stroke-width="1.3" d="M-5 0l19 8M-6 -4l22 3M-3 4l6 12"/></g>`;
 }).join('');
 const garland=sprig+'<path fill="#e2f2ff" d="M0 19Q14 14 19 23T39 24Q51 24 60 28Q40 39 23 31T0 30ZM90 0Q102 10 127 5Q114 16 95 10Z"/><path d="M0 46Q58 64 142 6M99 30v14" stroke="#d09840" fill="none"/>'+
 [[14,49],[42,49],[72,42],[119,20]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="10" fill="url(#kwLight)"/><circle cx="${x}" cy="${y}" r="2.2" fill="#fff3c6"/>`).join('')+
 '<rect x="96" y="40" width="6" height="4" rx="1" fill="#ffce74"/><circle cx="99" cy="50" r="7" fill="url(#kwRed)"/>';
 const tree='<path fill="#385781" d="M0 0l14 20-6-1 13 18-8-2 13 19h-52l13-19-8 2 13-18-6 1Z"/><path fill="#d4e7ff" d="M0 0l12 17-12-4-12 4ZM-10 22l10 4 10-4 9 13-19-5-19 5ZM-15 39l15 4 15-4 9 12-24-4-24 4Z"/>';
 const grove=[[-1,48,.8],[48,31,1],[86,55,.56],[127,62,.42]].map(([x,y,v])=>`<g transform="translate(${x} ${y}) scale(${v})">${tree}</g>`).join('');
 menu.insertAdjacentHTML('afterbegin',`<svg class="festive frostTop" aria-hidden="true" viewBox="0 0 400 78" preserveAspectRatio="none"><defs>
 <radialGradient id="kwLight"><stop stop-color="#ffd65a"/><stop offset="1" stop-color="#ffba34" stop-opacity="0"/></radialGradient>
 <radialGradient id="kwRed" cx=".3" cy=".25" r=".75"><stop stop-color="#ff9985"/><stop offset=".45" stop-color="#e43336"/><stop offset="1" stop-color="#961827"/></radialGradient></defs>
 ${garland}<g transform="translate(400 0) scale(-1 1)">${garland}</g></svg>
 <svg aria-hidden="true" class="festive frostBase" viewBox="0 0 400 100" preserveAspectRatio="none">${grove}<g transform="translate(400 0) scale(-1 1)">${grove}</g>
 <path fill="#9bb7d9" d="M0 78Q74 64 163 90T400 74V100H0Z"/><path fill="#d6e7ff" d="M0 81Q105 105 232 84T400 87V100H0Z"/></svg>`);
 menu.querySelector('.hero svg').insertAdjacentHTML('beforeend',`<g class="festive" fill="#f0f9ff" stroke="#cde6ff" stroke-width="1.4">
 <path d="M137 8C136 -1 142 -4 146 -3Q152 -9 158 -3Q166 -2 164 9Q161 13 156 8Q150 4 142 10Q137 13 137 8"/>
 <path d="M15 226q0-10 7-8q6-4 10 4q3 9-5 5q-3-4-7 0q-5 3-5-1M268 224q1-8 8-6q8-2 9 9q-1 5-6 0q-4-4-7 0q-4 2-4-3"/>
 ${Array.from({length:22},(_,i)=>`<circle cx="${i%2?260+i*1.65:6+i*1.5}" cy="${(i*53)%204}" r="${.55+i%3*.28}" opacity=".7"/>`).join('')}</g>`);
}

window.kirisVisuals=function({scene,renderer,camera,sky,hemiL,moonL,rimL,tgt,proc,sled,obG,VAL,readEnv}){
const T=THREE, loader=new T.TextureLoader(), PI=Math.PI;
let seed=5112;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function tile(file,anis=4){
 const t=loader.load('art/'+file+(file.includes('.')?'':'.jpg'));t.wrapT=t.wrapS=T.RepeatWrapping;t.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),anis);return t;
}
const wood=tile('ceviz',8),fiber=tile('lif'),moss=tile('mera.webp',8),soil=tile('patika.webp',8),noise=tile('golge');
const day=loader.load('vadi.webp'),dusk=loader.load('gece.webp');
const uni={night:{value:0},landscape:{value:day},aspect:{value:1},grass:{value:moss},pathTex:{value:soil},cloud:{value:noise},mark:{value:new T.Vector3()},clock:{value:0}};
uni.winter={value:0};
installWinterMenu();
const winterMenu=document.getElementById('menu');
let seasonTimer, activeSeason=null, seasonalDay,seasonalNight;
function syncWinter(){
 const now=new Date(),active=winterActive(now);
 if(active!==activeSeason){
  activeSeason=active;
  winterMenu.classList.toggle('winter',active);
  uni.winter.value=active?1:0;
  if(active){
   seasonalDay=loader.load('art/winter-day.webp');
   seasonalNight=loader.load('art/winter-night.webp');
  }else{
   seasonalDay?.dispose();seasonalNight?.dispose();
   seasonalDay=seasonalNight=null;
  }
 }
 clearTimeout(seasonTimer);
 const midnight=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1);
 seasonTimer=setTimeout(syncWinter,Math.min(3600000,midnight-now+50));
}
syncWinter();
document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncWinter()});
window.addEventListener('pageshow',syncWinter);

uni.weatherTime=uni.clock;
const backdrop=`
uniform sampler2D landscape;
uniform float night,aspect,winter;
vec2 panorama(vec3 d){
 float k=smoothstep(.45,1.8,aspect);
 float u=.506+atan(d.x,-d.z)*mix(.892,.398,k);
 float h=asin(clamp(d.y,-1.,1.));
 float v=mix(mix(.43,.368,night),mix(.407,.343,night),winter)+h*mix(.88,1.15,k);
 // Ease toward the edge instead of reflecting the forest as the original camera turns.
 float margin=max(0.,abs(u-.5)-.37);
 u=.5+sign(u-.5)*(min(abs(u-.5),.37)+.129*(1.-exp(-margin/.129)));
 return vec2(u,v);
}
vec3 vista(vec3 d){
 vec2 uv=panorama(d);float v=uv.y;
 float offset=v-.841;
 float correction=1.-smoothstep(.024,.128,length(vec2((uv.x-.365)*1.45,offset)));
 uv.y+=offset*correction*night*mix(1.02,-.34,smoothstep(.45,1.8,aspect));
 vec3 col=texture2D(landscape,vec2(uv.x,clamp(uv.y,.001,.998))).rgb;
 return mix(col,mix(vec3(.29,.54,.76),vec3(.016,.057,.135),night),smoothstep(.89,1.06,v));
}`;
// Separate cloud and mist layers travel at different speeds above the stationary skyline.
const weather=loader.load('art/bulut.webp');
weather.wrapS=weather.wrapT=T.RepeatWrapping;
uni.weather={value:weather};
const skyMotion=`
uniform sampler2D weather;
uniform float weatherTime;
vec3 movingSky(vec3 d){
 vec2 uv=panorama(d);
 vec3 col=vista(d);
 float t=weatherTime;

 float line=mix(.693,.575,night);
 // Dark foreground trees, masonry and the ridgeline stay in front of the high layer.
 float opening=smoothstep(.12,.32,uv.x)*(1.-smoothstep(.691,.866,uv.x));
 float high=smoothstep(line,line+.124,uv.y)*opening;
 vec2 drift=vec2(t*.016,.014*sin(t*.23));
 vec4 highCloud=texture2D(weather,uv*vec2(1.64,1.64)-drift*.48+vec2(.22,.14));
 vec4 lowCloud=texture2D(weather,uv*vec2(2.52,2.92)-drift*1.64+vec2(.43,.83));
 float cover=clamp(.65*highCloud.a+.57*lowCloud.a,0.,1.);
 vec3 vapor=mix(vec3(.98,.97,.968),mix(vec3(.82,.39,.39),vec3(.348,.447,.685),smoothstep(.56,.84,uv.y)),night);
 float sunGap=.56+.3*sin(t*.57)+.14*sin(t*.94+1.4);
 float clear=1.-smoothstep(.004,.027,length((uv-vec2(.365,.841))*vec2(1.65,1.)));
 col=mix(col,vapor*mix(highCloud.r,lowCloud.r,.49),high*cover*(.81-night*.21)*(1.-clear*night*.55));
 float gap=opening*smoothstep(.41,.51,uv.y)*(1.-smoothstep(.53,.72,uv.y));
 vec4 ribbon=texture2D(weather,uv*vec2(1.83,7.2)-vec2(.013*t,.02*sin(t*.24)));
 vec3 mist=mix(vec3(.99,.925,.813),vec3(.4,.57,.76),night);
 col=mix(col,mist,gap*ribbon.a*(.235-.051*night));
 if(night<.5){
  vec2 sun=vec2(.814,.784)-uv;
  float shaftWave=sun.x-.754*sun.y+.016*sin(t*.51);
  float rays=texture2D(weather,vec2(shaftWave*3.35-t*.029,.37)).a;
  float beam=(1.-smoothstep(.056,.18,abs(shaftWave)))*smoothstep(.396,.59,uv.y)*(1.-smoothstep(.76,.87,uv.y));
  float halo=exp(-length(sun*vec2(1.7,1.))*7.);
  col*=.947+.064*sunGap;
  col+=vec3(1.,.822,.56)*(.135*beam*rays+.18*halo)*(.33+sunGap);
 }else{
  vec2 lunar=(uv-vec2(.365,.841))*vec2(1.74,1.);
  col+=vec3(.29,.57,.95)*exp(-length(lunar)*11.)*(.35+.082*sin(t*.83))*(1.-.78*cover);
  vec2 scale=uv*vec2(83.,37.);
  vec2 cell=floor(scale);
  float s=fract(sin(dot(cell,vec2(5.679,73.73)))*3255.47);
  float flicker=pow(.5+.5*sin(t*(1.2+2.*s)+s*310.),3.);
  float starDistance=length(fract(scale)-vec2(.16+.68*s,.14+.72*fract(7.1*s)));
  float stars=1.-smoothstep(.012,.045+.032*flicker,starDistance);
  col+=vec3(.84,.93,1.)*stars*step(.72,s)*high*(.24+.72*flicker)*(1.-cover);
  // A short meteor, with a dark interval between passes.
  float phase=mod(t+15.6,19.);
  vec2 delta=(uv-vec2(.62-.157*phase,.93-.14*phase))*vec2(1.5,1.);
  float trail=dot(delta,vec2(.86,.51));
  float stripe=abs(dot(delta,vec2(-.51,.86)));
  float meteor=exp(-abs(trail)*47.)*(1.-smoothstep(.00035,.0023,stripe))*smoothstep(-.004,.0,trail);
  col+=vec3(.78,.91,1.)*meteor*high*smoothstep(0.,.18,phase)*(1.-smoothstep(.79,1.06,phase));
 }
 return col;
}`;

const shell=new T.Mesh(new T.SphereGeometry(390,48,26),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:uni,
 vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:backdrop+skyMotion+'varying vec3 ray;void main(){gl_FragColor=vec4(movingSky(normalize(ray)),1.);}'
}));
shell.renderOrder=-50;scene.add(shell);
const grassLight=`
uniform sampler2D cloud;
uniform vec3 mark;
uniform vec2 treeCenters[2];
uniform float weatherTime;
float pineShade(vec2 p){
 float amount=0.;
 for(int j=0;j<2;j++){
  vec2 d=p-treeCenters[j];
  vec2 shadow=d-vec2(-2.6,3.55);
  shadow.x+=shadow.y*.49;
  float base=1.-smoothstep(.16,1.18,length(d));
  float branch=1.-smoothstep(.14,.41,abs(d.x+d.y*.74));
  float trunk=branch*(1.-smoothstep(1.76,2.36,abs(d.y-1.86)));
  float canopy=1.-smoothstep(.68,3.28,length(shadow*vec2(1.,1.46)));
  float gaps=texture2D(cloud,p*.52+.012*sin(weatherTime*1.44)).r;
  amount=max(amount,base*.38+trunk*.17+canopy*(.055+.19*gaps));
 }
 return 1.-min(.43,amount);
}
float shade(vec2 p){
 float q=texture2D(cloud,p*vec2(.023,.036)+.23-vec2(.018,.006)*weatherTime).r;
 float lit=smoothstep(.34,.66,q+texture2D(cloud,p*.088-vec2(.007*weatherTime,0.)).g*.21-.11);
 float fade=smoothstep(1.,12.,abs(p.x));
 return (.948+.085*lit)*(1.-fade*.055);
}`;
const terrain=new T.Mesh(new T.PlaneGeometry(440,440).rotateX(-PI/2),new T.ShaderMaterial({
 uniforms:uni,side:T.DoubleSide,
 vertexShader:'varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:backdrop+grassLight+`
 varying vec3 w;uniform sampler2D grass,pathTex;
 void main(){
 vec2 p=w.xz; vec3 ray=w-cameraPosition;
 float fleck=texture2D(cloud,p*.063).r;
 // The fine blades and gravel follow the ground. Broader patches are independent
 // of the cloud field, so a passing cloud never paints the grass black.
 vec2 tex=p*.235+fleck*.023;
 float grit=texture2D(cloud,p*.42).g;
 vec3 a=texture2D(grass,tex).rgb;
 vec3 b=texture2D(grass,mat2(.8,.6,-.6,.8)*tex*.57).rgb;
 vec3 road=texture2D(pathTex,p*.31+vec2(.021*grit,.027*fleck)).rgb;
 float x=p.x+.38*sin(p.y*.23)+.21*cos(p.y*.44);
 float edge=abs(x)+.73*(fleck-.5)+.54*(grit-.5)+.83*(a.g-.56)+.28*(texture2D(cloud,p*1.68).r-.5);
 float wear=1.-smoothstep(.48,1.15,edge);
 wear*=.92+.08*smoothstep(.03,.46,abs(x)+.36*grit);
 float honey=smoothstep(.29,.78,fleck+.21*(grit-.5));
 vec3 green=mix(a,b,.28)*mix(vec3(.82,.89,.95),vec3(1.23,1.04,.91),honey);
 vec3 ground=mix(green,road*(.965+.08*grit),wear);
 if(winter>.5){
  float ripple=.04*sin(p.x*1.56+p.y*.6+fleck*5.)+.03*(a.g+b.g-1.);
  vec3 frost=mix(vec3(.68,.78,.92),vec3(.99,.976,.95),honey*.7+.16)+ripple;
  vec3 trail=mix(road,vec3(.99,.84,.66),.37);
  ground=mix(frost,trail,.85*wear);
 }
 vec2 local=(p-mark.xy)/max(.14,mark.z);
 vec2 foot=(vec2(abs(local.x),local.y)-vec2(1.18,-.48))*vec2(2.35,2.2);
 float contact=.35*exp(-dot(foot,foot))+.19*exp(-dot(local*vec2(.68,1.),local*vec2(.68,1.)));
 vec2 shadowPoint=local-vec2(-1.35,1.1);shadowPoint.x+=shadowPoint.y*.65;
 vec2 legs=local-vec2(-.55,.15);
 float bar=abs(abs(legs.x+legs.y*.63)-1.13);
 contact+=.15*(1.-smoothstep(.08,.27,bar))*(1.-smoothstep(.39,.73,abs(legs.y)));
 contact+=.19*(1.-smoothstep(.8,1.9,length(shadowPoint*vec2(1.,1.57))));
 ground*=pineShade(p)*shade(p)*(1.-clamp(contact,0.,.39));
 ground*=.88+.12*smoothstep(1.,2.8,length(p*vec2(1.4,.76)));
 ground*=mix(vec3(1.025,1.,1.),vec3(.358,.48,.73),night);
 ground+=night*vec3(.006,.021,.059);
 // Keep the entire course opaque and anchored to world coordinates.
 // The panorama begins past the longest lane, including the rear supports.
 float range=length(p);
 float warm=smoothstep(22.,76.,range)*(.32+.68*honey);
 ground*=mix(vec3(1.),mix(vec3(1.14,1.04,.93),vec3(1.21,1.09,.91),night),warm);
 float ridge=smoothstep(70.,154.,range+6.*(fleck-.5)+2.*(grit-.5));
 ground=mix(ground,vista(normalize(ray)),ridge);

 gl_FragColor=vec4(ground,1.);
 }`
}));
terrain.renderOrder=-10;scene.add(terrain);

// Batched blades with root occlusion, dry seed heads and very light movement.
const pts=[],cols=[],tips=[];
function vert(x,y,z,t,c){pts.push(x,y,z);tips.push(t);cols.push(...c)}
for(let i=0;i<3900;i++){
 const z=5-rand()*74,x=(rand()>.5?-1:1)*(.68+Math.pow(rand(),1.28)*13);
 if(Math.abs(x)<1.7&&rand()<.83)continue;
 const size=(.08+rand()**2*.29)*Math.min(1,Math.abs(x)*.39),dry=rand()>.88;
 const leaf=dry?[.81,.727,.409]:[.442,.616,.263],n=5+rand()*5;
 for(let j=0;j<n;j++){
 const h=size*(.4+rand()),w=.005+.013*rand(),a=x+rand()*.35,b=z+rand()*.32;
 const flower=j===0&&rand()<.13&&Math.abs(x)>2.2;
 const top=leaf.map(v=>v*(.78+rand()*.51)),foot=leaf.map(v=>v*.75);
 const dx=h*(rand()-.6),dz=h*(rand()-.5);
 vert(a-w,-.01,b,0,foot);vert(a+w,-.01,b,0,foot);vert(a+dx,h,b+dz,1,top);
 if(flower){const col=rand()>.48?[.98,.78,.26]:[.98,.96,.84];
 vert(a+dx-.043,h+.026,b+dz,1,col);vert(a+dx+.043,h+.038,b+dz,1,col);vert(a+dx,h-.027,b+dz,1,col)}
 }}
// Narrow, uneven verges. Keep the path itself clear and reserve taller tufts
// for the margins. A local seed keeps the game's existing particles identical.
{
 let state=22149;
 const r=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<2450;i++){
  const z=-1-r()*29,sd=r()>.5?1:-1,axis=-.38*Math.sin(z*.23)-.21*Math.cos(z*.44);
  const border=i<820;
  const x=border?axis+sd*(.84+r()**2*.91):sd*(1.7+r()*Math.min(-z*.48,11));
  const clump=.5+.28*Math.sin(3*x+1.7*z)+.22*Math.sin(5*z-1.8*x);
  const h=(border?.075:.12)*(.66+clump*1.64)*(.39+r()*.89);
  const seedHead=r()<.31,lit=.82+.3*r(),lean=.26*Math.sin(z+x)+.12;
  const foot=[.29,.36,.138];
  for(let j=0;j<6;j++){
   const a=x+r()*.27-.13,b=z+r()*.32-.16,dy=h*(.46+r()*.69),w=.005+r()*.009;
   const tip=a+dy*(lean+r()-.5),y=b+.32*dy;
   const head=j===0&&seedHead;
   const hue=lit*(.83+r()*.31);
   const tint=head?[.95,.79,.38]:[(.39+.31*clump)*hue,(.57+.18*clump)*hue,(.22+.1*clump)*hue];
   vert(a-w,-.008,b,0,foot);vert(a+w,-.008,b,0,foot);vert(tip,dy,y,.55,tint);
   if(head){
    const k=.015+.017*r();
    vert(tip-k*.43,dy*.81,y,.55,tint);vert(tip+k*.44,dy*.86,y,.55,tint);vert(tip+.019,dy*1.14,y,.58,[1.,.91,.59]);
   }
  }
  if(border||clump<.58||r()>.15)continue;
  const ivory=r()<.65;
  for(let j=0;j<4;j++){
   const x0=x+.27*r(),z0=z+.33*r(),y=h+.12*r()+.064,tx=x0+.07*r();
   vert(x0-.008,0,z0,0,foot);vert(x0+.008,0,z0,0,foot);vert(tx,y,z0,.66,[.52,.63,.22]);
   const petal=ivory?[1.,.991,.87]:[1.,.81,.29],size=.022+.019*r();
   for(let k=0;k<5;k++){
    const a=k*PI*.4+j,cs=Math.cos(a)*size,sn=Math.sin(a)*size;
    vert(tx,y,z0,.66,[1.,.57,.075]);
    vert(tx+cs-.33*sn,y+.68*sn+.25*cs,z0,.66,petal);
    vert(tx+cs+.33*sn,y+.68*sn-.25*cs,z0,.66,petal);
   }
  }
 }
}
const blades=new T.BufferGeometry();
for(const [name,items,n] of [['position',pts,3],['shadeColor',cols,3],['tip',tips,1]])blades.setAttribute(name,new T.Float32BufferAttribute(items,n));
const tufts=new T.Mesh(blades,new T.ShaderMaterial({
 uniforms:uni,side:T.DoubleSide,transparent:true,depthWrite:false,vertexShader:`
 uniform float clock;attribute vec3 shadeColor;attribute float tip;varying vec3 tint,wp;
 void main(){wp=position;wp.x+=sin(position.x*1.4+position.z*.8+clock*1.66)*.062*tip;tint=shadeColor;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
 fragmentShader:grassLight+`
 uniform float night;varying vec3 tint,wp;
 void main(){
 float a=1.-smoothstep(11.,39.,distance(cameraPosition,wp));
 gl_FragColor=vec4(tint*pineShade(wp.xz)*shade(wp.xz)*mix(vec3(1.06,1.,1.),vec3(.34,.47,.93),night),a*.88);}`
}));scene.add(tufts);
// UVs are assigned before deformation so the grain follows each original vertex.
function surface(geo,axis,scale,offset=0){
 const p=geo.attributes.position,uv=[];
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  if(axis==='x')uv.push(x/scale+.5,(z+y*.76)/scale+offset);
  if(axis==='y')uv.push(y/scale+.5,(x+z*.8)/scale+offset);
  if(axis==='z')uv.push(z/scale+.5,(y+x*.65)/scale+offset);
 }
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 if(!geo.attributes.normal)geo.computeVertexNormals();
}
function oak(tint=0xbd7941){
 return new T.MeshPhongMaterial({map:wood,bumpMap:wood,bumpScale:.027,color:tint,specular:0x362419,shininess:18});
}
const bronze=new T.MeshPhongMaterial({color:0xe2ae59,specular:0xffe0a7,shininess:34,bumpMap:fiber,bumpScale:.003});
/* Preserve the original skinned vertices. The old paint colours are also
   material masks, allowing the trim, grip and vanes to age independently. */
function gear(mesh,kind,skin){
 const m=mesh.material,geo=mesh.geometry,c=geo.attributes.color;
 const metal=/gold|steel|silver|metal/i.test(m.name),arrow=kind==='arr';
 const leather=/leather|lightwood/i.test(m.name)&&!arrow;
 surface(geo,arrow?'z':'x',arrow?.61:.88,.34);
 const tone=m.color.clone(),p=geo.attributes.position,uv=geo.attributes.uv;
 if(!metal){
  if(!c&&/wood/i.test(m.name))tone.setHex(leather?0xac7143:0x9f572b);
  tone.multiplyScalar(c?1.54:1.49);
 }
 if(c){
  for(let i=0;i<c.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   let r=c.getX(i),g=c.getY(i),b=c.getZ(i);
   const u=Math.hypot(x,y);
   if(metal){
    // Satin metal, with darker edges along recessed parts of the decoration.
    let v=.68+.18*Math.cos(11*x+7*y)+.14*Math.cos(28*z-x);
    if(arrow&&z< -1.79&&skin==='tutulma'){
     const f=.48+r*.27+g*.2;
     r=f*.79;g=f*.83;b=f*.88;
    }else{r*=.97;g+=.075;b=b*.88+.115}
    r*=v;g*=v;b*=v;
   }else if(!arrow&&Math.abs(x)<.131&&Math.abs(z)<.065){
    const a=.67+.27*Math.cos(x*315)+.08*Math.sin(170*y);
    r=.48*a;g=.257*a;b=.139*a;
    uv.setXY(i,3*x+z*.12,y*4+z*2);
   }else if(arrow&&u<.029&&z<-.39){
    r=.49;g=.281;b=.132;
   }else if(arrow&&z>-.37&&u>.045){
    uv.setXY(i,(z+u*.7)*2.3,u*4.7);
    const edge=.82+.18*Math.sin(z*103+u*59);
    r*=edge;g*=edge;b*=edge;
   }else{
    r=r**1.22;g=g**1.32;b=b**1.34;
   }
   c.setXYZ(i,r,g,b)
  }
  c.needsUpdate=true;
 }
 mesh.material=new T.MeshPhongMaterial({side:T.DoubleSide,color:tone,vertexColors:!!c,
 map:metal?null:leather?fiber:wood,bumpMap:metal||leather?fiber:wood,
 bumpScale:metal?.0012:.0024,specular:metal?0xd6b27e:0x3d2c22,shininess:metal?55:30});
 if(metal){
  // A reflection of the active valley, in world space. No additional render pass.
  mesh.material.onBeforeCompile=function(s){
   s.uniforms.valley=uni.landscape;
   s.fragmentShader='uniform sampler2D valley;\n'+s.fragmentShader.replace('#include <envmap_fragment>',`
   vec3 mirrorRay=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
   vec2 fieldUV=vec2(.5+.46*mirrorRay.x,.46+.44*mirrorRay.y);
   vec3 reflection=texture2D(valley,fieldUV).rgb;
   float glancing=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
   outgoingLight=outgoingLight*.83+reflection*(.135+.32*glancing);
   #include <envmap_fragment>`);
  };
 }
}
// Combine static decorative meshes of a common material, preserving their local transforms.
function combine(parent,list){
 if(list.length<2)return;
 const merged=new T.BufferGeometry(),output={position:[],normal:[],uv:[]},indices=[];
 let count=0;
 for(const source of list){
  source.updateMatrix();
  const geometry=source.geometry.clone().applyMatrix4(source.matrix);
  for(const field of Object.keys(output))for(const value of geometry.attributes[field].array)output[field].push(value);
  if(geometry.index)for(const index of geometry.index.array)indices.push(index+count);
  else for(let i=0;i<geometry.attributes.position.count;i++)indices.push(i+count);
  count+=geometry.attributes.position.count;
  parent.remove(source);geometry.dispose();
 }
 for(const [name,values] of Object.entries(output))merged.setAttribute(name,new T.Float32BufferAttribute(values,name==='uv'?2:3));
 merged.setIndex(indices);merged.computeBoundingSphere();
 parent.add(new T.Mesh(merged,list[0].material));
}
// Up to four arrows can remain attached to this game's target. Project their
// shadows in the local face plane without adding meshes to the arrows.
const faces=new Map(),rel=new T.Vector3(),shaft=new T.Vector3();
function cloth(name,r,z,root){
 const mat=new T.MeshPhongMaterial({map:targetFace(name,r),bumpMap:fiber,bumpScale:.009,shininess:9,specular:0x17100a,emissive:0x090706});
 const spots=Array.from({length:4},()=>new T.Vector4(9,9,9,9));
 faces.set(root,{spots,z});
 mat.onBeforeCompile=function(s){
  s.uniforms.spots={value:spots};
  s.uniforms.radius={value:r};
  s.fragmentShader='uniform vec4 spots[4];uniform float radius;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 pt=(vUv-.5)*2.*radius;
   float shade=1.;
   for(int j=0;j<4;j++){
    vec2 distanceXY=pt-spots[j].xy;
    vec2 len=spots[j].zw-spots[j].xy;
    float h=clamp(dot(distanceXY,len)/max(.0001,dot(len,len)),0.,1.);
    float d=length(distanceXY-len*h);
    float stripe=1.-smoothstep(.016,.026+h*.083,d);
    float puncture=1.-smoothstep(.018,.062,length(distanceXY));
    shade*=1.-max(.66*puncture,stripe*(.48-.35*h));
   }
   float edge=smoothstep(.88,1.,length(pt)/radius);
   diffuseColor.rgb*=shade*(1.-.42*edge)*(.938+.055*pt.y/radius+.06*pt.x/radius);
  `);
 };
 return mat;
}
function arrowShade(){
 for(const [root,{spots,z}] of faces){
  if(!root.parent)continue;
  // The stand follows lateral travel, independently of impact pitch.
  faces.get(root).stand.quaternion.copy(root.parent.quaternion).invert();
  let i=0;
  for(const o of root.parent.children){
   if(o.name!=='kiris-arrow'||i>=4)continue;
   shaft.set(0,0,-1).applyQuaternion(o.quaternion);
   rel.copy(o.position).addScaledVector(shaft,(z-o.position.z)/Math.min(-.005,shaft.z));
   spots[i++].set(rel.x,rel.y,o.position.x-.72,o.position.y-.55);
  }
  while(i<4)spots[i++].set(9,9,9,9);
 }
}
function targetFace(name,r){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
 const g=canvas.getContext('2d');g.translate(512,512);g.scale(512/r,512/r);
 const scheme={
 tutulma:['#182439','#f1e4c3','#203552','#bf3527','#f5ae2b','#ffe18b'],
 defne:['#143b39','#f1efd7','#225a57','#b63121','#f4bb2e','#ffe5a5'],
 cember:['#8e1b19','#f9e6c8','#c72f20','#f3eada','#cb3122','#fff0c5'],
 klasik:['#30261e','#24241f','#4083ac','#cf3128','#f5b619','#ffe576'],
 osmanli:['#16253a','#f8e1b0','#185a60','#ac2214','#ebb12c','#fae4a7'],
 kraliyet:['#4b1616','#efdaa0','#1b2e48','#bc2824','#f6c556','#ffefb5']
 }[name];
 function circ(rad,color,width){g.beginPath();g.arc(0,0,rad,0,2*PI);if(width){g.strokeStyle=color;g.lineWidth=width;g.stroke()}else{g.fillStyle=color;g.fill()}}
 circ(r*1.45,scheme[0]);
 for(let i=1;i<=5;i++)circ(1.8-i*.3,scheme[i]);
 for(let a=.015;a<r;a+=.013){
  circ(a,'rgba(38,17,2,'+(.13+rand()*.15)+')',.004);
  circ(a+.004,'rgba(255,247,191,.24)',.003);
 }
 for(let i=0;i<13600;i++){
  const q=rand()*6.283,a=Math.sqrt(rand())*r;
  g.beginPath();g.arc(0,0,a,q,q+rand()*.086);g.lineWidth=.001+rand()*.004;
  g.strokeStyle=rand()>.5?'#ffd98d40':'#180d0527';g.stroke();
 }
 for(let i=1;i<=5;i++){
  circ(.3*i,'#160d09a8',.015);circ(.3*i-.009,'#ffefc48c',.006);
 }
 circ(r-.045,'#b38441',.022);circ(r-.088,'#e8c180',.007);
 if(r>1.7){
  circ(1.54,'#eeba68',.016);
  for(let i=0;i<80;i++){g.rotate(PI/40);g.save();g.translate(0,1.704);
   if(i%10===0){g.scale(.66,1.64);g.rotate(PI/4);g.fillStyle='#dca550';g.fillRect(-.054,-.054,.108,.108)}
   else if(i%2===0)circ(.014,'#f4ca82');g.restore()}
 }
 for(let i=0;i<290;i++){
  const a=rand()*PI*2,d=Math.sqrt(rand())*1.48;
  g.save();g.translate(Math.cos(a)*d,Math.sin(a)*d);g.rotate(a);
  g.fillStyle='#1e0e0759';g.fillRect(0,0,rand()*.04,.005);g.restore()
 }
 circ(.046,'#5b260e',.009);circ(.013,'#482518');
 const texture=new T.CanvasTexture(canvas);texture.anisotropy=4;return texture;
}
function target(name,m){
 const root=m.group,r=m.HITR,h=m.faceY,z=m.FZ,edges=name==='cember'?8:96;
 // All units local to the existing moving face. FZ remains the actual surface.
 root.children[0].visible=false;
 function part(geo,mat,x,y,z){const mesh=new T.Mesh(geo,mat);mesh.position.set(x,y,z);root.add(mesh);return mesh}
 const timber=oak(0xcd8c55),dark=oak(0x78462d);
 part(new T.CircleGeometry(r,edges,PI/8),cloth(name,r,z,root),0,0,z);
 const hoop=part(new T.CylinderGeometry(r+.018,r+.016,.39,edges,1,false,PI/8),dark,0,0,z-.204);hoop.rotation.x=PI/2;
 for(let i=0;i<2;i++)part(new T.TorusGeometry(r-.006,.032,8,edges),i?dark:bronze,0,0,z-.008-i*.34).rotation.z=PI/8;
 for(let i=0;i<12;i++){
  const a=PI*(i+.5)/6;
  if(edges>8)part(new T.SphereGeometry(.033,8,6),bronze,(r-.075)*Math.cos(a),(r-.075)*Math.sin(a),z-.01);
 }
 const stand=new T.Group();stand.name='kiris-stand';root.add(stand);
 faces.get(root).stand=stand;
 function plank(w,height,depth,x,y,Z,angle,axis='y'){
  const geo=new T.BoxGeometry(w,height,depth);surface(geo,axis,1.9,rand());
  const mesh=part(geo,timber,x,y,Z);stand.add(mesh);mesh.rotation.z=angle;return mesh;
 }
 for(const side of [-1,1]){
  plank(.23,h+.61,.31,side*.94,-h*.5,-.48,side*.159);
  plank(.21,h+.85,.23,side*.62,-h*.5,-1.16,side*.08).rotation.x=.44;
 }
 plank(2.63,.19,.23,0,-h+.86,-.215,0,'x');
 for(const s of [-1,1])stand.add(part(new T.SphereGeometry(.047,8,6),bronze,s*1.07,-h+.86,-.105));
 for(const material of [timber,bronze])combine(stand,stand.children.filter(o=>o.material===material));
}
function finish(kind,name,m){
 if(kind==='tgt'){
  target(name,m);
  for(const material of new Set(m.group.children.map(o=>o.material).filter(Boolean)))combine(m.group,m.group.children.filter(m=>m.material===material));
 }else{
  if(kind==='arr')m.group.name='kiris-arrow';
  for(const mesh of m.group.children)gear(mesh,kind,name);
 }
}

const decorated=new WeakSet();
function environment(V){
 if(!V||decorated.has(V))return;
 decorated.add(V);
 if(V.pano)V.pano.visible=false;
 if(V.isl)V.isl.visible=false;
 V.root.traverse(o=>{
  if(!o.isMesh)return;
  let p=o;while(p&&p!==V.plat)p=p.parent;
  if(!p){o.visible=false;return}
  const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();o.geometry=geo;
  surface(geo,'x',1.4,.32);
  const pos=geo.attributes.position,uv=geo.attributes.uv,col=geo.attributes.color;
  // Per-triangle coordinates avoid diagonal wood grain at plank seams.
  for(let j=0;j<pos.count;j+=3){
   const cy=(pos.getY(j)+pos.getY(j+1)+pos.getY(j+2))/3;
   const cz=(pos.getZ(j)+pos.getZ(j+1)+pos.getZ(j+2))/3;
   const board=Math.floor((cz+2.4)/.48);
   for(let i=j;i<j+3;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const post=cy>.43;
    if(post)uv.setXY(i,y*.82+.17*x,(x+z*.77)*.68);
    else uv.setXY(i,x*.265+.29*board,z*.29+.16*board);
    if(!col)continue;
    const light=post?.8+.14*y:.83+.14*Math.sin(2*x+z+y)+.08*Math.sin(board*2.17);
    col.setXYZ(i,col.getX(i)*1.23*light,col.getY(i)*1.15*light,col.getZ(i)*1.1*light);
   }
  }
  o.material=oak(0xffffff);o.material.vertexColors=!!col;
  o.material.onBeforeCompile=s=>{
   s.vertexShader='varying vec3 deck;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n deck=position;');
   s.uniforms.snowCover=uni.winter;s.uniforms.snowDusk=uni.night;
   s.fragmentShader='uniform float snowCover,snowDusk;varying vec3 deck;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   if(deck.y>.405&&deck.y<.426){
    float seam=fract((deck.z+2.4)/.48);
    float occl=length(vec2(abs(deck.x)-1.53,deck.z+2.05));
    float edge=smoothstep(0.,.035,min(seam,1.-seam));
    diffuseColor.rgb*=(.37+.63*edge)*(1.-.46*exp(-6.*occl));
    diffuseColor.rgb+=.054*(1.-smoothstep(0.,.024,abs(seam-.042)));
    float drift=smoothstep(1.46,1.57,abs(deck.x)+.035*sin(deck.z*12.)+.019*cos(deck.z*24.));
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.92,.96,1.),vec3(.53,.69,.92),snowDusk),drift*snowCover);
   }else if(deck.y>.426){
    float cap=smoothstep(1.035,1.044,deck.y)*(1.-smoothstep(1.104,1.11,deck.y));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.225,.088),cap);
   }`);
  };
 });
}
// Native pine canopy. Two draw calls per tree, a fixed bole and a wind-bent crown.
// The level owns obG and its independent hit volumes. Only its visual children change.
const barkTex=loader.load('art/kabuk.webp'),sprig=loader.load('art/ibre.png');
barkTex.wrapT=barkTex.wrapS=T.RepeatWrapping;barkTex.anisotropy=4;
const pineWood=new T.MeshPhongMaterial({map:barkTex,bumpMap:barkTex,bumpScale:.033,vertexColors:true,shininess:8,specular:0x171715,side:T.DoubleSide});
const pineGreen=new T.MeshBasicMaterial({map:sprig,vertexColors:true,alphaTest:.38,side:T.DoubleSide});
pineWood.onBeforeCompile=s=>{
 s.uniforms.evening=uni.night;
 s.fragmentShader='uniform float evening;\n'+s.fragmentShader.replace('#include <envmap_fragment>',`
  #include <envmap_fragment>
  float rim=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),2.);
  outgoingLight+=rim*mix(vec3(.12,.086,.04),vec3(.095,.105,.139),evening);
  outgoingLight+=diffuseColor.rgb*evening*.22;
 `);
};
const templates=[],vec=(...p)=>new T.Vector3(...p);
function pineMesh(n){
 let hash=8605+n*455;
 const R=()=>((hash=Math.imul(hash,1664525)+1013904223>>>0)/4294967296);
 const woodData={p:[],uv:[],col:[],ix:[]},greens={p:[],uv:[],col:[],ix:[],bend:[]};
 const axis=vec(0,1,0),tau=2*PI;
 const point=(p,a,r,h)=>vec(p.x+Math.cos(a)*r,p.y+h,p.z+Math.sin(a)*r);
 // Irregular, tapered cross-sections. Texture coordinates run along each branch.
 function limb(path,radii,sides,light=1,trunk=false){
  let len=0,base=woodData.p.length/3;
  const phase=R()*tau,start=R();
  for(let j=0;j<path.length;j++){
   if(j)len+=path[j].distanceTo(path[j-1]);
   const dir=path[Math.min(path.length-1,j+1)].clone().sub(path[Math.max(j-1,0)]).normalize();
   const a=vec().crossVectors(dir,Math.abs(dir.y)>.94?vec(0,0,1):axis).normalize(),b=vec().crossVectors(dir,a).normalize();
   for(let k=0;k<=sides;k++){
    const t=k*tau/sides,rad=radii[j]*(1+.06*Math.cos(7*t+phase)+.043*Math.cos(4*t+.53*j+phase));
    const P=path[j].clone().addScaledVector(a,Math.cos(t)*rad).addScaledVector(b,Math.sin(t)*rad);
    const mix=trunk?Math.max(0,Math.min(1,1-P.y*.52)):0;
    const shade=light*(.88+.13*Math.cos(t*3+phase)+.08*R())*(trunk&&P.y>5.2?.82:1);
    woodData.p.push(P.x,P.y,P.z);
    woodData.col.push(shade*(1.16-.35*mix),shade*(1.09+.12*mix),shade*(1.04-.22*mix));
    woodData.uv.push(k/sides*(trunk?1:.45),start+len*(trunk?.38:1.1));
    if(j&&k<sides){
     const q=base+(j-1)*(sides+1)+k,u=q+sides+1;
     woodData.ix.push(q,q+1,u,u,q+1,u+1);
    }
   }
  }
 }
 function branchlet(A,B,span,tilt,value){
  const direction=B.clone().sub(A).normalize(),right=vec().crossVectors(direction,axis).normalize().applyAxisAngle(direction,tilt);
  const base=greens.p.length/3;
  for(let j=0;j<3;j++)for(let k=0;k<2;k++){
   const f=j*.5,t=1-Math.abs(.5-f)*.38,pos=A.clone().lerp(B,f).addScaledVector(right,(k-.5)*span*t);
   pos.y-=.14*span*Math.sin(f*PI);
   const light=value*(.63+.48*f)*(.88+.2*R());
   greens.p.push(pos.x,pos.y,pos.z);greens.uv.push(k,f);
   greens.col.push(light,light*1.035,light*.92);
   greens.bend.push(f*span);
  }
  for(let i=base;i<=base+2;i+=2)greens.ix.push(i,i+1,i+2,i+2,i+1,i+3);
 }
 const H=12.4+R()*1.62;
 const center=y=>vec(.017*Math.sin(y*1.48+n)+Math.max(0,y-5)*.083*Math.sin(n+1),y,.017*Math.sin(y*2)+Math.max(0,y-6)*.019);
 const heights=[-.12,.08,.26,.53,1,1.8,2.7,3.8,4.7,5.5,6.3,7.4,8.6,10,11.5,H-.9,H];
 limb(heights.map(center),[.5,.419,.361,.288,.265,.253,.239,.218,.199,.188,.177,.169,.15,.122,.088,.048,.011],18,1,true);
 for(let j=0;j<9;j++){
  const a=tau*j/9+R()*.26,m=.74+.59*R(),p=center(0);
  limb([point(p,a,.19,.68*R()+.17),point(p,a,.36,.16),point(p,a+.13,m*.71,.027),point(p,a-.08,m,-.085)],[.124,.183,.093,.022],7,.78,true);
 }
 for(let j=0;j<10;j++){
  const a=2.4*j+R()*.35,y=1.1+j*.427,p=center(y),l=.27+R()*.18;
  limb([p,point(p,a,.23,.04),point(p,a+.12,l,.045+R()*.17)],[.088,.062,.025],6,.91);
 }
 for(let j=0;j<5;j++){
  const y=4.8+.26*j,a=1.76*j+.37*n,p=center(y);
  const step=point(p,a,.42,.2),end=point(p,a+.17,.64+.59*R(),.25+R()*.55);
  limb([p,step,end],[.079,.047,.011],5,.65);
  limb([step,point(step,a+.57,.39,.31)],[.041,.007],4,.62);
 }
 const arms=30;
 for(let j=0;j<arms;j++){
  const f=j/arms,y=6.+f*(H-6.)+.31*R(),a=2.39996*j+R()*.69+n*.83;
  const spread=(.55+.61*R())*(.23+3.75*(1-f)**.68);
  const root=center(y),up=.02+R()*1.23+f*.72,turn=(R()-.5)*.57;
  const b1=point(root,a,spread*.29,.08+R()*.3);
  const b2=point(root,a+turn*.55,spread*.64,up*.37-.1);
  const tip=point(root,a+turn,spread*.95,up*.8);
  const radius=.042+.083*(1-f);
  limb([root,b1,b2,tip],[radius,radius*.78,radius*.54,.014],6,.79);
  const intensity=(.52+.31*R()+.26*f)*(.98+.33*Math.cos(a)-.18*Math.sin(a));
  const size=.6+spread*.19;
  for(let i=0;i<6;i++){
   const u=i/6,from=u<.5?b1.clone().lerp(b2,u*2):b2.clone().lerp(tip,u*2-1);
   const side=i%2?-1:1,angle=a+turn*u+side*(.45+.83*R()),step=(.51+.5*R())*size;
   const far=point(from,angle,step,.15+R()*.64);
   const mid=point(from,angle+.13*side,step*.6,.11);
   limb([from,mid,far],[.038,.023,.006],4,.8);
   branchlet(from,point(far,angle,.24,.23),size*.95,side*.44,intensity);
   const end=point(mid,angle+side*.7,.61*size,.38+R()*.55);
   branchlet(from.clone().lerp(mid,.6),end,size*.79,side*1.2,intensity*1.14);
  }
  branchlet(b2,point(tip,a,.45,.8),size*1.3,.86,intensity*1.21);
  branchlet(b2,point(tip,a,.54,.68),size*1.25,-.94,intensity*1.11);
 }
 function assemble(data,mat){
  const g=new T.BufferGeometry();
  for(const [name,arr,len] of [['position',data.p,3],['uv',data.uv,2],['color',data.col,3],['bend',data.bend,1]])
   if(arr)g.setAttribute(name,new T.Float32BufferAttribute(arr,len));
  g.setIndex(data.ix);g.computeVertexNormals();g.computeBoundingSphere();
  return new T.Mesh(g,mat);
 }
 const model=new T.Group();model.add(assemble(woodData,pineWood),assemble(greens,pineGreen));return model;
}
function swayMaterial(mat){
 mat.onBeforeCompile=function(shader){
  shader.uniforms.needleTime=uni.clock;
  shader.uniforms.evening=uni.night;
  shader.uniforms.frost=uni.winter;
  shader.fragmentShader='uniform float frost,evening;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    // Warm sunlight through the tips and cooler skylight in the shaded branches.
    float needleEdge=1.-smoothstep(.39,.97,diffuseColor.a);
    diffuseColor.rgb*=1.+.45*needleEdge;
    float icy=smoothstep(.43,.93,vUv.y+.12*needleEdge);
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.83,.91,.99),vec3(.31,.48,.76),evening),icy*frost*.88);
    float thin=needleEdge*(.28+.72*vUv.y);
    diffuseColor.rgb+=mix(vec3(.104,.087,.036),vec3(.056,.079,.115),evening)*thin;
    diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.57,.615,.553),vec3(.22,.33,.46),evening),.18*smoothstep(.018,.047,gl_FragCoord.w>0.?1./gl_FragCoord.w*.001:0.));
  `);
  shader.vertexShader='uniform float needleTime;\n'+'attribute float bend;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 worldPoint=(modelMatrix*vec4(position,1.)).xyz;
   float strength=bend*.074;
   float phase=worldPoint.x*.67+worldPoint.y*.83+worldPoint.z*.47;
   float gust=sin(needleTime*1.53+phase*.48)+.39*sin(needleTime*3.87+phase);
   transformed.x+=strength*gust;
   transformed.y+=strength*(.37*gust+.18*cos(needleTime*3.1+phase));
  `);
 };
 mat.customProgramCacheKey=()=>'branch-tip';
}
swayMaterial(pineGreen);
// The two forest edges are independent of obG. Batch the entire stand into
// one bark and one foliage mesh, sharing the obstacle textures and wind shader.
const margins=[
 [-9.28,-21,10.8,2.73],[-12.8,-24,8.2,1.93],[-11.9,-32,6.6,1.98],
 [-15,-35.4,12.4,3.1],[-17,-42,9.1,2.56],[-20.5,-46,10.3,2.63],
 [10.34,-23.6,9.4,2.45],[13.4,-26.4,12.1,2.86],[13.85,-30,8.6,1.95],
 [13.1,-36,7.2,1.81],[17.7,-40,10.9,2.83],[19.7,-45,7.5,1.67]
];
function forestEdges(){
 const wood={p:[],uv:[],c:[],ix:[]},tips={p:[],uv:[],c:[],ix:[],bend:[]};
 const shade=[],uvs=[];
 let h=2255;const R=()=>((h=Math.imul(1664525,h)+1013904223>>>0)/4294967296);
 for(const [x,z,H,radius] of margins){
  const near=z>-30,angle=R()*6.28,lean=(R()-.5)*.054;
  const stem=y=>vec(x+y*lean+.049*Math.sin(y*.81),y,z+.092*Math.sin(y*.6));
  const radial=(origin,angle,r,dy)=>vec(origin.x+r*Math.cos(angle),origin.y+dy,origin.z+r*Math.sin(angle));
  // A flared foot, worn bark, taper and a few bare limbs below the lowest bough.
  function log(a,b,r1,r2,sides,v){
   const direction=b.clone().sub(a),axis=direction.clone().normalize();
   const t=vec().crossVectors(axis,vec(0,0,1)).normalize(),u=vec().crossVectors(axis,t);
   for(let i=0;i<=sides;i++){
    const q=i*2*PI/sides,off=t.clone().multiplyScalar(Math.cos(q)).addScaledVector(u,Math.sin(q));
    const k=wood.p.length/3;
    for(let end=0;end<=1;end++){
     const p=(end?b:a).clone().addScaledVector(off,end?r2:r1);
     wood.p.push(p.x,p.y,p.z);wood.uv.push(i/sides,(v+end*direction.length())*.52);
     wood.c.push(1.08,1.02,.94);
    }
    if(i)wood.ix.push(k-2,k,k-1,k-1,k,k+1);
   }
  }
  const heights=[-.06,.16,.61,H*.29,H*.58,H*.79,H],rr=[.035,.029,.022,.018,.013,.007,.001];
  for(let i=1;i<heights.length;i++)log(stem(heights[i-1]),stem(heights[i]),H*rr[i-1],H*rr[i],8,heights[i-1]);
  for(let i=0;i<7;i++){
   const a=angle+i*2.4,b=stem(i?R()*H*.21:.09);
   log(b,radial(b,a,(i?.25:.41)+.26*R(),i?.32*R():-.15),i?.052:.13,.018,4,0);
  }
  const base=.18+.117*R(),warm=R(),steps=renderer.software?(near?28:17):(near?45:34);
  // Each spray bends outward in two segments with a lifted, sunlit tip.
  function spray(A,B,w,rotation,light){
   const side=vec().crossVectors(B.clone().sub(A),vec(0,1,0)).normalize();
   side.applyAxisAngle(B.clone().sub(A).normalize(),rotation);
   const start=tips.p.length/3;
   for(let j=0;j<=2;j++)for(let k=0;k<=1;k++){
    const f=j*.5,p=A.clone().lerp(B,f).addScaledVector(side,w*(k-.5)*(j===0?.63:1));
    p.y-=j===1?.16*w:0;
    const g=light*(.65+.55*f)*(.89+.16*R());
    tips.p.push(p.x,p.y,p.z);tips.uv.push(k,f);
    tips.c.push(g*(.96+.3*warm),g*1.12,g*(1.19-.32*warm));
    tips.bend.push(w*f*.67);
   }
   for(let j=start;j<=start+2;j+=2)tips.ix.push(j,j+1,j+2,j+2,j+1,j+3);
  }
  for(let j=0;j<steps;j++){
   const f=j/steps,y=(base+f*(1-base))*H,az=angle+j*2.4+.45*R();
   const a=stem(y),r=radius*(.18+.91*(1-f)**.78)*(.61+.57*R());
   const b=radial(a,az,r,-.17*r+(.19+.42*R()+.36*f));
   const light=(.73+.34*f+.2*R())*(.95+.27*Math.cos(az)-.08*Math.sin(az));
   const w=.39+.45*r;
   if(near&&j%2===0)log(a,a.clone().lerp(b,.76),.059,.008,4,j);
   spray(a,b,w,.92,light);spray(a,b,w,-.87,light*.95);
   for(let i=0;i<(renderer.software?2:near?5:3);i++){
    const k=(i%2?1:-1),from=a.clone().lerp(b,.12+i*(near?.157:.255));
    const tip=radial(from,az+k*(.33+.66*R()),w*(.39+.28*R()),.18+w*(.08+.32*R()));
    spray(from,tip,w*(.61+.28*R()),k*(.39+R()),light*(.96+.26*R()));
   }
  }
  // A few low fans of undergrowth around the roots.
  for(let j=0;j<(renderer.software?9:22);j++){
   const az=j*2.4+angle,r=.45+R()*radius*.59;
   const a=radial(stem(0),az,r,-.044);
   const light=.84+R()*.5,sz=.26+.56*R();
   for(let k=0;k<3;k++){
    const b=radial(a,az+k*2.1,sz*.52,sz*(.34+.45*R()));
    spray(a,b,sz*.82,.93,light);
   }
  }
  for(const [u,v] of [[-1,-1],[-1,1],[1,1],[-1,-1],[1,1],[1,-1]]){
   shade.push(x+radius*u*1.42,.016,z+radius*v*1.22);uvs.push(u,v);
  }
 }
 for(const [data,material] of [[wood,pineWood],[tips,pineGreen]]){
  const geo=new T.BufferGeometry();
  for(const [key,values,size] of [['position',data.p,3],['color',data.c,3],['uv',data.uv,2],['bend',data.bend,1]])
   if(values)geo.setAttribute(key,new T.Float32BufferAttribute(values,size));
  geo.setIndex(data.ix);geo.computeVertexNormals();geo.computeBoundingSphere();
  const mesh=new T.Mesh(geo,material);mesh.name='vadi-'+(data===tips?'dallar':'govdeler');scene.add(mesh);
 }
 const patch=new T.BufferGeometry();
 patch.setAttribute('position',new T.Float32BufferAttribute(shade,3));
 patch.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
 scene.add(new T.Mesh(patch,new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:'varying vec2 d;void main(){d=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 d;void main(){float r=length(d);gl_FragColor=vec4(.061,.092,.081,.24*(1.-smoothstep(.03,.92,r))+.21*(1.-smoothstep(.03,.27,r)));}'
 })));
}
forestEdges();

const treeCenters=[new T.Vector2(999,999),new T.Vector2(999,999)];
uni.treeCenters={value:treeCenters};
function trees(night){
 pineGreen.color.setHex(night?0x90accb:0xfff5df);
 pineWood.color.setHex(night?0x8296b2:0xfff5ec);
 for(let i=0;i<2;i++){
  const tree=obG.children[i];
  if(!tree){treeCenters[i].set(999,999);continue}
  treeCenters[i].set(tree.position.x,tree.position.z);
  if(decorated.has(tree))continue;
  decorated.add(tree);
  for(const child of tree.children)child.visible=false;
  const n=(i+Math.round(Math.abs(tree.position.z)*3))%4;
  if(!templates[n])templates[n]=pineMesh(n);
  tree.add(templates[n].clone());
 }
}
let current=null;
// The silhouettes follow an independent track over the far ridge. Only the outer
// wing joints flap. They have no presence in the game's obstacle or scoring lists.
const flockData=new T.BufferGeometry(),wings=new Float32Array(5*2*9*3);
flockData.setAttribute('position',new T.BufferAttribute(wings,3).setUsage(T.DynamicDrawUsage));
const flock=new T.Mesh(flockData,new T.MeshBasicMaterial({color:0x262d32,transparent:true,opacity:.84,side:T.DoubleSide,depthWrite:false,fog:false}));
flock.frustumCulled=false;flock.renderOrder=-2;scene.add(flock);
function birds(t,night){
 const phase=(t+5)%27;
 flock.visible=!night&&phase<18;
 if(!flock.visible)return;
 let ptr=0;
 const X=phase*14.5-118,Y=57+Math.sin(phase*.39)*2.2;
 for(let i=0;i<5;i++){
  const x=X-4.55*i,y=Y+(i%2?1:-1)*(1.4+i*1.22)+1.1*Math.sin(.88*t+i*3.7);
  const z=-139-i*3+5*Math.sin(t*.39+i*.84);
  const a=t*5.75+i*2.28,glide=.35+.65*Math.max(0,Math.sin(t*1.31+i*.175));
  const span=1.82+.25*Math.sin(i*41);
  for(let side of [-1,1]){
   const dy=Math.sin(a)*span*.65*glide;
   const drawWing=(xx,yy)=>{wings[ptr++]=x+side*xx*span;wings[ptr++]=y+yy*span;wings[ptr++]=z+side*xx*.55};
   const joint=.22+dy*.43;
   const tip=.17+dy+.07*Math.sin(a-.84);
   drawWing(0,0);drawWing(.5,joint);drawWing(.46,joint-.15);
   drawWing(.5,joint);drawWing(1,tip);drawWing(.46,joint-.15);
   drawWing(0,0);drawWing(.46,joint-.15);drawWing(0,-.135);
  }
 }
 flockData.attributes.position.needsUpdate=true;
}
const moteGeometry=new T.BufferGeometry(),driftPoints=[],phase=[];
for(let i=0;i<160;i++){
 const sign=i%2?-1:1;
 driftPoints.push(sign*(1.65+rand()*8),.33+rand()**1.6*4.85,1.1-rand()*68);
 phase.push(rand()*80);
}
moteGeometry.setAttribute('position',new T.Float32BufferAttribute(driftPoints,3));
moteGeometry.setAttribute('seed',new T.Float32BufferAttribute(phase,1));
uni.pixelScale={value:1};
const motes=new T.Points(moteGeometry,new T.ShaderMaterial({
 uniforms:uni,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
 vertexShader:`
 uniform float clock,night,pixelScale,winter;
 attribute float seed;varying float fade;
 void main(){
  float w=.48+fract(seed)*.83;
  float a=clock*w+seed;
  vec3 p=position+vec3(sin(a)*.47+.19*sin(.63*a),.25*sin(a*1.6)+.12*sin(.41*a),.44*cos(.74*a));
  if(winter>.5){
   p.z=1.-mod(seed*7.31,22.);
   p.x=position.x*.78+.48*sin(a*.58);
   p.y=mod(seed*2.81-clock*(.66+.52*fract(seed)),13.);
  }
  vec4 v=viewMatrix*vec4(p,1.);
  float dist=-v.z;
  float wave=pow(max(0.,.51+.49*sin(a*2.76)),2.);
  fade=smoothstep(2.,4.,dist)*(1.-smoothstep(8.,30.,dist))*(.28+.72*wave)*mix(.5,1.,night);
  if(winter>.5)fade=.86*smoothstep(1.,3.,dist)*(1.-smoothstep(15.,24.,dist));
  gl_Position=projectionMatrix*v;
  gl_PointSize=clamp(pixelScale*(56.+night*112.)/max(1.,dist),2.,28.);
  if(winter>.5)gl_PointSize=clamp(pixelScale*(2.+26./max(2.,dist)),2.,10.);
 }`,
 fragmentShader:`
 uniform float night,winter;varying float fade;
 void main(){
  float r=distance(gl_PointCoord,vec2(.5));
  float glow=.39*exp(-r*8.)+1.-smoothstep(.026,.127,r);
  gl_FragColor=vec4(mix(vec3(1.,.87,.59),vec3(.94,1.,.47),night),fade*glow);
  if(winter>.5)gl_FragColor=vec4(.94,.98,1.,fade*(1.-smoothstep(.13,.49,r)));
 }`
}));
scene.add(motes);

const menu=document.getElementById('menu');
const draw=renderer.render.bind(renderer);
renderer.render=function(S,C){
 // The opaque title screen does not need a GPU pass.
 if(document.hidden===true&&typeof document.visibilityState==='string'&&document.visibilityState==='hidden')return;
 if(menu&&!menu.classList.contains('hide'))return;
 arrowShade();
 const env=readEnv(),night=env==='gece',V=VAL[env];
 if(V)environment(V);
 trees(night);

 if(current!==V&&V){
  current=V;
  hemiL.color.setHex(night?0xc1d6ff:0xfff4e1);hemiL.groundColor.setHex(night?0x706e8b:0xb59473);hemiL.intensity=night?.54:.685;
  moonL.color.setHex(night?0xffdab1:0xffe3b7);moonL.position.set(26,28,15);moonL.intensity=night?.54:.74;
  rimL.color.setHex(night?0x75bcff:0xffcc82);rimL.intensity=night?.34:.42;
 }
 uni.night.value=night?1:0;const seasonal=night?seasonalNight:seasonalDay;
 uni.landscape.value=seasonal?.image?.width?seasonal:(night?dusk:day);
 tufts.visible=!activeSeason;
 uni.aspect.value=C.aspect;uni.clock.value=performance.now()*.001;
 const t=uni.clock.value;
 uni.pixelScale.value=Math.min(2.2,renderer.domElement.height/880);
 const sunGap=.56+.3*Math.sin(t*.57)+.14*Math.sin(t*.94+1.4);
 moonL.intensity=night?.53+.038*Math.sin(t*.83):.65+.16*sunGap;
 rimL.intensity=night?.32+.042*Math.sin(t*.61):.33+.17*sunGap;
 birds(t,night);
 uni.mark.value.set(tgt.visible?tgt.position.x:900,tgt.position.z,tgt.scale.x);
 sled.visible=false;
 sky.visible=false;proc.visible=false;shell.position.copy(C.position);
 draw(S,C);
};
return {finish};
};
