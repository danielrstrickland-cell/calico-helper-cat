 /* ---------- dancing. b counts beats, amp is how hard to go (0 = the music stopped) ---------- */
 S.add(new T.HemisphereLight(0xffffff,0x887799,.8));{const l=new T.DirectionalLight(0xffffff,.6);l.position.set(2,5,3);S.add(l)}
 cat.traverse(o=>{if(o.material)o.material.toneMapped=false;o.frustumCulled=false});for(const n of['fuL','fuR','huL','huR'])bones[ix[n]].rotation.order='ZXY';
 const jawB=bones[ix.jaw],hips=bones[0],Z0=B[0][2][2],TAU=Math.PI*2,sin=Math.sin,ease=u=>u*u*(3-2*u);
 // each move: base stance, then what the beat adds. d is 1 on the beat and 0 between; s swings left and right every other beat
 const FOUR={y:1.93,hp:0,sp:0,cp:0,np:2,hd:0,fz:2.05,fy:0,fp:0,bz:-.05,bp:0,ts:40,tc:9,up:0,z:0},UP={y:1.82,hp:-64,sp:-73,cp:-78,np:-24,hd:4,fz:.95,fy:3.15,fp:-60,bz:.3,bp:0,ts:-6,tc:9,up:1,z:-.5},BOW={y:2,hp:15,sp:21,cp:13,np:-16,hd:-16,fz:2.3,fy:0,fp:0,bz:-.12,bp:0,ts:52,tc:12,up:0,z:0},SIT={y:.86,hp:-52,sp:-43,cp:-30,np:-18,hd:4,fz:1.42,fy:0,fp:0,bz:.62,bp:-66,ts:12,tc:-2,up:0,z:0};
 const MOVES=[
  {base:FOUR,go:(m,d,s)=>{m.y-=.26*d;m.np+=13*d;m.hd-=9*d;m.roll=.05*s;m.tail=24*s}},                                                                                   // bop
  {base:FOUR,go:(m,d,s,b)=>{const u=sin(Math.PI*(b%1)),l=Math.floor(b)%2;m.y-=.12*d;m[l?'fR':'fL'].y+=.62*u;m[l?'fR':'fL'].z+=.3*u;m[l?'hL':'hR'].y+=.22*u;m.x=.32*s;m.roll=.1*s;m.yaw=.2*s;m.tail=34*s;m.nod=.13*s}}, // side step
  {base:UP,go:(m,d,s)=>{m.y-=.2*d;m.fL.y+=.4+1.3*s;m.fR.y+=.4-1.3*s;m.fL.z-=.2;m.fR.z-=.2;m.open=.4;m.roll=.13*s;m.yaw=.32*s;m.x=.18*s;m.nod=.16*s;m.tail=30*s}},              // disco paws
  {base:FOUR,go:(m,d,s,b)=>{const u=(b%4)/4,k=sin(Math.PI*((b*2)%1)),l=Math.floor(b*2)%2;m.spin=TAU*ease(u);m.y-=.14*d;m[l?'fR':'fL'].y+=.3*k;m[l?'hR':'hL'].y+=.26*k;m.tail=14*s;m.roll=-.07}},             // spin
  {base:BOW,go:(m,d,s,b)=>{const q=sin(TAU*b);m.yaw=.2*q;m.roll=.13*q;m.y+=.06*d;m.tail=38*q;m.nod=.1*s;m.hd-=6*d}},                                                       // butt wiggle
  {base:UP,go:(m,d,s)=>{const p=1-d;m.y+=.1*p-.12;m.fL.y+=.5+1.5*p;m.fR.y+=.5+1.5*p;m.fL.z-=.3;m.fR.z-=.3;m.open=.35+.2*p;m.np-=8*p;m.roll=.06*s;m.tail=22*s}},                                     // raise the roof
 ];
 let P={...SIT},t=0,go=0,look=0,lift=0,nb=2,blink=0,mv=0,since=0,jaw=0,last=0,sm={roll:0,yaw:0,x:0,tail:0,nod:0,open:0},paw={fL:[0,0],fR:[0,0],hL:[0,0],hR:[0,0]};const E3=V(0,0,0);
 function step(dt,{b,amp,eye,rim,bass}){
  t+=dt;go=lerp(go,amp>.08?Math.min(1,.55+amp*.6):0,1-Math.exp(-dt*3));const bar=Math.floor(b/8);if(bar!==last){last=bar;mv=(mv+1)%MOVES.length}
  const on=go>.12,M=MOVES[mv],base=on?M.base:SIT,d=Math.pow(.5+.5*Math.cos(TAU*b),1.6),s=sin(Math.PI*b),K=1-Math.exp(-dt*9);for(const k in P)P[k]=lerp(P[k],base[k],K);
  const m={y:0,np:0,hd:0,roll:0,yaw:0,x:0,tail:on?0:10*sin(t*1.4),nod:0,open:0,spin:0,fL:{y:0,z:0},fR:{y:0,z:0},hL:{y:0,z:0},hR:{y:0,z:0}};if(on)M.go(m,d,s,b);
  const Q=1-Math.exp(-dt*22);for(const k in sm)sm[k]=lerp(sm[k],m[k]*(k==='tail'?1:Math.max(go,on?.6:1)),Q);for(const k in paw){paw[k][0]=lerp(paw[k][0],m[k].y*go,Q);paw[k][1]=lerp(paw[k][1],m[k].z*go,Q)}
  body.rotation.y=m.spin;body.position.x=sm.x;body.position.z=P.z;hips.position.y=P.y+m.y*go;hips.rotation.z=sm.roll;hips.rotation.y=sm.yaw;
  abs('hips',P.hp*D);abs('spine',P.sp*D);abs('chest',P.cp*D);bones[ix.spine].rotation.y=-sm.yaw*.7;bones[ix.chest].rotation.y=-sm.yaw*.45;bones[ix.spine].rotation.z=-sm.roll*.7;bones[ix.chest].rotation.z=-sm.roll*.6;
  /* she keeps an eye on whoever is watching, except mid-spin */
  E3.copy(eye);cat.updateMatrixWorld(true);cat.worldToLocal(E3);const ay=Math.atan2(E3.x,E3.z-1.5),ap=Math.atan2(E3.y-3.2,Math.hypot(E3.x,E3.z-1.5)),see=Math.abs(ay)<1.9&&!m.spin?1:0;look=lerp(look,clamp(ay,-.9,.9)*see,1-Math.exp(-dt*5));lift=lerp(lift,clamp(ap,-.3,.4)*see,1-Math.exp(-dt*5));
  abs('neck',(P.np+m.np*go)*D-lift*.35);bones[ix.neck].rotation.y=look*.42;abs('head',(P.hd+m.hd*go)*D-lift*.65);head.rotation.y=look*.55;head.rotation.z=sm.nod;gaze.value.set(clamp((ay-look)*.4,-.3,.3),clamp((ap-lift)*.4,-.2,.25),1);
  for(let i=0;i<6;i++){const o=bones[ix['t'+i]];abs('t'+i,(P.ts*(i<1?1:0)+(i<1?0:AB[ix['t'+(i-1)]]/D+P.tc*(i>1?1:.4)))*D);o.rotation.y=(sm.tail*D*.42)*sin(1.2-i*.35)+(on?0:.05*sin(t*1.5-i*.6))}
  for(const[q,x]of[['L',1],['R',-1]]){const u=bones[ix['fu'+q]],st=P.up>.5;u.rotation.order=st?'YXZ':'ZXY';u.rotation.y=st?x*(.1+sm.open*1.35):0;u.rotation.z=st?0:-x*.05-sm.roll*.4;bones[ix['hu'+q]].rotation.z=x*P.up*.09-sm.roll*(1-P.up*.4)}
  cat.updateMatrixWorld(true);for(const q of['L','R']){const f=paw['f'+q],h=paw['h'+q];ik(q,'fu','fl','fp',.12+P.fy+f[0],Z0+P.fz+f[1],P.fp*D+(P.up?0:f[0]*1.3),-1);ik(q,'hu','hl','hf',.14+h[0],Z0+P.bz+.05+h[1],P.bp*D+h[0]*1.6,1)}
  nb-=dt;if(nb<0){blink=1;nb=2+Math.random()*4}blink=Math.max(0,blink-dt*5);const li=clamp(Math.max(on?.12:.2,sin(blink*Math.PI)),0,1);lids.forEach(l=>l.rotation.x=lerp(-52,68,li)*D);eyeM.uniforms.dil.value=lerp(.3,.55,bass);
  jaw=lerp(jaw,on?bass*.55:0,1-Math.exp(-dt*16));jawB.rotation.x=jaw*.42;mouth.scale.y=.1+jaw*.62;mouth.position.y=2.73-hp[1]-jaw*.03;
  coats.forEach(o=>o.material.uniforms.rimC.value.copy(rim))}
 const coatDepth=k=>coats.forEach((o,i)=>o.visible=i%k===0);
 return{group:cat,body,step,fur:coatDepth,get move(){return mv},set move(v){mv=v},get go(){return go}};
};
