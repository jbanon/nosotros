const {execFileSync}=require('child_process');const SR=44100;
const leer=f=>{const b=execFileSync('ffmpeg',['-v','error','-i',f,'-ac','1','-ar',SR,'-f','f32le','-'],{maxBuffer:1<<28});return new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))};
const pico=x=>x.reduce((m,v)=>Math.max(m,Math.abs(v)),0);
const env=(x,h=441)=>{const r=[];for(let i=0;i+h<=x.length;i+=h){let s=0;for(let j=0;j<h;j++)s+=x[i+j]**2;r.push(Math.sqrt(s/h))}return r};
// tramo con sonido: umbral relativo
const recorta=(x,u=.04)=>{const e=env(x),m=Math.max(...e);let a=e.findIndex(v=>v>m*u),b=e.length-1;while(b>a&&e[b]<m*u)b--;return x.slice(Math.max(0,a*441-220),Math.min(x.length,(b+1)*441+900))};
const trozos=(x,u=.08,hueco=9)=>{const e=env(x),m=Math.max(...e);const R=[];let a=-1,s=0;e.forEach((v,i)=>{if(v>m*u){if(a<0)a=i;s=0}else if(a>=0&&++s>hueco){R.push([a,i-s]);a=-1}});if(a>=0)R.push([a,e.length-1]);return R.filter(([a,b])=>b-a>4)};
function f0(x){const n=2048,r=[];for(let i=0;i+2*n<x.length;i+=n/2){let e=0;for(let j=0;j<n;j++)e+=x[i+j]**2;if(e/n<1e-4)continue;let best=0,bl=0;for(let l=70;l<1100;l+=1){let c=0,q=0;for(let j=0;j<n;j+=3){c+=x[i+j]*x[i+j+l];q+=x[i+j+l]**2}const k=c/Math.sqrt((e/3)*q+1e-9);if(k>best+.02){best=k;bl=l}}if(best>.35)r.push(SR/bl)}return r}
const cent=x=>{let z=0;for(let i=1;i<x.length;i++)if((x[i]>=0)!==(x[i-1]>=0))z++;return z/x.length*SR/2};
module.exports={leer,recorta,trozos,f0,cent,env,pico,SR};
if(require.main===module){const fs=require('fs');const med=a=>a.slice().sort((p,q)=>p-q)[a.length>>1]||0;
 for(const c of ['handfarts','mouthfarts','whoopeecushionfarts'])for(const f of fs.readdirSync('arth/'+c).sort()){const x0=leer(`arth/${c}/${f}`),x=recorta(x0),F=f0(x),t=trozos(x);const q=F.length>>2;console.log([c[0]+f.slice(0,2),'dur',(x.length/SR).toFixed(2),'f0',med(F).toFixed(0),'ini',med(F.slice(0,q||1)).toFixed(0),'fin',med(F.slice(-q||-1)).toFixed(0),'cruces',cent(x).toFixed(0),'trozos',t.length,'pico',pico(x0).toFixed(2)].join(' '))}}
