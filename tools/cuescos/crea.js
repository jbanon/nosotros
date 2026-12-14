const {leer,recorta,trozos,f0,cent,env,pico,SR}=require('./dsp.js');const fs=require('fs');const {execFileSync}=require('child_process');
let semilla=7;const rnd=()=>(semilla=semilla*16807%2147483647)/2147483647;
const C={m:'mouthfarts',w:'whoopeecushionfarts',h:'handfarts'},mem={};
const S=n=>mem[n]??=(()=>{const x=recorta(leer(`arth/${C[n[0]]}/${n.slice(1)}.mp3`));const p=pico(x);return x.map(v=>v/p)})();
const seg=n=>Math.round(n*SR),silen=s=>new Float32Array(seg(s));
const tr=(x,a,d)=>x.slice(seg(a),seg(a+d));
const fun=(x,f)=>x.map((v,i)=>v*f(i/x.length,i/SR));
const borde=(x,a=.006,b=.04)=>x.map((v,i)=>v*Math.min(1,i/seg(a),(x.length-i)/seg(b)));
const vel=(x,f)=>{f=typeof f==='number'?(k=>()=>k)(f):f;const r=[];let p=0;while(p<x.length-1){const i=p|0,u=p-i;r.push(x[i]*(1-u)+x[i+1]*u);p+=Math.max(.08,f(p/x.length,r.length/SR))}return Float32Array.from(r)};
const une=(...l)=>{const r=new Float32Array(l.reduce((s,x)=>s+x.length,0));let p=0;for(const x of l){r.set(x,p);p+=x.length}return r};
const mez=(...l)=>{const r=new Float32Array(Math.max(...l.map(([x,t=0])=>x.length+seg(t))));for(const [x,t=0,g=1] of l){const o=seg(t);for(let i=0;i<x.length;i++)r[o+i]+=x[i]*g}return r};
const bq=(x,tipo,f,q=.8)=>{const r=new Float32Array(x.length);let x1=0,x2=0,y1=0,y2=0;for(let i=0;i<x.length;i++){const ff=typeof f==='function'?f(i/x.length,i/SR):f,w=2*Math.PI*ff/SR,c=Math.cos(w),a=Math.sin(w)/(2*q);let b0,b1,b2;
 if(tipo==='lp'){b0=(1-c)/2;b1=1-c;b2=b0}else if(tipo==='hp'){b0=(1+c)/2;b1=-1-c;b2=b0}else{b0=a;b1=0;b2=-a}const a0=1+a;const y=(b0*x[i]+b1*x1+b2*x2+2*c*y1-(1-a)*y2)/a0;x2=x1;x1=x[i];y2=y1;y1=y;r[i]=y}return r};
const eco=(x,t,g,n)=>{let l=[[x]];for(let k=1;k<=n;k++)l.push([bq(x,'lp',4200*.72**k),t*k*(1+k*.03),g**k]);return mez(...l)};
// Máster para altavoz de móvil (no da graves): corta por debajo de 150 Hz, saca armónicos de lo grave, realza 700-2800, comprime y limita
const igual=(x,obj=.42)=>{let p=pico(x)||1;let y=x.map(v=>v/p);const gr=bq(bq(y,'lp',260),'hp',45),gp=pico(gr)||1;
 const arm=bq(bq(gr.map(v=>{const u=v/gp;return Math.tanh(u*5)+.5*Math.abs(u)}),'hp',240),'lp',3200);
 y=y.map((v,i)=>v+arm[i]*.6*Math.min(1,gp*1.4));y=bq(bq(y,'hp',150),'hp',150);const pr=bq(y,'bp',1500,.5);y=y.map((v,i)=>v+pr[i]*.7);
 p=pico(y)||1;let e=0;const at=Math.exp(-1/(SR*.002)),rl=Math.exp(-1/(SR*.07));y=y.map(v=>{const a=Math.abs(v/p);e=a>e?at*e+(1-at)*a:rl*e+(1-rl)*a;const g=e>.12?(e/.12)**-.62:1;return v/p*g});
 const E=env(y,seg(.05)).sort((a,b)=>b-a),n=Math.max(1,Math.ceil(E.length*.35)),R0=Math.sqrt(E.slice(0,n).reduce((a,v)=>a+v*v,0)/n);const g=obj/(R0||1);
 return borde(y.map(v=>{const u=v*g;return Math.abs(u)<.6?u:Math.sign(u)*(.6+.36*Math.tanh((Math.abs(u)-.6)/.36))}),.003,.02)};
const med=a=>a.slice().sort((p,q)=>p-q)[a.length>>1]||100;
const nota=(x,f,d,g=1)=>{const b=med(f0(x));let y=vel(x,f/b);while(y.length<seg(d))y=une(y,y);return fun(borde(y.slice(0,seg(d)),.012,.05),()=>g)};
const ruido=d=>Float32Array.from({length:seg(d)},()=>rnd()*2-1);
const R={
 clasico:()=>S('w01'),
 timido:()=>vel(borde(S('w06')),.92),
 trompetilla:()=>vel(S('w02'),t=>.95+t*.35),
 tuba:()=>{const x=bq(tr(S('m05'),.4,1.5),'lp',2400);return fun(mez([vel(x,t=>.72-.16*t),0,1],[bq(vel(x.slice(0,seg(.8)),.36),'bp',110,2),0,.8]),t=>Math.min(1,t*9)*(1-t**6))},
 globo:()=>fun(vel(tr(S('m20'),.2,4.4),(t,s)=>2.5-1.3*t+.45*Math.sin(s*17)*(.3+t)),t=>1-t**5),
 moto:()=>{const x=tr(S('m04'),.3,1.1),i=k=>borde(fun(vel(x.slice(0,seg(.62)),t=>.75*k+.35*Math.sin(t*3)),t=>(1-t)**.5),.01,.06);return une(i(1),silen(.14),i(1.1),silen(.1),i(1.2),silen(.22),borde(vel(tr(S('m05'),.5,1.9),t=>.8+1.5*t*t),.02,.05),silen(.09),vel(S('w09'),.8))},
 letal:()=>fun(bq(bq(ruido(1.6),'bp',1500,.7),'lp',2600),t=>.5*Math.sin(Math.PI*t)**1.5),
 puerta:()=>{const x=tr(S('m08'),.8,2.5);const y=vel(x,(t,s)=>.42+1.05*t+.28*Math.sin(s*5));return fun(mez([bq(y,'bp',t=>850+1500*t,5),0,2.6],[y,0,.18]),t=>(.55+.45*Math.sin(t*19))*Math.min(1,t*20)*(1-t**8))},
 abuela:()=>une(borde(vel(S('w04'),1.25)),silen(.38),borde(vel(S('w08'),1.2)),silen(.5),fun(vel(S('w05'),t=>.95-.2*t),()=>.9),silen(.16),fun(vel(S('w06'),1.5),()=>.55)),
 metralleta:()=>{const l=[];for(let k=0;k<17;k++)l.push([vel(S(['h05','h13','h25','h03'][k%4]),.75+rnd()*.25),k*.085+rnd()*.012,.75+rnd()*.25]);return mez(...l)},
 pato:()=>{const q=k=>borde(mez([bq(vel(S('w17').slice(0,seg(.34)),t=>1.5*k-.45*t),'bp',1150,2.2),0,2.2],[vel(S('w17').slice(0,seg(.34)),t=>1.5*k-.45*t),0,.35]),.01,.06);return une(q(1),silen(.1),q(1.06),silen(.1),q(.96),silen(.22),q(1.16))},
 volcan:()=>mez([fun(vel(bq(tr(S('m09'),.3,2.5),'lp',t=>400+3600*t*t),t=>.6+.65*t),t=>.12+.88*t**1.8),0],[S('w10'),2.5,1.5],[vel(S('w01'),.62),2.55,1.1]),
 portazo:()=>mez([vel(S('h03'),.6),0,1.2],[vel(S('h71'),.5),0,1],[vel(S('w03'),.7),.012,1.2]),
 pregunta:()=>une(borde(vel(tr(S('m07'),.1,.75),.95),.01,.03),silen(.07),borde(vel(tr(S('m07'),.5,1.05),t=>.85+1.35*t**2.2),.01,.05)),
 motosierra:()=>{const x=tr(S('m14'),.3,2.9);return fun(mez([vel(x,(t,s)=>1.25+.55*Math.sin(t*9-1.2)),0],[vel(x,(t,s)=>1.9+.8*Math.sin(t*9-1.2)),0,.5]),t=>1-t**9)},
 jacuzzi:()=>{const l=[];for(let k=0;k<15;k++){const d=.05+rnd()*.07,f=190+rnd()*330;const b=Float32Array.from({length:seg(d)},(_,i)=>Math.sin(2*Math.PI*(f*i/SR+f*2.2*(i/SR)**2/d))*Math.sin(Math.PI*i/seg(d)));l.push([b,.15+k*.125+rnd()*.06,.45+rnd()*.35])}return mez([bq(vel(tr(S('m11'),.3,2.3),.85),'lp',(t,s)=>420+300*Math.sin(s*21),1.6),0,1.2],...l)},
 tunel:()=>eco(vel(tr(S('w16'),0,1.25),.85),.27,.62,6),
 eterno:()=>{const a=tr(S('m10'),.2,1.2),b=tr(S('m14'),.5,.8),c=tr(S('m10'),3,1.0);return une(borde(vel(a,t=>1-.25*t),.01,.08),silen(.35),borde(vel(b,t=>.9-.2*t),.01,.08),silen(.55),borde(vel(c,t=>1.1-.45*t),.01,.1),silen(.6),vel(S('w06'),1.3))},
 elefante:()=>{const x=tr(S('m06'),.1,2);const y=vel(x,(t,s)=>1.3+2.1*Math.sin(Math.PI*Math.min(1,t*1.25))**.7+.13*Math.sin(s*42));return fun(mez([bq(y,'bp',1300,1.1),0,1.8],[y,0,.6]),t=>Math.min(1,t*14)*(1-t**7))},
 telegrama:()=>{const x=tr(S('m05'),.5,1),p=nota(x,135,.075),r=nota(x,135,.23);return une(...'p p p - r r r - p p p'.split(' ').map(k=>k==='-'?silen(.11):une(k==='p'?p:r,silen(.062))))},
 flauta:()=>{const x=tr(S('m20'),.4,1.5);const n=[[523,.16],[659,.16],[784,.16],[1047,.34],[784,.15],[1047,.75]];return une(...n.map(([f,d])=>{const y=nota(x,f*.75,d);return mez([bq(y,'bp',f*.75,3),0,2.2],[y,0,.35])}))},
 terremoto:()=>{const x=tr(S('m08'),.4,1.9);return fun(mez([bq(vel(x,(t,s)=>.6+.1*Math.sin(s*9)),'lp',2600),0,1],[bq(vel(tr(S('m09'),1,1.7),.5),'lp',160),0,1.6]),(t,s)=>(.65+.35*Math.sin(s*29))*Math.min(1,t*7)*(1-t**5))},
 zapatilla:()=>{const x=mez([S('w14'),0],[vel(S('w12'),1.1),.62]);return bq(mez([x,0,.4],[bq(x,'bp',(t,s)=>900+650*Math.sin(s*31),3.5),0,2.4]),'hp',120)},
 villancico:()=>{const x=tr(S('m05'),.5,1.3),E=165,G=196,Cc=131,Dd=147;return une(...[[E,.2],[E,.2],[E,.42],[E,.2],[E,.2],[E,.42],[E,.2],[G,.2],[Cc,.3],[Dd,.11],[E,.75]].map(([f,d])=>une(nota(x,f,d*.92),silen(d*.08+.012))))},
 hipo:()=>{const h=k=>borde(vel(S('w07').slice(0,seg(.2)),t=>.8*k+1.7*t),.008,.02);return une(h(1),silen(.42),h(1.12),silen(.36),h(.95),silen(.5),borde(vel(S('w13'),t=>.75+.2*t)))},
 cohete:()=>mez([fun(vel(tr(S('m21'),.1,3.6),t=>.7+2.9*t**1.6),t=>.35+.65*t),0],[fun(bq(ruido(1.9),'bp',t=>500+3800*t,1.5),t=>.35*t),0],[vel(S('h03'),.55),1.98,1.5],[S('w11'),2.0,.8]),
 mosquito:()=>fun(bq(vel(tr(S('m15'),.2,3.4),(t,s)=>2.5+.5*Math.sin(s*6)+.12*Math.sin(s*50)),'hp',500),(t,s)=>(.35+.65*Math.sin(Math.PI*t)**2)*(.75+.25*Math.sin(s*13))),
 croqueta:()=>une(borde(vel(S('h75'),.7)),silen(.05),borde(vel(S('w19'),t=>.8+.25*Math.sin(t*14))),silen(.04),vel(S('h81'),.85)),
};
// el retortijón (bucle) va aparte
const tripa=()=>{const x=bq(vel(tr(S('m09'),1,2),(t,s)=>.42+.16*Math.sin(s*3.1)+.1*Math.sin(s*7.7)),'lp',(t,s)=>330+190*Math.sin(s*4.3),2.4);const y=fun(x,(t,s)=>.45+.55*Math.sin(s*2.7)**2);const n=seg(.25),r=y.slice(0,y.length-n);for(let i=0;i<n;i++)r[i]=r[i]*(i/n)+y[y.length-n+i]*(1-i/n);return r};
fs.rmSync('out',{recursive:true,force:true});fs.mkdirSync('out');
const guarda=(n,x,obj)=>{let y=igual(x,obj);const b=Buffer.from(y.buffer,y.byteOffset,y.byteLength);execFileSync('ffmpeg',['-v','error','-y','-f','f32le','-ar',SR,'-ac','1','-i','-','-map_metadata','-1','-c:a','libmp3lame','-b:a','80k',`out/${n}.mp3`],{input:b});const F=f0(y),q=F.length>>2;const mov=bq(bq(y,'hp',350),'hp',350),rm=a=>20*Math.log10(Math.sqrt(a.reduce((q,v)=>q+v*v,0)/a.length)+1e-9);console.log(n.padEnd(12),(y.length/SR).toFixed(2)+'s','f0',med(F.slice(0,q||1)).toFixed(0)+'→'+med(F).toFixed(0)+'→'+med(F.slice(-q||-1)).toFixed(0),'brillo',cent(y).toFixed(0),'trozos',trozos(y,.1,4).length,'dB',rm(y).toFixed(1),'dB en móvil',rm(mov).toFixed(1),'pico',pico(y).toFixed(2),fs.statSync(`out/${n}.mp3`).size);if(y.some(v=>!Number.isFinite(v)))console.log('  NaN!')};
for(const [n,f] of Object.entries(R))guarda(n,f(),n==='letal'?.05:.42);guarda('_tripa',tripa(),.26);
