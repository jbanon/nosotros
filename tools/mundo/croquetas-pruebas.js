// Pruebas del motor de «Croquetas al vapor» para lo que el bot no garantiza: escaleras y pisos, croquetas que caen y contrarreloj.
//   node tools/mundo/croquetas-pruebas.js
const M=require(require('path').join(__dirname,'../../wwwroot/js/mundo/croquetas-motor.js')),AJ=M.AJ,A=require('assert');
const niv={n:6,par:60,bolas:[{t:3,x:300,y:60,d:1}],plataformas:[{x:22,y:318,w:118,h:12}],escaleras:[{x:122,y:318}],salida:180};
const pasos=(st,ent,n)=>{for(let i=0;i<n;i++)M.paso(st,ent)};
let st=M.crear(niv); st.bolas=[{id:1,s:0,x:340,y:100,vx:0,vy:0}];   // una quieta lejos
// lejos de la escalera, «arriba» no hace nada
pasos(st,{arr:true},30); A.equal(st.jug.y,440); A.equal(st.jug.esc,null);
// andar hasta la escalera y subir
while(st.jug.x>124) M.paso(st,{izq:true}); pasos(st,{arr:true},5); A.ok(st.jug.esc); A.equal(st.jug.x,122);
M.paso(st,{tira:true}); A.equal(st.palillos.length,0,'en la escalera no se tira');
const x0=st.jug.x; pasos(st,{izq:true},20); A.equal(st.jug.x,x0,'en la escalera no se anda'); 
pasos(st,{},60); A.ok(st.jug.esc && st.jug.y<440 && st.jug.y>318,'se queda a media escalera');
pasos(st,{arr:true},200); A.equal(st.jug.y,318); A.equal(st.jug.esc,null); A.ok(M.apoyada(st,st.jug));
console.log('sube: ok, t=',st.t.toFixed(2));
// tirar desde el piso: sale de la cabeza y sube
M.paso(st,{tira:true}); A.equal(st.palillos.length,1); A.equal(st.palillos[0].pie,318);
pasos(st,{},200); A.equal(st.palillos.length,0);
// croqueta por debajo del piso, en la misma columna: el palillo de arriba no la toca
st.bolas.push({id:2,s:0,x:st.jug.x,y:400,vx:0,vy:0}); const antes=st.reventadas; M.paso(st,{tira:true}); pasos(st,{},3); A.equal(st.reventadas,antes,'no pincha lo de abajo');
st.bolas=st.bolas.filter(b=>b.id!==2);
// croqueta por encima: sí
st.jug.invul=99; st.bolas.push({id:3,s:0,x:st.jug.x,y:200,vx:0,vy:0}); pasos(st,{},120); M.paso(st,{tira:true}); pasos(st,{},60); A.ok(st.reventadas>antes,'pincha lo de arriba'); st.jug.invul=0;
// bajar por la escalera
pasos(st,{aba:true},5); A.ok(st.jug.esc); pasos(st,{aba:true},200); A.equal(st.jug.y,440); A.equal(st.jug.esc,null);
// volver a subir y salirse del piso andando: cae al suelo sin daño
pasos(st,{arr:true},200); A.equal(st.jug.y,318); const v=st.vidas; pasos(st,{der:true},120); A.equal(st.jug.y,440); A.equal(st.vidas,v); A.ok(st.jug.x>140);
console.log('baja y cae: ok');
// la que bota por el suelo no da a quien está en el piso; la que cae encima, sí
st=M.crear(niv); st.bolas=[{id:1,s:0,x:60,y:420,vx:0,vy:0}]; st.jug.x=60; st.jug.y=318; pasos(st,{},600); A.equal(st.vidas,3,'debajo del piso no llega');
st.bolas=[{id:1,s:1,x:60,y:150,vx:0,vy:0}]; pasos(st,{},200); A.equal(st.vidas,2,'la que cae encima da');
// lluvia: avisa, cae a su hora y se adelanta si el campo está vacío; no se gana con lluvia pendiente
st=M.crear({n:7,par:1,bolas:[{t:0,x:300,y:400,d:1}],lluvia:[{a:20,t:0,x:100,d:1}],salida:40}); st.jug.invul=999;
pasos(st,{},120); A.equal(st.lluvia[0].a,20); st.bolas=[]; M.paso(st,{}); A.equal(st.estado,'jugando'); A.ok(Math.abs(st.lluvia[0].a-(st.t+AJ.AVISO))<.02);
pasos(st,{},Math.round(AJ.AVISO/AJ.DT)+2); A.equal(st.bolas.length,1); A.equal(st.lluvia.length,0); st.bolas=[]; M.paso(st,{}); A.equal(st.estado,'ganada');
// contrarreloj
st=M.crear({n:8,par:1,limite:2,bolas:[{t:0,x:300,y:400,d:1}],salida:40}); st.jug.invul=999; pasos(st,{},239); A.equal(st.estado,'jugando'); pasos(st,{},3); A.equal(st.estado,'perdida');
console.log('lluvia y contrarreloj: ok');
