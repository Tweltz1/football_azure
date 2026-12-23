// Packs: one-time purchases shared by Burple Run and Burple Splat. Buying and restoring both sit behind a
// question for a grown-up. Apple handles the payment; nothing about it leaves the phone from here.
import * as A from './art3d.js';
const PRICE={pirates:'$1.99',space:'$1.99',world:'$2.99',all:'$5.99'};
const css=`#packs{position:absolute;inset:0;z-index:8;background:var(--paper);overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;padding:calc(16px*var(--s) + env(safe-area-inset-top)) calc(16px*var(--s)) calc(28px*var(--s) + env(safe-area-inset-bottom));display:none;color:var(--ink)}#packs.on{display:block}
#packs header{display:flex;justify-content:space-between;align-items:center;margin-bottom:calc(12px*var(--s))}#packs h2,#packs h3{font:400 calc(28px*var(--s))/1.1 "Titan One","Baloo 2",sans-serif;margin:0}#packs h3{font-size:calc(21px*var(--s))}
#packs p{margin:0;font-size:calc(16px*var(--s));line-height:1.3}#packs button{border:0;border-radius:99px;font-weight:800;min-height:calc(48px*var(--s));padding:0 calc(22px*var(--s));background:var(--sun);color:var(--ink);font-size:calc(17px*var(--s));box-shadow:none}
#packs article{background:#fff;border-radius:calc(26px*var(--s));overflow:hidden;margin-bottom:calc(14px*var(--s))}#packs article canvas{display:block;width:100%}#packs article>div{padding:calc(12px*var(--s)) calc(16px*var(--s)) calc(16px*var(--s));display:grid;gap:calc(8px*var(--s))}
#packs article button{background:var(--grape,#7a2ff0);color:#fff;justify-self:start}#packs article button:disabled{background:#e9e3f0;color:var(--ink);opacity:1}#packs .foot{display:grid;gap:calc(10px*var(--s));justify-items:center;text-align:center}
#pgate{position:absolute;inset:0;z-index:9;background:rgba(43,27,69,.55);display:none;place-items:center;padding:calc(18px*var(--s))}#pgate.on{display:grid}#pgate form{width:100%;background:var(--paper);border-radius:calc(30px*var(--s));padding:calc(22px*var(--s));display:grid;gap:calc(12px*var(--s));justify-items:center;text-align:center;color:var(--ink)}
#pgate h2{font:400 calc(26px*var(--s))/1.1 "Titan One","Baloo 2",sans-serif;margin:0}#pgate p{margin:0}#pgate b{font:400 calc(34px*var(--s))/1 "Titan One","Baloo 2",sans-serif}#pgate input{width:calc(150px*var(--s));height:calc(56px*var(--s));border:0;border-radius:calc(18px*var(--s));background:#fff;font:800 calc(28px*var(--s))/1 "Baloo 2",sans-serif;text-align:center;color:var(--ink);user-select:text;-webkit-user-select:text}
#pgate button{border:0;border-radius:99px;font:800 calc(18px*var(--s))/1 "Baloo 2",sans-serif;min-height:calc(50px*var(--s));padding:0 calc(34px*var(--s));background:var(--grape,#7a2ff0);color:#fff;box-shadow:none}#pgate button[type=button]{background:none;color:var(--ink);text-decoration:underline;padding:0}`;

export function packs({game,title,world,store,save,audio,say,changed,close}){
  const NP=self.Capacitor?.isNativePlatform?.()?self.Capacitor.Plugins?.NativePurchases:null,ID=k=>`com.weltzcraft.${game}.${k}`,stage=document.getElementById('stage');
  const LIST=[['pirates','Pirate outfits','A captain’s hat, a spyglass, a parrot, ghost ship fur and a trail of gold coins.'],['space','Space outfits','A flying saucer hat, alien eyes, solar wings, alien fur and a trail of little planets.'],['world','Dino Valley',world],['all','Everything',`All three packs, and every pack we add to ${title} later.`]];
  const el=(t,x,c)=>{const e=document.createElement(t);if(x!==undefined)e.textContent=x;if(c)e.className=c;return e},has=k=>!!(store.packs?.all||store.packs?.[k]);
  {const s=el('style');s.textContent=css;document.head.append(s)}
  const box=el('section');box.id='packs';box.setAttribute('aria-label','Packs');const gate=el('div');gate.id='pgate';stage.append(box,gate);
  const price={...PRICE};let msg='',busy=false,asked=false;
  // The phone keeps the list of what this Apple account owns, so it wins over the saved copy whenever it answers.
  async function sync(){if(!NP)return false;try{const{purchases}=await NP.getPurchases({productType:'inapp',onlyCurrentEntitlements:true}),o={};for(const p of purchases)for(const[k]of LIST)if(p.productIdentifier===ID(k)&&!p.revocationDate)o[k]=1;store.packs=o;save();changed();return true}catch(e){return false}}
  async function prices(){if(!NP||asked)return;asked=true;try{const{products}=await NP.getProducts({productIdentifiers:LIST.map(p=>ID(p[0])),productType:'inapp'});for(const p of products)for(const[k]of LIST)if(p.identifier===ID(k))price[k]=p.priceString;if(!products.length)asked=false;draw()}catch(e){asked=false}}
  // A times question that most young children can't answer in their heads.
  function grownup(){return new Promise(ok=>{const a=12+Math.floor(Math.random()*7),b=6+Math.floor(Math.random()*4),f=el('form'),i=el('input'),n=el('p','To keep going, a grown-up answers this:'),x=el('button','Not now');x.type='button';i.inputMode='numeric';i.maxLength=4;i.autocomplete='off';i.setAttribute('aria-label',`${a} times ${b}`);
    f.append(el('h2','Ask a grown-up'),n,el('b',`${a} × ${b}`),i,el('button','Continue'),x);const end=v=>{gate.classList.remove('on');gate.replaceChildren();ok(v)};let miss=0;
    f.onsubmit=e=>{e.preventDefault();audio();if(+i.value===a*b)end(true);else if(++miss>2)end(false);else{i.value='';n.textContent='That isn’t it. Try again:'}};x.onclick=()=>{audio();end(false)};gate.replaceChildren(f);gate.classList.add('on');i.focus()})}
  async function buy(k){
    if(busy)return;audio();if(!await grownup())return;if(!NP){msg='Packs are sold in the iPhone app.';draw();return}
    busy=true;msg='One moment…';draw();
    try{await NP.purchaseProduct({productIdentifier:ID(k),productType:'inapp',quantity:1});store.packs={...store.packs,[k]:1};save();changed();await sync();msg='Thank you! It’s ready to play.'}
    catch(e){const m=String(e?.message||e).toLowerCase();msg=m.includes('cancel')?'':m.includes('pending')?'Waiting for a grown-up to approve it. It will show up here on its own.':'That didn’t go through, and nothing was charged. Please try again later.'}
    busy=false;draw();
  }
  async function restore(){if(busy)return;audio();if(!await grownup())return;if(!NP){msg='Packs are sold in the iPhone app.';draw();return}busy=true;msg='Looking for your packs…';draw();try{await NP.restorePurchases()}catch(e){}const ok=await sync();busy=false;msg=!ok?'The App Store can’t be reached right now. Please try again later.':LIST.some(([k])=>store.packs[k])?'Your packs are back.':'No packs were found on this Apple account.';draw()}
  const pics={};
  function pic(k){return pics[k]??=(()=>{const c=el('canvas'),y=(c.width=720,c.height=300,c.getContext('2d')),g=y.createLinearGradient(0,0,0,300),sky={pirates:['#18a7e0','#d8fbff'],space:['#141a5c','#6a4fd0'],world:['#ff9d5c','#fff0b8'],all:['#7a35e0','#ff9ed0']}[k];g.addColorStop(0,sky[0]);g.addColorStop(1,sky[1]);y.fillStyle=g;y.fillRect(0,0,720,300);
    const at=(q,x,b,s)=>y.drawImage(q,x-s/2,b-s/2,s,s),suit=p=>A.dressed(Object.fromEntries(A.SLOTS.filter(t=>t!=='trail').map(t=>[t,A.WEAR[t].findIndex(w=>w[2]===p)])),{w:4.3,y:.25,size:420}),bld=(kind,col,x,h=3.4)=>{const o=A.perch(kind,{w:2.3,h,col,seed:4,folks:2});o.u.uR.value=99;at(A.portrait(o,{size:420,w:5.4,y:2.5,ry:.12,rx:.04}),x,165,300);o.dispose()},kind=A.WEAR.trail.findIndex(w=>w[2]===k);
    if(k==='world'){y.fillStyle='#6fb04a';y.fillRect(0,262,720,38);bld('volcano',1,120);bld('dino',3,330,3);bld('egg',4,520,2.4);at(A.dressed({hat:A.WEAR.hat.findIndex(w=>w[2]==='world')},{w:4.3,y:.25,size:420}),636,190,220)}
    else if(k==='all'){at(suit('pirates'),150,160,290);at(suit('space'),570,160,290);bld('dino',2,360,3)}
    else{for(let i=0;i<9;i++)A.drawTrail(y,kind,60+i*75,60+Math.sin(i*1.7)*34+(i%2)*150,20,.9,i*1.3);at(suit(k),360,158,300)}return c})()}
  function draw(){
    const h=el('header'),b=el('button','Back');b.onclick=()=>{audio();shut()};h.append(el('h2','Packs'),b);const foot=el('div',undefined,'foot'),r=el('button','Restore purchases');r.disabled=busy;r.onclick=restore;foot.append(el('p','Each pack is bought once and kept. Everything else in the game stays free.'),r);
    const note=el('p',msg);note.setAttribute('role','status');note.style.cssText='font-weight:800;margin-bottom:calc(10px*var(--s))';note.hidden=!msg;
    box.replaceChildren(h,note,...LIST.map(([k,n,d])=>{const a=el('article'),t=el('div'),g=el('button',has(k)?'You have it':price[k]);g.disabled=has(k)||busy;g.setAttribute('aria-label',has(k)?`${n}, you have it`:`${n}, ${price[k]}`);g.onclick=()=>buy(k);t.append(el('h3',n),el('p',d),g);a.append(pic(k),t);return a}),foot);
  }
  function open(k){msg='';draw();box.classList.add('on');box.scrollTop=0;prices();if(k){const i=LIST.findIndex(p=>p[0]===k);if(i>0)box.querySelectorAll('article')[i].scrollIntoView({block:'center'})}}
  function shut(){box.classList.remove('on');close?.()}
  NP?.addListener?.('transactionUpdated',()=>sync().then(()=>box.classList.contains('on')&&draw()));
  return{open,has,sync};
}
