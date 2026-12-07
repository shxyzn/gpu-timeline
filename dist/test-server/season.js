// Seasonal decorations of the workspace and its sign-in page: snow, cherry petals, summer
// sparkles and fireflies, autumn leaves, a sky that follows the time of day, and Christmas
// lights in December. Decoration only: everything here is aria-hidden and ignores the pointer.
// The choice of season, time of day and motion is kept per browser (localStorage).
import {SEASONS,DAYPARTS,decorState,readChoice} from './season-model.js?v=workspace-13';

const KEY='cvml.workspace.decor.v1';
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
let choice=load(),state=null,pickerOpen=false,drawn='';

function load(){try{return readChoice(JSON.parse(localStorage.getItem(KEY)||'null'));}catch{return readChoice(null);}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(choice));}catch{/* the choice then lasts for this page only */}}
const moving=()=>state.motion&&!reduced?.matches;

// The same state always draws the same particles, so a page that re-renders its markup when
// something changed does not restart the snow every time.
function random(seed){
  let t=0;for(const c of seed)t=Math.imul(t^c.charCodeAt(0),2654435761);
  return()=>{t+=0x6D2B79F5;let r=Math.imul(t^t>>>15,1|t);r^=r+Math.imul(r^r>>>7,61|r);return((r^r>>>14)>>>0)/4294967296;};
}
const FLAKE='<svg viewBox="0 0 20 20"><path d="M10 1v18M2.2 5.5l15.6 9M2.2 14.5l15.6-9M10 1l-2 2.5M10 1l2 2.5M10 19l-2-2.5M10 19l2-2.5"/></svg>';
// One layer of moving decoration for the current season and time of day.
function particles(scope,count){
  const r=random(`${scope}:${state.season}:${state.daypart}`),items=[];
  const pick=list=>list[Math.floor(r()*list.length)];
  const style=values=>Object.entries(values).map(([k,v])=>`--${k}:${v}`).join(';');
  for(let i=0;i<count;i++){
    const x=(r()*100).toFixed(1)+'%',delay=(-r()*20).toFixed(1)+'s';
    if(state.season==='winter'){
      const crystal=i%6===5,size=crystal?10+r()*6:2.5+r()*4.5;
      items.push(`<i class="decor-p decor-${crystal?'flake':'snow'}" style="${style({x,s:size.toFixed(1)+'px',dur:(9+r()*10).toFixed(1)+'s',delay,drift:((r()-.5)*120).toFixed(0)+'px',spin:((r()-.5)*360).toFixed(0)+'deg',o:(.55+r()*.45).toFixed(2)})}">${crystal?FLAKE:''}</i>`);
    }else if(state.season==='spring'||state.season==='autumn'){
      const kind=state.season==='spring'?'petal':pick(['maple','maple','ginkgo','oak']);
      const tone=state.season==='spring'?pick(['#ffc5d6','#ffb3c9','#fbd3e0','#ff9fbd']):kind==='ginkgo'?pick(['#f2c230','#f6d14d']):pick(['#e4572e','#f08a24','#c8402f','#d9682b']);
      items.push(`<i class="decor-p decor-leaf decor-${kind}" style="${style({x,s:(state.season==='spring'?8+r()*6:12+r()*8).toFixed(1)+'px',dur:(11+r()*10).toFixed(1)+'s',delay,drift:((r()-.3)*220).toFixed(0)+'px',spin:((r()-.5)*720).toFixed(0)+'deg',c:tone,sway:(2.5+r()*2.5).toFixed(1)+'s'})}"><b></b></i>`);
    }else if(state.daypart==='night'||state.daypart==='dusk'){
      items.push(`<i class="decor-p decor-firefly" style="${style({x,y:(30+r()*65).toFixed(1)+'%',dur:(6+r()*8).toFixed(1)+'s',delay,dx:((r()-.5)*90).toFixed(0)+'px',dy:((r()-.5)*60).toFixed(0)+'px'})}"></i>`);
    }else{
      items.push(`<i class="decor-p decor-sparkle" style="${style({x,y:(r()*70).toFixed(1)+'%',s:(8+r()*10).toFixed(1)+'px',dur:(2.5+r()*3).toFixed(1)+'s',delay})}"></i>`);
    }
  }
  const kind=state.season==='summer'?'decor-float':'decor-fall';
  return `<div class="decor-layer ${kind}" aria-hidden="true">${items.join('')}</div>`;
}
function stars(count){
  const r=random('stars:'+state.season),items=[];
  for(let i=0;i<count;i++)items.push(`<i class="decor-star" style="--x:${(r()*100).toFixed(1)}%;--y:${(r()*62).toFixed(1)}%;--s:${(1+r()*2.2).toFixed(1)}px;--delay:${(-r()*4).toFixed(1)}s"></i>`);
  return `<div class="decor-stars" aria-hidden="true">${items.join('')}</div>`;
}

// ---- The sky behind every page -------------------------------------------------------------
function apply(){
  const next=decorState(Date.now(),choice),key=JSON.stringify([next.season,next.daypart,next.occasion,next.motion,next.greeting]);
  const changed=key!==drawn;state=next;drawn=key;
  const body=document.body;
  Object.assign(body.dataset,{season:state.season,daypart:state.daypart,decorMoving:moving()?'on':'off'});
  if(state.occasion)body.dataset.occasion=state.occasion;else delete body.dataset.occasion;
  if(!changed)return;
  let sky=document.getElementById('decor-sky');
  if(!sky){sky=document.createElement('div');sky.id='decor-sky';sky.className='decor-sky';sky.setAttribute('aria-hidden','true');body.prepend(sky);}
  sky.innerHTML=moving()?particles('page',state.season==='winter'?34:22):'';
  // Christmas lights hang over the bar of the workspace and the sign-in card.
  for(const holder of document.querySelectorAll('.ws-bar,.entry')){
    let lights=holder.querySelector(':scope>.decor-lights');
    if(state.occasion==='christmas'&&!lights){
      lights=document.createElement('span');lights.className='decor-lights';lights.setAttribute('aria-hidden','true');
      lights.innerHTML=Array.from({length:22},(_,i)=>`<i style="--c:${['#e53935','#fbc02d','#43a047','#1e88e5','#ec407a'][i%5]};--delay:${(i%7)*.35}s"></i>`).join('');
      holder.append(lights);
    }else if(state.occasion!=='christmas')lights?.remove();
  }
  document.dispatchEvent(new CustomEvent('decor:change'));
}

// ---- The home page's scene -----------------------------------------------------------------
function tree(x,y,scale,snow){
  return `<g transform="translate(${x} ${y}) scale(${scale})"><rect x="-4" y="-6" width="8" height="14" fill="#6b4a32"/><path d="M0-78 22-40H12L30-12H-30L-12-40H-22Z" class="land-pine"/>${snow?'<path d="M0-78 9-63 3-60-2-64-9-61Z M-14-42 14-42 8-38 0-41-7-37Z M-24-14 24-14 16-10 6-13-4-9-14-12Z" fill="#fff"/>':''}</g>`;
}
function christmasTree(x,y){
  const bulbs=[[-6,-60],[7,-52],[-12,-40],[12,-33],[-2,-30],[-18,-18],[16,-12],[4,-16],[-8,-8]];
  return `<g transform="translate(${x} ${y}) scale(1.3)"><rect x="-5" y="-6" width="10" height="16" fill="#6b4a32"/><path d="M0-86 26-44H14L36-12H-36L-14-44H-26Z" fill="#2e6b4f"/>
    <path d="M-20-24C-6-18 8-26 22-20M-14-50C-4-44 6-50 14-46" stroke="#f6d365" stroke-width="2" fill="none"/>
    ${bulbs.map(([bx,by],i)=>`<circle class="decor-bulb" cx="${bx}" cy="${by}" r="3.2" fill="${['#e53935','#fbc02d','#1e88e5','#ec407a'][i%4]}" style="--delay:${(i%5)*.4}s"/>`).join('')}
    <path class="decor-bulb" d="M0-98 3-91 11-91 5-86 7-78 0-83-7-78-5-86-11-91-3-91Z" fill="#ffd54f" style="--delay:.2s"/>
    <rect x="18" y="-2" width="16" height="12" rx="1.5" fill="#e53935"/><rect x="24.5" y="-2" width="3" height="12" fill="#ffe082"/>
    <rect x="-38" y="0" width="14" height="10" rx="1.5" fill="#1e88e5"/><rect x="-32.5" y="0" width="3" height="10" fill="#fff"/></g>`;
}
function snowman(x,y){
  return `<g transform="translate(${x} ${y}) scale(1.3)"><circle cy="-12" r="15" fill="#fff"/><circle cy="-36" r="10" fill="#fff"/><circle cx="-3.5" cy="-38" r="1.4" fill="#33363d"/><circle cx="3.5" cy="-38" r="1.4" fill="#33363d"/>
    <path d="M0-35 9-33 0-31Z" fill="#f08a24"/><path d="M-10-28C-4-25 4-25 10-28L10-24C4-21-4-21-10-24Z" fill="#c62828"/><path d="M-9-45H9L6-56H-6Z" fill="#33363d"/><rect x="-11" y="-46" width="22" height="3" fill="#33363d"/></g>`;
}
function blossomTree(x,y,scale){
  const puffs=[[-26,-58,18],[0,-70,22],[26,-58,18],[-14,-40,16],[14,-42,17],[0,-50,18]];
  return `<g transform="translate(${x} ${y}) scale(${scale})"><path d="M-4 0Q-2-26 0-40Q2-26 5 0Z M0-34Q-10-40-18-52M1-38Q10-44 18-56" stroke="#7a5236" stroke-width="5" fill="#7a5236"/>${puffs.map(([px,py,pr],i)=>`<circle cx="${px}" cy="${py}" r="${pr}" fill="${i%2?'#ffc7d9':'#ffb0c8'}"/>`).join('')}<circle cx="-6" cy="-64" r="3" fill="#fff"/><circle cx="16" cy="-50" r="2.5" fill="#fff"/><circle cx="-18" cy="-46" r="2.5" fill="#fff"/></g>`;
}
function roundTree(x,y,scale,colors){
  return `<g transform="translate(${x} ${y}) scale(${scale})"><rect x="-3.5" y="-30" width="7" height="30" fill="#7a5236"/><circle cy="-46" r="24" fill="${colors[0]}"/><circle cx="-14" cy="-34" r="15" fill="${colors[1]}"/><circle cx="15" cy="-36" r="16" fill="${colors[2]}"/></g>`;
}
function land(){
  const s=state.season,parts=[];
  const hills={spring:['#cde8b5','#a9d68e'],summer:['#9fd4a0','#f3dfae'],autumn:['#efcf9d','#e0a868'],winter:['#e9f0f8','#ffffff']}[s];
  parts.push(`<path d="M0 70Q150 20 320 56T640 44T960 60T1200 38V120H0Z" fill="${hills[0]}"/>`);
  if(s==='summer'){
    parts.push('<path d="M0 78H1200V120H0Z" fill="#4fb3e3"/><path class="decor-wave" d="M0 82Q25 76 50 82T100 82T150 82T200 82T250 82T300 82T350 82T400 82T450 82T500 82T550 82T600 82T650 82T700 82T750 82T800 82T850 82T900 82T950 82T1000 82T1050 82T1100 82T1150 82T1200 82T1250 82T1300 82" stroke="#bfe8fb" stroke-width="3" fill="none"/>');
    parts.push('<path d="M560 120Q700 92 1200 96V120Z" fill="#f3dfae"/>');
    parts.push('<g transform="translate(300 74)"><path d="M0 0H44L38 8H6Z" fill="#c0563b"/><path d="M22-2V-40L42-4Z" fill="#fff"/><path d="M20-2V-32L6-4Z" fill="#ffe0b2"/></g>');
    parts.push('<g transform="translate(1020 104)"><path d="M0 0V-38" stroke="#7a5236" stroke-width="3"/><path d="M-26-36Q0-56 26-36Z" fill="#e53935"/><path d="M-9-36Q0-56 9-36Z" fill="#fff"/></g>');
  }else{
    parts.push(`<path d="M0 92Q240 64 520 84T1000 76T1200 88V120H0Z" fill="${hills[1]}"/>`);
  }
  if(s==='winter'){
    parts.push(tree(140,94,.85,true),tree(215,98,.64,true),tree(1115,92,.8,true),tree(1170,96,.6,true),snowman(925,102));
    if(state.occasion==='christmas')parts.push(christmasTree(1020,106));else parts.push(tree(1025,100,.9,true));
  }else if(s==='spring'){
    parts.push(blossomTree(160,98,1.15),blossomTree(250,102,.9),blossomTree(975,96,1.2),blossomTree(1085,100,.95));
  }else if(s==='autumn'){
    parts.push(roundTree(150,98,1.1,['#e8772e','#c8442f','#f2a33a']),roundTree(240,102,.85,['#f2c230','#e8a92a','#f6d14d']),roundTree(985,96,1.15,['#c8442f','#e4572e','#f08a24']),roundTree(1090,100,.9,['#f2c230','#e9b730','#f6d14d']));
  }
  return `<svg class="ws-hero-land" viewBox="0 0 1200 120" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">${parts.join('')}</svg>`;
}
function celestial(){
  const d=state.daypart;
  if(d==='night'){
    const full=state.occasion==='chuseok';
    return `<svg class="ws-hero-orb" viewBox="0 0 120 120" aria-hidden="true"><defs><radialGradient id="decor-moon-glow"><stop offset="0" stop-color="#fff7d6" stop-opacity=".55"/><stop offset="1" stop-color="#fff7d6" stop-opacity="0"/></radialGradient></defs><circle cx="60" cy="60" r="56" fill="url(#decor-moon-glow)"/>${full?'<circle cx="60" cy="60" r="26" fill="#fff4c2"/>':'<path d="M70 34A28 28 0 1 0 78 80A22 22 0 1 1 70 34Z" fill="#fff4c2"/>'}</svg>`;
  }
  const color={dawn:'#ffb48a',day:{spring:'#ffd36b',summer:'#ffc93c',autumn:'#ffbf5e',winter:'#ffe6a3'}[state.season],dusk:'#ff8a4c'}[d];
  return `<svg class="ws-hero-orb ws-hero-sun" viewBox="0 0 120 120" aria-hidden="true"><defs><radialGradient id="decor-sun-glow"><stop offset=".35" stop-color="${color}" stop-opacity=".6"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs><circle cx="60" cy="60" r="58" fill="url(#decor-sun-glow)"/><circle cx="60" cy="60" r="24" fill="${color}"/></svg>`;
}
const CLOUD='<svg viewBox="0 0 120 50"><path d="M20 46H100A18 18 0 0 0 96 10A26 26 0 0 0 48 8A20 20 0 0 0 18 24A12 12 0 0 0 20 46Z" fill="#fff"/></svg>';
function pickerHTML(){
  const chip=(group,value,label)=>{const on=choice[group]===value;return `<button type="button" data-decor-${group}="${value}" data-decor-key="${group}:${value}" aria-pressed="${on}">${label}</button>`;};
  const auto=choice.season==='auto'&&choice.daypart==='auto';
  return `<details class="ws-decor"${pickerOpen?' open':''}><summary data-decor-key="summary">장식 · ${esc(state.label)}${auto?' · 자동':''}</summary><div class="ws-decor-panel">
    <div class="ws-decor-row" role="group" aria-label="계절"><span>계절</span>${chip('season','auto','자동')}${Object.entries(SEASONS).map(([v,l])=>chip('season',v,l)).join('')}</div>
    <div class="ws-decor-row" role="group" aria-label="시간"><span>시간</span>${chip('daypart','auto','자동')}${Object.entries(DAYPARTS).map(([v,l])=>chip('daypart',v,l)).join('')}</div>
    <div class="ws-decor-row"><span>움직임</span><button type="button" data-decor-motion data-decor-key="motion" aria-pressed="${choice.motion}">${choice.motion?'움직이는 장식 켜짐':'움직이는 장식 꺼짐'}</button>${reduced?.matches?'<small>기기 설정에서 움직임 줄이기가 켜져 있어 멈춘 장식만 보여요.</small>':''}</div>
    <p>자동이면 오늘 날짜와 시간(한국 기준)에 맞춰 바뀌어요. 고른 장식은 이 브라우저에만 저장돼요.</p></div></details>`;
}
// The home page's greeting: a small landscape for the season under a sky for the time of day.
export function homeHero(name){
  const night=state.daypart==='night';
  return `<div class="ws-hero" data-season="${state.season}" data-daypart="${state.daypart}"${state.occasion?` data-occasion="${state.occasion}"`:''}>
    <div class="ws-hero-sky" aria-hidden="true">${night?stars(46):`<span class="ws-cloud a">${CLOUD}</span><span class="ws-cloud b">${CLOUD}</span>`}${celestial()}${moving()?particles('hero',state.season==='winter'?26:16):''}</div>
    ${land()}
    <div class="ws-hero-text"><span class="ws-eyebrow">CVML WORKSPACE</span><h1 id="ws-home-title">${esc(name)}님, 안녕하세요.</h1><p>${esc(state.greeting)}</p>${pickerHTML()}</div></div>`;
}
export const decor=()=>state;

// ---- Choosing ------------------------------------------------------------------------------
document.addEventListener('click',event=>{
  // Buttons only: the page itself carries data-decor-* attributes too.
  const target=event.target.closest?.('button[data-decor-season],button[data-decor-daypart],button[data-decor-motion]');
  if(!target)return;
  if(target.dataset.decorSeason)choice={...choice,season:target.dataset.decorSeason};
  else if(target.dataset.decorDaypart)choice={...choice,daypart:target.dataset.decorDaypart};
  else choice={...choice,motion:!choice.motion};
  choice=readChoice(choice);save();apply();
});
document.addEventListener('toggle',event=>{if(event.target.classList?.contains('ws-decor'))pickerOpen=event.target.open;},true);
// Another tab changed the choice.
window.addEventListener('storage',event=>{if(event.key===KEY){choice=load();apply();}});
reduced?.addEventListener?.('change',apply);
document.addEventListener('visibilitychange',()=>{document.body.dataset.decorPaused=document.hidden?'on':'off';if(!document.hidden)apply();});
setInterval(apply,60000);
apply();
