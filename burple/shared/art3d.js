// The 3D look shared by the Burple games: characters, houses, props, light.
// One world unit is 50 game pixels. Everything is modelled here in code.
import * as T from 'three';
export {T};
export const COL={1:'#ee2f3c',2:'#ffc21a',4:'#1c78f0',3:'#ff7a17',6:'#27b250',5:'#a338dc',7:'#7a4f2c',8:'#ffffff',9:'#ff8fbd',10:'#ffec85',12:'#84d0ff',11:'#ffb98c',14:'#93ebb5',13:'#c79fff',15:'#c9a27a'};
export const HUES=[1,2,4,3,6,5];
const V=(x,y,z)=>new T.Vector3(x,y,z),C=h=>new T.Color(h),PI=Math.PI;
export const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let q=Math.imul(a^a>>>15,1|a);q=q+Math.imul(q^q>>>7,61|q)^q;return((q^q>>>14)>>>0)/4294967296};

/* ---------- geometry helpers ---------- */
const cache={};export const memo=(k,f)=>cache[k]??=f();
export const ball=(d=24)=>memo('b'+d,()=>new T.SphereGeometry(1,d,Math.round(d*.7)));
export function box(w,h,d,r=.06,seg=2){ // rounded box centred on the origin
  r=Math.min(r,w/2-.001,h/2-.001,d/2-.001);const s=new T.Shape(),x=w/2-r,y=h/2-r;
  s.absarc(x,y,r*.999,0,PI/2);s.absarc(-x,y,r*.999,PI/2,PI);s.absarc(-x,-y,r*.999,PI,PI*1.5);s.absarc(x,-y,r*.999,PI*1.5,PI*2);
  const b=Math.min(r,.05),g=new T.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:true,bevelSize:0,bevelThickness:b,bevelSegments:1,curveSegments:seg+2});
  // Pull the caps in so the front edges catch light.
  const p=g.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i);if(z<-.0001||z>d-2*b+.0001){p.setX(i,p.getX(i)*(1-b/w*2));p.setY(i,p.getY(i)*(1-b/h*2))}}
  g.translate(0,0,-(d-2*b)/2);g.computeVertexNormals();return g;
}
export function merge(list){ // [geometry, colour] pairs into one vertex-coloured mesh
  const P=[],N=[],K=[],c=new T.Color();
  for(let[g,h]of list){g=g.index?g.toNonIndexed():g;P.push(g.attributes.position.array);N.push(g.attributes.normal.array);c.set(h);const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set([c.r,c.g,c.b],i*3);K.push(a)}
  const cat=a=>{const o=new Float32Array(a.reduce((s,q)=>s+q.length,0));let i=0;for(const q of a){o.set(q,i);i+=q.length}return o},g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(cat(P),3));g.setAttribute('normal',new T.BufferAttribute(cat(N),3));g.setAttribute('color',new T.BufferAttribute(cat(K),3));return g;
}
export const at=(g,x=0,y=0,z=0,sx=1,sy=sx,sz=sx,rz=0,rx=0,ry=0)=>{g=g.clone();g.applyMatrix4(new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(sx,sy,sz)));return g};
const horn=(len,r,bend,seg=10)=>{ // tapered curved cone growing up +y and leaning to +x
  const g=new T.ConeGeometry(r,len,14,seg);g.translate(0,len/2,0);const p=g.attributes.position;for(let i=0;i<p.count;i++){const k=p.getY(i)/len;p.setX(i,p.getX(i)+bend*k*k)}g.computeVertexNormals();return g};

/* ---------- materials ---------- */
export const mat=(color,o={})=>new T.MeshPhysicalMaterial({color,roughness:.5,envMapIntensity:.75,...o});
const gloss=memo('gloss',()=>mat('#ffffff',{vertexColors:true,roughness:.42,clearcoat:.35,clearcoatRoughness:.35}));
export const glossy=gloss;
export const matte=mat('#ffffff',{vertexColors:true,roughness:.85,envMapIntensity:.5});
export const mesh=(g,m,sh=true)=>{const o=new T.Mesh(g,m);o.castShadow=sh;o.receiveShadow=sh;return o};
// Gray until paint reaches it: a wet-edged circle of colour spreads out from uC.
function paintable(m){
  const u={uC:{value:V(0,0,0)},uR:{value:0},uTint:{value:C('#fff')}};m.userData.u=u;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;uniform vec3 uC,uTint;uniform float uR;').replace('#include <color_fragment>',`#include <color_fragment>
      float gl=dot(diffuseColor.rgb,vec3(.3,.55,.15));vec3 gr=mix(vec3(.50,.49,.52),vec3(.86,.85,.87),pow(gl,.55));
      float an=atan(vW.y-uC.y,vW.x-uC.x),ed=uR+.16*sin(an*7.+vW.y)+.1*sin(an*13.);
      float pk=smoothstep(ed+.04,ed-.04,length(vW.xy-uC.xy))*step(.001,uR);
      diffuseColor.rgb=mix(gr,diffuseColor.rgb*uTint,pk);`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(.95,roughnessFactor,pk);')};
  m.customProgramCacheKey=()=>'paint';return m;
}
// Shell fur: thin copies of the skin, each keeping only the strands that reach that high.
function fur(geo,col,{len=.13,n=16,dens=15,tip='#ffffff',tipK=.25}={}){
  const g=new T.InstancedBufferGeometry();g.index=geo.index;g.setAttribute('position',geo.attributes.position);g.setAttribute('normal',geo.attributes.normal);
  g.setAttribute('lay',new T.InstancedBufferAttribute(new Float32Array(n).map((_,i)=>i/(n-1)),1));g.instanceCount=n;
  const m=mat(col,{roughness:.8,sheen:1,sheenColor:C(tip),sheenRoughness:.5,envMapIntensity:.6}),u={uRb:{value:0},uTip:{value:C(tip)},uWind:{value:V(0,0,0)}};m.userData.u=u;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float lay;varying float vL;varying vec3 vP;uniform vec3 uWind;').replace('#include <begin_vertex>',`#include <begin_vertex>
      vL=lay;vP=position;transformed+=normal*lay*${len.toFixed(3)}+(vec3(0.,-.55,0.)+uWind)*lay*lay*${len.toFixed(3)};`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying float vL;varying vec3 vP;uniform vec3 uTip;uniform float uRb;
      float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}`).replace('#include <color_fragment>',`#include <color_fragment>
      vec3 q=vP*${dens.toFixed(1)};vec3 ce=floor(q);float hh=.35+.65*h3(ce),dd=length(fract(q)-.5);
      if(vL>.01&&(vL>hh||dd>.72*(1.-vL/hh)+.08))discard;
      if(uRb>.5){vec3 rb=clamp(abs(mod(fract(.46-vP.y*.42+uRb*.12)*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);diffuseColor.rgb=mix(rb*rb,vec3(1.),.04);}
      diffuseColor.rgb*=mix(.5,1.12,vL)*(.9+.2*h3(ce+7.));diffuseColor.rgb=mix(diffuseColor.rgb,uTip,vL*vL*${tipK.toFixed(2)});`)};
  m.customProgramCacheKey=()=>'fur'+len+dens+tipK;
  const o=new T.Mesh(g,m);o.frustumCulled=false;o.receiveShadow=true;const caster=new T.Mesh(geo,new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}));caster.castShadow=true;o.add(caster);return o;
}

/* ---------- eyes ---------- */
const cap=(r,a)=>{const g=new T.SphereGeometry(r,20,8,0,PI*2,0,a);g.rotateX(PI/2);return g};
const eyeG=memo('eye',()=>({white:ball(24),iris:cap(1.012,.62),pupil:cap(1.03,.4),shine:new T.SphereGeometry(.16,10,8),lid:new T.SphereGeometry(1.07,24,10,0,PI*2,0,PI/2),lash:new T.TorusGeometry(.86,.1,8,20,PI*.8).rotateZ(PI*1.1)}));
const whiteM=mat('#ffffff',{roughness:.12,clearcoat:1,envMapIntensity:.9}),pupilM=mat('#160a28',{roughness:.08,clearcoat:1}),shineM=new T.MeshBasicMaterial({color:'#ffffff'});
export function eye(r,iris,lidMat){
  const g=new T.Group(),b=new T.Group();g.scale.setScalar(r);g.add(mesh(eyeG.white,whiteM,false),b);
  b.add(mesh(eyeG.iris,mat(iris,{roughness:.2,clearcoat:1}),false),mesh(eyeG.pupil,pupilM,false));
  const s=new T.Mesh(eyeG.shine,shineM);s.position.set(.3,.36,.88);g.add(s);const lid=mesh(eyeG.lid,lidMat,false);g.add(lid);
  const lash=mesh(eyeG.lash,pupilM,false);lash.position.set(0,.36,.62);lash.visible=false;g.add(lash);
  g.look=(a,c)=>b.rotation.set(-c*.5,a*.55,0);g.close=k=>{lid.rotation.x=-1.05+k*2.4;s.visible=k<.6;lash.visible=k>.9;b.visible=g.children[0].visible=k<=.9;lid.scale.set(1,1,k>.9?.55:1);if(k>.9)lid.rotation.x=1.35;lid.visible=k<=.9||!g.sleepy};g.close(0);return g;
}

/* ---------- Burple ---------- */
const bodyGeo=memo('burple',()=>{const g=new T.IcosahedronGeometry(1,24),p=g.attributes.position;for(let i=0;i<p.count;i++){const v=V(p.getX(i),p.getY(i),p.getZ(i)),k=(v.y+1)/2,w=1.02+.16*Math.sin((1-k)*PI*.62)-.2*k*k;p.setXYZ(i,v.x*w,v.y*.98+.0,v.z*w*.9)}g.computeVertexNormals();
  // Smooth normals point straight out so the fur stands up evenly.
  const n=g.attributes.normal;for(let i=0;i<p.count;i++){const v=V(p.getX(i),p.getY(i)*1.05,p.getZ(i)*1.15).normalize();n.setXYZ(i,v.x,v.y,v.z)}return g});
export function burple(){
  const g=new T.Group(),B=new T.Group();g.add(B);const P='#7a2ff0',skin=mat('#6a24d8',{roughness:.6}),body=fur(bodyGeo,P,{tip:'#d59bff',tipK:.45});B.add(body);
  // jelly belly that shows the paint inside
  const jelly=mat('#a338dc',{roughness:.08,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:1.2}),belly=mesh(ball(32),jelly,false);belly.position.set(0,-.42,.73);belly.scale.set(.6,.46,.44);B.add(belly);
  const rim=mesh(new T.TorusGeometry(1,.09,10,40),mat('#ffd9f2',{roughness:.4}),false);rim.position.set(0,-.42,.86);rim.scale.set(.6,.47,.6);rim.rotation.x=.12;B.add(rim);
  const shine=new T.Mesh(ball(12),new T.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.75}));shine.position.set(-.26,-.2,1.12);shine.scale.set(.12,.06,.03);shine.rotation.z=.5;B.add(shine);
  const e1=eye(.36,'#28c76f',skin),e2=eye(.29,'#28c76f',skin);e1.position.set(-.3,.55,.72);e2.position.set(.36,.6,.7);B.add(e1,e2);
  // mouth: a dark hollow with tongue and teeth that opens wide for a burp
  const M=new T.Group();M.position.set(.06,.04,1.05);B.add(M);const dark=mesh(ball(28),mat('#3a0a2c',{roughness:.7}),false);dark.scale.set(.4,.2,.13);const lipM=mat('#5519b8',{roughness:.45}),lip=mesh(new T.TorusGeometry(1,.13,12,40),lipM,false);lip.scale.set(.4,.2,.35);const tongue=mesh(ball(20),mat('#ff5a86',{roughness:.35,clearcoat:.6}),false);tongue.position.set(0,-.1,.05);tongue.scale.set(.24,.1,.12);
  const tg=box(.13,.15,.08,.05),t1=mesh(tg,whiteM,false),t2=mesh(tg,whiteM,false);t1.position.set(-.12,.13,.1);t2.position.set(.13,.13,.1);M.add(dark,lip,tongue,t1,t2);
  for(const s of[-1,1]){const h=new T.Group(),q=horn(.62,.19,.2);h.add(mesh(merge([[q,'#ffcb3d'],[at(new T.TorusGeometry(.165,.035,8,20),.0,.1,0,1,1,1,0,PI/2),'#f0a51f'],[at(new T.TorusGeometry(.135,.03,8,20),.02,.24,0,1,1,1,0,PI/2),'#f0a51f']]),gloss));h.position.set(s*.5,.78,.05);h.rotation.z=-s*.42;h.scale.x=s;B.add(h)}
  const arms=[],feet=[],furs=[body.material],footM=mat('#5a1cc4',{roughness:.42,clearcoat:.35});const ag=new T.CapsuleGeometry(.15,.36,8,16),fg=ball(20);
  for(const s of[-1,1]){const a=new T.Group(),m=fur(ag,P,{len:.07,n:9,dens:17,tip:'#d59bff',tipK:.45});m.position.y=-.24;a.add(m);furs.push(m.material);const hd=mesh(ball(16),skin);hd.scale.setScalar(.17);hd.position.y=-.52;a.add(hd);a.position.set(s*.98,-.02,.1);g.add(a);a.s=s;arms.push(a);
    const f=new T.Group();f.add(mesh(at(fg,0,0,0,.31,.2,.42),footM),mesh(memo('toes',()=>merge([-1,0,1].map(i=>[at(fg,i*.15,-.02,.36,.1,.1,.11),'#ffcb3d']))),gloss));f.position.set(s*.42,-.98,.14);g.add(f);f.s=s;feet.push(f)}
  const slots={hat:new T.Group(),face:new T.Group(),back:new T.Group()},on={hat:-1,face:-1,back:-1,fur:0};slots.hat.position.set(.02,.93,.1);slots.back.position.set(0,.05,-.62);B.add(slots.hat,slots.face,slots.back);
  const paint=(a,b,tip)=>{for(const m of furs){m.color.set(a);m.userData.u.uTip.value.set(tip);m.sheenColor.set(tip)}skin.color.set(b);lipM.color.set(b).multiplyScalar(.8);footM.color.set(b).multiplyScalar(.88)};
  g.set=o=>{
    const t=o.t,run=o.ground?Math.sin(t*19):0,op=o.open||0;jelly.color.lerp(C(COL[o.belly]||'#fff4dc'),.2);if(o.rainbow){jelly.color.setHSL(t*.8%1,.95,.55)}jelly.emissive.copy(jelly.color).multiplyScalar(.18);
    const sq=(o.sq||0)+Math.sin(t*3)*.015;B.scale.set(1+sq,1-sq,1+sq);B.position.y=o.ground?Math.abs(run)*.12:Math.sin(t*2)*.02;B.rotation.z=o.ground?run*.05:0;
    e1.look(...(o.look||[0,0]));e2.look(...(o.look||[0,0]));const bl=o.dead?1:t%3.6<.11?1:o.squint||0;e1.close(bl);e2.close(bl);
    const w=.34+op*.1,h=.07+op*.27;dark.scale.set(w,h,.13);lip.scale.set(w,h,.35);t1.position.y=t2.position.y=h*.72;tongue.position.y=-h*.55;tongue.scale.y=.05+op*.09;M.scale.setScalar(o.puff?1-o.puff*.45:1);
    for(const a of arms)a.rotation.set(o.fly?.5:run*a.s*.7,0,a.s*(o.cheer?2.5+Math.sin(t*14)*.3:o.fly?1.5+Math.sin(t*24+a.s)*.35:.42+(o.puff||0)*.8));
    for(const f of feet){const q=o.ground?Math.sin(t*19+(f.s>0?PI:0)):0;f.position.y=-.98+Math.max(0,q)*.24+(o.fly?-.05:0);f.position.x=f.s*.42+q*.0;f.position.z=.14+q*.2;f.rotation.x=o.fly?.55+Math.sin(t*20+f.s)*.2:-q*.5}
    body.material.userData.u.uWind.value.set(-(o.wind||0),0,0);
    const w0=o.fit||{hat:o.hat};for(const[k,make]of[['hat',makeHat],['face',makeFace],['back',makeBack]]){const v=w0[k]||0;if(v!==on[k]){on[k]=v;slots[k].clear();const m=make(v);if(m)slots[k].add(m)}}
    if((w0.fur||0)!==on.fur){on.fur=w0.fur||0;paint(...FUR[on.fur])}for(const m of furs)m.userData.u.uRb.value=on.fur===8?1+t%(1/.12):0;if(on.fur===11){const k=.5+.5*Math.sin(t*.9);for(const m of furs)m.color.set('#3423b8').lerp(C('#8a2be0'),k)}
    if(on.hat===2)slots.hat.children[0].children[1].rotation.y=t*18;
    const bk=slots.back.children[0],flap=o.fly||o.cheer?14:3;if(bk&&bk.wings)for(const m of bk.wings)m.rotation.y=m.s*(.3+Math.sin(t*flap)*.28);if(bk&&bk.cloth)bk.rotation.x=.08+(o.wind||0)*.5+Math.sin(t*3)*.04;
  };g.jelly=jelly;return g;
}
export function makeHat(i){
  const g=new T.Group(),add=(...l)=>g.add(mesh(merge(l),gloss));
  if(i===1)add([new T.ConeGeometry(.36,.85,28).translate(0,.42,0),'#ff4f9a'],[at(ball(12),0,.87,0,.12),'#ffd23d'],...[0,1,2,3,4,5].map(k=>[at(ball(8),Math.cos(k*2.4)*(.31-k*.045),.12+k*.11,Math.sin(k*2.4)*(.31-k*.045),.055),k%2?'#fff':'#ffd23d']));
  if(i===2){add([at(new T.SphereGeometry(.48,24,10,0,PI*2,0,PI/2),0,0,0),'#ee2f3c'],[at(new T.TorusGeometry(.48,.05,8,28),0,.02,0,1,1,1,0,PI/2),'#ffd23d'],[at(new T.CylinderGeometry(.03,.03,.24,8),0,.56,0),'#ffd23d']);g.add(mesh(merge([[at(box(1.1,.05,.16,.02),0,.68,0),'#1c78f0'],[at(ball(10),0,.7,0,.07),'#ffd23d']]),gloss))}
  if(i===3)add(...[0,1,2,3,4,5].map(k=>[at(ball(14),.3+Math.cos(k*1.047)*.2,.16+Math.sin(k*1.047)*.2,.32,.15,.15,.07),'#ffffff']),[at(ball(14),.3,.16,.36,.13,.13,.09),'#ffc21a'],[at(ball(10),.52,-.06,.3,.2,.07,.05,-.6),'#27b250']);
  if(i===4)add([at(ball(24),0,.16,0,.52,.3,.42),'#241a3a'],[at(ball(24),0,.06,.0,.92,.1,.5),'#241a3a'],[at(ball(24),0,.3,-.1,.7,.34,.12),'#241a3a'],[at(ball(14),0,.33,.38,.13,.12,.07),'#ffffff'],[at(box(.36,.05,.05,.02),0,.18,.43,1,1,1,.5),'#ffffff'],[at(box(.36,.05,.05,.02),0,.18,.43,1,1,1,-.5),'#ffffff'],[at(ball(8),-.045,.34,.44,.03),'#241a3a'],[at(ball(8),.045,.34,.44,.03),'#241a3a']);
  if(i===5)add([horn(1.15,.38,.25,14),'#3657e8'],[at(new T.TorusGeometry(.5,.12,12,32),0,.02,0,1,1,.7,0,PI/2),'#2a44c4'],[at(ball(10),.02,.4,.3,.08),'#ffd23d'],[at(ball(10),.18,.7,.16,.06),'#ffd23d']);
  if(i===6){const l=[[new T.CylinderGeometry(.44,.4,.26,30,1,true).translate(0,.12,0),'#ffc21a'],[at(new T.TorusGeometry(.41,.05,10,30),0,0,0,1,1,1,0,PI/2),'#ffdb63']];for(let k=0;k<7;k++){const a=k*PI*2/7;l.push([at(new T.ConeGeometry(.14,.32,10),Math.cos(a)*.43,.38,Math.sin(a)*.43),'#ffc21a'],[at(ball(10),Math.cos(a)*.43,.56,Math.sin(a)*.43,.06),k%2?'#ee2f3c':'#1c78f0'])}const m=mesh(merge(l),mat('#fff',{vertexColors:true,metalness:.55,roughness:.25,side:2}));g.add(m)}
  if(i===7)add([new T.CylinderGeometry(.4,.38,.36,28).translate(0,.14,0),'#ffffff'],...[0,1,2,3,4,5].map(k=>[at(ball(16),Math.cos(k*1.047)*.3,.46,Math.sin(k*1.047)*.3,.25),'#ffffff']),[at(ball(16),0,.58,0,.3),'#ffffff'],[at(new T.TorusGeometry(.4,.035,8,30),0,.0,0,1,1,1,0,PI/2),'#dfe5f2']);
  if(i===8){const b=[[at(new T.TorusGeometry(.92,.075,12,40,PI),0,-.62,0,1,1.05,1),'#2b2f45']];for(const s of[-1,1])b.push([at(new T.CylinderGeometry(.28,.28,.22,26),s*.96,-.55,.0,1,1,1,PI/2),'#ff4f9a'],[at(new T.CylinderGeometry(.2,.2,.26,26),s*1.0,-.55,.0,1,1,1,PI/2),'#ffd23d']);add(...b)}
  if(i===9)add([at(ball(28),0,.02,0,.86,.07,.62),'#a8683c'],[new T.CylinderGeometry(.34,.44,.5,28).translate(0,.24,0),'#b97a48'],[at(ball(20),0,.48,0,.34,.12,.34),'#b97a48'],[at(new T.TorusGeometry(.42,.045,8,30),0,.1,0,1,1,1,0,PI/2),'#5a2f16'],[at(memo('star',star),0,.16,.43,.13),'#ffd23d'],...[-1,1].map(s=>[at(ball(16),s*.76,.12,0,.16,.12,.42,s*.5),'#a8683c']));
  if(i===10)add([at(new T.SphereGeometry(.5,28,12,0,PI*2,0,PI/2),0,0,0,1,1.15,1),'#1fb6c9'],[at(new T.TorusGeometry(.49,.12,12,32),0,.03,0,1,1,1,0,PI/2),'#ffffff'],[at(ball(16),0,.66,0,.17),'#ffffff'],...[0,1,2,3,4,5,6,7].map(k=>[at(box(.1,.14,.05,.02),Math.sin(k*.785)*.47,.27,Math.cos(k*.785)*.47,1,1,1,0,-.35,k*.785),'#ffd23d']));
  if(i===11)add([at(ball(20),0,.02,0,.46,.16,.4),'#ff8fbd'],...[0,1,2].map(k=>[at(new T.TorusGeometry(.4-k*.12,.13,12,26),0,.12+k*.17,0,1,1,1,0,PI/2),['#ffb3d1','#fff0f6','#ffb3d1'][k]]),[at(ball(14),0,.6,0,.13),'#ee2f3c'],...[0,1,2,3,4,5,6].map(k=>[at(box(.09,.035,.035,.015),Math.cos(k*.9)*.47,.17+k%3*.12,Math.sin(k*.9)*.42,1,1,1,k),['#1c78f0','#ffd23d','#27b250'][k%3]]));
  if(i===12){const m=mesh(ball(36),mat('#bfeaff',{transparent:true,opacity:.24,roughness:.02,clearcoat:1,envMapIntensity:2.2,depthWrite:false}),false);m.scale.set(1.42,1.36,1.3);m.position.set(-.02,-.78,.08);m.renderOrder=5;g.add(m);add([at(new T.TorusGeometry(1.0,.1,12,48),-.02,-1.72,.1,1,1,1,0,PI/2),'#ffffff'],[at(new T.CylinderGeometry(.03,.03,.3,8),.5,.68,0),'#c9d2e6'],[at(ball(12),.5,.86,0,.09),'#ee2f3c'])}
  if(i===13){g.add(mesh(at(new T.TorusGeometry(.46,.075,14,44),0,.42,0,1,1,1,0,PI/2-.25),mat('#ffe680',{emissive:'#ffc400',emissiveIntensity:.75,roughness:.25})))}
  if(i===14){const l=[[at(new T.TorusGeometry(.45,.07,12,36),0,.02,0,1,1,1,0,PI/2),'#ffd23d']],h=['#ee2f3c','#ff7a17','#ffc21a','#27b250','#1c78f0','#a338dc','#ff8fbd'];for(let k=0;k<7;k++){const a=k*PI*2/7+PI/2;l.push([at(new T.CylinderGeometry(.05,.07,.4,8),Math.cos(a)*.43,.2,Math.sin(a)*.43),'#ffd23d'],[at(memo('star',star),Math.cos(a)*.45,.5,Math.sin(a)*.45,.16),h[k]])}g.add(mesh(merge(l),mat('#fff',{vertexColors:true,metalness:.35,roughness:.25,clearcoat:.6})))}
  if(i===15){add([at(new T.SphereGeometry(.5,28,12,0,PI*2,0,PI/2),0,0,0,1,.95,1),'#9aa7bd'],[at(new T.TorusGeometry(.5,.06,10,32),0,.02,0,1,1,1,0,PI/2),'#c98a2b'],[at(box(.1,.5,.06,.02),0,.24,.44,1,1,1,0,-.5),'#c98a2b'],...[0,1,2,3,4,5].map(k=>[at(ball(8),Math.sin(k*1.047)*.51,.02,Math.cos(k*1.047)*.51,.05),'#ffe08a']));for(const s of[-1,1])add([at(horn(.7,.15,.3),s*.42,.14,0,s,1,1,-s*.95),'#fff3d6'])}
  if(i===16)for(const s of[-1,1])add([at(ball(20),s*.24,.55,0,.15,.55,.1,-s*.14),'#ffffff'],[at(ball(18),s*.24,.53,.07,.085,.42,.06,-s*.14),'#ff9cc4']);
  if(i===17){const l=[[at(new T.ConeGeometry(.16,1.05,18),0,.5,.12,1,1,1,0,.22),'#fff0c9']];for(let k=0;k<5;k++)l.push([at(new T.TorusGeometry(.15-k*.026,.028,8,20),0,.1+k*.19,.03+k*.042,1,1,1,0,PI/2+.45),['#ff8fbd','#ffc21a','#84d0ff'][k%3]]);for(let k=0;k<7;k++)l.push([at(ball(14),Math.sin(k*.9-2.7)*.34,.02+(k%2)*.07,-.12-Math.abs(Math.cos(k*.9-2.7))*.12,.17),['#ff8fbd','#c79fff','#84d0ff'][k%3]]);add(...l)}
  if(i===18){const l=[];for(let k=0;k<8;k++)l.push([at(ball(18),Math.cos(k*.785)*.24,.3,Math.sin(k*.785)*.24,.27,.33,.27),k%2?'#ff8a1f':'#f57a10']);l.push([at(new T.CylinderGeometry(.05,.08,.24,8),.02,.7,0,1,1,1,-.2),'#3d8f3a'],[at(ball(12),.2,.64,.04,.16,.04,.1,.3),'#4caf46']);for(const s of[-1,1])l.push([at(new T.ConeGeometry(.08,.12,3),s*.15,.36,.5),'#3a1420']);l.push([at(box(.28,.07,.05,.02),0,.2,.5),'#3a1420']);add(...l)}
  if(i===19)add([at(horn(1.0,.44,.42,14),0,.02,0),'#e2293a'],[at(new T.TorusGeometry(.45,.12,12,32),0,.02,0,1,1,1,0,PI/2),'#ffffff'],[at(ball(16),.42,1.0,0,.16),'#ffffff']);
  if(i===20)add([at(new T.CylinderGeometry(.74,.74,.07,36),0,.03,0),'#2b2f45'],[at(new T.CylinderGeometry(.44,.38,.78,32),0,.42,0),'#2b2f45'],[at(new T.CylinderGeometry(.4,.4,.15,32),0,.14,0),'#a338dc'],[at(box(.2,.2,.05,.03),0,.14,.4),'#ffc21a']);
  if(i===21){add([lathe([[0,.62],[.17,.62],[.22,.7],[.32,.42],[.56,.06],[.6,0],[0,0]],28),'#6b4a55'],[at(ball(18),0,.64,0,.19,.07,.19),'#ff7a17'],...[0,1,2,3,4].map(k=>[at(ball(12),Math.cos(k*1.3+.6)*(.27+k%2*.1),.52-k%2*.16,Math.sin(k*1.3+.6)*(.27+k%2*.1),.075,.2,.06,-Math.cos(k*1.3+.6)*.5),'#ff7a17']));const m=mat('#ffb21a',{emissive:'#ff5a00',emissiveIntensity:.8});for(const[x,y,q]of[[0,.92,.12],[-.17,1.05,.07],[.18,1.12,.08],[.04,1.27,.06]])g.add(mesh(at(ball(12),x,y,0,q),m))}
  if(i===22){add([at(ball(30),0,.62,0,.36),'#ff9a4a'],[at(new T.TorusGeometry(.345,.04,8,34),0,.7,0,1,1,1,0,PI/2),'#ffd08a'],[at(new T.TorusGeometry(.35,.03,8,34),0,.52,0,1,1,1,0,PI/2),'#e87a2a'],[at(new T.CylinderGeometry(.03,.03,.3,8),0,.13,0),'#c9d2e6']);const q=mesh(at(new T.TorusGeometry(.62,.075,6,46),0,0,0,1,1,.35,0,PI/2),mat('#c79fff',{roughness:.2,emissive:'#7a3df0',emissiveIntensity:.35}));q.position.y=.62;q.rotation.set(.28,0,-.3);g.add(q);add(...[0,1,2,3].map(k=>[at(memo('star',star),Math.cos(k*1.6+.4)*.72,.5+k%2*.55,Math.sin(k*1.6+.4)*.35,.085),'#ffe680']))}
  return g.children.length?g:null;
}
export function makeFace(i){
  const g=new T.Group(),add=(...l)=>g.add(mesh(merge(l),gloss)),E=[[-.3,.55,1.06,.36],[.36,.6,1.0,.32]],bar=c=>[at(box(.2,.05,.05,.02),.035,.62,1.12),c],ring=(g0,c)=>E.map(([x,y,z,r])=>[at(g0,x,y,z+.03,r),c]);
  if(i===1){const s=new T.Shape();for(let k=0;k<10;k++){const a=k*PI/5+PI/2,q=k%2?.86:1.34;s[k?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q)}const h=new T.Path();h.absarc(0,0,.76,0,PI*2,true);s.holes.push(h);const e=new T.ExtrudeGeometry(s,{depth:.2,bevelSize:.06,bevelThickness:.06,bevelSegments:2,curveSegments:24});add(...ring(e,'#ff4f9a'),bar('#ff4f9a'))}
  if(i===2)add(...ring(new T.TorusGeometry(1.02,.13,12,36),'#241a3a'),bar('#241a3a'));
  if(i===3)for(const s of[-1,1])add([at(horn(.5,.12,.22),.06+s*.03,.2,1.22,s,1,.8,-s*1.75),'#5a3218'],[at(ball(14),.06+s*.12,.21,1.22,.14,.095,.09),'#5a3218']);
  if(i===4){const sh=new T.Shape();sh.absellipse(0,0,.86,.4,0,PI*2);for(const[x,y,,r]of E){const h=new T.Path();h.absarc(x-.03,y-.57,r*.93,0,PI*2,true);sh.holes.push(h)}const e=new T.ExtrudeGeometry(sh,{depth:.05,bevelSize:.03,bevelThickness:.03,bevelSegments:2,curveSegments:28}),p=e.attributes.position;for(let k=0;k<p.count;k++)p.setZ(k,p.getZ(k)-p.getX(k)**2*.55);e.computeVertexNormals();add([at(e,.03,.57,1.03),'#ee2f3c'])}
  if(i===5)add([at(ball(24),.04,.26,1.25,.17),'#ee2f3c']);
  if(i===6){add(...ring(new T.TorusGeometry(1.08,.2,12,36),'#ff7a17'),bar('#ff7a17'),[at(new T.CylinderGeometry(.06,.06,1.25,12),1.02,.75,.62),'#ff7a17'],[at(new T.CylinderGeometry(.075,.075,.2,12),1.02,1.38,.62),'#ffffff']);const m=mat('#9fe4ff',{transparent:true,opacity:.28,roughness:.03,clearcoat:1,depthWrite:false});for(const[x,y,z,r]of E)g.add(mesh(at(ball(20),x,y,z+.06,r,r,.1),m,false))}
  if(i===7)add([at(new T.TorusGeometry(1.06,.12,12,40),E[1][0],E[1][1],E[1][2]+.05,E[1][3]),'#ffc21a'],...[0,1,2,3,4,5,6,7].map(k=>[at(ball(8),.68+Math.sin(k*.4)*.1,.45-k*.1,1.0-k*.012,.028),'#ffc21a']));
  if(i===8){const h=q=>{const s=new T.Shape();s.moveTo(0,-1.15*q);s.bezierCurveTo(-1.9*q,.1*q,-1.05*q,1.55*q,0,.62*q);s.bezierCurveTo(1.05*q,1.55*q,1.9*q,.1*q,0,-1.15*q);return s},o=h(1.12);o.holes.push(new T.Path(h(.74).getPoints(20)));add(...ring(new T.ExtrudeGeometry(o,{depth:.18,bevelSize:.05,bevelThickness:.05,bevelSegments:2,curveSegments:20}),'#ee2f3c'),bar('#ee2f3c'))}
  if(i===9)add([at(ball(24),E[1][0],E[1][1],E[1][2]+.2,.35,.35,.13,0,0,.25),'#241a3a'],[at(new T.TorusGeometry(1,.035,8,40,PI*.62),-.36,.72,.55,.72,.62,.62,.1,PI/2-.2,.5),'#241a3a']);
  if(i===10){add(...E.map(([x,y,z,r])=>[at(new T.TorusGeometry(1,.17,4,4),x,y,z+.05,r*1.2,r*1.05,r,PI/4),'#ffffff']),bar('#ffffff'));E.forEach(([x,y,z,r],k)=>g.add(mesh(at(ball(20),x,y,z+.07,r*.95,r*.85,.09),mat(k?'#19b8e8':'#ee2f3c',{transparent:true,opacity:.5,roughness:.05,clearcoat:1,depthWrite:false}),false)))}
  if(i===11){const l=[],c='#f6f1ea';l.push([at(ball(24),.05,-.42,1.02,.56,.3,.26),c],[at(ball(20),.05,-.72,1.02,.32,.3,.2),c]);for(let k=0;k<9;k++){const a=(k-4)*.3;l.push([at(ball(16),.05+Math.sin(a)*.62,-.17-Math.cos(a)*.05,1.2-Math.abs(a)*.24,.16,.17,.12),c],[at(ball(14),.05+Math.sin(a)*.5,-.62-Math.cos(a)*.16,1.08-Math.abs(a)*.12,.13,.2,.1),c])}for(const s of[-1,1])l.push([at(ball(14),.05+s*.17,.2,1.24,.21,.08,.09,-s*.25),c]);add(...l)}
  if(i===12){const m=mat('#bff2ff',{roughness:.02,metalness:.1,clearcoat:1,envMapIntensity:3,iridescence:1,iridescenceIOR:1.6,flatShading:true});for(const[x,y,z,r]of E)g.add(mesh(at(new T.IcosahedronGeometry(1,0),x,y,z+.07,r*1.12,r*.98,.14,.3),m));add(bar('#ffd23d'),...ring(new T.TorusGeometry(1.12,.08,8,6),'#ffd23d'))}
  return g.children.length?g:null;
}
export function makeBack(i){
  const g=new T.Group(),add=(...l)=>g.add(mesh(merge(l),gloss));
  if(i===1||i===6){ // a cape wide enough to see from the front
    const w=22,h=16,e=new T.PlaneGeometry(1,1,w,h),p=e.attributes.position,k=[],c=new T.Color();for(let j=0;j<p.count;j++){const u=p.getX(j)*2,v=.5-p.getY(j),q=.78+v*1.15;p.setXYZ(j,u*q,.74-v*1.86,-.02-v*.3-(1-u*u)*.3+Math.sin(u*9)*.07*v);if(i===6)c.set(['#ee2f3c','#ff7a17','#ffc21a','#27b250','#1c78f0','#a338dc'][Math.min(5,Math.floor((u+1)*3))]);else c.set(v>.94?'#ffd23d':'#ee2f3c');k.push(c.r,c.g,c.b)}
    e.setAttribute('color',new T.Float32BufferAttribute(k,3));e.computeVertexNormals();g.add(mesh(e,mat('#fff',{vertexColors:true,side:2,roughness:.6})));g.cloth=true}
  if(i===7){g.scale.setScalar(1.18);g.position.set(-.05,.05,0)}if(i===8)g.scale.setScalar(1.24);if(i===7)add([at(ball(24),.5,-.55,-.16,.5,.44,.16,-.6),'#ee2f3c'],[at(ball(24),.12,-.12,-.16,.36,.32,.15,-.6),'#ee2f3c'],[at(ball(18),.42,-.48,.0,.15,.15,.03),'#3a1420'],[at(box(.17,1.7,.1,.04),-.66,.78,-.12,1,1,1,.72),'#5a3218'],[at(box(.27,.38,.12,.05),-1.3,1.36,-.12,1,1,1,.72),'#ffc21a'],...[-1,1].map(s=>[at(box(.02,2.3,.02,.005),-.3+s*.035,.32+s*.035,-.02,1,1,1,.72),'#ffffff']));
  if(i===8){add([at(ball(28),0,-.05,-.12,1.12,1.02,.5),'#2f9a4c'],[at(new T.TorusGeometry(1.05,.12,10,40),0,-.05,-.02,1.05,.95,1),'#ffe0a0'],...[[0,.0],[.55,.35],[-.55,.35],[.55,-.42],[-.55,-.42],[0,.68],[0,-.72]].map(([x,y])=>[at(new T.CylinderGeometry(.3,.36,.12,6),x,y,-.55+Math.hypot(x,y)*.18,1,1,1,0,-PI/2),'#7ad06a']))}
  if(i===9)add(...[[-1.0,1.25,'#ee2f3c'],[-.35,1.75,'#ffc21a'],[.4,1.72,'#1c78f0'],[1.05,1.22,'#27b250']].flatMap(([x,y,c])=>[[at(ball(22),x,y,-.15,.36,.43,.36),c],[at(new T.ConeGeometry(.07,.1,10),x,y-.46,-.15),c],[at(new T.CylinderGeometry(.012,.012,Math.hypot(x,y+.2),6),x*.47,(y-.6)/2+.08,-.15,1,1,1,-Math.atan2(x,y+.2)),'#ffffff']]));
  if(i===10||i===11){g.wings=[];for(const s of[-1,1]){const q=new T.Group(),l=[],n=i===10?7:8;for(let k=0;k<n;k++){const a=-.55+k*(i===10?.3:.27),L=i===10?1.15+Math.sin(k*.75)*.5:1.0+Math.sin(k*.6)*.5,c=i===10?['#ee2f3c','#ff7a17','#ffc21a'][k%3]:k%2?'#ffffff':'#e8efff';l.push([at(ball(14),Math.cos(a)*L*.5,Math.sin(a)*L*.5,k*.018,L*.52,.17,.05,a),c]);if(i===10)l.push([at(new T.ConeGeometry(.09,.36,10),Math.cos(a)*L*1.05,Math.sin(a)*L*1.05,k*.018,1,1,.5,a-PI/2),'#ffe25a'])}const m=mesh(merge(l),i===10?mat('#fff',{vertexColors:true,emissive:'#ff5a00',emissiveIntensity:.28,roughness:.35}):gloss);m.position.x=.62;q.add(m);q.scale.x=s;q.position.set(0,.12,.1);q.s=s;g.add(q);g.wings.push(q)}}
  if(i===2||i===5){g.wings=[];for(const s of[-1,1]){const q=new T.Group(),sh=new T.Shape();
    if(i===2){sh.moveTo(0,0);sh.bezierCurveTo(.3,1.0,1.25,1.25,1.3,.6);sh.bezierCurveTo(1.3,.2,.8,.05,.62,-.05);sh.bezierCurveTo(1.05,-.2,1.05,-.85,.6,-.85);sh.bezierCurveTo(.25,-.85,.05,-.4,0,0)}
    else{sh.moveTo(0,.15);sh.lineTo(.7,1.05);sh.quadraticCurveTo(1.1,.75,1.55,.7);sh.quadraticCurveTo(1.15,.4,1.2,.02);sh.quadraticCurveTo(.85,.12,.72,-.3);sh.quadraticCurveTo(.4,-.05,0,-.3)}
    const e=new T.ExtrudeGeometry(sh,{depth:.05,bevelSize:.035,bevelThickness:.03,bevelSegments:2,curveSegments:16}),l=[[e,i===2?'#ff8fbd':'#27b250']];
    if(i===2)l.push([at(ball(18),.86,.62,.06,.26,.2,.05,.4),'#ffd23d'],[at(ball(18),.62,-.5,.06,.17,.2,.05),'#7fd4ff'],[at(ball(14),1.1,.88,.06,.08,.08,.05),'#ffffff']);else l.push(...[[.7,1.05],[1.55,.7],[1.2,.02],[.72,-.3]].map(([x,y])=>[at(new T.CylinderGeometry(.025,.045,Math.hypot(x,y-.05),8),x/2,(y+.05)/2,.06,1,1,1,Math.atan2(y-.05,x)-PI/2),'#167a35']));
    const m=mesh(merge(l),gloss);m.position.x=.62;q.add(m);q.scale.x=s;q.position.set(0,.18,.1);q.s=s;g.add(q);g.wings.push(q)}}
  if(i===3)add([at(box(1.5,1.25,.55,.25,5),0,.02,-.2),'#1c78f0'],[at(box(.9,.5,.2,.12,4),0,-.2,-.5),'#ffc21a'],...[-1,1].map(s=>[at(new T.CylinderGeometry(.16,.16,.62,16),s*.98,-.22,-.05),'#ff7a17']),...[-1,1].map(s=>[at(new T.CylinderGeometry(.17,.17,.12,16),s*.98,.14,-.05),'#ffffff']),[at(new T.CylinderGeometry(.24,.24,1.5,22),0,.86,-.12,1,1,1,PI/2),'#27b250'],...[-1,1].map(s=>[at(new T.TorusGeometry(.15,.045,8,20),s*.76,.86,-.12,1,1,1,0,0,PI/2),'#8fe6ac']));
  if(i===4)for(const s of[-1,1])add([at(lathe([[0,.95],[.18,.72],[.29,.3],[.29,-.5],[0,-.52]],24),s*.98,.1,-.1),'#ffffff'],[at(new T.ConeGeometry(.2,.36,20),s*.98,.92,-.1),'#ee2f3c'],[at(new T.CylinderGeometry(.3,.3,.12,24),s*.98,.1,-.1),'#ee2f3c'],[at(new T.CylinderGeometry(.16,.27,.2,20),s*.98,-.5,-.1),'#4a4f66'],[at(new T.ConeGeometry(.17,.5,16),s*.98,-.84,-.1,1,-1,1),'#ff9a1f'],[at(new T.ConeGeometry(.09,.34,12),s*.98,-.78,-.0,1,-1,1),'#ffe25a']);
  return g.children.length?g:null;
}
// main fur, skin, strand tips
const FUR=[['#7a2ff0','#6a24d8','#d59bff'],['#1c78f0','#155fc4','#9fd8ff'],['#ff5fa2','#e0408a','#ffd0e4'],['#35c04f','#24973a','#d6ff9a'],['#ff7a17','#dc5f08','#ffd98a'],['#2a2a6e','#22225a','#8fa8ff'],['#e9eefc','#bcc6e6','#ffffff'],['#ffb80a','#d98f00','#fff3a8'],['#ee2f3c','#c42030','#ffc0a0'],['#38cfae','#1fa88a','#dcfff2'],['#3a1a24','#2c1019','#ff7a17'],['#4a2bd0','#33209c','#ff8fe0'],['#c8f3ff','#8fd8f0','#ffffff']];
// Everything Burple can wear: [name, price] or [name, 0, how to earn it]. Slot 0 means nothing on.
export const WEAR={
  hat:[['No hat',0],['Party hat',120],['Propeller',350],['Flower',500],['Pirate',800],['Wizard',1200],['Crown',3000],['Chef hat',200],['Headphones',700],['Cowboy hat',900],['Bobble hat',400],['Cupcake',1000],['Space helmet',2000],['Halo',0],['Star crown',0],['Viking helmet',1400],['Bunny ears',600],['Unicorn horn',4000],['Pumpkin',750],['Snow day hat',300],['Top hat',1100],['Volcano',0],['Planet hat',0]],
  face:[['Nothing',0],['Star glasses',450],['Round glasses',180],['Mustache',400],['Hero mask',800],['Clown nose',120],['Snorkel',1000],['Monocle',0],['Heart glasses',650],['Eye patch',300],['Movie glasses',900],['Big beard',1300],['Diamond glasses',0]],
  back:[['Nothing',0],['Red cape',900],['Butterfly wings',1800],['Backpack',500],['Rockets',2500],['Dragon wings',0],['Rainbow cape',0],['Guitar',3500],['Turtle shell',1600],['Balloons',1200],['Phoenix wings',0],['Angel wings',0]],
  fur:[['Purple',0],['Blue',400],['Pink',400],['Green',400],['Orange',400],['Midnight',1500],['Snow',1500],['Gold',0],['Rainbow',0],['Mint',600],['Lava',5000],['Galaxy',0],['Diamond',0]],
  trail:[['Plain',0],['Stars',300],['Bubbles',300],['Hearts',600],['Confetti',800],['Snowflakes',1000],['Music notes',1300],['Rainbow',0],['Flowers',700],['Paint drops',900],['Lightning',2800],['Comets',0]]};
export const SLOTS=['hat','face','back','fur','trail'];
export const isPrize=(k,i)=>i>0&&!WEAR[k][i][1];
// One flat trail shape on a 2D canvas.
const TC=['#ee2f3c','#ff7a17','#ffc21a','#27b250','#1c78f0','#a338dc'];
export function drawTrail(x,kind,a,b,r,k,n){
  x.save();x.translate(a,b);x.globalAlpha=Math.min(1,k*1.6);x.fillStyle='#fff';x.strokeStyle='#fff';x.lineCap='round';
  if(kind===1){x.rotate(n+k*2);x.fillStyle='#ffd23d';x.beginPath();for(let i=0;i<10;i++){const q=i%2?r*.45:r,g=i*PI/5;x.lineTo(Math.cos(g)*q,Math.sin(g)*q)}x.closePath();x.fill()}
  if(kind===2){x.lineWidth=2.2;x.fillStyle='rgba(190,235,255,.35)';x.beginPath();x.arc(0,0,r,0,7);x.fill();x.stroke();x.beginPath();x.arc(-r*.35,-r*.35,r*.2,0,7);x.fillStyle='#fff';x.fill()}
  if(kind===3){x.rotate(Math.sin(n)*.4);x.fillStyle='#ff4f8d';x.beginPath();x.moveTo(0,r);x.bezierCurveTo(-r*1.7,-r*.2,-r*.8,-r*1.3,0,-r*.45);x.bezierCurveTo(r*.8,-r*1.3,r*1.7,-r*.2,0,r);x.fill()}
  if(kind===4){x.rotate(n+k*9);x.fillStyle=TC[Math.floor(n*7)%6];x.fillRect(-r*.8,-r*.4,r*1.6,r*.8*Math.abs(Math.cos(k*12+n))+1)}
  if(kind===5){x.rotate(n+k);x.lineWidth=2.4;for(let i=0;i<3;i++){x.rotate(PI/3);x.beginPath();x.moveTo(-r,0);x.lineTo(r,0);x.stroke()}}
  if(kind===6){x.fillStyle=TC[Math.floor(n*7)%6];x.beginPath();x.ellipse(-r*.3,r*.6,r*.5,r*.36,-.4,0,7);x.fill();x.fillRect(r*.05,-r,r*.2,r*1.6);x.beginPath();x.moveTo(r*.05,-r);x.quadraticCurveTo(r*.9,-r*.7,r*.7,0);x.quadraticCurveTo(r*.6,-r*.5,r*.05,-r*.5);x.fill()}
  if(kind===8){x.rotate(n+k);x.fillStyle=TC[Math.floor(n*7)%6];for(let i=0;i<5;i++){const g=i*PI*.4;x.beginPath();x.arc(Math.cos(g)*r*.6,Math.sin(g)*r*.6,r*.45,0,7);x.fill()}x.fillStyle='#ffe25a';x.beginPath();x.arc(0,0,r*.38,0,7);x.fill()}
  if(kind===9){x.fillStyle=TC[Math.floor(n*7)%6];x.beginPath();x.arc(0,r*.25,r*.75,0,PI);x.quadraticCurveTo(-r*.7,-r*.4,0,-r*1.3);x.quadraticCurveTo(r*.7,-r*.4,r*.75,r*.25);x.fill()}
  if(kind===10){x.rotate(Math.sin(n)*.5);x.fillStyle='#ffe25a';x.beginPath();for(const[a,b]of[[.1,-1.3],[-.75,.15],[-.1,.15],[-.35,1.3],[.75,-.25],[.1,-.25],[.5,-1.3]])x.lineTo(a*r,b*r);x.closePath();x.fill()}
  if(kind===11){x.rotate(-.5);const c=TC[Math.floor(n*7)%6];x.fillStyle=c;x.beginPath();x.moveTo(-r*.5,-r*.1);x.quadraticCurveTo(-r*.2,-r*1.6,0,-r*3);x.quadraticCurveTo(r*.2,-r*1.6,r*.5,-r*.1);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(0,0,r*.62,0,7);x.fill();x.fillStyle=c;x.beginPath();x.arc(0,0,r*.36,0,7);x.fill()}
  if(kind===7){TC.forEach((c,i)=>{x.fillStyle=c;x.fillRect(-r*.5,(i-3)*r*.42,r*1.1,r*.44)})}
  x.restore();
}

/* ---------- critters ---------- */
// Spots, stripes or stars painted onto a critter's skin.
function patterned(m){const u={uPat:{value:0}};m.userData.u=u;m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vO;uniform float uPat;').replace('#include <color_fragment>',`#include <color_fragment>
    if(uPat>.5){vec2 p=vec2(atan(vO.x,vO.z+.2)*1.15,vO.y);float k=0.;
      if(uPat<1.5){vec2 q=p*2.9;q.x+=.5*mod(floor(q.y),2.);k=1.-smoothstep(.27,.31,length(fract(q)-.5));}
      else if(uPat<2.5)k=smoothstep(.1,.22,sin(vO.y*13.+.5*sin(p.x*3.)));
      else{vec2 q=p*2.4;q.x+=.5*mod(floor(q.y),2.);q=fract(q)-.5;float an=atan(q.x,q.y),l=length(q);k=1.-smoothstep(-.02,.02,l-(.25+.13*cos(an*5.)));}
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb,vec3(1.),.62),k);}`)};m.customProgramCacheKey=()=>'crit';return m}
const lathe=(pts,seg=32)=>new T.LatheGeometry(new T.SplineCurve(pts.map(p=>new T.Vector2(...p))).getPoints(22).map(p=>new T.Vector2(Math.max(0,p.x),p.y)),seg);
const CB=[()=>ball(32),()=>at(ball(32),0,.08,0,.82,1.12,.8),()=>at(ball(32),0,-.1,0,1.16,.84,.95),()=>box(1.8,1.8,1.45,.5,6),()=>lathe([[0,1],[.55,.84],[.86,.35],[.9,-.3],[1.0,-.86],[.7,-.8],[0,-.72]]),()=>lathe([[0,1.22],[.22,1.0],[.62,.42],[.98,-.25],[.86,-.76],[.45,-.94],[0,-.96]])];
export function critter(spec,o={}){
  const[,b,top,eyes]=spec,g=new T.Group(),M=patterned(mat('#c8c4cc',{roughness:.38,clearcoat:.5,clearcoatRoughness:.25})),D=mat('#a9a4b0',{roughness:.45}),L=mat('#eceaf0',{roughness:.5}),bg=memo('cb'+b,CB[b]);
  const body=new T.Group();g.add(body);const T0=b===1?1.18:b===2?.72:b===3?.88:b===5?1.12:.96,zf=b===2?.93:b===3?.74:b===1?.78:b===4?.84:b===5?.8:.97;
  body.add(mesh(bg,M));const tum=mesh(ball(24),L,false);tum.position.set(0,-.46,zf*.6);tum.scale.set(.56,.42,zf*.46);body.add(tum);
  const add=(geo,m,x,y,z,sx=1,sy=sx,sz=sx,rz=0)=>{const q=mesh(geo,m);q.position.set(x,y,z);q.scale.set(sx,sy,sz);q.rotation.z=rz;body.add(q);return q};
  if(top===0)for(const s of[-1,1]){add(ball(20),M,s*.62,T0-.18,0,.36,.36,.2);add(ball(16),L,s*.62,T0-.18,.13,.21,.21,.12)}
  if(top===1)for(const s of[-1,1]){const h=add(memo('h1',()=>horn(.62,.2,.16)),memo('hm',()=>mat('#fff1d0',{roughness:.4})),s*.5,T0-.24,0);h.rotation.z=-s*.35;h.scale.x=s}
  if(top===2){add(memo('ant',()=>new T.TubeGeometry(new T.QuadraticBezierCurve3(V(0,0,0),V(0,.35,0),V(.24,.5,0)),12,.045,8)),D,0,T0-.06,0);add(ball(16),D,.27,T0+.47,0,.17)}
  if(top===3)for(let i=0;i<5;i++)add(memo('sp',()=>new T.ConeGeometry(.16,.5,12)),D,(i-2)*.24,T0+.06-Math.abs(i-2)*.12,0,1,1,1,-(i-2)*.3);
  if(top===4)for(const s of[-1,1]){add(memo('be',()=>new T.CapsuleGeometry(.2,.62,8,16)),M,s*.36,T0+.36,0,1,1,.6,-s*.16);add(memo('be2',()=>new T.CapsuleGeometry(.1,.5,6,12)),L,s*.36,T0+.36,.09,1,1,.6,-s*.16)}
  const leaf=top===5;if(leaf){add(memo('st',()=>new T.CylinderGeometry(.045,.06,.34,8)),D,0,T0+.1,0);for(const s of[-1,1])g['l'+s]=add(ball(16),D,s*.26,T0+.34,0,.3,.13,.16,s*.45)}
  if(top===6)for(const q of[-.35,0,.35])add(memo('tu',()=>new T.TubeGeometry(new T.QuadraticBezierCurve3(V(0,0,0),V(.02,.28,0),V(.16,.42,0)),10,.05,8)),D,q*.5,T0-.06,0,q<0?-1:1);
  for(const s of[-1,1]){add(ball(16),D,s*.4,-.93,.14,.27,.17,.34);g['a'+s]=add(memo('arm',()=>new T.CapsuleGeometry(.11,.22,6,12)),M,s*(b===2?1.12:b===3?.98:.92),-.12,.12,1,1,1,s*.6)}
  const xs=eyes===1?[0]:eyes===2?[-.34,.34]:[-.5,0,.5],er=eyes===1?.38:eyes===2?.28:.22,E=xs.map(q=>{const e=eye(er,'#4a2f8f',M);e.position.set(q,.16,Math.sqrt(Math.max(.1,1-q*q*1.1))*zf*.86);e.sleepy=true;body.add(e);return e});
  const mo=mesh(ball(20),mat('#5a1030',{roughness:.5}),false);mo.position.set(0,-.27,zf*.95);body.add(mo);const tn=mesh(ball(14),mat('#ff6f91',{roughness:.4}),false);tn.position.set(0,-.36,zf*.99);body.add(tn);
  const cheeks=[-1,1].map(s=>{const q=mesh(ball(12),mat('#ff7fa8',{transparent:true,opacity:.55}),false);q.position.set(s*.6,-.16,zf*.74);q.scale.set(.15,.1,.07);body.add(q);return q});
  let cur=null;
  g.set=o=>{
    const col=o.col?COL[o.col]:o.part?'#'+C('#c8c4cc').lerp(C(COL[o.part]),.6).getHexString():'#c4c0c9';if(col!==cur){cur=col;M.color.set(col);D.color.set(col).multiplyScalar(.62);L.color.set(col).lerp(C('#ffffff'),.68);if(leaf){g['l-1'].material=g.l1.material=o.col?memo('lf',()=>mat('#2fc25a')):D}}
    M.userData.u.uPat.value=o.pat||0;const a=o.awake;for(const e of E){e.close(a?(o.t+(o.ph||0))%3.4<.1?1:0:1);e.look(o.lx||0,o.ly||0)}
    mo.scale.set(a?.25:.09,a?.17+.05*Math.sin(o.t*9):.07,.1);tn.visible=a;tn.scale.set(.15,.07,.07);for(const c of cheeks)c.visible=a;
    const q=o.sq||0;body.scale.set(1+q*.14,1-q*.14,1+q*.14);body.rotation.z=o.tilt||0;for(const s of[-1,1])g['a'+s].rotation.z=a?s*(1.9+Math.sin(o.t*12+s)*.5):s*.5;
    if(o.spark!==undefined&&o.spark&&!g.halo){g.halo=new T.Group();for(let i=0;i<5;i++){const m=mesh(memo('star',star),memo('sm',()=>mat('#ffe25a',{emissive:'#ffb800',emissiveIntensity:.6,roughness:.3})),false);g.halo.add(m)}g.add(g.halo)}
    if(g.halo)g.halo.children.forEach((m,i)=>{const w=i*1.257+o.t*.9;m.position.set(Math.cos(w)*1.5,Math.sin(w)*1.35+.1,.3);m.scale.setScalar(.16+.07*Math.sin(o.t*5+i*2));m.rotation.z=o.t})
  };g.set({t:0,...o});return g;
}
export function star(){const s=new T.Shape();for(let i=0;i<10;i++){const r=i%2?.45:1,a=i*PI/5+PI/2;s[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}const g=new T.ExtrudeGeometry(s,{depth:.2,bevelEnabled:true,bevelSize:.12,bevelThickness:.12,bevelSegments:3});g.translate(0,0,-.1);return g}

/* ---------- houses ---------- */
// Sizes in world units; the origin is the middle of the front wall at ground level.
const SKIN=['#ffd9b8','#f2b98c','#c98a5a','#8f5a36','#6b4128'],HAIR=['#2b1b20','#6b3f1f','#d9a441','#c9502a','#8a8296','#3a2a6e'],SHIRT=['#ee2f3c','#1c78f0','#ffc21a','#27a58c','#a338dc','#ff7a17'];
// Somebody at a window: gray and dozing until the paint reaches them, then wide awake and waving.
export function folk(seed,u){
  const r=rng(seed*131+7),pick=a=>a[Math.floor(r()*a.length)],k=Math.floor(r()*5),sk=pick(SKIN),hr=pick(HAIR),sh=pick(SHIRT),B=ball(16),L=[[at(B,0,.02,0,.17,.15,.09),sh],[at(B,0,.25,.02,.135,.145,.12),sk],[at(B,-.135,.25,.01,.03,.04,.03),sk],[at(B,.135,.25,.01,.03,.04,.03),sk],[at(ball(8),0,.235,.14,.022,.018,.02),sk]];
  if(k===0)L.push([at(B,0,.32,-.01,.145,.1,.125),hr]);
  if(k===1)L.push([at(B,0,.3,-.03,.17,.13,.11),hr],[at(B,-.14,.19,-.03,.05,.14,.06),hr],[at(B,.14,.19,-.03,.05,.14,.06),hr]);
  if(k===2)for(let i=0;i<8;i++)L.push([at(ball(10),Math.cos(i*.45)*.13,.31+Math.sin(i*.45)*.08,-.01+(i%2)*.04,.065),hr]);
  if(k===3)L.push([at(B,0,.33,-.01,.14,.08,.125),hr],[at(B,0,.44,-.02,.07,.065,.07),hr]);
  if(k===4)L.push([at(new T.SphereGeometry(.15,16,8,0,PI*2,0,PI/2),0,.29,.0),sh],[at(ball(12),.0,.295,.12,.11,.018,.09),sh]);
  const M=paintable(mat('#fff',{vertexColors:true,roughness:.6}));Object.assign(M.userData.u,{uC:u.uC,uR:u.uR});
  const g=new T.Group(),bar=(x,y,w,h,z=.135)=>at(box(w,h,.012,.004,1),x,y,z),b=new T.Group(),arm=mesh(merge([[at(new T.CapsuleGeometry(.032,.15,4,8),0,.1,0),sh],[at(ball(10),0,.22,0,.045),sk]]),M,false);
  const shut=mesh(merge([[bar(-.05,.265,.05,.012),'#3a2238'],[bar(.05,.265,.05,.012),'#3a2238'],[at(ball(8),0,.185,.13,.02,.014,.01),'#7a3040']]),M,false),open=mesh(merge([[at(ball(10),-.05,.27,.125,.02,.026,.014),'#1c1020'],[at(ball(10),.05,.27,.125,.02,.026,.014),'#1c1020'],[at(ball(12),0,.19,.122,.05,.032,.02),'#9c2440'],[at(ball(8),-.044,.278,.139,.007),'#ffffff'],[at(ball(8),.056,.278,.139,.007),'#ffffff']]),M,false);
  arm.position.set(.13,.04,.06);b.add(mesh(merge(L),M,false),shut,open,arm);g.add(b);open.visible=arm.visible=false;const ph=r()*6,side=r()<.5?-1:1;arm.position.x*=side;
  g.act=(t,on)=>{open.visible=arm.visible=on;shut.visible=!on;b.position.y=on?Math.abs(Math.sin(t*5+ph))*.05:-.05+Math.sin(t*1.4+ph)*.012;b.rotation.z=on?Math.sin(t*5+ph)*.06:side*.16;arm.rotation.z=-side*(.35+Math.sin(t*11+ph)*.45)};
  g.end=()=>{b.children.forEach(m=>m.geometry.dispose());M.dispose()};g.act(0,false);return g;
}
// Fills some of a building's windows. spots: [x, y of the sill, z, scale]
function movein(g,spots,seed,n){const r=rng(seed*53+3),a=[...spots];g.folk=[];while(a.length&&g.folk.length<n){const[x,y,z,k]=a.splice(Math.floor(r()*a.length),1)[0],f=folk(seed*7+g.folk.length,g.u);f.position.set(x,y,z);f.scale.setScalar(k);g.add(f);g.folk.push(f)}const d=g.dispose;g.dispose=()=>{d();g.folk.forEach(f=>f.end())};g.live=(t,on)=>g.folk.forEach(f=>f.act(t,on))}
export function house({w,h,roof=0,win=2,door=.3,col=4,seed=1,folks=2}){const SP0=[];
  const r=rng(seed*977+5),pick=a=>a[Math.floor(r()*a.length)],L=[],G=[],base=C(COL[col]),tone=(k,m)=>'#'+base.clone().lerp(C(m),k).getHexString(),d=1.7,z=-d/2;
  const wall='#'+base.getHexString(),trim='#fffaf0',roofC=pick(['#5b3f9e','#c23a52','#2c6db0','#2e8f86']),dark=tone(.3,'#000');
  L.push([at(box(w,h,d,.05),0,h/2,z),wall],[at(box(w+.1,.24,d+.1,.05),0,.12,z),tone(.45,'#8a8296')]);
  const brick=r()<.5;if(brick)for(let i=0;i<w*h*2.2;i++){const bw=.2,bx=(r()-.5)*(w-.35),by=.4+r()*(h-.6);L.push([at(box(bw,.085,.03,.015,1),Math.round(bx/.22)*.22,Math.round(by/.13)*.13,.005),tone(.16,r()<.5?'#fff':'#000')])}else for(let y=.42;y<h-.05;y+=.17)L.push([at(box(w-.04,.022,.03,.008,1),0,y,.004),tone(.16,'#000')]);
  for(const s of[-1,1])L.push([at(box(.1,h-.2,.1,.02),s*(w/2-.03),h/2+.08,.0),trim]);
  // roof
  if(roof===0){const rh=.8,sh=new T.Shape();sh.moveTo(-w/2,0);sh.lineTo(0,rh);sh.lineTo(w/2,0);L.push([at(new T.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false}),0,h-.02,-d),wall]);const len=Math.hypot(w/2+.16,rh*1.12),a=Math.atan2(rh,w/2);
    for(const s of[-1,1])for(let i=0;i<5;i++){const k=(i+.5)/5;L.push([at(box(len/5+.05,.09,d+.3,.03,1),s*(w/2+.12)*(1-k),h+rh*k+.03,z+.02,1,1,1,-s*a+s*.06),i%2?roofC:'#'+C(roofC).multiplyScalar(.86).getHexString()])}
    L.push([at(box(.16,.12,d+.34,.04),0,h+rh+.06,z),trim]);G.push([at(new T.CylinderGeometry(.17,.17,.05,20),0,h+.3,.03,1,1,1,0,PI/2),'#28324e']);L.push([at(new T.TorusGeometry(.18,.045,8,22),0,h+.3,.04),trim])}
  if(roof===1){for(let i=0;i<4;i++){const k=i/4;L.push([at(new T.CylinderGeometry(Math.cos(Math.asin(Math.min(1,k+.25)))*.5+.0,Math.cos(Math.asin(k))*.5,.17,32),0,h+.1+i*.165,z,w+.16,1,d+.2),i%2?roofC:'#'+C(roofC).multiplyScalar(.86).getHexString()])}L.push([at(ball(14),0,h+.72,z,.15),'#ffc21a'],[at(box(w+.16,.12,d+.16,.04),0,h+.02,z),trim])}
  if(roof===2){L.push([at(box(w+.2,.2,d+.2,.05),0,h+.04,z),trim],[at(box(w+.06,.14,d+.06,.04),0,h+.2,z),roofC]);for(let i=0;i<Math.floor(w/.24);i++)L.push([at(box(.09,.12,.09,.02,1),-w/2+.15+i*.24,h-.12,.04),trim])
    if(r()<.6){const tx=(r()-.5)*(w-1);L.push([at(new T.CylinderGeometry(.3,.3,.5,18),tx,h+.75,z-.2),'#b5794a'],[at(new T.ConeGeometry(.36,.26,18),tx,h+1.13,z-.2),roofC],...[-1,1].map(s=>[at(box(.06,.3,.06,.01,1),tx+s*.2,h+.4,z-.05),dark])),L.push()}}
  if(roof===0&&r()<.7)L.push([at(box(.26,.7,.26,.03),w*.28,h+.62,z-.3),'#a8583e'],[at(box(.34,.1,.34,.03),w*.28,h+.98,z-.3),trim]);
  // windows with sill, shutters or flower box
  const n=win+1,ww=Math.min(.42,(w-.34)/n-.12),wh=.56,arch=r()<.35,shut=n<3&&w>1.7&&r()<.6,sc=tone(.5,'#123');
  for(let y=1.45;y<h-.42;y+=.98)for(let i=0;i<n;i++){const x=(i-(n-1)/2)*(w-.16)/n;
    L.push([at(box(ww+.13,wh+.13,.08,.03),x,y,.03),trim]);G.push([at(box(ww,wh,.05,.02),x,y,.06),r()<.3?'#ffe08a':'#31456e']);SP0.push([x,y-wh/2+.06,.14,Math.min(1.15,ww/.36)]);if(arch)L.push([at(new T.CylinderGeometry(ww/2+.065,ww/2+.065,.08,20,1,false,-PI/2,PI),x,y+wh/2+.05,.03,1,1,1,0,PI/2),trim]);
    L.push([at(box(.035,wh,.04,.01,1),x,y,.09),trim],[at(box(ww,.035,.04,.01,1),x,y+.02,.09),trim],[at(box(ww+.24,.07,.17,.02),x,y-wh/2-.08,.09),trim]);
    if(shut)for(const s of[-1,1])L.push([at(box(.15,wh+.06,.05,.02),x+s*(ww/2+.15),y,.05),sc]);
    if(r()<.3){L.push([at(box(ww+.12,.14,.18,.03),x,y-wh/2+.0,.16),'#a8683c']);for(let k=0;k<5;k++)L.push([at(ball(8),x+(k-2)*ww*.22,y-wh/2+.12+r()*.05,.18,.07),k%2?'#37b85c':pick(['#ff5f8f','#ffd23d','#ffffff'])])}}
  // door, steps, awning, lamp
  const dx=door<.5?-w/2+.48:w/2-.48,dc=pick(['#ee2f3c','#1c78f0','#ffc21a','#27a58c']);L.push([at(box(.64,1.06,.1,.05),dx,.7,.03),trim],[at(box(.5,.94,.08,.05),dx,.66,.07),dc],[at(box(.34,.26,.04,.03),dx,.88,.12),'#ffe9a8'],[at(box(.34,.3,.03,.03),dx,.46,.115),'#'+C(dc).multiplyScalar(.8).getHexString()],[at(ball(8),dx+.17,.64,.14,.04),'#ffd23d'],[at(box(.8,.12,.34,.03),dx,.12,.2),'#cfc6d4']);
  if(r()<.75&&w>1.5){const sx=-Math.sign(dx)*.26,aw=w-1.1,c2=pick(['#ee2f3c','#1c78f0','#27b250','#ff7a17']);G.push([at(box(aw-.1,.6,.05,.03),sx,.68,.05),'#3a5688']);L.push([at(box(aw,.72,.06,.03),sx,.68,.02),trim]);const k=Math.max(4,Math.round(aw/.2));for(let i=0;i<k;i++){const ax=sx-aw/2-.04+(i+.5)*(aw+.08)/k;L.push([at(box((aw+.08)/k,.05,.5,.01,1),ax,1.13,.24,1,1,1,0,.45),i%2?'#ffffff':c2],[at(ball(10),ax,1.0,.47,(aw+.08)/k/2,.08,.02),i%2?'#ffffff':c2])}}
  const g=new T.Group(),wm=paintable(mat('#fff',{vertexColors:true,roughness:.62})),gm=paintable(mat('#fff',{vertexColors:true,roughness:.06,clearcoat:1,envMapIntensity:1.5}));gm.userData.u=Object.assign(gm.userData.u,{uC:wm.userData.u.uC,uR:wm.userData.u.uR});
  g.add(mesh(merge(L),wm),mesh(merge(G),gm,false));g.u=wm.userData.u;{const own=[...g.children];g.dispose=()=>own.forEach(m=>{m.geometry.dispose();m.material.dispose()})}movein(g,SP0,seed,folks);
  g.top=h+(roof===0?.86:roof===1?.78:.27);return g;
}

/* ---------- props ---------- */
// Everything critters sit on that isn't a house. The seat is always .24 above h, in the middle.
export function perch(kind,{w,h,col=4,seed=1,folks=2}){
  if(kind==='house')return house({w,h,roof:2,win:w>2.2?2:1,col,seed,folks});
  const r=rng(seed*991+kind.length),L=[],G=[],SP0=[],base=C(COL[col]),main='#'+base.getHexString(),tone=(k,m)=>'#'+base.clone().lerp(C(m),k).getHexString(),lite=tone(.3,'#fff'),dark=tone(.28,'#000'),trim='#fffaf0',Z=-.85,B=ball(20),cyl=(a,b,q,n=20)=>new T.CylinderGeometry(a,b,q,n),p=(g,x,y,z,sx,sy,sz,c,rz=0,rx=0,ry=0)=>L.push([at(g,x,y,z,sx,sy,sz,rz,rx,ry),c]),T0=h+.24,ladder=(x,z,y1)=>{for(const s of[-1,1])p(cyl(.035,.035,y1,8),x+s*.17,y1/2,z,1,1,1,trim);for(let y=.25;y<y1;y+=.27)p(cyl(.028,.028,.34,8),x,y,z,1,1,1,trim,PI/2)};
  const deck=(y,c=trim)=>p(box(w,.14,1.6,.05),0,y,Z,1,1,1,c);
  if(kind==='tree'){const R=w*.52,cy=Math.max(.9,T0-R*.78);p(cyl(.2,.34,cy+.1,14),0,cy/2,Z,1,1,1,'#8a5a3a');p(cyl(.09,.14,.9,10),-.3,cy-.35,Z,1,1,1,'#8a5a3a',.7);p(cyl(.09,.14,.9,10),.32,cy-.3,Z,1,1,1,'#8a5a3a',-.7);for(let i=0;i<13;i++){const a=i*2.4,q=i?.62:0;p(B,Math.cos(a)*R*q,cy+Math.sin(a*1.3)*R*.34,Z+Math.sin(a)*R*.45,R*.56,R*.5,R*.5,[main,lite,dark][i%3])}p(B,0,T0-.34,Z,R*.62,.34,R*.55,lite);for(let i=0;i<9;i++)p(ball(10),Math.cos(i*2.1)*R*.75,cy+Math.sin(i*1.7)*R*.5,Z+R*.72,.08,.08,.06,i%2?'#fff':'#ffd23d');if(h>2.6){p(cyl(.018,.018,1.1,6),w*.3,cy-.75,Z+.35,1,1,1,trim);p(cyl(.018,.018,1.1,6),w*.3+.4,cy-.75,Z+.35,1,1,1,trim);p(box(.55,.07,.25,.03),w*.3+.2,cy-1.3,Z+.35,1,1,1,'#ee2f3c');SP0.push([w*.3+.2,cy-1.24,Z+.42,1.25])}}
  if(kind==='gazebo'){p(cyl(w*.52,w*.55,.3,8),0,.15,Z,1,1,.8,trim);for(let i=0;i<6;i++){const a=i*1.047+.5;p(cyl(.06,.07,h-.5,10),Math.cos(a)*w*.43,h/2,Z+Math.sin(a)*w*.3,1,1,1,trim)}for(let i=0;i<4;i++)p(cyl(w*(.56-i*.1),w*(.6-i*.1),.17,8),0,h-.42+i*.17,Z,1,1,.85,i%2?lite:main);p(cyl(.42,.5,.12,16),0,T0-.06,Z,1,1,1,'#ffc21a');for(const s of[-1,1])p(box(w*.34,.42,.06,.03),s*w*.26,.52,Z+w*.36,1,1,1,trim);SP0.push([0,.42,Z+.2,1.9],[-w*.25,.72,Z+w*.28,1.35],[w*.25,.72,Z+w*.28,1.35])}
  if(kind==='slide'){for(const x of[-1,1])for(const z of[-.6,.6])p(cyl(.075,.085,h+.1,12),x*(w/2-.12),h/2,Z+z,1,1,1,main);for(let y=h;y>.9;y-=1.35){p(box(w,.15,1.5,.05),0,y===h?h+.14:y,Z,1,1,1,y===h?lite:'#ffc21a');if(y<h){p(box(w-.1,.34,.06,.03),0,y+.38,Z+.7,1,1,1,trim);SP0.push([-.3,y+.12,Z+.6,1.35],[.4,y+.12,Z+.6,1.35])}}
    const sh=h-.9,y0=Math.min(h-.2,2.4),n=9;for(let i=0;i<n;i++){const k=i/(n-1),x=-w*.32+k*w*.7,y=y0*(1-k)+.2-Math.sin(k*PI)*.18;p(box(w*.7/n+.12,.07,.6,.02),x,y,.35,1,1,1,'#ee2f3c',-Math.atan2(y0,w*.7));for(const s of[-1,1])p(box(w*.7/n+.14,.2,.06,.02),x,y+.07,.35+s*.31,1,1,1,'#ffc21a',-Math.atan2(y0,w*.7))}ladder(-w*.38,.12,y0);p(new T.TorusGeometry(.3,.09,10,26),w*.24,h-.55,Z+.72,1,1,1,'#1c78f0');p(box(.62,.08,1.0,.04),0,T0-.04,Z,1,1,1,trim)}
  if(kind==='climb'){const n=Math.max(2,Math.round(h/.8)),q=h/n;for(let i=0;i<=n;i++)for(const z of[-.6,.6])p(cyl(.05,.05,w-.1,10),0,Math.max(.06,i*q),Z+z,1,1,1,i%2?trim:lite,PI/2);for(let i=0;i<4;i++)for(const z of[-.6,.6])p(cyl(.06,.06,h,10),-w/2+.08+i*(w-.16)/3,h/2,Z+z,1,1,1,[main,'#ffc21a','#1c78f0','#ee2f3c'][i]);p(box(w,.14,1.5,.05),0,h+.17,Z,1,1,1,main);for(let i=1;i<n;i++)if(i%2)SP0.push([((i*37)%3-1)*w*.28,i*q+.05,Z+.68,1.4])}
  if(kind==='hut'){const y0=Math.min(1.3,h*.4),bh=h-y0;for(const x of[-1,1])for(const z of[-.6,.6])p(cyl(.075,.085,y0,10),x*(w/2-.2),y0/2,Z+z,1,1,1,'#a8743f',x*.06);p(box(w+.1,.13,1.9,.04),0,y0,Z+.1,1,1,1,'#c98a4a');ladder(w*.3,.25,y0);const k=Math.round(w/.26);for(let i=0;i<k;i++)p(box(w/k-.01,bh,1.5,.03,1),-w/2+(i+.5)*w/k,y0+bh/2,Z,1,1,1,i%2?trim:main);p(box(w+.3,.13,1.95,.05),0,h+.0,Z,1,1,1,lite);p(box(w*.6,.18,1.0,.05),0,h+.15,Z,1,1,1,trim);for(let y=y0+.55;y<h-.35;y+=1.05){p(box(.78,.72,.08,.03),-w*.16,y+.12,-.08,1,1,1,trim);G.push([at(box(.62,.56,.05,.02),-w*.16,y+.12,-.04),'#31456e']);SP0.push([-w*.16,y-.14,.02,1.35]);p(new T.TorusGeometry(.17,.06,10,24),w*.3,y+.1,-.04,1,1,1,'#ee2f3c')}}
  if(kind==='sand'){const S1='#f2cf8c',S2='#e0b566';p(box(w,h*.55,1.5,.08),0,h*.275,Z,1,1,1,S1);p(cyl(w*.3,w*.36,h*.52,22),0,h*.74,Z,1,1,1,S1);for(const s of[-1,1]){p(cyl(w*.17,w*.2,h*.72,18),s*w*.36,h*.36,Z+.35,1,1,1,S1);for(let i=0;i<6;i++)p(box(.13,.15,.13,.02,1),s*w*.36+Math.cos(i*1.047)*w*.15,h*.72+.05,Z+.35+Math.sin(i*1.047)*w*.15,1,1,1,S2);p(cyl(.02,.02,.7,6),s*w*.36,h*.72+.35,Z+.35,1,1,1,trim);p(box(.36,.22,.02,.01,1),s*w*.36+.19,h*.72+.58,Z+.35,1,1,1,main)}for(let i=0;i<9;i++)p(box(.17,.17,.17,.02,1),Math.cos(i*.7)*w*.27,h+.04,Z+Math.sin(i*.7)*w*.27,1,1,1,S2);p(cyl(w*.24,w*.26,.3,20),0,T0-.15,Z,1,1,1,S1);p(cyl(.32,.32,.1,20),0,.45,-.09,1,1.6,1,'#8a6234',0,PI/2);for(let i=0;i<5;i++)p(ball(10),(i-2)*w*.17,h*.5-.1+(i%2)*.1,-.06,.1,.1,.05,i%2?main:lite)}
  if(kind==='mesa'){const n=Math.max(3,Math.round(h/.55)),q=h/n;for(let i=0;i<n;i++)p(cyl(w*(.44+.03*Math.sin(i*2+seed)),w*(.47+.03*Math.sin(i*2.7+seed)),q+.02,11),0,(i+.5)*q,Z,1,1,.72,i%3===1?lite:i%3===2?dark:main);p(cyl(w*.42,w*.45,.24,11),0,h+.12,Z,1,1,.72,'#ffdcae');for(let y=.7;y<h-.6;y+=1.15){const x=((y*3|0)%3-1)*w*.2;p(cyl(.3,.3,.12,20),x,y+.16,Z+w*.32,1,1,1,trim,0,PI/2);p(cyl(.24,.24,.14,20),x,y+.16,Z+w*.32+.01,1,1,1,'#3a2238',0,PI/2);SP0.push([x,y-.04,Z+w*.32+.05,1.25])}}
  if(kind==='ice'){const n=Math.max(2,Math.round(h/.62)),q=h/n;for(let i=0;i<n;i++){const k=Math.max(3,Math.round(w/.55));for(let j=0;j<k;j++)p(box(w/k-.03,q-.03,1.5,.07,2),-w/2+(j+.5)*w/k,(i+.5)*q,Z+(i+j)%2*.05,1,1,1,(i+j)%3?lite:tone(.62,'#fff'))}p(box(w+.12,.26,1.7,.12,3),0,h+.11,Z,1,1,1,'#ffffff');for(let i=0;i<7;i++)p(new T.ConeGeometry(.07,.3+r()*.25,8),-w/2+.2+i*(w-.4)/6,h-.13,.02,1,-1,1,'#eafaff');for(let y=.55;y<h-.6;y+=1.2)for(const s of[-1,1]){p(cyl(.29,.29,.1,20),s*w*.24,y+.18,-.05,1,1,1,trim,0,PI/2);G.push([at(cyl(.23,.23,.1,20),s*w*.24,y+.18,-.03,1,1,1,0,PI/2),'#31456e']);SP0.push([s*w*.24,y,.03,1.15])}}
  if(kind==='tent'){const n=12,bh=h-.75;for(let i=0;i<n;i++){const a=i*PI*2/n;p(box(w*.27,bh,.08,.03,1),Math.cos(a)*w*.44,bh/2,Z+Math.sin(a)*w*.3,1,1,1,i%2?trim:main,0,0,-a+PI/2)}p(cyl(w*.43,w*.43,bh-.05,24),0,bh/2,Z,1,1,.68,trim);for(let i=0;i<5;i++)p(cyl(w*(.5-i*.075),w*(.58-i*.075),.17,24),0,bh+.08+i*.165,Z,1,1,.78,i%2?trim:main);for(let i=0;i<10;i++)p(ball(12),-w*.55+(i+.5)*w*.11,bh-.02,Z+Math.sqrt(Math.max(0,1-((i-4.5)/5)**2))*w*.44,w*.055,.12,.04,i%2?trim:main);p(cyl(.36,.44,.16,20),0,T0-.08,Z,1,1,1,'#ffc21a');p(box(.62,.95,.06,.04),0,.52,Z+w*.32,1,1,1,'#3a2238');SP0.push([0,.42,Z+w*.33,1.7]);for(let y=1.6;y<bh-.5;y+=1.1){p(cyl(.27,.27,.08,20),0,y+.17,Z+w*.32,1,1,1,'#ffc21a',0,PI/2);p(cyl(.21,.21,.1,20),0,y+.17,Z+w*.32,1,1,1,'#3a2238',0,PI/2);SP0.push([0,y,Z+w*.33+.04,1.1])}}
  if(kind==='tower'||kind==='light'){const lt=kind==='light',R=w*(lt?.36:.43),n=Math.max(3,Math.round(h/.7)),q=h/n;for(let i=0;i<n;i++){const k=lt?1.12-i/n*.24:1;p(cyl(R*k,R*(k+(lt?.24/n:0)),q+.01,26),0,(i+.5)*q,Z,1,1,.85,lt?(i%2?trim:main):i%2?main:tone(.12,'#fff'))}p(cyl(R*1.18,R*1.05,.2,26),0,h+.0,Z,1,1,.85,trim);if(!lt)for(let i=0;i<11;i++)p(box(.2,.24,.2,.03,1),Math.cos(i*.571)*R*1.08,h+.2,Z+Math.sin(i*.571)*R*.92,1,1,1,lite);else for(let i=0;i<14;i++)p(cyl(.022,.022,.3,6),Math.cos(i*.449)*R*1.1,h+.22,Z+Math.sin(i*.449)*R*.93,1,1,1,trim);p(cyl(R*.8,R*.8,.16,22),0,T0-.07,Z,1,1,.85,lt?'#ffc21a':dark);for(let y=1.35;y<h-.5;y+=1.05){const f=R*.85*(lt?1.12-y/h*.24:1);p(box(.5,.62,.1,.05),0,y+.12,Z+f,1,1,1,trim);G.push([at(box(.36,.48,.1,.04),0,y+.12,Z+f+.02),'#31456e']);SP0.push([0,y-.1,Z+f+.08,1.15])}p(box(.6,.95,.1,.06),0,.5,Z+R*.86*(lt?1.12:1),1,1,1,'#a8683c');p(ball(8),.17,.5,Z+R*.86*(lt?1.12:1)+.07,.045,.045,.045,'#ffd23d')}
  if(kind==='robo'){const n=Math.max(2,Math.round(h/1.15)),q=h/n;for(let i=0;i<n;i++){const y=(i+.5)*q,c=[main,'#dfe8ee',lite][i%3];p(box(w-(i%2)*.24,q-.06,1.5,.14,3),0,y,Z,1,1,1,c);for(const s of[-1,1])for(const e of[-1,1])p(ball(8),s*(w/2-.24),y+e*(q/2-.2),-.08,.05,.05,.04,'#8a96aa');if(i%2===0){for(const s of[-1,1]){p(cyl(.27,.27,.12,22),s*w*.21,y+.08,-.08,1,1,1,'#47566e',0,PI/2);G.push([at(cyl(.21,.21,.13,22),s*w*.21,y+.08,-.07,1,1,1,0,PI/2),'#31456e']);SP0.push([s*w*.21,y-.1,.0,1.05])}}else{for(let j=0;j<4;j++)p(ball(12),(j-1.5)*.3,y,-.07,.1,.1,.05,TC[(j+i)%6]);p(box(w*.6,.06,.05,.01),0,y-.28,-.08,1,1,1,'#47566e')}}p(box(w+.1,.24,1.6,.08),0,h+.12,Z,1,1,1,'#8a96aa');for(const s of[-1,1]){p(cyl(.03,.03,.5,8),s*(w/2-.12),h+.45,Z,1,1,1,'#8a96aa');p(ball(12),s*(w/2-.12),h+.72,Z,.09,.09,.09,'#ee2f3c')}}
  const g=new T.Group(),wm=paintable(mat('#fff',{vertexColors:true,roughness:.62}));g.add(mesh(merge(L),wm));g.u=wm.userData.u;
  if(G.length){const gm=paintable(mat('#fff',{vertexColors:true,roughness:.06,clearcoat:1,envMapIntensity:1.5}));Object.assign(gm.userData.u,{uC:g.u.uC,uR:g.u.uR});g.add(mesh(merge(G),gm,false))}
  const own=[...g.children];g.dispose=()=>own.forEach(m=>{m.geometry.dispose();m.material.dispose()});movein(g,SP0,seed,folks);g.top=T0;return g;
}
export const PERCH={street:['house'],park:['tree','gazebo','tree'],play:['slide','climb','tree'],beach:['hut','sand','hut'],canyon:['mesa','mesa','tent'],ice:['ice'],harbor:['light','hut','house'],fair:['tent','slide','tent'],robot:['robo'],castle:['tower'],jungle:['tree','hut','tree']};
export const drop=()=>mesh(memo('drop',()=>lathe([[0,.62],[.06,.42],[.24,.08],[.33,-.16],[.24,-.4],[0,-.5]],20)),memo('dropM',()=>mat('#18a8ff',{roughness:.05,clearcoat:1,emissive:'#0a62d8',emissiveIntensity:.35,envMapIntensity:1.4})),false);
export function snack(bit){
  const g=new T.Group(),l=[];
  if(bit===1){l.push([lathe([[0,-.62],[.2,-.48],[.5,.02],[.5,.32],[.28,.46],[0,.46]],26),'#ee2f3c']);for(let i=0;i<22;i++){const y=-.4+(i%5)*.17,a=i*2.4,rr=.12+Math.min(.42,(y+.6)*.62);l.push([at(ball(6),Math.cos(a)*rr,y,Math.sin(a)*rr,.03,.045,.03),'#ffe08a'])}for(let i=0;i<6;i++){const a=i*1.047;l.push([at(ball(10),Math.cos(a)*.22,.47,Math.sin(a)*.22,.2,.05,.1,0,0,-a),'#2fb84e'])}l.push([at(new T.CylinderGeometry(.04,.05,.2,8),0,.56,0),'#2fb84e'])}
  if(bit===2){const c=new T.QuadraticBezierCurve3(V(-.5,.34,0),V(-.1,-.62,0),V(.56,.22,0)),t=new T.TubeGeometry(c,24,.2,8),p=t.attributes.position,q=V(0,0,0);for(let i=0;i<p.count;i++){const k=Math.floor(i/9)/24,s=.25+.75*Math.sin(PI*(.08+k*.84));c.getPoint(k,q);p.setXYZ(i,q.x+(p.getX(i)-q.x)*s,q.y+(p.getY(i)-q.y)*s,q.z+(p.getZ(i)-q.z)*s)}t.computeVertexNormals();l.push([t,'#ffc91f'],[at(ball(8),-.5,.35,0,.08),'#6b4a22'],[at(box(.09,.18,.09,.02),.6,.3,0,1,1,1,-.5),'#8f7a2a'])}
  if(bit===4){l.push([at(ball(28),0,0,0,.5),'#2f6df2']);for(let i=0;i<6;i++){const a=i*1.047;l.push([at(new T.ConeGeometry(.1,.2,8),Math.cos(a)*.17,.48,Math.sin(a)*.17,1,1,1,-Math.cos(a)*.6,Math.sin(a)*.6),'#173a9c'])}}
  if(bit===8){l.push([at(box(.62,.72,.5,.05),0,-.1,0),'#ffffff'],[at(box(.63,.2,.51,.05),0,-.18,0),'#64c0ff'],[at(new T.CylinderGeometry(.12,.44,.24,4),0,.38,0,1,1,.8,0,0,PI/4),'#ffffff'],[at(box(.6,.12,.05,.02),0,.52,0),'#64c0ff'])}
  g.add(mesh(merge(l),gloss));return g;
}
export function bubble(r){return mesh(ball(32),memo('bub',()=>mat('#dff5ff',{transparent:true,opacity:.26,roughness:.02,clearcoat:1,envMapIntensity:2.2,iridescence:1,iridescenceIOR:1.4,depthWrite:false})),false)}
export function bramble(L){ // a thorny vine with two grumpy knots at its ends
  const g=new T.Group(),l=[],r=rng(Math.round(L*99)),v='#4e3a74',tw=t=>[t,Math.sin(t*5)*.07,Math.cos(t*5)*.07];
  for(const p of[0,PI]){const pts=[];for(let i=0;i<=20;i++){const t=(i/20*2-1)*L;pts.push(V(t,Math.sin(t*6+p)*.12,Math.cos(t*6+p)*.12))}l.push([new T.TubeGeometry(new T.CatmullRomCurve3(pts),50,.13,8),p?v:'#66508f'])}
  for(let t=-L+.3;t<L-.2;t+=.2){const a=r()*6.28;for(const q of[a,a+PI]){l.push([at(new T.ConeGeometry(.075,.34,8).translate(0,.26,0),...tw(t),1,1,1,0,q),'#f2d5ff'])}if(r()<.3)l.push([at(ball(8),t,Math.cos(a)*.22,Math.sin(a)*.22,.16,.07,.1,a),'#6fbf4a'])}
  g.add(mesh(merge(l),gloss));
  g.heads=[-1,1].map(s=>{const h=new T.Group(),k=[[at(ball(24),0,0,0,.42),'#7a5fb0']];for(let i=0;i<16;i++){const y=1-i/7.5,a=i*2.4,q=Math.sqrt(Math.max(0,1-y*y));if(q*Math.sin(a)>.55)continue;k.push([at(new T.ConeGeometry(.08,.26,8),q*Math.cos(a)*.46,y*.46,q*Math.sin(a)*.46,1,1,1,Math.atan2(-q*Math.cos(a),y),q*Math.sin(a)*1.4),'#f2d5ff'])}
    for(const e of[-1,1])k.push([at(box(.24,.07,.1,.02),e*.16,.2,.38,1,1,1,-e*.45*-1),'#2c1a48']);k.push([at(new T.TorusGeometry(.1,.03,6,14,PI),0,-.2,.38),'#2c1a48']);h.add(mesh(merge(k),gloss));for(const e of[-1,1]){const y=eye(.13,'#ff5a3c',memo('kl',()=>mat('#6a50a0')));y.position.set(e*.15,.04,.34);y.close(.28);y.look(-.6,0);h.add(y)}h.position.x=s*L;g.add(h);return h});return g;
}
export function vacbot(){
  const g=new T.Group(),l=[[at(ball(28),.1,0,0,.62,.46,.46),'#ff4d57'],[at(new T.TorusGeometry(.455,.06,10,30),.18,0,0,1,1,1,0,0,PI/2),'#ffffff'],[at(new T.CylinderGeometry(.2,.42,.42,20,1,true),-.62,0,0,1,1,1,PI/2*1),'#ffc21a'],[at(new T.TorusGeometry(.42,.06,8,24),-.83,0,0,1,1,1,0,0,PI/2),'#ffdb63'],[at(ball(14),-.7,0,0,.1,.34,.34),'#2a1838'],[at(new T.CylinderGeometry(.05,.05,.3,8),.1,.55,0),'#dcd6e6'],[at(ball(12),.1,.74,0,.12),'#ffc21a']];for(const s of[-1,1])l.push([at(ball(12),.62,-.1,s*.3,.26,.12,.12),'#dcd6e6']);
  g.add(mesh(merge(l),mat('#fff',{vertexColors:true,roughness:.22,clearcoat:1,side:2})));const lm=mat('#c22b3a');for(const s of[-1,1]){const e=eye(.17,'#ffc21a',lm);e.position.set(-.12+s*.17,.12,.4);e.close(.3);e.look(-.8,0);g.add(e)}return g;
}
export function tree(k=0,s=1){const r=rng(k*31+7),l=[[at(new T.CylinderGeometry(.09,.14,.8,10),0,.4,0),'#8a5a3a']],q=['#3fb75a','#57c96a','#2fa04c'];if(k%3===2)for(let i=0;i<4;i++)l.push([at(new T.ConeGeometry(.62-i*.13,.62,18),0,.85+i*.34,0),q[i%3]]);else for(let i=0;i<8;i++){const a=i*2.4;l.push([at(ball(14),Math.cos(a)*.34*(i?1:0),1.15+r()*.5,Math.sin(a)*.3*(i?1:0),.36+r()*.14),q[i%3]])}if(k%3===1)for(let i=0;i<7;i++){const a=i*2.1;l.push([at(ball(8),Math.cos(a)*.5,1.1+r()*.55,Math.abs(Math.sin(a))*.5+.1,.075),'#ff5a4a'])}const m=mesh(merge(l),matte);m.scale.setScalar(s);return m}
export const lamp=()=>mesh(memo('lamp',()=>merge([[at(new T.CylinderGeometry(.05,.07,2.1,10),0,1.05,0),'#3b4a72'],[at(new T.CylinderGeometry(.14,.17,.16,14),0,.08,0),'#3b4a72'],[at(ball(18),0,2.26,0,.2),'#fff3c4'],[at(new T.ConeGeometry(.24,.16,16),0,2.48,0),'#3b4a72'],[at(new T.TorusGeometry(.08,.03,6,14),0,2.05,0,1,1,1,0,PI/2),'#ffc21a']])),gloss);
export const hydrant=()=>mesh(memo('hyd',()=>merge([[at(new T.CylinderGeometry(.13,.15,.42,14),0,.23,0),'#ff4d3d'],[at(ball(14),0,.45,0,.14),'#ff4d3d'],[at(new T.CylinderGeometry(.18,.18,.07,14),0,.04,0),'#ffc21a'],[at(new T.CylinderGeometry(.06,.06,.4,10),0,.32,0,1,1,1,PI/2),'#ffc21a']])),gloss);
export const mailbox=()=>mesh(memo('mail',()=>merge([[at(box(.08,.6,.08,.02),0,.3,0),'#b5794a'],[at(box(.3,.26,.44,.1),0,.7,0),'#1c78f0'],[at(box(.03,.2,.08,.01),.18,.82,0),'#ee2f3c']])),gloss);
export const bush=(k=0)=>mesh(memo('bush'+k%3,()=>{const r=rng(k+3),l=[];for(let i=0;i<7;i++)l.push([at(ball(12),(i-3)*.2,.16+r()*.12,(r()-.5)*.2,.24+r()*.08),['#3fb75a','#57c96a','#2fa04c'][i%3]]);for(let i=0;i<6;i++)l.push([at(ball(8),(i-2.5)*.22,.3+r()*.14,.22,.055),['#ff7fae','#ffe25a','#ffffff'][k%3]]);return merge(l)}),matte);
export function cloud(k=0,col='#ffffff'){const r=rng(k*17+1),l=[];for(let i=0;i<9;i++){const u=i/8*2-1;l.push([at(ball(18),u*1.15,(1-u*u)*.28+(i%2?.16:-.04),(i%2?-.12:.22),.32+(1-u*u)*.3),col])}l.push([at(ball(18),0,-.08,0,1.4,.26,.5),col]);return mesh(merge(l),memo('cl',()=>mat('#fff',{vertexColors:true,roughness:1,emissive:'#dcecff',emissiveIntensity:.42})),false)}

/* ---------- blobs of paint ---------- */
export class Blobs{ // every flying drop of paint in one draw call
  constructor(n=300){this.m=new T.InstancedMesh(ball(14),mat('#ffffff',{roughness:.1,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:1.1}),n);this.m.castShadow=true;this.m.frustumCulled=false;this.n=n;this.i=0;this.M=new T.Matrix4();this.c=new T.Color();this.m.setColorAt(0,this.c)}
  begin(){this.i=0}
  add(x,y,z,r,c,sy=1,sz=1){if(this.i>=this.n)return;this.M.makeScale(r,r*sy,r*sz).setPosition(x,y,z);this.m.setMatrixAt(this.i,this.M);this.m.setColorAt(this.i++,this.c.set(c))}
  end(){this.m.count=this.i;this.m.instanceMatrix.needsUpdate=true;this.m.instanceColor.needsUpdate=true}
}

/* ---------- stage: light, sky, camera ---------- */
export function stage(canvas,{fov=26}={}){
  const R=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false}),S=new T.Scene(),cam=new T.PerspectiveCamera(fov,1,.5,120);
  R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.NeutralToneMapping;R.toneMappingExposure=1;
  // Soft studio reflections: a bright window above, coloured bounce from the sides.
  const e=new T.Scene(),panel=(c,i,x,y,z,w,h)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:C(c).multiplyScalar(i),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)};e.background=C('#8fb4e8');panel('#ffffff',9,-4,7,5,5,3.4);panel('#ffe8c8',4,8,3,2,3,6);panel('#ff9ad0',1.2,-8,0,0,5,8);panel('#6a8a5a',.8,0,-7,0,14,14);
  S.environment=new T.PMREMGenerator(R).fromScene(e,.03).texture;S.environmentIntensity=.55;
  const sun=new T.DirectionalLight('#fff0d8',2.9),hemi=new T.HemisphereLight('#cfe6ff','#ffd9b8',1.0);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;sun.shadow.radius=5;S.add(sun,sun.target,hemi);
  const skyU={a:{value:C('#2f9bf2')},b:{value:C('#c9efff')}},sky=new T.Mesh(new T.SphereGeometry(90,24,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:skyU,vertexShader:'varying float y;void main(){y=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float y;uniform vec3 a,b;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(-.02,.3,y)),1.);\n#include <colorspace_fragment>\n}'}));S.add(sky);
  S.fog=new T.Fog('#c9efff',30,85);
  const st={R,S,cam,sun,hemi,sky,skyU,fov,
    // Make the z=0 plane line up exactly with a view `w` x `h` units whose bottom is at y=y0.
    fit(cssW,cssH,w,y0,dpr){R.setPixelRatio(dpr);R.setSize(cssW,cssH,false);const h=w*cssH/cssW;st.w=w;st.h=h;st.d=h/2/Math.tan(fov*PI/360);cam.aspect=cssW/cssH;cam.position.set(0,y0+h/2,st.d);cam.lookAt(0,y0+h/2,0);cam.far=st.d+90;S.fog.near=st.d+6;S.fog.far=st.d+62;cam.updateProjectionMatrix();sky.position.copy(cam.position);
      const s=sun.shadow.camera;s.left=-w*.75;s.right=w*.75;s.top=h*.62;s.bottom=-h*.62;s.near=1;s.far=46;s.updateProjectionMatrix();sun.position.set(-6,y0+h*.5+11,15);sun.target.position.set(0,y0+h*.5,-1)},
    theme(o){skyU.a.value.set(o.sky[0]);skyU.b.value.set(o.sky[1]);S.fog.color.set(o.sky[1]);sun.color.set(o.sun||'#fff0d8');sun.intensity=o.si??2.9;hemi.color.set(o.sky[1]);hemi.groundColor.set(o.bounce||'#ffd9b8');hemi.intensity=o.hi??1}};
  return st;
}

/* ---------- the town around the players ---------- */
export const THEMES=[
 {name:'Sunny Street',sky:['#2f97f5','#c8eeff'],walk:'#ffe3ac',road:'#625c78',grass:'#6ccf5c',far:'#4fb87a'},
 {name:'Peach Beach',sky:['#ff9a6b','#ffe9c2'],walk:'#fff0cf',road:'#38b5c9',grass:'#ffd98f',far:'#f2a977',sun:'#ffd9b0',bounce:'#ffc59a',set:'palm'},
 {name:'Mint Mountain',sky:['#38c2b8','#dcfff0'],walk:'#eefbe0',road:'#3f8f80',grass:'#7fe0a8',far:'#3fae95'},
 {name:'Candy Hills',sky:['#ff7ab8','#ffe3f1'],walk:'#fff3f8',road:'#c04f92',grass:'#ffb3d6',far:'#ff8cc0',bounce:'#ffc0dc'},
 {name:'Night Town',sky:['#141a5c','#5a5fc4'],walk:'#a9b2f0',road:'#2a2660',grass:'#2f8a7d',far:'#25406e',sun:'#b9c6ff',si:1.7,hi:.8,bounce:'#7a6ad8'},
 {name:'Moon Street',sky:['#0e1440','#4a3f9a'],walk:'#d5d0ea',road:'#4a4570',grass:'#a9a3c9',far:'#7d76a8',sun:'#e8e4ff',si:2.4,hi:.9,bounce:'#8f84e0',set:'moon',stars:1},
 {name:'Frosty Hill',sky:['#5aa9ee','#eef8ff'],walk:'#e6f2fb',road:'#8fb4d4',grass:'#f4fbff',far:'#cfe6f7',sun:'#fff6e6',bounce:'#d5e9ff',set:'snow'},
 {name:'Fan Factory',sky:['#3f8fb8','#ffe6bd'],walk:'#e8d2b4',road:'#5e5566',grass:'#b9b06a',far:'#8c8aa3',bounce:'#ffd9a6',set:'factory'},
 {name:'Yawning Hollow',sky:['#5a3f9c','#ffb48a'],walk:'#e3cdf0',road:'#4d3f73',grass:'#6fa88a',far:'#7a62ad',sun:'#ffd0a0',si:2.3,bounce:'#c79af0',set:'hollow',stars:1},
 {name:'Copycat Jungle',sky:['#1fa58c','#e6ffd0'],walk:'#f0dfa6',road:'#4a6b4f',grass:'#38a84e',far:'#1f8a5a',bounce:'#c5f0a0',set:'jungle'},
 {name:'Candy Coast',sky:['#ff86c4','#fff0d6'],walk:'#fff6e2',road:'#b8478f',grass:'#ffc4de',far:'#ff9ccc',bounce:'#ffd0e4',set:'candy'},
 {name:'Rainbow Road',sky:['#4a7dff','#ffe3f6'],walk:'#ffffff',road:'#6a4fd0',grass:'#8fe6c0',far:'#9fb4ff',bounce:'#ffe0f4',set:'rainbow'},
 {name:'Popcorn Palace',sky:['#e8475a','#ffe9b8'],walk:'#fff1cf',road:'#a8323f',grass:'#ffd36b',far:'#f0a04a',bounce:'#ffd9a0',set:'popcorn'},
 {name:'Chili Canyon',sky:['#ff7a3d','#ffe0a8'],walk:'#ffdcae',road:'#9c4a35',grass:'#e8935a',far:'#c9603f',sun:'#ffd9a8',bounce:'#ffb07a',set:'canyon'},
 {name:'Ice Pop Peaks',sky:['#3aa0f0','#d6f6ff'],walk:'#eafaff',road:'#5fb2d8',grass:'#bfeefa',far:'#8fd6f2',sun:'#fff4e6',bounce:'#c8f0ff',set:'icepop'},
 {name:'Bubblegum Bay',sky:['#4fc3d9','#ffe0f0'],walk:'#fff0f6',road:'#2f9fb8',grass:'#ff9ccb',far:'#ff7ab4',bounce:'#ffc6e2',set:'gum'},
 {name:'Rainy Harbor',sky:['#4f7fa8','#d5e6ee'],walk:'#e2dccb',road:'#3d6f94',grass:'#7fae8a',far:'#6d93a8',sun:'#f2f0ea',si:2.4,bounce:'#bcd2dc',set:'harbor'},
 {name:'Funhouse Fair',sky:['#5b4be0','#ffd6a0'],walk:'#ffe9c4',road:'#5a3f9c',grass:'#7fcf6a',far:'#e8609a',sun:'#ffd9b0',bounce:'#ffc59a',set:'fair'},
 {name:'Robot Row',sky:['#2f7f9c','#d8fff0'],walk:'#dfe8ee',road:'#47566e',grass:'#8fb8b0',far:'#7f9ab0',bounce:'#c5f0e4',set:'robot'},
 {name:'Dream Castle',sky:['#2b2a8c','#ff9ed0'],walk:'#ffe6f4',road:'#5b3fa8',grass:'#9a86e8',far:'#7a5fd0',sun:'#ffe0f0',si:2.5,bounce:'#e0b0ff',set:'castle',stars:1},
 {name:'City Park',sky:['#3aa6f2','#e2f8d8'],walk:'#a8e08a',road:'#4fb3d6',grass:'#5cc552',far:'#3fae5f',bounce:'#c5f0a0',set:'park'},
 {name:'Playground',sky:['#54b4ff','#fff1c4'],walk:'#ffcf8a',road:'#e8704f',grass:'#7ad667',far:'#57bd74',bounce:'#ffe0a8',set:'play'},
 {name:'Splash Beach',sky:['#18a7e0','#d8fbff'],walk:'#ffe9b0',road:'#22b8cf',grass:'#ffe2a0',far:'#3cc0d8',bounce:'#fff0c8',set:'palm'}];
// What stands behind the houses in each world, one strip 24 units wide, merged into a single mesh.
function scenery(name,k){
  const r=rng(k*77+name.length*13),L=[],B=ball(14),cyl=(a,b,h,n=12)=>new T.CylinderGeometry(a,b,h,n),cone=(a,h,n=16)=>new T.ConeGeometry(a,h,n);
  const spots=Array.from({length:12},(_,i)=>({x:i*2+.6+r()*.8-12,z:-6.2-(i*3%4)*1.7,s:1.5+r()*.9,i}));
  for(const{x,z,s,i}of spots){const p=(g,X,Y,Z,sx,sy,sz,c,rz=0,rx=0)=>L.push([at(g,x+X*s,Y*s,z+Z*s,sx*s,sy*s,sz*s,rz,rx),c]);
    if(name==='moon'){if(i%4===1){p(cyl(.05,.05,1.7),0,.85,0,1,1,1,'#ffffff');p(box(.7,.42,.05,.02),.37,1.5,0,1,1,1,['#ff4f9a','#ffc21a','#1c78f0'][i%3])}else if(i%4===3){p(lathe([[0,2.3],[.3,1.7],[.42,.9],[.34,.3],[0,.28]],20),0,.1,0,1,1,1,'#f2effa');p(cone(.32,.6),0,2.2,0,1,1,1,'#ee2f3c');p(B,0,1.5,.36,.17,.17,.08,'#1c78f0');for(const q of[-1,1])p(cone(.24,.8),q*.4,.4,0,1,1,.4,'#ee2f3c')}else{p(B,0,.2,0,.9,.55,.7,'#8f88b8');p(B,.5,.12,.3,.5,.32,.4,'#a59fcb');p(B,-.25,.55,.45,.17,.1,.1,'#6f6899')}}
    if(name==='snow'){if(i%5===2){p(B,0,.45,0,.55,.52,.52,'#ffffff');p(B,0,1.15,0,.38,.36,.36,'#ffffff');p(cone(.07,.35,8),0,1.15,.5,1,1,1,'#ff7a17',0,1.4);for(const q of[-1,1])p(B,q*.13,1.26,.32,.05,.05,.04,'#2b1b45');p(cyl(.3,.3,.4),0,1.62,0,1,1,1,'#ee2f3c')}else{p(cyl(.1,.14,.6),0,.3,0,1,1,1,'#8a5a3a');for(let j=0;j<4;j++){p(cone(.78-j*.16,.72,18),0,.85+j*.4,0,1,1,1,['#2f8f6a','#3aa57a'][j%2]);p(cone(.62-j*.14,.34,18),0,1.07+j*.4,0,1,1,1,'#ffffff')}}}
    if(name==='factory'){if(i%3===0){p(cyl(.28,.42,3.1,18),0,1.55,0,1,1,1,'#c8634a');p(cyl(.33,.33,.28,18),0,2.5,0,1,1,1,'#fff0dc');for(let j=0;j<4;j++)p(B,.2+j*.3,3.3+j*.32,0,.24+j*.1,.22+j*.09,.24+j*.08,'#ffffff')}else if(i%3===1){const G=[[new T.CylinderGeometry(.75,.75,.3,24),0]];p(G[0][0],0,1.1,0,1,1,1,'#ffc21a',0,PI/2);for(let j=0;j<10;j++)p(box(.24,.3,.3,.03),Math.cos(j*.628)*.84,1.1+Math.sin(j*.628)*.84,0,1,1,1,'#ffc21a',j*.628+PI/2);p(cyl(.3,.3,.4,18),0,1.1,0,1,1,1,'#8a7aa8',0,PI/2);p(cyl(.1,.14,1),0,.3,-.2,1,1,1,'#6a5f80')}else{p(cyl(.7,.7,1.5,24),0,.95,0,1,1,1,'#5fa8c4');p(B,0,1.7,0,.7,.35,.7,'#7cc3dc');p(cyl(.73,.73,.12,24),0,.7,0,1,1,1,'#ffffff')}}
    if(name==='hollow'){if(i%3===1){p(lathe([[0,1],[.18,.9],[.2,.1],[.26,0]],16),0,0,0,1,1,1,'#fff0e0');p(new T.SphereGeometry(.8,22,10,0,PI*2,0,PI/2),0,.8,0,1,.85,1,'#d1477a');for(let j=0;j<6;j++)p(B,Math.cos(j*1.05)*.5,1.2+(j%2)*.16,Math.abs(Math.sin(j*1.05))*.5+.1,.12,.09,.09,'#ffffff')}else{p(cyl(.12,.24,1.7),0,.85,0,1,1,1,'#5a3f6e');for(let j=0;j<7;j++)p(B,Math.cos(j*2.4)*.55,1.9+r()*.5,Math.sin(j*2.4)*.4,.5,.42,.45,['#8d62c9','#a67be0','#7450b3'][j%3])}}
    if(name==='jungle'||name==='palm'){const j0=name==='jungle';for(let j=0;j<6;j++)p(cyl(.13,.16,.42),j*j*.022,.2+j*.38,0,1,1,1,j%2?'#a8743f':'#8f5f32',-j*.05);for(let j=0;j<8;j++){const a=j*.785;p(B,.55+Math.cos(a)*.6,2.38-Math.abs(Math.cos(a))*.1,Math.sin(a)*.6,.72,.09,.2,['#23a34a','#3cc261'][j%2],-Math.cos(a)*.42)}for(const q of[-.12,.14])p(B,.55+q,2.2,.15,.14,.14,.14,'#7a4f2c');if(j0){for(let j=0;j<5;j++)p(B,(j-2)*.35,.25,.6,.3,.42,.2,['#1c8f43','#2fb35a'][j%2]);p(B,-.5,.75,.8,.22,.22,.12,['#ff4f9a','#ffc21a','#ff7a17'][i%3])}}
    if(name==='candy'){if(i%3===0){p(cyl(.07,.07,1.9),0,.95,0,1,1,1,'#ffffff');p(cyl(.75,.75,.22,30),0,2.2,0,1,1,1,['#ff4f9a','#24b5c9','#ffc21a','#a338dc'][i%4],0,PI/2);for(let j=0;j<3;j++)p(new T.TorusGeometry(.2+j*.2,.06,8,26),0,2.2,.1,1,1,1,'#ffffff')}else if(i%3===1){p(cyl(.6,.42,.8,20),0,.4,0,1,1,1,'#ffb04a');for(let j=0;j<3;j++)p(B,0,.95+j*.27,0,.66-j*.17,.27,.62-j*.16,['#fff0f7','#ff9ccc','#fff0f7'][j]);p(B,0,1.8,0,.15,.15,.15,'#ee2f3c')}else{for(let j=0;j<7;j++)p(cyl(.13,.13,.27),0,.14+j*.26,0,1,1,1,j%2?'#ffffff':'#ee2f3c');for(let j=0;j<6;j++)p(B,.3-Math.cos(j*.55)*.3,1.9+Math.sin(j*.55)*.34,0,.14,.14,.14,j%2?'#ffffff':'#ee2f3c')}}
    if(name==='park'){if(i%4===1){p(cyl(.75,.85,.3,24),0,.15,0,1,1,1,'#dfe6ee');p(cyl(.66,.66,.08,24),0,.3,0,1,1,1,'#5cc8f2');p(cyl(.1,.16,.8),0,.6,0,1,1,1,'#dfe6ee');p(cyl(.4,.2,.14,20),0,1.0,0,1,1,1,'#dfe6ee');for(let j=0;j<7;j++)p(B,Math.cos(j*.9)*.3,1.2+(j%2)*.16,Math.sin(j*.9)*.3,.09,.16,.09,'#bfeeff');p(B,0,1.45,0,.1,.22,.1,'#bfeeff')}else if(i%4===3){p(box(1.3,.1,.4,.03),0,.42,.1,1,1,1,'#c98a4a');p(box(1.3,.3,.08,.03),0,.75,-.08,1,1,1,'#c98a4a');for(const q of[-.5,.5])p(box(.09,.45,.4,.02),q,.2,.08,1,1,1,'#3b4a72');for(let j=0;j<6;j++)p(B,(j-2.5)*.35,.14,.55,.17,.14,.14,['#ff5f8f','#3cc261','#ffd23d'][j%3])}else{p(cyl(.13,.2,1.2),0,.6,0,1,1,1,'#8a5a3a');for(let j=0;j<8;j++)p(B,Math.cos(j*2.4)*.45*(j?1:0),1.5+r()*.5,Math.sin(j*2.4)*.35*(j?1:0),.5,.46,.46,['#3fb75a','#57c96a','#2fa04c'][j%3])}}
    if(name==='play'){if(i%4===0){for(const q of[-1,1]){p(cyl(.05,.05,1.9),q*.95-.18,.9,0,1,1,1,'#1c78f0',-.2);p(cyl(.05,.05,1.9),q*.95+.18,.9,0,1,1,1,'#1c78f0',.2)}p(cyl(.05,.05,2.2),0,1.8,0,1,1,1,'#ffc21a',PI/2);for(const q of[-.45,.45]){for(const e of[-.13,.13])p(cyl(.012,.012,1.15,6),q+e,1.2,0,1,1,1,'#ffffff');p(box(.36,.06,.22,.02),q,.62,0,1,1,1,'#ee2f3c')}}else if(i%4===2){p(cyl(.1,.14,.5),0,.25,0,1,1,1,'#a338dc');p(box(2,.09,.3,.03),0,.55,0,1,1,1,'#ffc21a',.2);for(const q of[-1,1])p(B,q*.85,.68+q*.17,0,.14,.14,.14,q<0?'#ee2f3c':'#1c78f0')}else{p(cyl(.13,.18,1),0,.5,0,1,1,1,'#8a5a3a');for(let j=0;j<7;j++)p(B,Math.cos(j*2.4)*.42*(j?1:0),1.35+r()*.5,Math.sin(j*2.4)*.35*(j?1:0),.48,.44,.44,['#4cc364','#68d47a','#39ad54'][j%3])}}
    if(name==='popcorn'){if(i%3===1){p(cyl(.5,.34,1.1,4),0,.55,0,1,1,1,'#ffffff',0);for(let j=0;j<4;j++)p(box(.13,1.08,.03,.01),-.33+j*.22,.56,.36,1,1,1,'#ee2f3c');for(let j=0;j<11;j++)p(B,Math.cos(j*2.4)*.36*(j%3?1:.3),1.15+(j*5%4)*.13,Math.sin(j*2.4)*.3,.2,.18,.2,j%3?'#fff3cf':'#ffe08a')}else if(i%3===0){p(cyl(.42,.5,2.0,20),0,1,0,1,1,1,'#fff1cf');p(cone(.62,.9,20),0,2.45,0,1,1,1,'#ee2f3c');p(B,0,2.95,0,.1,.1,.1,'#ffc21a');p(box(.3,.5,.05,.02),0,1.2,.47,1,1,1,'#a8323f');for(let j=0;j<8;j++)p(box(.16,.2,.16,.02),Math.cos(j*.785)*.46,2.05,Math.sin(j*.785)*.46,1,1,1,'#ffffff')}else for(let j=0;j<8;j++)p(B,(j-3.5)*.22,.2+(j*3%4)*.16,(j%3)*.2,.3,.27,.3,j%3?'#fff3cf':'#ffe08a')}
    if(name==='canyon'){if(i%3===0){for(let j=0;j<4;j++)p(cyl(.8-j*.09,.88-j*.09,.62,9),0,.3+j*.6,0,1,1,1,['#c9603f','#e07a4a','#b8503a','#e8935a'][j])}else if(i%3===1){p(cyl(.2,.24,1.7,14),0,.85,0,1,1,1,'#3f9c5a');p(B,0,1.7,0,.2,.2,.2,'#3f9c5a');for(const q of[-1,1]){p(cyl(.11,.11,.4,10),q*.34,.85+q*.14,0,1,1,1,'#4cb06a',PI/2);p(cyl(.11,.11,.55,10),q*.52,1.12+q*.14,0,1,1,1,'#4cb06a');p(B,q*.52,1.4+q*.14,0,.11,.11,.11,'#4cb06a')}p(B,0,1.95,0,.12,.09,.12,'#ff4f9a')}else{p(horn(1.5,.34,.4,12),0,.1,0,1,1,1,'#ee2f3c',-.2);p(cyl(.05,.09,.3),0,.0,0,1,1,1,'#2f9a4c');p(B,.7,.1,.3,.35,.22,.28,'#b8503a')}}
    if(name==='icepop'){if(i%2){const c=[['#ff4f9a','#ffc21a'],['#1c78f0','#84d0ff'],['#ff7a17','#ffe25a'],['#27b250','#d6ff9a']][(i>>1)%4];p(cyl(.09,.09,.8),0,.35,0,1,1,1,'#e0b076');p(box(.9,1.0,.4,.16,4),0,1.15,0,1,1,1,c[0]);p(box(.9,.8,.4,.16,4),0,1.75,0,1,1,1,c[1])}else{p(cone(.95,2.2,7),0,1.0,0,1,1,1,'#9fdcf5');p(cone(.55,1.27,7),0,1.5,.0,1,1,1,'#ffffff');p(cone(.5,1.2,6),.8,.5,.3,1,1,1,'#c5efff')}}
    if(name==='gum'){if(i%3===0){p(cyl(.42,.55,.75,20),0,.38,0,1,1,1,'#ee2f3c');p(B,0,1.35,0,.72,.72,.72,'#dff5ff');for(let j=0;j<16;j++){const a=j*2.4,y=1-j/8;p(B,Math.cos(a)*Math.sqrt(1-Math.min(1,y*y))*.62,1.35+y*.55,Math.abs(Math.sin(a))*.45+.2,.15,.15,.15,TC[j%6])}p(cyl(.3,.36,.16,18),0,2.08,0,1,1,1,'#ee2f3c');p(cyl(.15,.15,.06,14),0,.4,.52,1,1,1,'#ffc21a',0,PI/2)}else if(i%3===1){p(cyl(.05,.05,.9),0,.45,0,1,1,1,'#ffffff');for(let j=0;j<3;j++)p(B,(j-1)*.42,1.2+(j%2)*.45,0,.42-j*.04,.42-j*.04,.4,['#ff9ccb','#ffc6e2','#ff7ab4'][j])}else{for(let j=0;j<5;j++)p(B,(j-2)*.42,.22+(j%2)*.12,0,.36,.3,.32,['#ff7ab4','#ffc6e2','#4fc3d9'][j%3])}}
    if(name==='harbor'){if(i%4===1){for(let j=0;j<5;j++)p(cyl(.42-j*.045,.47-j*.045,.5,20),0,.25+j*.5,0,1,1,1,j%2?'#ffffff':'#ee2f3c');p(cyl(.24,.24,.32,16),0,2.66,0,1,1,1,'#ffe680');p(cone(.36,.34,18),0,2.98,0,1,1,1,'#ee2f3c')}else if(i%4===3){p(B,0,.25,0,.95,.36,.4,'#1c78f0');p(box(1.6,.12,.66,.04),0,.46,0,1,1,1,'#ffffff');p(cyl(.035,.035,1.7),0,1.2,0,1,1,1,'#a8743f');const T3=new T.ConeGeometry(.62,1.25,3);p(T3,.3,1.25,0,.8,1,.1,'#fff6ea');p(box(.34,.2,.03,.01),.16,2.0,0,1,1,1,'#ffc21a')}else{for(const q of[-.4,.1,.55])p(cyl(.09,.09,.8+q*.4),q,.4,0,1,1,1,'#8f6a45');p(box(.55,.5,.5,.05),-.9,.25,.2,1,1,1,'#c08a55');p(new T.TorusGeometry(.24,.08,10,24),.1,.55,.16,1,1,1,'#ee2f3c')}}
    if(name==='fair'){if(i%4===0){p(new T.TorusGeometry(1.0,.06,8,40),0,1.45,0,1,1,1,'#ffffff');for(let j=0;j<8;j++){const a=j*.785;p(cyl(.025,.025,1),Math.cos(a)*.5,1.45+Math.sin(a)*.5,0,1,1,1,'#ffffff',a-PI/2);p(box(.26,.24,.24,.06),Math.cos(a),1.36+Math.sin(a),0,1,1,1,TC[j%6])}for(const q of[-1,1])p(cyl(.05,.05,1.6),q*.35,.72,0,1,1,1,'#5a3f9c',q*.45);p(B,0,1.45,.05,.16,.16,.1,'#ffc21a')}else if(i%4===2){for(let j=0;j<10;j++){const a=j*.628;p(box(.4,.95,.05,.02),Math.cos(a)*.62,.48,Math.sin(a)*.62,1,1,1,j%2?'#ffffff':'#ee2f3c',0)}p(cyl(.66,.66,.94,24),0,.47,0,1,1,1,'#fff1cf');p(cone(.98,.85,20),0,1.35,0,1,1,1,'#ee2f3c');p(cone(.5,.44,20),0,1.56,0,1,1,1,'#ffffff');p(box(.3,.18,.03,.01),.16,1.9,0,1,1,1,'#ffc21a')}else{p(cyl(.04,.05,1.5),0,.75,0,1,1,1,'#fff6ea');for(let j=0;j<4;j++)p(B,(j-1.5)*.3,1.65+(j%2)*.3,0,.21,.26,.21,TC[(i+j)%6])}}
    if(name==='robot'){if(i%3===0){p(box(.8,.85,.6,.12),0,.75,0,1,1,1,['#5fa8c4','#e8a13f','#9a86e8'][i%4%3]);p(box(.62,.5,.5,.12),0,1.5,0,1,1,1,'#dfe8ee');for(const q of[-1,1]){p(B,q*.15,1.53,.26,.09,.09,.05,'#ffe25a');p(cyl(.09,.09,.6),q*.52,.75,0,1,1,1,'#8a96aa',q*.35);p(cyl(.12,.14,.35),q*.22,.17,0,1,1,1,'#8a96aa')}p(cyl(.02,.02,.3),0,1.88,0,1,1,1,'#8a96aa');p(B,0,2.05,0,.08,.08,.08,'#ee2f3c');p(B,0,.8,.32,.13,.13,.05,'#ee2f3c')}else if(i%3===1){p(cyl(.05,.07,2.2),0,1.1,0,1,1,1,'#8a96aa');for(let j=0;j<3;j++)p(new T.TorusGeometry(.32-j*.08,.04,8,22),0,1.6+j*.28,0,1,1,1,'#ffc21a',0,PI/2);p(B,0,2.3,0,.14,.14,.14,'#ee2f3c')}else for(let j=0;j<3;j++)p(box(.62,.5,.5,.06),(j-1)*.5*(j===1?0:1),.25+(j===1?.5:0),0,1,1,1,['#8fb8b0','#e8a13f','#5fa8c4'][j])}
    if(name==='castle'){if(i%3===0){p(cyl(.45,.5,2.3,20),0,1.15,0,1,1,1,'#ffe6f4');p(cone(.62,1.2,20),0,2.9,0,1,1,1,['#ff7ab8','#7a5fd0','#4f9df5'][i%4%3]);p(B,0,3.55,0,.1,.1,.1,'#ffd23d');for(const q of[.8,1.6])p(box(.18,.34,.05,.03),0,q,.47,1,1,1,'#5b3fa8')}else if(i%3===1){for(let j=0;j<6;j++)p(B,(j-2.5)*.34,.3+Math.sin(j*.63)*.32,0,.42,.38,.36,j%2?'#ffffff':'#ffe3f1');p(memo('star',star),.1,1.55,0,.34,.34,.34,'#ffe25a')}else{p(cyl(.09,.13,1.0),0,.5,0,1,1,1,'#fff6ea');for(let j=0;j<7;j++)p(B,Math.cos(j*2.4)*.36*(j?1:0),1.25+r()*.5,Math.sin(j*2.4)*.3*(j?1:0),.4,.4,.4,['#ff9ed0','#c79fff','#ffc6e2'][j%3])}}
    if(name==='rainbow'){const c=[COL[1],COL[3],COL[2],COL[6],COL[4],COL[5]][i%6];if(i%6===3)[1,3,2,6,4,5].forEach((h,j)=>p(new T.TorusGeometry(2.1-j*.17,.09,10,44,PI),0,0,-1,1,1,1,COL[h]));else{p(cyl(.1,.14,.9),0,.45,0,1,1,1,'#fff6ea');for(let j=0;j<7;j++)p(B,Math.cos(j*2.4)*.34*(j?1:0),1.2+r()*.5,Math.sin(j*2.4)*.3*(j?1:0),.4,.4,.4,c)}}
  }
  return mesh(merge(L),matte);
}
export function town(S,st,{step=0}={}){
  const P=24,G=new T.Group(),walkM=mat('#ffe3ac',{roughness:.92}),roadM=mat('#625c78',{roughness:.88}),grassM=mat('#6ccf5c',{roughness:1}),farM=mat('#4fb87a',{roughness:1}),lineM=mat('#ffffff',{roughness:.8});S.add(G);
  const slab=(m,x,y,z,w,h,d,to=G)=>{const o=mesh(new T.BoxGeometry(w,h,d),m);o.castShadow=false;o.position.set(x,y-h/2,z);to.add(o);return o};
  slab(grassM,0,-.02,-31,120,.4,60);const strips=[];
  for(let k=0;k<2;k++){const s=new T.Group();s.userData.k=k;strips.push(s);G.add(s);
    for(let i=0;i<P;i++)slab(walkM,i+.5-P/2,0,step?-.45:-.35,.965,.3,step?2.1:2.7,s);
    for(let i=0;i<P/2;i++){const c=mesh(memo('curb',()=>box(1.95,.34,.26,.06)),lineM);c.position.set(i*2+1-P/2,-.12-(step?0:0),step?.72:1.12);s.add(c);if(!step){const l=slab(lineM,i*2+.6-P/2,-.295,3.3,1,.02,.16,s)}}
    const add=(o,x,z,sc=1)=>{o.position.set(x-P/2,0,z);o.scale.multiplyScalar(sc);s.add(o)};
    if(!step){add(lamp(),4,.72);add(lamp(),16,.72);add(hydrant(),9.5,.78);add(mailbox(),20.5,.7);add(bush(0),12.6,.85,.8);add(bush(1),1.2,.85,.8);add(bush(2),22.8,.85,.8)}
    s.sets={tree:new T.Group()};s.add(s.sets.tree);for(let i=0;i<13;i++){const o=tree(i,1.6+(i*7%5)*.25);o.position.set(i*1.85+.6-P/2,0,-6.4-(i*3%4)*1.7);s.sets.tree.add(o)}
    for(let i=0;i<4;i++){const h=mesh(ball(28),farM,false);h.scale.set(5.5+i%2*2,3.2+(i*5%3)*1.1,4);h.position.set(i*6+2-P/2,-.4,-19-i%2*4);s.add(h)}
  }
  if(!step){slab(grassM,0,-.1,9.2,60,.3,8.6);strips.forEach(s=>{for(let i=0;i<P/2;i++){const c=mesh(memo('curb',()=>box(1.95,.34,.26,.06)),lineM);c.position.set(i*2+1-P/2,-.16,4.9);s.add(c)}for(let i=0;i<11;i++){const b=i%4==3?hydrant():bush(i);b.position.set(i*2.18+.7-P/2,-.1,5.7+(i*5%3)*.55);b.scale.multiplyScalar(i%4==3?.8:.75+(i*7%3)*.15);s.add(b)}})}
  if(step){for(let i=0;i<14;i++)for(let j=0;j<3;j++){const b=mesh(memo('stone',()=>box(.93,.36,.3,.09)),lineM);b.material=j%2?walkM:lineM;b.position.set((i-6.5)*.98+(j%2)*.49,-.42-j*.38,.62);G.add(b)}slab(roadM,0,-step,8,60,.3,15);for(let i=0;i<9;i++)slab(walkM,(i-4)*1.6,-step+.012,3.1,.8,.02,3,G)}else slab(roadM,0,-.3,8.6,60,.3,15);
  const cl=[];for(let i=0;i<6;i++){const c=cloud(i);c.userData={x:i*5.2,y:0};c.scale.setScalar(1.25+i%3*.35);S.add(c);cl.push(c)}
  const moon=mesh(ball(28),new T.MeshBasicMaterial({color:'#fff2b8',fog:false,toneMapped:false}),false);const halo=[1.35,1.8].map(k=>{const h=new T.Mesh(ball(28),new T.MeshBasicMaterial({color:'#fff6d0',fog:false,toneMapped:false,transparent:true,opacity:.16,depthWrite:false}));h.scale.setScalar(k);moon.add(h);return h});S.add(moon);const stars=mesh(memo('stars',()=>{const r=rng(5),l=[];for(let i=0;i<70;i++)l.push([at(ball(6),(r()-.5)*42,r()*34-4,-46,.05+r()*.09),'#ffffff']);return merge(l)}),new T.MeshBasicMaterial({color:'#fff8e0',fog:false,toneMapped:false}),false);S.add(stars);let cur=null;
  return{G,walkM,theme(i,snap){const o=THEMES[i%THEMES.length];if(cur===o)return;cur=o;st.theme(o);const set=o.set||'tree';for(const s of strips){if(!s.sets[set])s.add(s.sets[set]=scenery(set,s.userData.k));for(const n in s.sets)s.sets[n].visible=n===set}const dark=o.name==='Night Town'||!!o.stars;stars.visible=dark;walkM.color.set(o.walk);roadM.color.set(o.road);grassM.color.set(o.grass);farM.color.set(o.far);moon.material.color.set(dark?'#fff6cf':'#ffef9a');for(const c of cl)c.material.color.set(dark?'#7f88d8':'#ffffff'),c.material.emissive.set(dark?'#30388c':'#dcecff')},
    move(px,t,top){for(const s of strips){const q=P*2;s.position.x=(((s.userData.k*P-px)%q)+q+P)%q-P}cl.forEach((c,i)=>{const q=31;c.position.set((((c.userData.x-px*.55+t*.12)%q)+q)%q-q/2,top*(.62+.1*(i*3%4)),-9-i%3*3)});moon.position.set(st.w*.33*(st.d+40)/st.d,st.cam.position.y+(top*.86-st.cam.position.y)*(st.d+40)/st.d,-40);moon.scale.setScalar(st.w*.09*(st.d+40)/st.d)}};
}
// Reuse finished models instead of building new ones mid-game.
export class Pool{
  constructor(S){this.S=S;this.free={};this.sets={}}
  sync(list,key,make,place){const on=this.sets[key]??=new Map(),live=new Set(list);
    for(const[o,m]of on)if(!live.has(o)){on.delete(o);m.visible=false;(this.free[m.kind]??=[]).push(m)}
    for(const o of list){let m=on.get(o);if(!m){const[kind,f]=make(o);m=(this.free[kind]??=[]).pop();if(!m){m=f();this.S.add(m)}m.kind=kind;m.visible=true;on.set(o,m)}place(m,o)}}
}
/* ---------- portraits: models rendered to small pictures for buttons and cards ---------- */
let P0=null;
export function portrait(obj,{size=160,w=2.6,y=0,ry=.25,rx=.08}={}){
  if(!P0){const c=document.createElement('canvas');P0=stage(c);P0.R.setClearColor(0,0);P0.sky.visible=false;P0.R.shadowMap.enabled=false;P0.fit(size,size,3,-1.5,1)}
  P0.fit(size,size,w,y-w/2,1);P0.S.fog.near=500;P0.S.fog.far=600;const g=new T.Group();g.add(obj);g.rotation.set(rx,ry,0);P0.S.add(g);P0.R.render(P0.S,P0.cam);const k=document.createElement('canvas');k.width=k.height=size;k.getContext('2d').drawImage(P0.R.domElement,0,0);P0.S.remove(g);return k;
}
/* ---------- extra props ---------- */
export function sign(){return mesh(memo('sign',()=>merge([[at(ball(20),0,.02,0,.85,.12,.55),'#c08a55'],[at(box(.12,.8,.1,.03),0,.45,0),'#a8683c'],[at(box(.86,.6,.12,.1),0,.98,.02),'#fffaf0'],[at(box(.42,.11,.08,.04),0,.98,.08),'#27b250'],[at(box(.11,.42,.08,.04),0,.98,.08),'#27b250']])),gloss)}
export function magnet(){return mesh(memo('magnet',()=>{const l=[[new T.TorusGeometry(.3,.12,12,24,PI),'#ee2f3c']];for(const s of[-1,1])l.push([at(new T.CylinderGeometry(.12,.12,.3,14),s*.3,-.15,0),'#ee2f3c'],[at(new T.CylinderGeometry(.125,.125,.16,14),s*.3,-.36,0),'#ffffff']);return merge(l)}),gloss)}
export function rocket(){return mesh(memo('rocket',()=>merge([[lathe([[0,.75],[.16,.5],[.24,.1],[.2,-.3],[0,-.32]],20),'#ffffff'],[at(new T.ConeGeometry(.17,.3,18),0,.62,0),'#ee2f3c'],[at(ball(14),0,.16,.19,.1,.1,.06),'#1c78f0'],...[-1,1].map(s=>[at(box(.2,.32,.06,.03),s*.26,-.25,0,1,1,1,s*.35),'#ee2f3c']),[at(new T.ConeGeometry(.13,.3,12),0,-.48,0,1,-1,1),'#ff9a1f']])),gloss)}
export function flask(){return mesh(memo('flask',()=>merge([[lathe([[0,.02],[.16,0],[.34,-.42],[.3,-.5],[0,-.5]],22),'#27b250'],[at(new T.CylinderGeometry(.1,.14,.36,14),0,.16,0),'#e8f7ff'],[at(new T.TorusGeometry(.11,.035,8,18),0,.34,0,1,1,1,0,PI/2),'#ffffff'],[at(ball(8),.08,-.24,.25,.05),'#c9ffd8'],[at(ball(8),-.08,-.34,.3,.07),'#c9ffd8']])),gloss)}
export function umbrella(){const g=new T.Group(),l=[];const dome=new T.SphereGeometry(1,24,10,0,PI*2,0,PI/2);const p=dome.toNonIndexed(),q=p.attributes.position,cs=['#6b57b8','#8f7ae0'];const col=new Float32Array(q.count*3),c=new T.Color();for(let i=0;i<q.count;i+=3){const a=Math.atan2(q.getZ(i)+q.getZ(i+1)+q.getZ(i+2),q.getX(i)+q.getX(i+1)+q.getX(i+2));c.set(cs[Math.floor((a+PI)/(PI/4))%2]);for(let k=0;k<3;k++)col.set([c.r,c.g,c.b],(i+k)*3)}p.setAttribute('color',new T.BufferAttribute(col,3));
  const M=mat('#fff',{vertexColors:true,side:2,roughness:.5});g.canopy=mesh(p,M);g.canopy.scale.set(1.08,.85,1.0);g.canopy.position.y=-.1;g.add(g.canopy,mesh(merge([[at(new T.CylinderGeometry(.045,.045,1.5,8),0,-.45,0),'#ffc21a'],[at(new T.TorusGeometry(.16,.05,8,14,PI),-.16,-1.2,0,1,1,1,PI),'#ffc21a'],[at(ball(10),0,.8,0,.09),'#ffc21a']]),gloss));
  const lm=mat('#5a479f');for(const s of[-1,1]){const e=eye(.17,'#ffc21a',lm);e.position.set(s*.24,.2,.86);e.close(.25);g.add(e)}g.tint=k=>M.color.set(k?COL[k]:'#ffffff');return g}
export function bumper(){const g=new T.Group();g.add(mesh(memo('bump',()=>merge([[at(new T.CylinderGeometry(1,1,.5,36),0,0,0,1,1,1,0,PI/2),'#ff4f9a'],[at(new T.TorusGeometry(.92,.16,12,40),0,0,.24),'#ff86bb'],[at(new T.CylinderGeometry(.72,.72,.1,36),0,0,.27,1,1,1,0,PI/2),'#ffffff']])),gloss));const s=mesh(memo('star',star),mat('#ffc21a',{roughness:.25,clearcoat:1,emissive:'#ff9d00',emissiveIntensity:.15}));s.scale.setScalar(.46);s.position.z=.36;g.add(s);g.star=s;return g}
export function pipe(){const g=new T.Group();g.add(mesh(memo('pipe',()=>merge([[at(new T.CylinderGeometry(1,1,.9,36,1,true),0,0,-.3,1,1,1,0,PI/2),'#22a84c'],[at(new T.TorusGeometry(1.0,.2,14,40),0,0,.16),'#3fd06c']])),mat('#fff',{vertexColors:true,side:2,roughness:.25,clearcoat:.8})));const k=new T.Mesh(new T.CircleGeometry(.95,36),new T.MeshBasicMaterial({color:'#0c2030'}));k.position.z=-.1;g.add(k);g.r=[0,1,2].map(()=>{const m=new T.Mesh(memo('ring',()=>new T.TorusGeometry(.8,.05,8,32)),new T.MeshBasicMaterial({color:'#8dffb0',transparent:true}));g.add(m);return m});return g}
export function planet(hue=4){const g=new T.Group(),c='#'+C(COL[hue]).lerp(C('#ffffff'),.12).getHexString(),d='#'+C(COL[hue]).multiplyScalar(.72).getHexString();g.body=mesh(merge([[ball(30),c],...[[-.35,.4,.8],[.45,-.1,.84],[-.1,-.55,.78],[.3,.62,.68]].map((p,i)=>[at(ball(12),...p,.2-i*.03,.17-i*.02,.1),d])]),glossy);g.ring=mesh(new T.TorusGeometry(1.5,.13,10,60),mat('#fff1c4',{roughness:.35}),false);g.ring.scale.z=.3;g.ring.rotation.set(1.25,.25,0);g.add(g.body,g.ring);
  g.waves=[0,1,2].map(()=>{const m=new T.Mesh(memo('wave',()=>new T.TorusGeometry(1,.012,6,64)),new T.MeshBasicMaterial({color:'#ffffff',transparent:true}));g.add(m);return m});return g}
export function fan(){const g=new T.Group();g.add(mesh(memo('fan',()=>merge([[at(new T.TorusGeometry(1,.12,12,44),0,0,.12),'#ffffff'],[at(new T.TorusGeometry(1,.12,12,44),0,0,-.25),'#dfe6ee'],[at(new T.CylinderGeometry(.12,.16,.9,12),0,-1.45,-.1),'#5a6a8a'],[at(box(1.1,.2,.7,.08),0,-1.9,-.1),'#5a6a8a'],...[0,1,2,3].map(i=>[at(box(1.95,.05,.05,.02),0,0,.2,1,1,1,i*PI/4),'#ffffff'])])),glossy));g.blades=mesh(memo('blades',()=>merge([[at(ball(16),0,0,0,.22),'#ffc21a'],...[0,1,2,3].map(i=>[at(ball(16),Math.cos(i*PI/2)*.48,Math.sin(i*PI/2)*.48,0,.46,.24,.07,i*PI/2+.35),i%2?'#1c9fd8':'#36c3f0'])])),glossy);g.add(g.blades);return g}
export function balloon(){const g=new T.Group(),m=mat('#cfcad4',{roughness:.12,clearcoat:1});g.ball=mesh(ball(28),m);g.ball.scale.set(.42,.5,.42);g.ball.position.y=1.12;const s=mesh(new T.CylinderGeometry(.012,.012,.5,6),mat('#ffffff'));s.position.y=.55;const k=mesh(new T.ConeGeometry(.07,.1,10),m);k.position.y=.6;g.add(g.ball,s,k);return g}
export function ice(){return mesh(memo('ice',()=>box(1.25,1.4,1.05,.12,3)),memo('iceM',()=>mat('#bfeaff',{transparent:true,opacity:.5,roughness:.04,clearcoat:1,envMapIntensity:2,depthWrite:false})),false)}
export function grump(){const g=new T.Group(),M=mat('#8f89a3',{roughness:.95}),b=mesh(merge([[at(ball(26),-.95,-.05,0,.62),'#fff'],[at(ball(26),.95,-.05,0,.62),'#fff'],[at(ball(28),-.38,.35,-.05,.72),'#fff'],[at(ball(28),.42,.3,0,.68),'#fff'],[at(ball(26),0,-.12,.18,.86,.66,.7),'#fff'],[at(ball(20),0,-.42,0,1.35,.3,.6),'#fff']]),M);M.vertexColors=true;g.add(b);
  const lm=mat('#6f6a85');const E=[-1,1].map(s=>{const e=eye(.25,'#ff5a3c',lm);e.position.set(s*.33,.12,.8);g.add(e);return e}),br=[-1,1].map(s=>{const m=mesh(box(.44,.12,.14,.05),mat('#3a3350'),false);m.position.set(s*.35,.46,.95);m.rotation.z=s*.42;g.add(m);return m}),mo=mesh(new T.TorusGeometry(.24,.06,10,22,PI),mat('#3a1030'),false);mo.position.set(0,-.38,.86);g.add(mo);
  const bow=new T.Group();[1,3,2,6,4,5].forEach((k,i)=>{const m=mesh(new T.TorusGeometry(2-i*.17,.09,10,48,PI),mat(COL[k],{roughness:.35}),false);bow.add(m)});bow.position.set(0,-.3,-.5);bow.visible=false;g.add(bow);
  g.set=(t,happy,lx,ly)=>{M.color.set(happy?'#ffffff':'#8f89a3');bow.visible=happy;E.forEach(e=>{e.close(happy?0:.28);e.look(lx,ly)});br.forEach(b=>b.visible=!happy);mo.rotation.z=happy?PI:0;mo.position.y=happy?-.22:-.38};return g}

/* ---------- the closet, shared by both games ---------- */
export const closetCss=`.wd{display:flex;flex-direction:column;gap:calc(10px*var(--s));align-items:stretch}.wd>canvas{align-self:center;width:calc(150px*var(--s));height:calc(150px*var(--s))}
.wd nav{display:flex;gap:calc(6px*var(--s))}.wd nav button{flex:1;height:calc(46px*var(--s));border-radius:99px;font-weight:800;font-size:calc(16px*var(--s));background:#fff}.wd nav .sel{background:var(--grape,#7a2ff0);color:#fff}
.wd .items{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:calc(9px*var(--s))}.wd .items button{height:auto;background:#fff;color:var(--ink);border-radius:calc(20px*var(--s));padding:calc(6px*var(--s)) calc(5px*var(--s)) calc(9px*var(--s));display:flex;flex-direction:column;align-items:center;line-height:1.15;font-weight:800;font-size:calc(15px*var(--s))}
.wd .items canvas{width:calc(84px*var(--s));height:calc(84px*var(--s))}.wd .items span{font-weight:600;font-size:calc(14px*var(--s))}.wd .items .sel{background:var(--sun)}.wd .items .far{opacity:.62}.wd .items .prize canvas{filter:brightness(0) opacity(.28)}`;
const wdPics={},copy=c=>{const e=document.createElement('canvas');e.width=c.width;e.height=c.height;e.getContext('2d').drawImage(c,0,0);return e};
export const dressed=(fit,o)=>{const b=burple();for(let k=0;k<20;k++)b.set({t:1,belly:5,look:[.2,0],fit,open:.3});return portrait(b,o)};
const wdPic=(k,i)=>copy(wdPics[k+i]??=k==='trail'?(()=>{const c=document.createElement('canvas');c.width=c.height=200;const x=c.getContext('2d');x.fillStyle='#8fd6ff';x.beginPath();x.arc(100,100,88,0,7);x.fill();if(i)for(const[a,b,r,n]of[[58,128,17,.3],[92,92,22,1.7],[136,60,27,3.1]])drawTrail(x,i,a,b,r,1,n);else for(const[a,b,r]of[[58,128,15],[92,92,20],[136,60,26]]){x.fillStyle='#7a2ff0';x.beginPath();x.arc(a,b,r,0,7);x.fill()}return c})():dressed({[k]:i},{w:k==='back'?4.4:3.3,y:.22,size:200,ry:k==='back'?2.7:.25}));
export const owns=(st,k,i)=>i===0||!!st.own[k]?.includes(i);
// o: st (store with fit and own), money(), pay(n), rate, how ({'hat13':'...'}), done(what)
export function closet(root,o,tab='hat'){
  const{st}=o,el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e},again=()=>closet(root,o,tab);
  root.className='wd';const nav=el('nav');for(const[k,n]of[['hat','Hats'],['face','Face'],['back','Back'],['fur','Fur'],['trail','Trails']]){const b=el('button',k===tab?'sel':'',n);b.setAttribute('aria-pressed',k===tab);b.onclick=()=>{tab=k;o.done('tab');again()};nav.append(b)}
  const items=el('div','items');WEAR[tab].forEach(([n,p],i)=>{const own=owns(st,tab,i),on=(st.fit[tab]||0)===i,cost=Math.round(p*(o.rate||1)/10)*10,prize=isPrize(tab,i)&&!own,far=!own&&!prize&&o.money()<cost,b=el('button',on?'sel':prize?'prize':far?'far':'');
    b.append(wdPic(tab,i),el('strong','',n),el('span','',on?'Wearing':own?'Wear':prize?o.how[tab+i]:cost+' '+o.unit));
    b.onclick=()=>{if(prize)return o.done('prize',o.how[tab+i]);if(far)return o.done('far',cost-o.money());if(!own){o.pay(cost);(st.own[tab]??=[]).push(i)}st.fit[tab]=i;o.done(own?'wear':'buy');again()};items.append(b)});
  root.replaceChildren(dressed(st.fit,{w:4.3,y:.25,size:300}),nav,items);
}

export function treat(k){
  const g=new T.Group(),l=[];
  if(k==='pop'){const e=new T.CylinderGeometry(.44,.32,.72,24);l.push([at(e,0,-.2,0),'#ffffff']);for(let j=0;j<8;j++)l.push([at(box(.1,.7,.03,.01),Math.sin(j*.785)*.385,-.2,Math.cos(j*.785)*.385,1,1,1,0,0,j*.785),'#ee2f3c']);for(let j=0;j<15;j++)l.push([at(ball(12),Math.cos(j*2.4)*.3*(j%4?1:.3),.2+(j*5%4)*.1,Math.sin(j*2.4)*.28,.16,.14,.16),j%3?'#fff6dc':'#ffe08a'])}
  if(k==='chili')l.push([at(horn(1.15,.27,.42,14),-.1,-.42,0,1,1,1,-.25),'#ee2f3c'],[at(ball(16),-.1,-.42,0,.27,.2,.27),'#ee2f3c'],[at(ball(14),-.13,-.52,0,.2,.1,.2),'#2f9a4c'],[at(new T.CylinderGeometry(.045,.06,.26,8),-.2,-.66,0,1,1,1,-.4),'#2f9a4c']);
  if(k==='ice')l.push([at(new T.CylinderGeometry(.06,.06,.5,10),0,-.55,0),'#e0b076'],[at(box(.62,.42,.28,.1,4),0,-.16,0),'#1c78f0'],[at(box(.62,.4,.28,.1,4),0,.12,0),'#ffffff'],[at(box(.62,.46,.28,.13,4),0,.42,0),'#ee2f3c']);
  if(k==='gum'){l.push([at(ball(26),.12,.12,0,.44),'#ff7ab4'],[at(ball(10),-.02,.32,.36,.1,.07,.05),'#ffe3f1'],[at(box(.5,.24,.3,.06,3),-.3,-.46,0,1,1,1,.25),'#24b5c9'],[at(box(.2,.26,.31,.05,3),-.3,-.46,0,1,1,1,.25),'#ffffff'])}
  g.add(mesh(merge(l),gloss));return g;
}
export function crate(){return mesh(memo('crate',()=>{const l=[[box(1.5,1.5,1.0,.06),'#c98a4a']];for(const q of[-1,1])l.push([at(box(1.62,.26,1.1,.05),0,q*.68,0),'#a8683c'],[at(box(.26,1.62,1.1,.05),q*.68,0,0),'#a8683c']);l.push([at(box(1.75,.22,.08,.03),0,0,.53,1,1,1,.785),'#a8683c']);return merge(l)}),gloss)}

export const pad=()=>mesh(memo('pad',()=>merge([[at(new T.CylinderGeometry(1.0,.94,.16,36),0,.42,0,1,1,.6),'#1c78f0'],[at(new T.TorusGeometry(1.02,.11,10,40),0,.48,0,1,.6,1,0,PI/2),'#ffc21a'],[at(new T.CylinderGeometry(.42,.42,.18,24),0,.43,0,1,1,.6),'#ffffff'],...[-1,1].flatMap(s=>[-.3,.3].map(z=>[at(new T.CylinderGeometry(.07,.09,.46,10),s*.7,.2,z),'#ff4f9a']))])),glossy);
export const coin=()=>mesh(memo('coin',()=>merge([[at(new T.CylinderGeometry(.9,.9,.2,36),0,0,0,1,1,1,0,PI/2),'#ffc21a'],[at(new T.TorusGeometry(.86,.13,10,40),0,0,0),'#ffab00'],[at(memo('star',star),0,0,.08,.5),'#fff0a0'],[at(memo('star',star),0,0,-.16,.5),'#fff0a0']])),memo('coinM',()=>mat('#fff',{vertexColors:true,metalness:.35,roughness:.22,clearcoat:.7,emissive:'#a85a00',emissiveIntensity:.3})),false);
