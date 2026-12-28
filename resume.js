import {createMusicContinuity} from './music-continuity.js?v=1';
import {loadContent,isLocalSite} from './content-store.js?v=stack-1';
import {resumeCards} from './resume-content.js';
import {mountArtworkCursor} from './cursor.js?v=bird-strike-2';
mountArtworkCursor();
const $=s=>document.querySelector(s);
const preview=new URLSearchParams(location.search).get('preview')==='1';
const embedded=new URLSearchParams(location.search).get('embedded')==='1' && window.parent!==window;
if (embedded) {
  document.body.classList.add('is-embedded');
  document.addEventListener('click',e=>{
    const a=e.target instanceof Element ? e.target.closest('a') : null;
    if (!a || e.button!==0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.id==='resume-current') {e.preventDefault();return;}
    if (a.id==='resume-back' || a.hasAttribute('data-home-link')) {
      e.preventDefault();
      parent.postMessage({type:'portfolio-resume-close',hash:a.dataset.homeLink ? '#'+a.dataset.homeLink : ''},location.origin);
    }
  });
  document.addEventListener('keydown',e=>{
    if (e.key==='Escape') parent.postMessage({type:'portfolio-resume-close'},location.origin);
  });
}

if (preview) {
  if (isLocalSite) $('#resume-edit').hidden=false;
  $('#resume-back').href='./index.html?preview=1';
  document.querySelectorAll('[data-home-link]').forEach(a=>a.href='./index.html?preview=1#'+a.dataset.homeLink);
  $('#resume-current').href='./resume.html?preview=1';
}
$('#resume-menu').onclick=()=>{
  const open=$('#resume-menu').getAttribute('aria-expanded')!=='true';
  $('#resume-menu').setAttribute('aria-expanded',String(open));
  $('#resume-links').classList.toggle('open',open);
};
const content=await loadContent(preview || isLocalSite).catch(()=>null);
if (embedded) {
  const audio=parent.document.querySelector('#hum'), toggle=$('.resume-music-toggle');
  if (audio && content?.soundEnabled && content.sound) {
    toggle.hidden=false;
    const update=()=>{toggle.textContent=audio.paused ? '播放背景音乐' : '暂停背景音乐';};
    audio.addEventListener('play',update);
    audio.addEventListener('pause',update);
    toggle.onclick=()=>parent.document.querySelector('#flower')?.click();
    window.addEventListener('pagehide',()=>{
      audio.removeEventListener('play',update);
      audio.removeEventListener('pause',update);
    },{once:true});
    update();
  }
}
if (!embedded && content?.soundEnabled && content.sound) {
  const audio=$('#resume-audio'), toggle=$('.resume-music-toggle');
  const continuity=createMusicContinuity(audio);
  toggle.hidden=false;
  const update=()=>{toggle.textContent=audio.paused ? '播放背景音乐' : '暂停背景音乐';};
  audio.addEventListener('play',update);
  audio.addEventListener('pause',update);
  toggle.onclick=async()=>{
    if (!audio.paused) {audio.pause();return;}
    if (!audio.getAttribute('src')) audio.src=content.sound;
    try {await audio.play();} catch {update();}
  };
  continuity.restore(content.sound);
}

const portrait=$('#portrait-image');
if (content?.resumePortrait) {
  portrait.onload=()=>{portrait.hidden=false;$('#portrait-empty').hidden=true;};
  portrait.onerror=()=>{$('#portrait-empty').textContent='图片暂时无法加载';};
  const mobile=matchMedia('(max-width: 767px)');
  const updatePortrait=()=>{portrait.src=mobile.matches && content.resumePortraitMobile ? content.resumePortraitMobile : content.resumePortrait;};
  mobile.addEventListener('change',updatePortrait);
  updatePortrait();
}
const cards=resumeCards(content);
let current=0, animating=false;
const stack=$('#resume-stack'), next=$('#resume-next');
function render() {
  stack.replaceChildren();
  if (!cards.length) {
    const p=document.createElement('p');p.textContent='暂无简历卡片。';stack.append(p);
    next.hidden=true;$('#resume-position').textContent='';return;
  }
  const count=Math.min(3,cards.length);
  for (let slot=0;slot<count;slot++) {
    const card=cards[(current+slot)%cards.length];
    const layer=document.createElement('article');
    layer.className='resume-layer';
    layer.dataset.slot=slot;
    if (slot) layer.setAttribute('aria-hidden','true');
    const inner=document.createElement('div');inner.className='resume-layer-content';
    const title=document.createElement('h2');title.textContent=card.title || '未命名卡片';
    const body=document.createElement('p');body.textContent=card.body || '';
    inner.append(title,body);layer.append(inner);stack.append(layer);
  }
  $('#resume-position').textContent=(current+1)+' / '+cards.length;
  next.hidden=cards.length<2;
  next.disabled=animating;
}
function advance() {
  if (animating || cards.length<2) return;
  animating=true;next.disabled=true;
  const front=stack.querySelector('[data-slot="0"] .resume-layer-content');
  const unlock=()=>{animating=false;next.disabled=false;};
  const finish=()=>{
    current=(current+1)%cards.length;render();
    const incoming=stack.querySelector('[data-slot="0"] .resume-layer-content');
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches && incoming?.animate) {
      const enter=incoming.animate([{opacity:.5,transform:'translate(10px,-10px)'},{opacity:1,transform:'translate(0,0)'}],{duration:180,easing:'ease-out'});
      enter.finished.then(unlock,unlock);
    } else unlock();
  };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !front?.animate) {finish();return;}
  const animation=front.animate([{opacity:1,transform:'translate(0,0)'},{opacity:0,transform:'translateY(20px)'}],{duration:240,easing:'ease-in-out'});
  animation.finished.then(finish,finish);
}
next.onclick=advance;
// A horizontal swipe advances the deck while vertical movement still scrolls.
let swipeStart=null, swipeAt=0;
stack.addEventListener('touchstart',e=>{
  if (e.touches.length!==1) {swipeStart=null;return;}
  const t=e.touches[0];swipeStart={x:t.clientX,y:t.clientY};
},{passive:true});
stack.addEventListener('touchend',e=>{
  if (!swipeStart) return;
  const t=e.changedTouches[0], dx=t.clientX-swipeStart.x, dy=t.clientY-swipeStart.y;
  swipeStart=null;
  if (Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy)*1.4) {
    swipeAt=Date.now();advance();
  }
},{passive:true});
stack.addEventListener('touchcancel',()=>{swipeStart=null;},{passive:true});
// The exposed right edge is also a pointer target.
stack.addEventListener('click',e=>{
  if (Date.now()-swipeAt<500) return;
  const r=stack.getBoundingClientRect();
  if (e.clientX>=r.right-44) advance();
});
render();
