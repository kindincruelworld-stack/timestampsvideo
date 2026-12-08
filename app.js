'use strict';
const $=s=>document.querySelector(s),pad=(n,l=2)=>String(n).padStart(l,'0'),sleep=()=>new Promise(r=>setTimeout(r));
const MUX='https://cdn.jsdelivr.net/npm/mp4-muxer@5/build/mp4-muxer.mjs'; // for production, vendor this file locally
const MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAY=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const FMT={'Year only':'{YYYY}','Month Year (JAN 2020)':'{MMM} {YYYY}','Month Year (long)':'{MMMM} {YYYY}','MM/YYYY':'{MM}/{YYYY}','DD/MM/YYYY':'{DD}/{MM}/{YYYY}','MM/DD/YYYY':'{MM}/{DD}/{YYYY}','ISO YYYY-MM-DD':'{YYYY}-{MM}-{DD}','DD MMM YYYY':'{DD} {MMM} {YYYY}','MMMM D, YYYY':'{MMMM} {D}, {YYYY}','Weekday + date':'{ddd}, {DD} {MMM} {YYYY}','Ordinal date':'{Do} {MMMM} {YYYY}','HH:MM:SS':'{HH}:{mm}:{ss}','HH:MM':'{HH}:{mm}','HH:MM:SS.ms':'{HH}:{mm}:{ss}.{ms}','12-hour AM/PM':'{hh}:{mm}:{ss} {A}','Date + clock (stacked)':'{DD} {MMM} {YYYY}\\n{HH}:{mm}:{ss}','Day counter':'DAY {DOY} OF 365'};
const FONTS=['Courier Prime','Special Elite','JetBrains Mono','Space Mono','Roboto Mono','Orbitron','Share Tech Mono','Playfair Display','Cinzel','Inter','Montserrat','Bebas Neue'];
const RES={720:2/3,1080:1,2160:2};
const EASE={linear:x=>x,in:x=>x**3,out:x=>1-(1-x)**3,inout:x=>x<.5?4*x**3:1-(-2*x+2)**3/2,expo:x=>x===0?0:x===1?1:x<.5?2**(20*x-10)/2:(2-2**(-20*x+10))/2};
const TW={cut:0,roll:.12,flip:.14,fade:.14,type:.25};

const DEF={fmt:'Year only',tpl:'{YYYY}',start:'1995-01-01T00:00:00',end:'2026-01-01T00:00:00',step:1,trans:'cut',ease:'out',hs:1,he:2,dur:8,
 sound:'mech',vol:80,pitch:0,amode:'change',bpm:240,chime:true,
 font:'Courier Prime',size:300,weight:700,ls:0,lh:1.2,upper:false,color:'#ffffff',stroke:0,sc:'#000000',glow:0,shadow:false,
 bgt:'solid',bg:'#000000',bg2:'#222244',dim:100,blur:0,grain:false,vig:false,scan:false,bar:false,cap:'',ratio:'9:16',res:1080,fps:30};
const PRESETS={'Viral Black & White Typewriter':{},
 'Split-Flip Airport Board':{fmt:'DD MMM YYYY',tpl:'{DD} {MMM} {YYYY}',start:'2020-01-01T00:00:00',end:'2026-12-08T00:00:00',trans:'flip',ease:'inout',font:'Roboto Mono',size:150,color:'#f5c518',bg:'#111111',sound:'quartz'},
 'Retro Green LED Countdown':{fmt:'HH:MM:SS',tpl:'{HH}:{mm}:{ss}',start:'2026-01-01T00:10:00',end:'2026-01-01T00:00:00',ease:'linear',font:'Orbitron',size:200,color:'#39ff14',glow:30,scan:true,sound:'digital',dur:10},
 'Cinematic Serif Memory':{fmt:'Month Year (long)',tpl:'{MMMM} {YYYY}',start:'2005-01-01T00:00:00',end:'2026-12-01T00:00:00',trans:'fade',ease:'in',font:'Playfair Display',size:120,weight:400,vig:true,grain:true,sound:'grand',dur:12},
 'Minimalist Daylight':{fmt:'DD/MM/YYYY',tpl:'{DD}/{MM}/{YYYY}',start:'2024-01-01T00:00:00',end:'2026-12-08T00:00:00',trans:'roll',ease:'inout',font:'Inter',size:130,color:'#111111',bg:'#f6f4ef',sound:'soft'},
 'High-Speed Decade Warp':{start:'1900-01-01T00:00:00',end:'2050-01-01T00:00:00',step:1,ease:'expo',font:'Bebas Neue',size:520,weight:400,dur:6,hs:.5,he:1.5}};
let S={...DEF},T=0,play=null,customBuf=null,bgImg=null;

/* ---------- format engine ---------- */
function fmt(d){
 const h=d.getHours(),doy=Math.floor((d-new Date(d.getFullYear(),0,0))/864e5),n=d.getDate();
 const m={YYYY:d.getFullYear(),YY:pad(d.getFullYear()%100),MMMM:MON[d.getMonth()],MMM:MON[d.getMonth()].slice(0,3),MM:pad(d.getMonth()+1),DD:pad(n),D:n,
  Do:n+((n%100>=11&&n%100<=13)?'th':['th','st','nd','rd'][n%10]||'th'),dddd:DAY[d.getDay()],ddd:DAY[d.getDay()].slice(0,3),
  HH:pad(h),hh:pad(h%12||12),mm:pad(d.getMinutes()),ss:pad(d.getSeconds()),ms:pad(d.getMilliseconds(),3),A:h<12?'AM':'PM',DOY:doy};
 const s=S.tpl.replace(/\{(\w+)\}/g,(x,k)=>k in m?m[k]:x).replace(/\\n/g,'\n');
 return S.upper?s.toUpperCase():s;
}
const isYearOnly=()=>!/\{(MM|MMM|MMMM|D|DD|Do|DOY|dddd|ddd|HH|hh|mm|ss|ms)\}/.test(S.tpl);
function prog(t){
 if(t<=S.hs)return 0;if(t>=S.dur-S.he)return 1;
 return EASE[S.ease]((t-S.hs)/Math.max(.001,S.dur-S.hs-S.he));
}
function strAt(t){
 const a=new Date(S.start).getTime(),b=new Date(S.end).getTime(),p=prog(t);
 const d=new Date(p>=1?b:a+(b-a)*p);
 if(isYearOnly()&&S.step>1){const y0=new Date(S.start).getFullYear(),dir=b>=a?1:-1;d.setFullYear(y0+dir*Math.floor(Math.abs(d.getFullYear()-y0)/S.step)*S.step)}
 return fmt(d);
}
function prevAt(t,cur,tw){
 if(!tw)return[cur,1];
 for(let k=1;k<=6;k++){const p=strAt(t-k*tw/6);if(p!==cur)return[p,(k-.5)/6]}
 return[cur,1];
}

/* ---------- renderer ---------- */
let grainC;
function grainTile(){
 if(grainC)return grainC;
 grainC=document.createElement('canvas');grainC.width=grainC.height=256;
 const g=grainC.getContext('2d'),d=g.createImageData(256,256);
 for(let i=0;i<d.data.length;i+=4){d.data[i]=d.data[i+1]=d.data[i+2]=Math.random()*255;d.data[i+3]=255}
 g.putImageData(d,0,0);return grainC;
}
function draw(x,W,H,t){
 const s=Math.min(W,H)/1080;
 // background
 if(S.bgt==='image'&&bgImg){
  x.fillStyle=S.bg;x.fillRect(0,0,W,H);const r=Math.max(W/bgImg.width,H/bgImg.height);
  x.filter=`brightness(${S.dim}%) blur(${S.blur*s}px)`;
  x.drawImage(bgImg,(W-bgImg.width*r)/2,(H-bgImg.height*r)/2,bgImg.width*r,bgImg.height*r);x.filter='none';
 }else{
  let g=S.bg;
  if(S.bgt==='linear')g=x.createLinearGradient(0,0,0,H);
  if(S.bgt==='radial')g=x.createRadialGradient(W/2,H/2,0,W/2,H/2,Math.hypot(W,H)/2);
  if(typeof g!=='string'){g.addColorStop(0,S.bg);g.addColorStop(1,S.bg2)}
  x.fillStyle=g;x.fillRect(0,0,W,H);
 }
 // text (fixed-width digit slots = zero jitter)
 const fs=S.size*s;
 x.font=`${S.weight} ${fs}px "${S.font}", monospace`;x.textAlign='center';x.textBaseline='middle';
 const dw=Math.max(...[...'0123456789'].map(c=>x.measureText(c).width))+S.ls*s;
 const put=(ch,cx,cy,a=1,sy=1)=>{
  x.save();x.globalAlpha=a;x.translate(cx,cy);x.scale(1,sy);
  if(S.glow){x.shadowColor=S.color;x.shadowBlur=S.glow*s}else if(S.shadow){x.shadowColor='rgba(0,0,0,.6)';x.shadowBlur=20*s;x.shadowOffsetY=6*s}
  x.fillStyle=S.color;x.fillText(ch,0,0);
  if(S.stroke){x.shadowBlur=0;x.lineWidth=S.stroke*s;x.strokeStyle=S.sc;x.strokeText(ch,0,0)}
  x.restore();
 };
 const cur=strAt(t),[prv,q]=prevAt(t,cur,TW[S.trans]),L=cur.split('\n'),PL=prv.split('\n');
 L.forEach((ln,li)=>{
  const pl=[...(PL[li]||ln)],cy=H/2+(li-(L.length-1)/2)*fs*S.lh,chars=[...ln];
  const w=chars.map(c=>/\d/.test(c)?dw:x.measureText(c).width+S.ls*s);
  let cx=W/2-w.reduce((a,b)=>a+b,0)/2;
  chars.forEach((c,i)=>{
   const px=cx+w[i]/2,pc=pl[i]??c;cx+=w[i];
   if(c===pc||q>=1||S.trans==='cut')return put(c,px,cy);
   if(S.trans==='roll'){const e=1-(1-q)**2;x.save();x.beginPath();x.rect(px-w[i]/2-2,cy-fs*.55,w[i]+4,fs*1.1);x.clip();put(pc,px,cy-e*fs,1-e);put(c,px,cy+(1-e)*fs,e);x.restore()}
   else if(S.trans==='fade'){put(pc,px,cy,1-q);put(c,px,cy,q)}
   else if(S.trans==='flip'){q<.5?put(pc,px,cy,1,Math.max(.02,1-2*q)):put(c,px,cy,1,Math.max(.02,2*q-1))}
   else put(q*chars.length>i?c:pc,px,cy);
  });
 });
 // overlays
 if(S.cap){x.save();x.globalAlpha=.6;x.fillStyle=S.color;x.font=`400 ${fs*.16}px "${S.font}", monospace`;x.fillText(S.cap,W/2,H/2+(L.length/2)*fs*S.lh+fs*.2);x.restore()}
 if(S.bar){x.fillStyle=S.color;x.globalAlpha=.8;x.fillRect(0,H-8*s,W*prog(t),8*s);x.globalAlpha=1}
 if(S.vig){const g=x.createRadialGradient(W/2,H/2,Math.min(W,H)*.3,W/2,H/2,Math.hypot(W,H)/2);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.65)');x.fillStyle=g;x.fillRect(0,0,W,H)}
 if(S.scan){x.fillStyle='rgba(0,0,0,.25)';for(let y=0;y<H;y+=4*s)x.fillRect(0,y,W,2*s)}
 if(S.grain){x.save();x.globalAlpha=.1;x.globalCompositeOperation='overlay';x.fillStyle=x.createPattern(grainTile(),'repeat');const ox=(t*7919)%256,oy=(t*6113)%256;x.translate(-ox,-oy);x.fillRect(ox,oy,W,H);x.restore()}
}

/* ---------- procedural clock audio ---------- */
const mkOut=(ctx,dest)=>{const g=ctx.createGain(),c=ctx.createDynamicsCompressor();g.connect(c);c.connect(dest);return g};
function burst(ctx,out,w,{f,q=1,type='bandpass',dur=.03,g=1}){
 if(!ctx._nb){const b=ctx.createBuffer(1,ctx.sampleRate*.2,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;ctx._nb=b}
 const s=ctx.createBufferSource(),fl=ctx.createBiquadFilter(),e=ctx.createGain();
 s.buffer=ctx._nb;fl.type=type;fl.frequency.value=f;fl.Q.value=q;
 e.gain.setValueAtTime(g,w);e.gain.exponentialRampToValueAtTime(1e-4,w+dur);
 s.connect(fl).connect(e).connect(out);s.start(w);s.stop(w+dur+.02);
}
function tone(ctx,out,w,{f,type='sine',dur=.05,g=1}){
 const o=ctx.createOscillator(),e=ctx.createGain();o.type=type;o.frequency.value=f;
 e.gain.setValueAtTime(g,w);e.gain.exponentialRampToValueAtTime(1e-4,w+dur);
 o.connect(e).connect(out);o.start(w);o.stop(w+dur+.02);
}
function tick(ctx,out,w,i,g){
 const r=2**(S.pitch/12);
 ({mech:()=>{burst(ctx,out,w,{f:4200*r,q:2,dur:.018,g});tone(ctx,out,w,{f:2600*r,dur:.012,g:g*.3})},
  quartz:()=>burst(ctx,out,w,{f:(i%2?1400:1900)*r,q:3,dur:.04,g:g*1.2}),
  grand:()=>{tone(ctx,out,w,{f:(i%2?150:190)*r,dur:.18,g});burst(ctx,out,w,{f:600*r,type:'lowpass',dur:.05,g:g*.6})},
  digital:()=>tone(ctx,out,w,{f:2400*r,type:'square',dur:.035,g:g*.35}),
  type:()=>{burst(ctx,out,w,{f:2500*r,type:'lowpass',dur:.04,g});tone(ctx,out,w,{f:120*r,dur:.05,g:g*.8})},
  soft:()=>tone(ctx,out,w,{f:500*r,dur:.025,g:g*.6}),
  custom:()=>{if(!customBuf)return;const s=ctx.createBufferSource(),e=ctx.createGain();s.buffer=customBuf;s.playbackRate.value=r;e.gain.value=g;s.connect(e).connect(out);s.start(w)}}[S.sound]||(()=>{}))();
}
function ticks(){
 const r=[];if(S.sound==='mute')return r;
 if(S.amode==='bpm'){for(let t=S.hs;t<S.dur-S.he;t+=60/S.bpm)r.push(t);return r}
 let last=strAt(0),lt=-1;
 for(let i=1,N=Math.round(S.dur*120);i<=N;i++){const t=i/120,s=strAt(t);if(s!==last){last=s;if(t-lt>=.04){r.push(t);lt=t}}} // >25 ticks/s are thinned
 return r;
}
function schedule(ctx,out,offset,from=0){
 const tk=ticks(),v=S.vol/100;out.gain.value=1;
 tk.forEach((t,i)=>{if(t>=from){const dense=(tk[i+1]-t<.08)||(t-(tk[i-1]??-1)<.08);tick(ctx,out,offset+t,i,v*(dense?.55:1))}});
 if(S.chime&&S.dur-S.he>=from)[880,1318,1760].forEach((f,i)=>tone(ctx,out,offset+S.dur-S.he,{f,dur:2.2-i*.4,g:v*.35/(i+1)}));
}

/* ---------- preview ---------- */
const pv=$('#pv'),px=pv.getContext('2d');
function dims(m,r=1){const[w,h]={'9:16':[1080,1920],'16:9':[1920,1080],'1:1':[1080,1080],'4:5':[1080,1350]}[S.ratio];return[Math.round(w*m*r/2)*2,Math.round(h*m*r/2)*2]}
async function fontReady(){try{await document.fonts.load(`${S.weight} 40px "${S.font}"`)}catch{}}
function redraw(){
 const[w,h]=dims(.5);if(pv.width!==w||pv.height!==h){pv.width=w;pv.height=h}
 draw(px,w,h,T);$('#scrub').value=T/S.dur*1000;$('#tl').textContent=T.toFixed(1)+'s / '+S.dur+'s';
}
function stop(){if(!play)return;cancelAnimationFrame(play.raf);play.ctx.close();play=null;$('#pp').textContent='▶ Play'}
function start(){
 if(play)return stop();if(T>=S.dur-.01)T=0;
 const ctx=new AudioContext(),out=mkOut(ctx,ctx.destination),t0=T,w0=ctx.currentTime+.06;
 schedule(ctx,out,w0-t0,t0);play={ctx};$('#pp').textContent='❚❚ Pause';
 const loop=()=>{T=Math.min(S.dur,Math.max(t0,t0+ctx.currentTime-w0));redraw();if(T>=S.dur)return stop();play.raf=requestAnimationFrame(loop)};loop();
}
$('#pp').onclick=start;
$('#scrub').oninput=e=>{stop();T=e.target.value/1000*S.dur;redraw()};

/* ---------- export ---------- */
const status=(m,p)=>{$('#st').textContent=m;if(p!=null)$('#prog').value=p};
const save=(blob,ext)=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`timestamp-${Date.now()}.${ext}`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9e3)};
async function mp4(){
 const[W,H]=dims(1,RES[S.res]),codec=W*H>2.2e6?'avc1.640033':S.fps>30?'avc1.64002A':'avc1.640028';
 const cfg={codec,width:W,height:H,bitrate:Math.round(W*H*S.fps*.12),framerate:S.fps};
 const au=S.sound!=='mute'||S.chime,acfg={codec:'mp4a.40.2',sampleRate:44100,numberOfChannels:2,bitrate:192e3};
 if(!(await VideoEncoder.isConfigSupported(cfg)).supported)return false;
 if(au&&!(await AudioEncoder.isConfigSupported(acfg)).supported)return false;
 const{Muxer,ArrayBufferTarget}=await import(MUX);
 const mux=new Muxer({target:new ArrayBufferTarget(),video:{codec:'avc',width:W,height:H},...(au&&{audio:{codec:'aac',numberOfChannels:2,sampleRate:44100}}),fastStart:'in-memory'});
 const ve=new VideoEncoder({output:(c,m)=>mux.addVideoChunk(c,m),error:e=>console.error(e)});ve.configure(cfg);
 const cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d'),N=Math.round(S.dur*S.fps);
 for(let i=0;i<N;i++){
  draw(x,W,H,i/S.fps);
  const vf=new VideoFrame(cv,{timestamp:Math.round(i*1e6/S.fps),duration:Math.round(1e6/S.fps)});
  ve.encode(vf,{keyFrame:i%(S.fps*2)===0});vf.close();
  if(i%6===0||ve.encodeQueueSize>6){status(`Frame ${i+1}/${N}`,i/N*.9);await sleep()}
 }
 await ve.flush();
 if(au){
  status('Mixing audio…',.92);
  const off=new OfflineAudioContext(2,Math.ceil(S.dur*44100),44100);schedule(off,mkOut(off,off.destination),0);
  const buf=await off.startRendering(),L=buf.getChannelData(0),R=buf.getChannelData(1);
  const ae=new AudioEncoder({output:(c,m)=>mux.addAudioChunk(c,m),error:e=>console.error(e)});ae.configure(acfg);
  for(let p=0;p<L.length;p+=4096){
   const n=Math.min(4096,L.length-p),d=new Float32Array(n*2);d.set(L.subarray(p,p+n));d.set(R.subarray(p,p+n),n);
   ae.encode(new AudioData({format:'f32-planar',sampleRate:44100,numberOfFrames:n,numberOfChannels:2,timestamp:p/44100*1e6,data:d}));
  }
  await ae.flush();
 }
 mux.finalize();save(new Blob([mux.target.buffer],{type:'video/mp4'}),'mp4');status('Done ✔',1);return true;
}
async function webm(){ // realtime fallback (Firefox/Safari without WebCodecs)
 status('WebCodecs unavailable — recording WebM in real time…',0);
 const[W,H]=dims(1,RES[S.res]),cv=document.createElement('canvas');cv.width=W;cv.height=H;const x=cv.getContext('2d');
 const ctx=new AudioContext(),dest=ctx.createMediaStreamDestination(),out=mkOut(ctx,dest),base=ctx.currentTime+.15;
 schedule(ctx,out,base,0);
 const st=new MediaStream([...cv.captureStream(S.fps).getVideoTracks(),...dest.stream.getAudioTracks()]),ch=[];
 const rec=new MediaRecorder(st,{mimeType:MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')?'video/webm;codecs=vp9,opus':'video/webm',videoBitsPerSecond:12e6});
 rec.ondataavailable=e=>e.data.size&&ch.push(e.data);
 await new Promise(res=>{
  rec.onstop=res;rec.start(250);
  const loop=()=>{const t=Math.max(0,ctx.currentTime-base);draw(x,W,H,Math.min(t,S.dur));status(`${t.toFixed(1)}s / ${S.dur}s`,t/S.dur);t>=S.dur?rec.stop():requestAnimationFrame(loop)};loop();
 });
 ctx.close();save(new Blob(ch,{type:'video/webm'}),'webm');status('Done ✔ (WebM)',1);
}
$('#go').onclick=async()=>{
 stop();const b=$('#go');b.disabled=true;
 try{await fontReady();const ok=window.VideoEncoder&&window.AudioEncoder&&await mp4();if(!ok)await webm()}
 catch(e){console.error(e);status('Error: '+e.message)}
 b.disabled=false;
};

/* ---------- UI schema ---------- */
const F=[
['Timestamp','fmt','Format preset','sel',Object.keys(FMT)],
['Timestamp','tpl','Template: {YYYY} {YY} {MMMM} {MMM} {MM} {DD} {D} {Do} {dddd} {ddd} {HH} {hh} {mm} {ss} {ms} {A} {DOY}  (\\n = new line)','txt'],
['Timestamp','start','Start','dt'],['Timestamp','end','End (earlier than start = countdown)','dt'],
['Timestamp','step','Year step (year-only formats)','rng',[1,50,1]],
['Animation','trans','Transition','sel',{cut:'Hard cut',roll:'Odometer roll',flip:'Split-flip',fade:'Crossfade',type:'Typewriter'}],
['Animation','ease','Speed curve','sel',{linear:'Linear',in:'Ease-in (accelerate)',out:'Ease-out (land softly)',inout:'Ease-in-out',expo:'Exponential'}],
['Animation','hs','Hold start (s)','rng',[0,10,.1]],['Animation','he','Hold end (s)','rng',[0,10,.1]],['Animation','dur','Total duration (s)','rng',[2,60,1]],
['Audio','sound','Tick sound','sel',{mech:'Mechanical wristwatch',quartz:'Quartz tick/tock',grand:'Grandfather pendulum',digital:'Digital beep',type:'Typewriter clack',soft:'Soft UI tick',custom:'Custom upload',mute:'Mute'}],
['Audio','vol','Volume','rng',[0,100,1]],['Audio','pitch','Pitch (semitones)','rng',[-12,12,1]],
['Audio','amode','Trigger','sel',{change:'Every visual change',bpm:'Fixed BPM'}],['Audio','bpm','BPM','rng',[30,900,10]],
['Audio','chime','Chime on final hold','chk'],['Audio','tickfile','Custom tick sound (.mp3/.wav)','file'],
['Style','font','Font','sel',FONTS],['Style','fontfile','Custom font (.ttf/.otf/.woff2)','file'],
['Style','size','Font size','rng',[20,700,5]],['Style','weight','Weight','rng',[400,900,100]],['Style','ls','Letter spacing','rng',[-10,80,1]],['Style','lh','Line height','rng',[.8,2,.05]],
['Style','upper','UPPERCASE','chk'],['Style','color','Text color','col'],['Style','stroke','Outline width','rng',[0,20,1]],['Style','sc','Outline color','col'],
['Style','glow','Neon glow','rng',[0,80,1]],['Style','shadow','Drop shadow','chk'],
['Style','bgt','Background','sel',{solid:'Solid',linear:'Linear gradient',radial:'Radial gradient',image:'Image'}],['Style','bg','Background color','col'],['Style','bg2','Gradient color 2','col'],
['Style','bgfile','Background image','file'],['Style','dim','Image brightness %','rng',[10,100,1]],['Style','blur','Image blur','rng',[0,30,1]],
['Style','grain','Film grain','chk'],['Style','vig','Vignette','chk'],['Style','scan','CRT scanlines','chk'],['Style','bar','Progress bar','chk'],['Style','cap','Sub-caption','txt'],
['Export','ratio','Aspect ratio','sel',{'9:16':'9:16 Reels/Shorts','16:9':'16:9 YouTube','1:1':'1:1 Square','4:5':'4:5 Instagram'}],
['Export','res','Resolution','sel',{720:'720p',1080:'1080p',2160:'4K'}],['Export','fps','Frame rate','sel',{24:'24 fps',30:'30 fps',60:'60 fps'}]];
const FILE={
 tickfile:async f=>{customBuf=await new OfflineAudioContext(1,1,44100).decodeAudioData(await f.arrayBuffer());S.sound='custom';setUI();redraw()},
 fontfile:async f=>{const ff=new FontFace('CustomFont',await f.arrayBuffer());await ff.load();document.fonts.add(ff);const sel=$('[data-k=font]');if(![...sel.options].some(o=>o.value==='CustomFont'))sel.add(new Option('CustomFont','CustomFont'));S.font='CustomFont';setUI();redraw()},
 bgfile:f=>{const im=new Image();im.onload=()=>{bgImg=im;S.bgt='image';setUI();redraw()};im.src=URL.createObjectURL(f)}};
const NUM=['step','hs','he','dur','vol','pitch','bpm','size','weight','ls','lh','stroke','glow','dim','blur','res','fps'];
const tabs=[...new Set(F.map(f=>f[0]))],tn=$('#tabs'),pn=$('#panels');
tabs.forEach((t,i)=>{const b=document.createElement('button'),p=document.createElement('div');b.textContent=t;p.className='panel';p.id='p-'+t;
 b.onclick=()=>{[...tn.children].forEach(c=>c.classList.remove('on'));[...pn.children].forEach(c=>c.classList.remove('on'));b.classList.add('on');p.classList.add('on')};
 tn.append(b);pn.append(p);if(!i)b.click()});
F.forEach(([tab,k,label,type,x])=>{
 const l=document.createElement('label');l.innerHTML=`<span>${label}</span>`;let el;
 if(type==='sel'){el=document.createElement('select');const o=Array.isArray(x)?Object.fromEntries(x.map(v=>[v,v])):x;for(const v in o)el.add(new Option(o[v],v))}
 else{el=document.createElement('input');el.type={txt:'text',dt:'datetime-local',rng:'range',col:'color',chk:'checkbox',file:'file'}[type];
  if(type==='rng'){[el.min,el.max,el.step]=x}if(type==='dt')el.step=1}
 if(type==='file')el.onchange=()=>el.files[0]&&FILE[k](el.files[0]);
 else{el.dataset.k=k;el.oninput=async()=>{
  S[k]=el.type==='checkbox'?el.checked:NUM.includes(k)?+el.value:el.value;
  if(k==='fmt'){S.tpl=FMT[S.fmt];setUI()}
  if(k==='font'||k==='weight')await fontReady();
  if(k==='dur')T=Math.min(T,S.dur);
  redraw()}}
 l.append(el);$('#p-'+tab).append(l);
});
function setUI(){document.querySelectorAll('[data-k]').forEach(e=>{const v=S[e.dataset.k];e.type==='checkbox'?e.checked=!!v:e.value=v})}
Object.keys(PRESETS).forEach(n=>$('#preset').add(new Option(n,n)));
async function apply(p){stop();S={...DEF,...p};T=0;setUI();await fontReady();redraw()}
$('#preset').onchange=e=>apply(PRESETS[e.target.value]);
$('#save').onclick=()=>save(new Blob([JSON.stringify(S,null,2)],{type:'application/json'}),'json');
$('#load').onchange=async e=>e.target.files[0]&&apply(JSON.parse(await e.target.files[0].text()));
apply({});document.fonts.ready.then(redraw);
