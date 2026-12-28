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
const stack=$('#resume-stack');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const poses=['translate(0,0) rotate(0deg)','translate(5%,2%) rotate(2deg)','translate(8%,-4%) rotate(3deg)'];
function makeLayer(index,slot) {
  const card=cards[index];
  const layer=document.createElement('article');
  layer.className='resume-layer';
  layer.dataset.slot=slot;
  if (slot) layer.setAttribute('aria-hidden','true');
  const inner=document.createElement('div');inner.className='resume-layer-content';
  const title=document.createElement('h2');title.textContent=card.title || '未命名卡片';
  const body=document.createElement('p');body.textContent=card.body || '';
  inner.append(title,body);
  const rail=document.createElement('div');rail.className='resume-progress-rail';rail.setAttribute('aria-hidden','true');
  const pill=document.createElement('span');pill.className='resume-progress-pill';rail.append(pill);
  const updateProgress=()=>{
    const maxScroll=Math.max(0,inner.scrollHeight-inner.clientHeight);
    const progress=maxScroll ? inner.scrollTop/maxScroll : 0;
    const travel=Math.max(0,rail.clientHeight-pill.offsetHeight);
    pill.style.transform=`translateY(${travel*progress}px)`;
    pill.style.opacity=String(Math.max(0,1-Math.abs(progress-.5)*2));
  };
  inner.addEventListener('scroll',updateProgress,{passive:true});
  layer.append(inner,rail);
  requestAnimationFrame(updateProgress);
  return layer;
}
function wrap(index) {return (index+cards.length)%cards.length;}
function render() {
  stack.replaceChildren();
  if (!cards.length) {
    const p=document.createElement('p');p.textContent='暂无简历卡片。';stack.append(p);
    $('#resume-position').textContent='';return;
  }
  // Keep three pieces of paper visible even when there are fewer than three entries.
  for (let slot=0;slot<3;slot++) stack.append(makeLayer(wrap(current+slot),slot));
  $('#resume-position').textContent=(current+1)+' / '+cards.length;
}
function change(direction) {
  if (animating || cards.length<2) return;
  const layers=[...stack.querySelectorAll('.resume-layer')];
  if (layers.length<3) return;
  animating=true;
  const destination=wrap(current+direction);
  const finish=()=>{
    current=destination;animating=false;render();
  };
  if (reduced.matches || !layers[0].animate) {finish();return;}
  const [front,middle,back]=layers;
  const animations=[];
  const animate=(el,frames,options={})=>{
    const a=el.animate(frames,{duration:420,easing:'cubic-bezier(.22,.75,.22,1)',fill:'both',...options});
    animations.push(a);return a;
  };
  const reveal=layer=>{
    layer.classList.add('is-entering');
    animate(layer.querySelector('.resume-layer-content'),[{opacity:0},{opacity:1}],{duration:260,delay:120});
  };
  if (direction>0) {
    front.style.zIndex='4';middle.style.zIndex='5';
    reveal(middle);
    animate(front,[{transform:poses[0],opacity:1},{transform:'translate(-12%,8%) rotate(-4deg) scale(.97)',opacity:0}]);
    animate(middle,[{transform:poses[1]},{transform:poses[0]}]);
    animate(back,[{transform:poses[2]},{transform:poses[1]}]);
  } else {
    const incoming=makeLayer(destination,1);
    stack.append(incoming);incoming.style.zIndex='5';reveal(incoming);
    front.style.zIndex='4';
    animate(incoming,[{transform:'translate(-12%,8%) rotate(-4deg) scale(.97)',opacity:0},{transform:poses[0],opacity:1}]);
    animate(front,[{transform:poses[0]},{transform:poses[1]}]);
    animate(middle,[{transform:poses[1]},{transform:poses[2],opacity:0}]);
    animate(back,[{opacity:1},{opacity:0}]);
  }
  Promise.allSettled(animations.map(a=>a.finished)).then(finish);
}
let swipeStart=null, swipeAt=0;
stack.addEventListener('touchstart',e=>{
  if (e.touches.length!==1) {swipeStart=null;return;}
  const t=e.touches[0];swipeStart={x:t.clientX,y:t.clientY};
},{passive:true});
stack.addEventListener('touchend',e=>{
  if (!swipeStart) return;
  const t=e.changedTouches[0],dx=t.clientX-swipeStart.x,dy=t.clientY-swipeStart.y;
  swipeStart=null;
  if (Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy)*1.4) {
    swipeAt=Date.now();change(dx<0 ? 1 : -1);
  }
},{passive:true});
stack.addEventListener('touchcancel',()=>{swipeStart=null;},{passive:true});
stack.addEventListener('click',e=>{
  if (Date.now()-swipeAt<500 || window.getSelection()?.toString()) return;
  const rect=stack.getBoundingClientRect();
  const edge=Math.min(76,Math.max(52,rect.width*.12));
  if (e.clientX<=rect.left+edge) change(-1);
  else if (e.clientX>=rect.right-edge) change(1);
});
document.querySelector('.resume-deck').addEventListener('keydown',e=>{
  if (['ArrowRight','ArrowLeft','Enter',' '].includes(e.key)) {
    e.preventDefault();change(e.key==='ArrowLeft' ? -1 : 1);
  }
});
render();
