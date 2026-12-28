// Artwork cursor for mouse, pen and touch. Native controls remain usable.
export function mountArtworkCursor() {
  const cursor = document.createElement('picture');
  cursor.className = 'art-cursor';
  cursor.setAttribute('aria-hidden','true');
  cursor.innerHTML = `<source media="(max-width: 767px)" srcset="./assets/cursor-mobile.png">
    <source media="(max-width: 1024px), (max-width: 1366px) and (pointer: coarse)" srcset="./assets/cursor-tablet.png">
    <img src="./assets/cursor-desktop.png" alt="" draggable="false">`;
  document.body.append(cursor);
  const image = cursor.querySelector('img');
  const root = document.documentElement;
  const nativeMouse = matchMedia('(any-pointer: fine)');
  let mode = '', pending = null, lastTouch = 0;
  const editable = target => target instanceof Element &&
    !!target.closest('input,textarea,select,[contenteditable="true"],[contenteditable=""]');
  function hide() {
    pending = null;
    cursor.classList.remove('visible');
    root.classList.remove('art-cursor-ready');
    mode = '';
  }
  function show(x,y,target,kind) {
    if (editable(target)) {hide();return;}
    if (!image.complete || !image.naturalWidth) {
      hide(); pending = [x,y,target,kind]; return;
    }
    const dialog = target instanceof Element ? target.closest('dialog[open]') : null;
    const parent = dialog || document.body;
    if (cursor.parentElement !== parent) parent.append(cursor);
    const touch = kind === 'touch';
    const offset = touch ? (matchMedia('(max-width: 767px)').matches ? [12,-16] : [8,-12]) : [0,0];
    cursor.style.setProperty('--cursor-x', (x+offset[0])+'px');
    cursor.style.setProperty('--cursor-y', (y+offset[1])+'px');
    cursor.classList.add('visible');
    root.classList.toggle('art-cursor-ready',kind === 'mouse');
    mode = kind;
  }
  function pointerMove(e) {
    if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    // CSS handles a real mouse directly, including immediately after reload.
    if (e.pointerType === 'mouse' && nativeMouse.matches) {hide();return;}
    if (e.pointerType === 'mouse' && Date.now()-lastTouch < 900) return;
    // Keep ordinary text selection and editing available.
    if (e.buttons && e.target instanceof Element && !e.target.closest('button,a')) {hide();return;}
    show(e.clientX,e.clientY,e.target,e.pointerType);
  }
  function touchMove(e) {
    lastTouch = Date.now();
    if (e.touches.length !== 1) {hide();return;}
    const t=e.touches[0];
    show(t.clientX,t.clientY,t.target,'touch');
  }
  function touchEnd() {if (mode === 'touch') hide();}
  function leave(e) {if (!e.relatedTarget && mode !== 'touch') hide();}
  document.addEventListener('pointermove',pointerMove,{passive:true});
  document.addEventListener('pointerover',pointerMove,{passive:true});
  document.addEventListener('pointerdown',pointerMove,{passive:true});
  document.addEventListener('touchstart',touchMove,{passive:true});
  document.addEventListener('touchmove',touchMove,{passive:true});
  document.addEventListener('touchend',touchEnd,{passive:true});
  document.addEventListener('touchcancel',touchEnd,{passive:true});
  document.addEventListener('mouseout',leave);
  window.addEventListener('blur',hide);
  document.addEventListener('close',e=>{
    if (e.target instanceof HTMLDialogElement && cursor.parentElement === e.target) {
      document.body.append(cursor);hide();
    }
  },true);
  image.addEventListener('error',hide);
  image.addEventListener('load',()=>{if (pending) {const point=pending;pending=null;show(...point);}});
  window.addEventListener('resize',hide,{passive:true});
  return hide;
}
