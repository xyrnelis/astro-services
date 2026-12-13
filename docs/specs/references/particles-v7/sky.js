'use strict';
const sky=document.querySelector('#sky'),ctx=sky.getContext('2d',{alpha:true});
const glyphPath=[
'M12 21 C12 9 10 5 6 5 C2 5 2 10 5 12 M12 21 C12 9 14 5 18 5 C22 5 22 10 19 12',
'M3 4 C6 4 7 9 12 9 C17 9 18 4 21 4 M17 15 A5 5 0 1 1 7 15 A5 5 0 1 1 17 15',
'M4 4 Q12 8 20 4 M4 20 Q12 16 20 20 M9 6 V18 M15 6 V18',
'M4 9 Q8 3 16 6 M10 10 A3 3 0 1 1 4 10 A3 3 0 1 1 10 10 M20 15 Q16 21 8 18 M20 14 A3 3 0 1 1 14 14 A3 3 0 1 1 20 14',
'M10 15 A4 4 0 1 1 2 15 A4 4 0 1 1 10 15 C11 11 8 9 9 6 C10 2 17 2 18 6 C19 10 13 16 15 19 Q17 22 22 18',
'M3 7 Q6 7 6 11 V17 M6 11 Q9 4 12 9 V17 M12 11 Q15 4 18 9 V17 Q19 21 22 21 M17 18 Q24 11 21 8 Q19 6 18 10',
'M3 18 H21 M3 14 H8 A5 5 0 1 1 16 14 H21',
'M2 7 Q5 7 5 11 V17 M5 11 Q8 5 11 9 V17 M11 11 Q14 5 17 9 V16 Q17 20 22 18 M19 15 L22 18 L20 21',
'M4 21 L20 5 M13 5 H20 V12 M7 11 L13 17',
'M2 7 Q5 5 7 9 L10 16 Q10 5 14 6 Q17 7 16 13 Q13 20 18 20 Q23 19 20 15 Q18 12 14 15',
'M2 10 L7 6 L11 10 L16 6 L21 10 M2 17 L7 13 L11 17 L16 13 L21 17',
'M5 4 Q13 12 5 20 M19 4 Q11 12 19 20 M2 12 H22'
];
const palettes=['214,200,232','233,219,249','199,163,240','181,197,245'];
const atlas=glyphPath.map((p,i)=>{
 const b=document.createElement('canvas');b.width=b.height=72;
 const g=b.getContext('2d');g.scale(3,3);g.strokeStyle='rgb('+palettes[i%4]+')';g.lineCap='round';g.lineJoin='round';g.lineWidth=1.5;g.stroke(new Path2D(p));return b;
});
const media=matchMedia('(prefers-reduced-motion: reduce)'), pause=document.querySelector('#pause');
const copy={particles:'Знаки дрейфуют, собираются в созвездия и снова расходятся. Курсор может стать одним из узлов.',flow:'Короткие потоки у краёв. В центре остаётся место для формы.',dots:'Тихое звёздное поле: точки и знаки, без соединительных линий.'};
let constellation=[], probes=[], candidates=[], degree=new Uint8Array(0), meshTick=0, component=new Uint16Array(0), cursorLinks=[], anchor=null, cursorFade=0, shownX=0, shownY=0;
const formats={particles:'Соединиться со знаком',flow:'Запустить разлёт',dots:'Запустить разлёт'};
const hints={particles:'Наведи курсор на знак или тапни рядом: ты станешь узлом созвездия.',flow:'Подвигай мышью или тапни по свободному фону.',dots:'Подвигай мышью или тапни по свободному фону.'};
const burst=document.querySelector('#burst'),hint=document.querySelector('#hint');
let w=0,h=0,dpr=1, mode='particles',paused=media.matches, raf=0,last=0,scene=[],t=0,mx=0,my=0,ax=0,ay=0,focus=null;
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const defaults={opacity:45,strength:130,speed:70,size:80,density:75,radius:60,mesh:60};
const knobs=Object.fromEntries(Object.keys(defaults).map(k=>[k,document.getElementById(k)]));
const values={...defaults};
const urlState=new URL(location.href).searchParams;
function writeKnob(k,value){
 const input=knobs[k];const step=+input.step,min=+input.min;
 values[k]=clamp(min+Math.round((value-min)/step)*step,min,+input.max);
 input.value=values[k];document.getElementById('out-'+k).value=values[k]+'%';
 input.setAttribute('aria-valuetext',values[k]+' процентов');
}
for(const k of Object.keys(defaults)){
 const raw=urlState.get(k);writeKnob(k,raw&&Number.isFinite(+raw)?+raw:defaults[k]);
}

function random(seed){let s=seed>>>0;return ()=>((s=(1664525*s+1013904223)>>>0)/4294967296)}
function build(){
 const r=random(52766),mobile=w<690, scale=mobile?.58:1;
 scene=[];constellation=[];probes=[];candidates=[];meshTick=0;cursorLinks=[];cursorFade=0;anchor=null;
 function node(x,y,layer,glyph=-1,bright=false){let n={x,y,layer,glyph,bright,phase:r()*6.28,rate:.65+r()*.9,radius:.48+r()*.72,alpha:.31+r()*.40,dx:0,dy:0,vx:0,vy:0,px:x,py:y};scene.push(n);return n;}
 for(let i=0;i<Math.round((mode==='particles'?213:142)*scale*values.density/100);i++)node(r()*w,r()*h,i%4,-1,i%8===0);
 const hubs=[[.13,.22],[.31,.15],[.77,.17],[.91,.34],[.12,.53],[.22,.72],[.87,.66],[.73,.79],[.06,.84],[.93,.84],[.53,.1],[.47,.72]];
 const mobileHubs=[[.12,.22],[.79,.16],[.09,.61],[.86,.63],[.21,.77],[.76,.81],[.12,.4]];
 if(mode==='particles'){
  // One shared field, not isolated pockets: spread signs across the viewport.
  // Jitter, broad travelling waves and independent local motion keep it organic.
  const count=Math.round((mobile?32:clamp(w*h/17500,52,90))*values.density/100);
  const targetCols=Math.round(Math.sqrt(count*w/h)), cols=clamp(targetCols,4,count);
  const rows=Math.ceil(count/cols), cellX=w/cols,cellY=h/rows;
  const unit=clamp(Math.sqrt(cellX*cellY)/100,.65,1.8);
  for(let i=0;i<count;i++){
   const row=Math.floor(i/cols),col=i%cols;
   const shift=row%2===0?.37:.64;
   const x=clamp((col+shift+(r()-.5)*.84)*cellX,11,w-11);
   const y=clamp((row+.5+(r()-.5)*.92)*cellY,11,h-11);
   const n=node(x,y,i%4,(i*5)%12,true);
   n.order=i;
   n.weave={x:x/w,y:y/h,unit,v:.44+r()*.7,angle:r()*6.28,phase:r()*6.28,reach:17+r()*27,sz:.71+r()*.52};
   constellation.push(n);
  }
  component=new Uint16Array(constellation.length);
  degree=new Uint8Array(constellation.length);
  for(let i=0;i<constellation.length;i++)for(let j=i+1;j<constellation.length;j++){
   const a=constellation[i],b=constellation[j];
   probes.push({i,j,a,b,fade:0,d:0,weight:0,rank:0,bridge:false,phase:r()*6.28,tint:(i+j)%3===0});
  }
 }else{
  const glyphs=[...(mobile?mobileHubs:hubs)];
  if(!mobile)glyphs.push([.33,.82],[.86,.48],[.12,.35],[.66,.25]);
  const amount=Math.round(glyphs.length*values.density/100);
  for(let i=0;i<amount;i++){const [x,y]=glyphs[i]||[.04+r()*.92,.05+r()*.9];node(w*x,h*y,i%4,(i*5)%12,true);}
 }
 if(mode==='flow'){
  for(let i=0;i<Math.round(28*scale);i++){
   const left=i%2===0,x=(left?.03+r()*.29:.70+r()*.28)*w,y=(.10+r()*.80)*h;
   const n=node(x,y,i%4);n.flow=true;n.length=(20+r()*41)*(mobile?.58:1);n.tilt=(left?1:-1)*(.35+r()*.37);
  }
 }
 if(mode==='particles'){
  // Independent, far-background stars: do not touch the mesh's points or seed.
  const sprinkles=random(17749), extras=[];
  const count=Math.round(28*scale);
  for(let i=0;i<count;i++){
   const x=sprinkles()*w,y=sprinkles()*h;
   extras.push({x,y,layer:i%3===0?1:0,glyph:-1,bright:i%3===0,
    phase:sprinkles()*6.28,rate:.47+sprinkles()*.86,radius:.57+sprinkles()*.53,
    alpha:.38+sprinkles()*.3,dx:0,dy:0,vx:0,vy:0,px:x,py:y});
  }
  scene.unshift(...extras);
 }

}
function resize(){w=sky.clientWidth;h=sky.clientHeight;dpr=Math.min(devicePixelRatio||1,w<690?1.5:2);sky.width=Math.round(w*dpr);sky.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);build();draw(0);}
function direction(n,x,y){const dx=n.x-x,dy=n.y-y,d=Math.hypot(dx,dy);return d<.01?[Math.cos(n.phase),Math.sin(n.phase),0]:[dx/d,dy/d,d];}
function kick(x,y){
 if(paused)return;
 const gain=values.strength/100, radius=Math.min(w<690?175:265,w*.47);
 for(const n of scene){const [ux,uy,d]=direction(n,x,y);if(d>radius)continue;
  const speed=(.30+.7*(1-d/radius))*(n.glyph>=0?21:15)*gain;
  n.vx+=ux*speed;n.vy+=uy*speed;
 }
}
function draw(dt){
 if(dt)t+=dt*values.speed/6000;
 ctx.clearRect(0,0,w,h);
 const opacity=values.opacity/100, alpha=a=>clamp(a*opacity,0,1);
 const gain=values.strength/100, mobile=w<690, interaction=anchor&&anchor.until>performance.now()?anchor:focus;
 if(dt){const smooth=1-Math.pow(.92,dt);ax+=(mx-ax)*smooth;ay+=(my-ay)*smooth;}
 for(const n of scene){
  const z=(n.layer+1)/4, disparity=4+z*13, drift=n.glyph>=0?1.7:3.0;
  let tx=0,ty=0;
  const point=interaction;
  if(point&&dt){
   const dx=n.px-point.x,dy=n.py-point.y,d=Math.hypot(dx,dy);
   const range=(mobile?103:165)*values.radius/100, a=clamp(1-d/range,0,1);
   const amp=mode==='particles'?(n.glyph>=0?-19:0):(n.glyph>=0?123:94)*(mode==='dots'?.67:1);
   if(d>.1){tx=dx/d*amp*gain*a*a;ty=dy/d*amp*gain*a*a;}
  }
  if(dt){
   n.vx=(n.vx+(tx-n.dx)*.027*dt)*Math.pow(.86,dt);n.vy=(n.vy+(ty-n.dy)*.027*dt)*Math.pow(.86,dt);
   n.dx=clamp(n.dx+n.vx*dt,-157,157);n.dy=clamp(n.dy+n.vy*dt,-157,157);
  }
  let ox=n.x,oy=n.y;
  if(n.weave){
   const q=n.weave,u=q.unit;
   ox=clamp(n.x+u*(37*Math.sin(t*.43+q.y*8+q.x*3)+24*Math.cos(t*.32+q.x*7)+q.reach*Math.sin(t*q.v+q.phase)),10,w-10);
   oy=clamp(n.y+u*(33*Math.cos(t*.37+q.x*8+q.y*2)+19*Math.sin(t*.41+q.y*8)+q.reach*.8*Math.cos(t*q.v*.84+q.angle)),10,h-10);
  }
  n.px=ox+ax*disparity+n.dx+Math.sin(t*.53+n.phase)*drift*(1+z*.5);
  n.py=oy+ay*disparity+n.dy+Math.cos(t*.46+n.phase)*drift;
 }
 if(mode==='particles'){
  const mesh=values.mesh/100, spacing=Math.sqrt(w*h/Math.max(1,constellation.length));
  const reach=clamp(spacing*(.58+values.radius/100*.56),48,263);
  const nearSize=(mobile?19:31)*values.size/100;
  const root=i=>{while(component[i]!==i){component[i]=component[component[i]];i=component[i]}return i};
  if(!dt||meshTick++%3===0){
   candidates.length=0;degree.fill(0);for(let i=0;i<component.length;i++)component[i]=i;
   for(const p of probes){
    p.weight=0;p.bridge=false;
    const dx=p.b.px-p.a.px,dy=p.b.py-p.a.py,d=Math.hypot(dx,dy);p.d=d;
    if(d>.3&&d<nearSize&&dt){
     const nudge=(1-d/nearSize)*1.25;
     p.a.vx-=dx/d*nudge;p.a.vy-=dy/d*nudge;p.b.vx+=dx/d*nudge;p.b.vy+=dy/d*nudge;
    }
    const breathing=.91+.095*Math.sin(t*.66+p.phase);
    if(d>9&&d<reach*breathing*(.79+mesh*.66)){
     p.rank=d+(Math.sin(t*.81+p.phase)*.08-.11*Number(p.fade>.03))*reach;
     candidates.push(p);
    }
   }
   candidates.sort((a,b)=>a.rank-b.rank);
   function join(p,bridge=false){
    degree[p.i]++;degree[p.j]++;p.bridge=bridge;
    const closeness=clamp(1-p.d/(reach*(.94+mesh*.63)),0,1);
    const wave=.80+.20*Math.sin(t*.83+p.phase);
    p.weight=(bridge?.15:.04)+(bridge?.34:.53)*Math.pow(closeness,.7)*wave;
    if(dt&&p.d>nearSize+9){
     const pull=.042+.09*closeness,dx=p.b.px-p.a.px,dy=p.b.py-p.a.py;
     p.a.vx+=dx/p.d*pull;p.a.vy+=dy/p.d*pull;p.b.vx-=dx/p.d*pull;p.b.vy-=dy/p.d*pull;
    }
   }
   // Sparse bridges link separate branches first. They are distance-limited,
   // so the field can still tear and reconnect on its own.
   if(mesh>.04)for(const p of candidates){
    if(degree[p.i]>=3||degree[p.j]>=3)continue;
    const i=root(p.i),j=root(p.j);
    if(i===j||p.d>reach*(.59+mesh*.83))continue;
    component[j]=i;join(p,true);
   }
   const cap=2+Math.floor(mesh*3.1), allowance=Math.round(constellation.length*(.38+mesh*1.6));
   let total=candidates.reduce((n,p)=>n+Number(p.bridge),0);
   for(const p of candidates){
    if(p.bridge||degree[p.i]>=cap||degree[p.j]>=cap||total>=allowance)continue;
    const local=.87+.12*Math.sin(t*.73+p.phase);
    if(p.d>reach*local*(.7+mesh*.48))continue;
    join(p);total++;
   }
  }
  for(const p of probes){
   if(p.fade<.006&&p.weight===0)continue;
   p.fade=dt?p.fade+(p.weight-p.fade)*(1-Math.pow(.95,dt)):p.weight;
   if(p.fade<.023)continue;
   ctx.strokeStyle='rgba('+(p.tint?'175,196,249':'214,176,248')+','+alpha(p.fade)+')';
   ctx.lineWidth=p.bridge?.79:.69;ctx.beginPath();
   ctx.moveTo(p.a.px,p.a.py);ctx.lineTo(p.b.px,p.b.py);ctx.stroke();
  }
  const pointer=anchor&&anchor.until>performance.now()?anchor:focus;
  const radius=(mobile?107:181)*values.radius/100*(.65+gain*.35);
  if(pointer&&gain>0&&!paused){
   shownX=pointer.x;shownY=pointer.y;
   let near=constellation.map(n=>({n,d:Math.hypot(n.px-shownX,n.py-shownY)})).filter(a=>a.d<radius).sort((a,b)=>a.d-b.d).slice(0,2);
   if(near.length)cursorLinks=near;
   cursorFade+=(Number(near.length>0)-cursorFade)*.22;
  }else cursorFade*=.86;
  if(cursorFade>.025&&gain>0&&!paused){
   for(const {n} of cursorLinks){
    const dist=Math.hypot(n.px-shownX,n.py-shownY);
    const glow=cursorFade*clamp(1-dist/radius,.06,1)*gain;
    if(dist>radius+12)continue;
    ctx.strokeStyle='rgba(233,196,255,'+alpha(.78*glow)+')';
    ctx.lineWidth=1.35;ctx.beginPath();ctx.moveTo(shownX,shownY);ctx.lineTo(n.px,n.py);ctx.stroke();
    ctx.strokeStyle='rgba(229,196,251,'+alpha(.42*glow)+')';ctx.lineWidth=1;ctx.beginPath();ctx.arc(n.px,n.py,13*values.size/100,0,Math.PI*2);ctx.stroke();
   }
   ctx.fillStyle='rgba(236,209,255,'+alpha(.55*cursorFade*gain)+')';ctx.beginPath();ctx.arc(shownX,shownY,2.4,0,Math.PI*2);ctx.fill();
  }
 }
 for(const n of scene){
  const pulse=.5+.5*Math.sin(t*n.rate+n.phase), z=(n.layer+1)/4,x=n.px,y=n.py;
  if(n.flow){const q=n.length,a=n.tilt+.19*Math.sin(t*.8+n.phase);
   ctx.strokeStyle='rgba(185,153,225,'+alpha(.10+.20*pulse)+')';ctx.lineWidth=.7;ctx.beginPath();
   ctx.moveTo(x,y);ctx.quadraticCurveTo(x-q*.55,y-q*a*.88,x-q,y-q*a);ctx.stroke();}
  if(n.glyph>=0){
   const flash=Math.pow(pulse,2);
   const size=((mobile?12:15)+z*(mobile?7:10))*(n.weave?n.weave.sz:1)*(0.94+.14*flash)*values.size/100;
   if(n.weave){ctx.fillStyle='rgba(194,152,242,'+alpha(.016+flash*.056)+')';ctx.beginPath();ctx.arc(x,y,size*(.39+.08*flash),0,Math.PI*2);ctx.fill();}
   ctx.globalAlpha=alpha(.46+.34*flash+.10*z);
   ctx.drawImage(atlas[n.glyph],x-size/2,y-size/2,size,size);ctx.globalAlpha=1;
  } else {
   const flash=Math.pow(pulse,2.1),rad=n.radius*(.68+z*.46)*(.69+flash*.61);
   if(n.bright){ctx.fillStyle='rgba(206,165,251,'+alpha(.020+flash*.128)+')';ctx.beginPath();ctx.arc(x,y,rad*(2.5+1.5*flash),0,Math.PI*2);ctx.fill();}
   ctx.fillStyle='rgba('+palettes[n.layer]+','+alpha(n.alpha*(.36+.72*flash))+')';ctx.beginPath();ctx.arc(x,y,rad,0,Math.PI*2);ctx.fill();
  }
 }
}
function frame(now){raf=0;if(paused||document.hidden)return;let dt=last?Math.min((now-last)/16.667,2):0;if(!last||now-last>=12){draw(dt);last=now;}start();}
function start(){if(!paused&&!document.hidden&&!raf)raf=requestAnimationFrame(frame);}
function setPaused(value){paused=value;pause.setAttribute('aria-pressed',String(value));pause.textContent=value?'Включить движение':'Пауза';burst.disabled=value;hint.textContent=value?'Движение выключено. Его можно включить вручную.':hints[mode];if(raf&&value){cancelAnimationFrame(raf);raf=0;}last=0;focus=null;anchor=null;cursorFade=0;if(value)draw(0);start();}
addEventListener('resize',resize,{passive:true});
addEventListener('pointermove',e=>{if(paused||e.pointerType==='touch')return;if(e.target.closest?.('.settings')){focus=null;anchor=null;mx=my=0;return;}anchor=null;focus={x:e.clientX,y:e.clientY};mx=(e.clientX/w-.5)*2;my=(e.clientY/h-.5)*2;},{passive:true});
document.documentElement.addEventListener('pointerleave',()=>{focus=null;mx=my=0;});
addEventListener('blur',()=>{focus=null;mx=my=0;});
addEventListener('pointerdown',e=>{
 if(paused||e.target.closest('button,input,a,.plate,.settings'))return;
 if(mode==='particles')anchor={x:e.clientX,y:e.clientY,until:performance.now()+1650};
 else kick(e.clientX,e.clientY);
},{passive:true});
burst.addEventListener('click',()=>{
 if(mode==='particles'){
  const n=constellation[Math.floor(constellation.length*.39)];
  if(n)anchor={x:clamp(n.px-30,10,w-10),y:clamp(n.py+43,10,h-10),until:performance.now()+2100};
 }else for(const [x,y] of [[.16,.24],[.24,.70],[.81,.26],[.84,.77]])kick(w*x,h*y);
});
pause.addEventListener('click',()=>setPaused(!paused));
media.addEventListener('change',e=>setPaused(e.matches));
document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden&&raf){cancelAnimationFrame(raf);raf=0;}else start();});
function setMode(next){
 mode=next;
 knobs.mesh.closest('.setting').hidden=mode!=='particles';
 for(const b of document.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
 document.querySelector('#description').textContent=copy[mode];
 burst.textContent=formats[mode];hint.textContent=paused?'Движение выключено. Его можно включить вручную.':hints[mode];
 focus=null;build();draw(0);
}
for(const button of document.querySelectorAll('[data-mode]'))button.addEventListener('click',()=>setMode(button.dataset.mode));
const status=document.querySelector('#status'),shareUrl=document.querySelector('#share-url');
function clearShare(){status.textContent='';shareUrl.hidden=true;}
let rebuildFrame=0;
for(const [k,input] of Object.entries(knobs))input.addEventListener('input',()=>{
 writeKnob(k,+input.value);clearShare();
 if(k==='density'){
  if(!rebuildFrame)rebuildFrame=requestAnimationFrame(()=>{rebuildFrame=0;build();draw(0);});
 }else if(paused)draw(0);
});
document.querySelector('#copy').addEventListener('click',async()=>{
 const url=new URL(location.href);url.search='';url.hash='';
 url.searchParams.set('mode',mode);
 for(const [k,v] of Object.entries(values))url.searchParams.set(k,v);
 clearShare();
 try{await navigator.clipboard.writeText(url.href);status.textContent='Ссылка скопирована.';}
 catch{shareUrl.value=url.href;shareUrl.hidden=false;shareUrl.focus();shareUrl.select();status.textContent='Скопируй выделенную ссылку.';}
});
document.querySelector('#reset').addEventListener('click',()=>{
 for(const [k,v] of Object.entries(defaults))writeKnob(k,v);
 const url=new URL(location.href);
 for(const key of [...Object.keys(defaults),'mode'])url.searchParams.delete(key);
 history.replaceState(null,'',url);
 clearShare();setMode('particles');status.textContent='Настройки сброшены.';
});
resize();
const savedMode=urlState.get('mode');
if(Object.hasOwn(copy,savedMode))setMode(savedMode);
else burst.textContent=formats[mode];
setPaused(paused);
