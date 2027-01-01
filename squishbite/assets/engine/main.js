class TreatDisplay{
 constructor(cv,sim,im,quality=0){
  this.cv=cv;this.ctx=cv.getContext('2d');this.s=sim;this.pix=sim.id==='pixel';
  this.fx=[];this.last=0;this.press=0;
  this.original=im;
  const n=this.n=this.pix?Math.min(960,Math.max(320,cv.width)):quality||Math.min(600,Math.max(390,cv.width));
  const off=document.createElement('canvas');off.width=off.height=n;this.work=off;
  const q=this.q=off.getContext('2d',{willReadFrequently:true});
  q.imageSmoothingEnabled=!this.pix;q.drawImage(im,0,0,n,n);
  const data=q.getImageData(0,0,n,n).data;
  let l=n,r=0,t=n,b=0;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(data[(y*n+x)*4+3]>165){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
  let scale=n*.782/Math.max(r-l,b-t);
  q.clearRect(0,0,n,n);q.drawImage(im,(n-(l+r+1)*scale)*.5,(n-(t+b+1)*scale)*.5,n*scale,n*scale);
  this.skin=q.getImageData(0,0,n,n).data;this.out=q.createImageData(n,n);
  this.dent=new Float32Array(sim.NL*sim.NL);
  if(this.pix)this.preparePixels();
 }
 // Keep color samples at display resolution. Only motion and jam use coarse grids.
 preparePixels(){
  const n=this.n,sim=this.s,N=sim.NL-1;
  this.pxIn=new Uint32Array(this.skin.buffer);
  this.pxOut=new Uint32Array(this.out.data.buffer);
  this.cellMap=new Uint16Array(n*n);
  this.gridIndex=new Uint16Array(n);this.gridMix=new Float32Array(n);
  this.gooIndex=new Uint8Array(n);this.jam=new Uint32Array(128*128);
  this.motionX=new Float32Array(sim.NL*sim.NL);this.motionY=new Float32Array(sim.NL*sim.NL);
  this.cut=new Uint8Array(sim.cells.length+1);
  const lut=new Uint8Array(n);
  for(let x=0;x<n;x++){
   const u=((x+.5)/n-.5)/.583,v=u/(.684*1.15*2)+.5;
   const gx=Math.max(.001,Math.min(N-.001,N*v));
   this.gridIndex[x]=gx|0;this.gridMix[x]=gx-(gx|0);
   this.gooIndex[x]=(64+u*64)|0;lut[x]=Math.max(0,Math.min(95,96*v))|0
  }
  const ids=sim.cellAt;
  for(let y=0,k=0;y<n;y++)for(let x=0;x<n;x++,k++){
   const a=this.skin[k*4+3];
   if(a<=105){this.pxIn[k]=0;continue}
   this.skin[k*4+3]=255;
   const i=lut[n-1-y]*96+lut[x];
   this.cellMap[k]=ids[i]||ids[i+1]||ids[i-1]||ids[i+96]||ids[i-96]||0
  }
  // Build packed colors in the host's byte order.
  this.colors=new Uint32Array(new Uint8Array([
   139,21,79,255,189,16,79,255,229,24,83,255,
   255,52,99,255,255,114,138,255,255,226,189,255
  ]).buffer)
 }
 drawPixels(){
  const s=this.s,n=this.n,nl=s.NL,src=this.pxIn,dst=this.pxOut,g=s.q_g;
  const mx=this.motionX,my=this.motionY,dep=this.dent,scale=.583*n;
  const cut=this.cut,full=s.units===s.maxUnits,broken=s.units>0,jam=this.jam,colors=this.colors;
  if(broken){
   for(let j=0;j<s.cells.length;j++)cut[j+1]=+(s.cells[j].group.state===2);
   for(let q=0;q<g.length;q++){
    const m=g[q];
    if(m<=.024){jam[q]=0;continue}
    const i=(q&127),j=127-(q>>7);
    const l=.51+(g[q+1]-g[q-1]+g[q+128]-g[q-128])*3+.14*Math.sin(i*.41+j*.32+15*m)+.13*Math.cos(j*.37-11*m)+.18*Math.cos(.24*i-.175*j+Math.sin(i*.23)+m*11)+.078*Math.sin(j*.49+i*.44);
    jam[q]=colors[l<.19?1:l<.52?2:l<.77?3:l<.88?4:5]
   }
  }
  for(let i=0;i<mx.length;i++){
   mx[i]=-Math.tanh(s.n_dx[i]*3)*scale*.245;
   my[i]=Math.tanh(s.n_dy[i]*3)*scale*.245-dep[i]*.047*scale
  }
  const idx=this.gridIndex,mix=this.gridMix,goo=this.gooIndex,cell=this.cellMap;
  for(let j=0,k=0;j<n;j++){
   const y=n-1-j,base=idx[y]*nl,fy=mix[y],oy=1-fy,row=goo[y]*128;
   let prev=-1,ux=0,uy=0,vx=0,vy=0,h=0,dh=0;
   for(let i=0;i<n;i++,k++){
    if(full){dst[k]=jam[row+goo[i]];continue}
    const a=base+idx[i];
    if(prev!==a){
     prev=a;const b=a+1,c=a+nl,d=c+1;
     ux=mx[a]*oy+mx[c]*fy;vx=mx[b]*oy+mx[d]*fy-ux;
     uy=my[a]*oy+my[c]*fy;vy=my[b]*oy+my[d]*fy-uy;
     h=dep[a]*oy+dep[c]*fy;dh=dep[b]*oy+dep[d]*fy-h
    }
    const fx=mix[i],X=(i+.5+ux+vx*fx)|0,Y=(j+.5+uy+vy*fx)|0;
    const p=Y*n+X,rgba=X>=0&&Y>=0&&X<n&&Y<n?src[p]:0;
    if(rgba&&(!broken||!cut[cell[p]])){
     dst[k]=rgba;
     const dent=h+fx*dh;
     if(dent>.01){
      const f=1-.23*dent,t=k*4,a=this.out.data;
      a[t]*=f;a[t+1]*=f;a[t+2]*=f
     }
    }else dst[k]=broken?(jam[row+goo[i]]||(rgba?colors[0]:0)):0
   }
  }
 }
 tap(x,y){
  this.press++;this.fx.push({x,y,born:this.s.time,i:this.press});
 }
 heart(ctx,x,y,r,color){
  ctx.save();ctx.translate(x,y);ctx.scale(r/9,r/9);
  const bits=['0110110','1111111','1111111','0111110','0011100','0001000'];
  for(let j=0;j<6;j++)for(let i=0;i<7;i++)if(bits[j][i]==='1'){
   ctx.fillStyle=i===1&&j===1?'#fffeef':j>=3?'#c92162':color;
   ctx.fillRect(2*i-7,2*j-6,2.15,2.15);
  }ctx.restore()
 }
 draw(){
  const n=this.n,c=this.ctx,s=this.s,dx=s.n_dx,dy=s.n_dy,nl=s.NL,w=this.cv.width;
  const hi=this.out.data,src=this.skin,g=s.q_g,isPixel=this.pix,mm=1/(n*.583);
  const N=nl-1,unit=1/(.684*1.15*2),scale=n*.583,dep=this.dent;
  const dt=Math.min(.06,Math.max(0,s.time-this.last));this.last=s.time;
  for(let k=0;k<dep.length;k++){
   const raw=Math.min(1,Math.max(0,-s.n_e[k]-.38*s.n_M[k]));
   dep[k]+=(raw-dep[k])*(1-Math.exp(-dt*31));
  }
  if(isPixel)this.drawPixels();
  else for(let j=0;j<n;j++){
   const y=(.5*n-j-.5)*mm;
   const gy=Math.max(.001,Math.min(N-.001,N*(y*unit+.5))),iy=gy|0,fy=gy-iy;
   for(let i=0;i<n;i++){
    const x=(i+.5-n*.5)*mm,k=4*(j*n+i);
    const gx=Math.max(.001,Math.min(N-.001,N*(x*unit+.5))),ix=gx|0,fx=gx-ix;
    const a=iy*nl+ix,b=a+1,d=a+nl,e=d+1,aa=(1-fx)*(1-fy),bb=fx*(1-fy),dd=(1-fx)*fy,ee=fx*fy;
    const h=dep[a]*aa+dep[b]*bb+dep[d]*dd+dep[e]*ee;
    const u=dx[a]*aa+dx[b]*bb+dx[d]*dd+dx[e]*ee,v=dy[a]*aa+dy[b]*bb+dy[d]*dd+dy[e]*ee;
    const X=i-Math.tanh(u*3)*scale*.245,Y=j+Math.tanh(v*3)*scale*.245-h*.047*scale;
    hi[k+3]=0;
     if(X<0||Y<0||X>=n-1||Y>=n-1)continue;
     const xi=X|0,yi=Y|0,p=4*(yi*n+xi);
     if(!src[p+3])continue;
     const rx=X-xi,ry=Y-yi,ca=(1-rx)*(1-ry),cb=rx*(1-ry),cc=(1-rx)*ry,cd=rx*ry;
     const slope=((dep[b]-dep[a])*(1-fy)+(dep[e]-dep[d])*fy)*.86-((dep[d]-dep[a])*(1-fx)+(dep[e]-dep[b])*fx);
     const light=Math.max(.49,Math.min(1.21,1-.44*h-1.1*slope));
     for(let z=0;z<3;z++)hi[k+z]=(ca*src[p+z]+cb*src[p+z+4]+cc*src[p+z+n*4]+cd*src[p+z+n*4+4])*light;
     hi[k+3]=src[p+3];continue
   }
  }
  if(isPixel&&w===n)c.putImageData(this.out,0,0);
  else{
   this.q.putImageData(this.out,0,0);
   c.clearRect(0,0,w,w);c.imageSmoothingEnabled=!isPixel;c.drawImage(this.work,0,0,w,w);
  }
  c.save();c.scale(w,w);
  if(isPixel){
   for(let a of s.cells){
    if(!a.fr||a.fr.age>1.25)continue;
    let r=(1-a.fr.age/1.25)*(.013+(a.i%4)*.005);
    if(r<.004)continue;
    let x=.5+.583*a.x,y=.5-.583*a.y;
    c.fillStyle=['#fff5e1','#ffc34f','#ff95c0','#ff4b7a'][a.i%4];c.fillRect(x-r,y-r,r*2,r*2);c.fillStyle='#fff8';c.fillRect(x-r,y-r,r*1.5,r*.4);
   }
   for(const b of s.pearls)if(!b.burst){
    const x=.5+.583*b.x,y=.5-.583*b.y,r=.583*b.r;
    c.fillStyle='#44115c';c.fillRect(x-r*.8,y-r*.64,r*1.6,1.22*r);
    this.heart(c,x,y-r*.06,r*1.24,'#ffdf50');
   }
  }
  this.fx=this.fx.filter(p=>s.time-p.born<1.05);
  for(const p of this.fx){
   const f=(s.time-p.born)/1.05;if(f<0)continue;
   c.globalAlpha=Math.min(1,(1-f)*3);
   const x=.5+p.x*.583,y=.5-p.y*.583;
   if(isPixel){
    this.heart(c,x+.10*Math.sin(p.i*12.9)*f,y-.084-.37*f,.068*Math.min(1,.18+f*8,3-3*f),'#ff5682');
    for(let j=0;j<12;j++){let a=j*2.399+p.i,d=.04+.31*f;
     c.fillStyle=['#ffe978','#ff6f9b','#ffffff','#63eeff'][j%4];let r=.016*(1-f);
     c.fillRect(x+Math.cos(a)*d,y+Math.sin(a)*d-.19*f+.24*f*f,r,r)
    }
   }else{
    for(let j=0;j<4;j++){
     const a=p.i*8.2+j*1.67,px=x+(.09+.16*f)*Math.cos(a),py=y+(.09+.16*f)*Math.sin(a)-.17*f;
     c.save();c.translate(px,py);c.rotate(Math.sin(a)*(.22+f));c.scale(.018*Math.sin(Math.PI*f),.018*Math.sin(Math.PI*f));
     c.beginPath();c.moveTo(0,1);c.bezierCurveTo(-2,-.25,-.7,-1.6,0,-.65);c.bezierCurveTo(.7,-1.6,2,-.25,0,1);c.fillStyle=j%2?'#ffe9c6':'#e3455b';c.fill();
     c.setLineDash([.15,.14]);c.strokeStyle='#fff8';c.lineWidth=.11;c.stroke();c.restore()
    }
   }
  }
  c.restore();
 }
}

class CakeCanvas{
 constructor(canvas){
  this.cv=canvas;this.ctx=canvas.getContext('2d');this.gl={deleteTexture(){},isContextLost:()=>false};this.tSha={};
  this.m=document.createElement('canvas');this.m.width=this.m.height=128;this.mctx=this.m.getContext('2d');this.px=this.mctx.createImageData(128,128);
 }
 async load(){
   const img=new Image();this.img={skin:img};
   await new Promise((ok,no)=>{img.onload=ok;img.onerror=no;img.src=PICTURES[this.key+'_skin']});
 }
 setSim(s){
   this.sim=s;const im=this.img.skin;
   const tmp=document.createElement('canvas');tmp.width=tmp.height=512;const cx=tmp.getContext('2d',{willReadFrequently:true});cx.drawImage(im,0,0,512,512);
   const d=cx.getImageData(0,0,512,512).data;
   let l=512,t=512,r=0,b=0;
   for(let y=0;y<512;y++)for(let x=0;x<512;x++)if(d[(y*512+x)*4+3]>164){l=Math.min(l,x);r=Math.max(r,x);b=Math.max(b,y);t=Math.min(t,y)}
   this.width=512*1.346/Math.max(r-l,b-t);this.left=-this.width*(l+r)/1024;this.top=-this.width*(b+t)/1024;
 }
 draw(){
   const s=this.sim,ctx=this.ctx,w=this.cv.width,S=w*.583;
   const pop=s.id==='pop',ice=s.id==='crystal',T=s.cellTex,g=s.q_g,d=this.px.data;
   ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,w);
   ctx.setTransform(S,0,0,S,w/2,w/2);
   const cake=()=>ctx.drawImage(this.img.skin,this.left,this.top,this.width,this.width);
   if(!s.units){cake();return}
   for(let i=0;i<16384;i++){
     const k=4*i,h=g[i];if(h<.014){d[k+3]=0;continue}
     const u=(i%128)/64-1,v=(i>>7)/64-1;
     let x=(g[i-1]-g[i+1])*14,y=(g[i-128]-g[i+128])*14;
     let warp=(u+v)*16+h*13+Math.sin(v*15)*1.4+Math.cos(u*12+h*8);
     x+=.20*Math.sin(warp);y+=.19*Math.cos(warp*.8-u*4);
     for(const t of s.fs){
       const du=u-t.x,dv=v-t.y,f=t.F*Math.exp(-(du*du+dv*dv)*33);
       x-=du*f*15;y-=dv*f*15;
     }
     const len=Math.sqrt(1+x*x+y*y),a=Math.max(0,(.82-.33*x+.46*y)/len),f=Math.pow(Math.min(1,a),40),e=Math.min(1,h*8);
     const m=.5+.5*Math.sin(warp),rim=1-Math.min(1,(h-.014)*24);
     let light=pop?35*(a>.73)+151*(a>.954):ice?85*a+196*f+38*m+rim*47:68*a+42*f+32*m;
     d[k]=143+light*.86+36*(1-e)+24*a;d[k+1]=(pop?0:ice?-32:31)+light+26*(1-e);d[k+2]=(pop?13:ice?55:62)+light+15*(1-e);d[k+3]=Math.min(255,(h-.014)*32000);
   }
   this.mctx.putImageData(this.px,0,0);
   ctx.save();ctx.scale(1,-1);ctx.drawImage(this.m,-.947,-.947,1.894,1.894);ctx.restore();
   const poly=c=>{ctx.beginPath();for(const p of c.poly)ctx.lineTo(p.x*.684,-p.y*.684);ctx.closePath()};
   for(const c of s.cells){
     if(c.group.state===2)continue;
     ctx.save();let dx=s.lat(s.n_dx,...c.s),dy=s.lat(s.n_dy,...c.s);
     ctx.translate(dx,-dy);
     if(c.group.state===1){poly(c);ctx.clip();cake();ctx.globalCompositeOperation='source-atop';ctx.fillStyle='#ebbfffbb';ctx.fill();ctx.strokeStyle='#fff8';ctx.lineWidth=.009;ctx.stroke()}
     else {ctx.translate(c.w[0],-c.w[1]);ctx.scale(1.028,1.028);ctx.translate(-c.w[0],c.w[1]);poly(c);ctx.clip();cake()}
     ctx.restore();
   }
   for(const c of s.cells){
     let i=c.i*4;if(!c.fr||T[i+4097]>.84)continue;
     ctx.save();ctx.translate(c.x,-c.y);ctx.rotate(-T[i+2]);const k=c.fr.scale*(1-T[i+4097]*.7);ctx.scale(k,k);ctx.translate(-c.w[0],c.w[1]);
     ctx.globalAlpha=Math.max(.04,.84-T[i+4097]);poly(c);ctx.clip();cake();ctx.globalCompositeOperation='source-atop';ctx.fillStyle=ice?'#e9bdff77':'#ffddac55';ctx.fill();ctx.restore();
   }
   for(const p of s.crumbs){
     if(!p.on)continue;
     ctx.fillStyle=ice?'#ffeaff':pop?'#ffea00':'#ffe4bc';ctx.beginPath();ctx.moveTo(p.x-p.r,-p.y);ctx.lineTo(p.x,-p.y-p.r);ctx.lineTo(p.x+p.r,-p.y+p.r*.5);ctx.closePath();ctx.fill()
   }
   for(const p of s.pearls){
     if(p.burst||!(p.r>0))continue;
     const grad=ctx.createRadialGradient(p.x-.32*p.r,-p.y-.4*p.r,0,p.x,-p.y,p.r);grad.addColorStop(0,'white');grad.addColorStop(.26,pop?'#ff5':'#ecabff');grad.addColorStop(1,pop?'#ff8c00':'#7538c4');
     ctx.fillStyle=grad;ctx.beginPath();ctx.arc(p.x,-p.y,p.r,0,Math.PI*2);ctx.fill();
   }
 }
}

// 网页入口：沿用 v6 的固定步进、动态分辨率、有效触点与上下文恢复。
(function(){
'use strict';
const $=id=>document.getElementById(id),pad=$('pad'),q=QUALITY,audio=TrialSound;
const points=new Map(),film=new Map(),steps=document.querySelectorAll('#layers span');
let cv=$('c'),R,s,L,box,active,prepared=null,building=null,epoch=0;
let covered=false,hidden=document.hidden,busy=false,lost=false,failed=false,last=0,acc=0,raf=0,tier=0;
let preparation=0,quietUntil=0,timer=0,recoveries=0,slow=0,ticks=0,elapsed=0;
let phase=-1,hint=-1,start=0,stamp=0;
const counters={draw:0,ms:0,n:0,frames:[],warming:0,first:0,swaps:0};
const debug=/[?&]test=1/.test(location.search);
function pauseWork(){return covered||busy||hidden||lost||failed||!s}
function wake(){if(!raf&&!pauseWork())raf=requestAnimationFrame(frame)}
function layout(){
 const w=innerWidth,h=innerHeight;if(!w||!h||hidden)return;
 const top=Math.max(Platform.safe.top,h*.046,Math.min(54,h*.074)),bot=Math.max(Platform.safe.bottom,Math.min(40,h*.051));
 const room=h-top-bot,side=Math.min(w,room/1.48,635),mid=top+room*.477;
 const css=document.documentElement.style;
 for(const e of [['size',side],['unit',side*.01],['head',(top+mid-side*.5)*.5],['mid',mid],['foot',(mid+side*.5+h-bot)*.5-.012*side]])
  css.setProperty('--'+e[0],e[1]+'px');
 box=pad.getBoundingClientRect();
 const px=Math.min(devicePixelRatio||1,q.dpr[tier]),n=Math.min(q.maxSide,Math.round(box.width*px)),scale=n/box.width;
 const fixed=Math.min(q.maxSide,Math.round(box.width*Math.min(devicePixelRatio||1,q.dpr[0])));
 const surface=$('fresh');
 const surfaceSide=special?.pix?Math.min(1260,Math.round(box.width*Math.min(devicePixelRatio||1,3))):fixed;
 if(surface.width!==surfaceSide||surface.height!==surfaceSide)surface.width=surface.height=surfaceSide;
 if(special?.pix&&special.n!==Math.min(960,Math.max(320,surfaceSide))){
  special=new TreatDisplay(surface,s,special.original)
 }
 if(cv.width!==fixed||cv.height!==fixed)cv.width=cv.height=fixed;
 L={W:w*scale,H:h*scale,w:n,h:n,cx:(box.left+box.width/2)*scale,cy:(box.top+box.height/2)*scale,ox:box.left*scale,oy:(h-box.bottom)*scale,S:n*.583};
 wake();
}
function feedback(){
 const state=Play.state(s);
 if(phase!==state.stage){
  phase=state.stage;steps.forEach((b,i)=>{b.className=i<phase?'done':i===phase?'active':''});
 }
 if(hint!==state.tip){hint=state.tip;$('tip').textContent=hint}
 if(state.star)Book.award(s.id);
}
function cancel(){
 for(const id of points.keys())s.up(id,true);
 points.clear();film.clear();if(s){s.filmOnly=null;s.events.length=0}
 audio.stop();cancelAnimationFrame(raf);raf=last=acc=elapsed=ticks=slow=0;
 clearTimeout(preparation);preparation=0;
}
function fail(e){
 busy=false;failed=true;cancel();
 $('message').textContent=/WebGL2|浮点画布|画布创建/.test(String(e))?'当前浏览器无法绘制糖心，请换浏览器试试':String(e.message||'这一袋没装好').slice(0,85);
 $('retry').hidden=false;$('status').hidden=false;
 console.error(e.stack||e); delete document.body.dataset.loading;
}
function slotFor(id,sim,sound,res){return {id,sim,sound,res}}
function dispose(slot){
 if(!slot||!R||lost||slot.res.original)return;
 for(const t of new Set(Object.values(slot.res.img).concat(Object.values(slot.res.tSha))))R.gl.deleteTexture(t);
}
let special=null;
function showFrame(){
 if(special)special.draw();else R.draw(L);
}
function bind(slot){
 special=null;
 if(slot.id==='pixel'||slot.id==='yarn'){
    const surface=$('fresh');
    if(slot.id==='pixel'&&box){
     const side=Math.min(1260,Math.round(box.width*Math.min(devicePixelRatio||1,3)));
     if(surface.width!==side)surface.width=surface.height=side
    }
    special=new TreatDisplay(surface,slot.sim,slot.res.original);
    return;
 }
 R.img=slot.res.img;R.tSha=slot.res.tSha;R.setSim(slot.sim);R.swell=0;
}
function createSim(id,shapes){
 window.SHAPES=shapes;
 return makeSim(id,ITEMS[id].seed);
}
async function load(id,old){
 const token=epoch;
 const shape=loadItem(id);
 if(id==='pixel'||id==='yarn'){
  const im=new Image();
  const done=new Promise((ok,no)=>{im.onload=ok;im.onerror=no;im.src=PICTURES[id+'_skin']});
  const [_,__,sound]=await Promise.all([done,shape,audio.prepare(ITEMS[id])]);
  const shapes=window.SHAPES;
  return slotFor(id,old||createSim(id,shapes),sound,{shapes,original:im});
 }
 if(!R){
   const probe=document.createElement('canvas');
   try{ R=new Renderer(probe); }
   catch(e){R=new CakeCanvas(cv)}
   if(R.cv===probe){probe.id='c';probe.width=cv.width;probe.height=cv.height;cv.replaceWith(probe);cv=probe;setupContextEvents()}
 }
 // 首次编译在部分手机上偏慢，不挤占音频解码的限时。
 const sounds=audio.prepare(ITEMS[id]);
 const engine=R;
 await shape;
 if(epoch!==token)return null;
 const shapes=window.SHAPES;
 const renderer=Object.create(engine);
 renderer.key=id;renderer.img={};renderer.tSha={};
 await renderer.load();
 if(epoch!==token)return null;
 const sound=await sounds;
 if(epoch!==token)return null;
 return slotFor(id,old||createSim(id,shapes),sound,{img:renderer.img,tSha:renderer.tSha,shapes});
}
function prime(){
 return;
 const id=ORDER[(ORDER.indexOf(active.id)+1)%ORDER.length],token=epoch;
 const launch=async()=>{
  let next;
  if(id===active.id){
   next=slotFor(id,createSim(id,active.res.shapes),active.sound,active.res);
  }else next=await load(id);
  if(!next||token!==epoch)return;
  prepared=next;
  // 空闲时把下一只真正绘进离屏目标。保留屏幕当前一帧和当前模拟，不创建第二上下文。
  const warm=()=>{
   preparation=0;if(token!==epoch||prepared!==next)return;
   if(pauseWork()||points.size||film.size||performance.now()<quietUntil){
    if(!hidden&&!lost)preparation=setTimeout(warm,260);
    return;
   }
   const oldCl=R.cl.slice(),swell=R.swell;
   try{
    bind(next);next.sim.pack();R.draw(L,false,true);
    next.warm=true;counters.warming++;
   }finally{
    bind(active);R.cl=oldCl;R.clS=s;R.swell=swell;
   }
  };
  next.prepare=warm;preparation=setTimeout(warm,45);
 };
 building=launch().catch(e=>{if(debug)console.warn('预备失败',String(e))}).then(()=>{building=null});
}
function queueNext(){return;
 if(!active||preparation||pauseWork())return;
 if(prepared){if(!prepared.warm)preparation=setTimeout(prepared.prepare,70);return}
 preparation=setTimeout(()=>{
  preparation=0;if(pauseWork())return;
  if(points.size||film.size||performance.now()<quietUntil){queueNext();return}
  prime();
 },435);
}
async function select(id,restore){
 if(busy||!ITEMS[id]||lost)return false;
 cancel();busy=true;failed=false;document.body.dataset.loading='1';
 const token=++epoch;
 $('retry').hidden=true;
 if(!s){$('message').textContent='正在准备蛋糕…';$('status').hidden=false}
 try{
  let slot=null;
  if(prepared&&prepared.id===id&&!restore){slot=prepared;counters.swaps++}
  else if(active&&active.id===id&&!restore)slot=slotFor(id,createSim(id,active.res.shapes),active.sound,active.res);
  else slot=await load(id,restore?s:null);
  if(!slot||token!==epoch)return false;
  if(prepared&&prepared.res!==slot.res&&(!active||prepared.res!==active.res))dispose(prepared);
  prepared=null;
  if(active&&active.res!==slot.res)dispose(active);
  active=slot;s=slot.sim;
  audio.select(slot.sound);bind(slot);
  phase=hint=-1;$('title').textContent=document.title=ITEMS[id].name;Book.title(ITEMS[id],id);feedback();
  layout();s.pack();if(!hidden)showFrame();
  if(!special&&R.gl.isContextLost())throw Error('绘图中断');
  delete document.body.dataset.loading;busy=false;pad.dataset.ready='yes';$('reset').disabled=false;$('status').hidden=true;
  if(!counters.first)counters.first=performance.now();
  start=performance.now();queueNext();wake();return true;
 }catch(e){if(token===epoch)fail(e);return false}
}
function frame(t){
 raf=0;if(pauseWork())return;
 if(last&&t-last<1000/q.fps-1.4){wake();return}
 const ms=last?Math.max(0,t-last):1000/q.fps;last=t;
 const h=1/120,begin=performance.now();
 acc+=Math.min(.05,ms*.001);
 const n=Math.max(1,Math.min(6,Math.floor(acc/h+.25)));acc=Math.max(-h*.5,acc-h*n);
 for(let k=0;k<n;k++)s.step(h,k,n);
 s.pack();const mid=performance.now();
 feedback();showFrame();
 audio.events(s);
 if(s.events.some(e=>e.t==='glass'||e.t==='crust'||e.t==='grind'||e.t==='pop'||e.t==='crack'||e.t==='snap'&&!ITEMS[s.id].flesh.rise)&&t-stamp>112){
  stamp=t;Book.pulse();
 }
 s.events.length=0;
 if(debug){
  const end=performance.now();counters.ms=mid-begin;counters.draw=end-mid;counters.n++;
  if(points.size&&counters.frames.length<5000)counters.frames.push([ms,mid-begin,end-mid,tier]);
 }
 if(points.size&&t-start>q.warmMs){
  elapsed+=ms;ticks++;
  if(elapsed>=q.windowMs){
   slow=1000*ticks/elapsed<q.slow?slow+1:0;
   if(slow>=q.windows&&tier<q.dpr.length-1){tier++;layout();slow=0}
   ticks=elapsed=0;
  }
 }
 if(film.size||points.size||s.fingers.size||s.time-(s.busyT||0)<(s.kind===2?16:ITEMS[s.id].flesh.rise?Math.max(4,4.7/ITEMS[s.id].flesh.rise):q.rest))wake();
 else{last=acc=0;audio.stop()}
}
function action(id,e,down){
 if(pauseWork())return;
 let x=(e.clientX-box.left-box.width*.5)/(.583*box.width),y=(box.top+box.height*.5-e.clientY)/(.583*box.width);
 if(down&&Math.max(Math.abs(x),Math.abs(y))>.88)return;
 if(down&&(points.size+film.size>=q.maxTouches||points.has(id)||film.has(id)))return;
 if(!down&&!points.has(id)&&!film.has(id))return;
 if(down||film.has(id)){
  if(!s.hit(x,y)){
   if(down)film.set(id,{x,y,F:.9,rays:[x*7+y*13]});
   else{film.get(id).x=x;film.get(id).y=y}
   s.filmOnly=film;wake();return;
  }
  film.delete(id);down=true;
 }
 x=Math.max(-.82,Math.min(.82,x));y=Math.max(-.82,Math.min(.82,y));
 if(down){
  if(s.down(id,x,y)===false)return;
  if(special)special.tap(x,y);Play.mark(s);Book.touch(s.id);window.tapped?.(e.clientX,e.clientY);
  points.set(id,{x,y,start:performance.now()});audio.unlock(false);wake();
 }else{
  const f=points.get(id);
  s.action.path+=Math.min(.21,Math.hypot(x-f.x,y-f.y));f.x=x;f.y=y;s.move(id,x,y);
 }
}
function up(id,cancelled){
 if(film.delete(id)){wake();return}
 const f=points.get(id);if(!points.delete(id))return;
 if(!cancelled)s.action.release=Math.max(s.action.release,(performance.now()-f.start)/1000);
 s.up(id,cancelled);
 if(!cancelled)audio.unlock(true);
 quietUntil=performance.now()+390;
 if(!points.size){audio.motion(0);queueNext()}
 wake();
}
if(window.PointerEvent){
 pad.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;e.preventDefault();
  try{pad.setPointerCapture(e.pointerId)}catch(ignore){}
  action(e.pointerId,e,true);
 });
 pad.addEventListener('pointermove',e=>{
  const a=e.getCoalescedEvents&&e.getCoalescedEvents();
  if(a&&a.length)for(const c of a)action(e.pointerId,c,false);else action(e.pointerId,e,false);
 });
 for(const n of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(n,e=>up(e.pointerId,n!=='pointerup'));
}else{
 for(const n of ['touchstart','touchmove','touchend','touchcancel'])pad.addEventListener(n,e=>{
  e.preventDefault();for(let i=0;i<e.changedTouches.length;i++){
   const a=e.changedTouches[i];if(n==='touchstart'||n==='touchmove')action(a.identifier,a,n==='touchstart');
   else up(a.identifier,n==='touchcancel');
  }
 },{passive:false});
}
pad.addEventListener('touchend',()=>{if(!pauseWork())audio.unlock(true)},{passive:true});
pad.addEventListener('contextmenu',e=>e.preventDefault());
function hide(){hidden=true;cancel();audio.pause()}
function show(){hidden=document.hidden;if(!pauseWork()){audio.resume();layout();queueNext();wake()}}
window.addEventListener('pagehide',hide);window.addEventListener('pageshow',show);
document.addEventListener('visibilitychange',()=>document.hidden?hide():show());
window.addEventListener('blur',()=>{cancel();wake()});
window.addEventListener('resize',layout);
function setupContextEvents(){cv.addEventListener('webglcontextlost',e=>{
 e.preventDefault();lost=true;epoch++;busy=false;cancel();audio.pause();active=prepared=null;
 $('message').textContent='正在恢复…';$('status').hidden=false;
 timer=setTimeout(()=>{if(lost)fail(Error('画布创建失败'))},3700);
});
cv.addEventListener('webglcontextrestored',async()=>{
 lost=false;clearTimeout(timer);R=null;
 if(++recoveries>2){fail(Error('画布创建失败'));return}
 if(await select(s?s.id:CURRENT,!!s))show();
});
}
$('retry').onclick=()=>{if(lost)location.reload();else{recoveries=0;select(s?s.id:CURRENT,!!s).then(show)}};
function reset(){return select(s?s.id:CURRENT)}
$('reset').onclick=reset;
$('next').hidden=ORDER.length<2;
$('next').onclick=()=>select(ORDER[(ORDER.indexOf(s.id)+1)%ORDER.length]);
window.Toy={select,reset,layout,warn:Book.warn,cover(v){covered=v;if(v)cancel();else show()},get current(){return s&&s.id}};
if(debug)window.__g={get sim(){return s},get stats(){return counters},get audio(){return audio.stats},
 get gl(){return R.gl},get warm(){return prepared&&prepared.warm},get idle(){return !raf},get touch(){return points.size}};
layout();Book.boot().then(select).catch(fail);
})();
