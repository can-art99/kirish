/* Canvas fallback for devices where WebGL is disabled. The original scene graph,
   projection, camera and animated positions are the only geometry input. */
(function(T){
if(typeof WebGLRenderingContext!=='undefined' || typeof WebGL2RenderingContext!=='undefined'){
 const probe=document.getElementById('c');
 if(probe.getContext('webgl2',{antialias:true})||probe.getContext('webgl',{antialias:true}))return;
}
const cache=new WeakMap();
function sampler(map){
 if(!map||!map.image||!map.image.width)return null;
 if(cache.has(map))return cache.get(map);
 const c=document.createElement('canvas'),n=c.width=c.height=Math.min(1024,map.image.width);
 const g=c.getContext('2d');g.drawImage(map.image,0,0,n,n);
 const result={p:g.getImageData(0,0,n,n).data,n};
 cache.set(map,result);return result;
}
// Reuse one graded strip per theme instead of resampling grass and grit
// for every pixel on every frame in the canvas fallback.
const strips=new WeakMap();
function meadow(photo,u,split){
 if(strips.has(photo))return strips.get(photo);
 const grass=sampler(u.grass.value),path=sampler(u.pathTex.value);
 if(!grass||!path)return null;
 const c=document.createElement('canvas'),w=c.width=960,h=c.height=448;
 const g=c.getContext('2d'),night=u.night.value;
 g.drawImage(photo,0,split*photo.height,photo.width,(1-split)*photo.height,0,0,w,h);
 const pixels=g.getImageData(0,0,w,h),data=pixels.data;
 for(let y=0;y<h;y++){
  const t=y/h,fade=Math.min(1,t*7),zoom=1/(t+.14);
  const v=Math.floor(410*zoom)%grass.n;
  for(let x=0;x<w;x++){
   const p=(y*w+x)*4,dx=x/w-.51-.014*Math.sin(zoom*1.37);
   const column=Math.floor((dx*zoom*890+51200))%grass.n;
   const j=4*(v*grass.n+column);
   const edge=Math.abs(dx)*zoom+(grass.p[j+1]-142)*.00058;
   const dirt=Math.max(0,Math.min(1,(.102-edge)*21));
   const strength=fade*(night?.38:.52);
   for(let k=0;k<3;k++){
    const rgb=grass.p[j+k]*(1-dirt)+path.p[j+k]*dirt;
    const albedo=night?rgb*[.36,.48,.74][k]+[2,5,15][k]:rgb;
    data[p+k]=data[p+k]*(1-strength)+strength*albedo;
   }
  }
 }
 g.putImageData(pixels,0,0);
 strips.set(photo,c);return c;
}
// A reduced set of moving layers for the software renderer. The scenery and
// all atmosphere drawing precede the same depth-tested target and bow.
function atmosphere(g,u,X,Y,W,H,w,h,vp){
 const night=u.night.value,t=u.clock.value,cloud=u.weather.value.image;
 const wave=.5+.31*Math.sin(.57*t)+.17*Math.sin(.94*t+1.4);
 if(cloud?.width){
  g.save();g.beginPath();g.rect(0,0,w,Math.max(0,Y+H*(night?.385:.266)));g.clip();
  for(let j=0;j<2;j++){
   const span=W*(j?.54:.79),depth=H*(j?.235:.31);
   const shift=(W*(.24+t*(j?.0083:.004)))%span;
   g.globalAlpha=(night?.086:.23)*(j?1.1:.77);
   for(let x=X+shift-span;x<w;x+=span)g.drawImage(cloud,x,Y+H*(j?.125:.027),span,depth);
  }
  g.restore();
 }
 if(night){
  g.save();g.fillStyle='#fffde9';
  for(let i=0;i<96;i++){
   let x=X+W*(.19+.58*((i*.61803)%1)),y=Y+H*(.048+.229*(.5+.5*Math.sin(i*24.3)));
   g.globalAlpha=.43+.41*Math.sin(i*14+t*(1+.6*Math.cos(i)));
   g.fillRect(x,y,1.35,1.35)
  }
  g.restore();
 }
 const sun=g.createRadialGradient(X+W*(night?.365:.814),Y+H*(night?.159:.216),0,X+W*(night?.365:.814),Y+H*(night?.159:.216),.24*W);
 sun.addColorStop(0,night?'rgba(139,195,255,'+(.13+.19*wave)+')':'rgba(255,219,146,'+(.22+.28*wave)+')');
 sun.addColorStop(1,'rgba(235,215,143,0)');g.fillStyle=sun;g.fillRect(0,0,w,h);
 for(const o of u.treeCenters.value){
  if(o.x>90)continue;
  const center=new T.Vector3(o.x,0,o.y).applyMatrix4(vp);
  const edge=new T.Vector3(o.x+1.78,0,o.y).applyMatrix4(vp),rx=Math.abs(edge.x-center.x)*w*.5;
  if(center.z>=1||rx<1||rx>w)continue;
  g.save();g.translate(w*.5*(1+center.x),h*.5*(1-center.y));g.scale(rx,rx*.25);
  const shade=g.createRadialGradient(0,0,.045,0,0,1);
  shade.addColorStop(0,'#1510096b');shade.addColorStop(1,'#15100900');
  g.fillStyle=shade;g.fillRect(-1,-1,2,2);g.restore();
 }
 if(night){
  g.save();
  for(let i=0;i<28;i++){
   const x=(i%2?-1:1)*(1.9+Math.abs(4*Math.sin(i*52)))+.48*Math.sin(t+i);
   const y=1.2+Math.cos(i*.82)+.21*Math.sin(i+1.21*t);
   const p=new T.Vector3(x,y,1-2.45*i).applyMatrix4(vp);
   if(p.z>=1||p.x< -1||p.x>1)continue;
   const a=.48+.4*Math.cos(i*1.9+2.68*t);
   g.globalAlpha=a;g.fillStyle='#fffda0';g.shadowColor='#ffc14d';g.shadowBlur=6;
   g.beginPath();g.arc(.5*w*(1+p.x),.5*h*(1-p.y),1+a,0,6.29);g.fill();
  }
  g.restore();
 }
}

T.WebGLRenderer=class Software{
 constructor({canvas,alpha}){
  this.domElement=canvas||document.createElement('canvas');
  this.software=true;this.alpha=!!alpha;this.g=this.domElement.getContext('2d',{willReadFrequently:true,alpha:this.alpha});
  this.capabilities={getMaxAnisotropy:()=>1};this.ratio=1;this.projected=new WeakMap();
 }
 setClearColor(){}
 setPixelRatio(r){this.ratio=r}
 setSize(w,h){
  const scale=Math.min(this.ratio,Math.sqrt(840000/(w*h)));
  this.w=this.domElement.width=Math.ceil(w*scale);this.h=this.domElement.height=Math.ceil(h*scale);
  this.depth=new Float32Array(this.w*this.h);
 }
 render(scene,camera){
  if(!this.alpha&&document.getElementById('menu')&&!document.getElementById('menu').classList.contains('hide'))return;
  const w=this.w,h=this.h,g=this.g,zbuf=this.depth;
  scene.updateMatrixWorld();camera.updateMatrixWorld();
  const vp=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  const shell=scene.children.find(m=>m.material?.uniforms?.landscape&&m.geometry.type==='SphereGeometry');
  const u=shell?.material.uniforms,photo=u?.landscape.value.image,night=u?.night.value;
  g.clearRect(0,0,w,h);
  if(photo?.width){
   const dir=camera.getWorldDirection(new T.Vector3());
   const dx=Math.atan2(dir.x,-dir.z),dy=Math.asin(dir.y);
   const W=Math.max(w*1.14,h*.76),split=night?.621:.574;
   const horizon=Math.max(.19*h,Math.min(.78*h,h*.509+dy*h*.63));
   const H=Math.max((horizon+.036*h)/split,W*.53);
   const X=Math.max(w-W,Math.min(0,w*.5-W*(.51+dx*.52))),Y=horizon-split*H;
   g.drawImage(photo,0,0,photo.width,photo.height*split,X,Y,W,split*H+.4);
   const field=u.winter?.value?null:meadow(photo,u,split);
   if(field)g.drawImage(field,X,horizon,W,h-horizon);
   else g.drawImage(photo,0,photo.height*split,photo.width,photo.height*(1-split),X,horizon,W,h-horizon);
   atmosphere(g,u,X,Y,W,H,w,h,vp)
  }
  if(!this.alpha&&!photo){g.fillStyle='#253242';g.fillRect(0,0,w,h)}
  // Grounding on low-power devices, using the projected centre of the group's base.
  const mark=u?.mark.value;
  if(mark&&Math.abs(mark.x)<50){
   const pt=new T.Vector3(mark.x,0,mark.y).applyMatrix4(vp);
   const edge=new T.Vector3(mark.x+mark.z*2,0,mark.y).applyMatrix4(vp);
   const rx=Math.abs(edge.x-pt.x)*w*.5;
   if(pt.z<1&&rx>1&&rx<w){
    g.save();g.translate(w*(1+pt.x)*.5,h*(1-pt.y)*.5);g.scale(rx,.19*rx);
    const fill=g.createRadialGradient(0,0,.1,0,0,1);
    fill.addColorStop(0,'#160e065f');fill.addColorStop(1,'#160e0600');g.fillStyle=fill;g.fillRect(-1,-1,2,2);g.restore();
   }
  }
  const frame=g.getImageData(0,0,w,h),px=frame.data;
  zbuf.fill(1);
  const M=new T.Matrix4(),NM=new T.Matrix3(),normal=new T.Vector3();
  const light=new T.Vector3(.68,.68,.46).normalize();
  const fr=new T.Frustum().setFromProjectionMatrix(vp);
  scene.traverseVisible(o=>{
   if(!o.isMesh||o.isInstancedMesh||o.material.isShaderMaterial||!o.material.visible||(o.frustumCulled&&!fr.intersectsObject(o)))return;
   const mat=o.material,geo=o.geometry,{position:p,uv,color,normal:n}=geo.attributes;
   if(!p||!mat.color||mat.opacity<.05)return;
   M.multiplyMatrices(vp,o.matrixWorld);NM.getNormalMatrix(o.matrixWorld);
   const me=M.elements,c=mat.color,id=geo.index?.array;
   let verts=this.projected.get(p);
   if(!verts){verts=new Float32Array(8*p.count);this.projected.set(p,verts)}
   const tex=sampler(mat.map),useC=color&&mat.vertexColors;
   const cloud=night?.77:1;
   for(let i=0;i<p.count;i++){
    let x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=i*8;
    if(u&&geo.attributes.bend){
     const wave=Math.sin(1.53*u.clock.value+x*.32+y*.42+z*.24);
     x+=.077*wave*geo.attributes.bend.getX(i);y+=.031*wave*geo.attributes.bend.getX(i);
    }
    const iw=1/(me[3]*x+me[7]*y+me[11]*z+me[15]);
    verts[k]=w*.5*(1+(me[0]*x+me[4]*y+me[8]*z+me[12])*iw);
    verts[k+1]=h*.5*(1-(me[1]*x+me[5]*y+me[9]*z+me[13])*iw);
    verts[k+2]=iw<=0?2:(me[2]*x+me[6]*y+me[10]*z+me[14])*iw;
    let l=1;
    if(n&&!mat.isMeshBasicMaterial){normal.fromBufferAttribute(n,i).applyMatrix3(NM).normalize();l=(.57+.74*Math.max(0,normal.dot(light)))*cloud}
    verts[k+3]=c.r*l*(useC?color.getX(i):1);
    verts[k+4]=c.g*l*(useC?color.getY(i):1);
    verts[k+5]=c.b*l*(useC?color.getZ(i):1)*(night?1.16:1);
    if(uv&&tex){verts[k+6]=uv.getX(i);verts[k+7]=1-uv.getY(i)}
   }
   const V=verts,num=id?id.length:p.count;
   for(let j=0;j<num;j+=3){
    const a=8*(id?id[j]:j),b=8*(id?id[j+1]:j+1),d=8*(id?id[j+2]:j+2);
    if(V[a+2]>1||V[b+2]>1||V[d+2]>1)continue;
    const ax=V[a],ay=V[a+1],bx=V[b],by=V[b+1],cx=V[d],cy=V[d+1];
    let minx=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),maxx=Math.min(w-1,Math.max(ax,bx,cx));
    let miny=Math.max(0,Math.ceil(Math.min(ay,by,cy))),maxy=Math.min(h-1,Math.max(ay,by,cy));
    if(maxx<minx||maxy<miny)continue;
    const den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(den)<.001)continue;
    const da=(by-cy)/den,db=(cy-ay)/den;
    for(let y=miny;y<=maxy;y++){
     let f=da*(minx-cx)+(cx-bx)*(y-cy)/den,s=db*(minx-cx)+(ax-cx)*(y-cy)/den;
     for(let x=minx;x<=maxx;x++,f+=da,s+=db){
      let t=1-f-s;if(f<-.00001||s<-.00001||t<-.00001)continue;
      const k=y*w+x,z=f*V[a+2]+s*V[b+2]+t*V[d+2];
      if(z>zbuf[k]||z< -1)continue;
      let r=255,green=255,blue=255,opacity=mat.opacity;
      if(tex&&uv){
       const u=f*V[a+6]+s*V[b+6]+t*V[d+6],v=f*V[a+7]+s*V[b+7]+t*V[d+7];
       const l=4*(Math.floor((u-Math.floor(u))*tex.n)+Math.floor((v-Math.floor(v))*tex.n)*tex.n);
       opacity*=tex.p[l+3]/255;if(opacity<Math.max(.05,mat.alphaTest||0))continue;
       r=tex.p[l];green=tex.p[l+1];blue=tex.p[l+2];
      }
      const q=k*4,left=1-opacity;
      px[q]=r*opacity*(f*V[a+3]+s*V[b+3]+t*V[d+3])+px[q]*left;
      px[q+1]=green*opacity*(f*V[a+4]+s*V[b+4]+t*V[d+4])+px[q+1]*left;
      px[q+2]=blue*opacity*(f*V[a+5]+s*V[b+5]+t*V[d+5])+px[q+2]*left;
      px[q+3]=255;if(mat.depthWrite)zbuf[k]=z;
     }
    }
   }
  });
  g.putImageData(frame,0,0);
 }
}
})(THREE);
