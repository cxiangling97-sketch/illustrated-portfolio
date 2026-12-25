const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const escapeHTML = (value = '') => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const copy = value => structuredClone(value);
const defaults = {
  title: 'Portfolio', useArtwork: true, lettering: './assets/portfolio-lettering.jpg',
  flower: './assets/flower.jpg', sound: './assets/flower-background.mp3', soundEnabled: true, soundRevision: 2,
  email: '2322846251@qq.com', resume: '', about: '这里是我的个人作品集。欢迎浏览我的设计作品，也欢迎通过邮箱与我联系。',
  projects: [
    {id:'sample-flower', title:'花朵角色插画', category:'插画', summary:'一组充满活力的花朵角色视觉探索。', image:'./assets/flower.jpg', published:true},
    {id:'sample-type', title:'手绘字形探索', category:'字体设计', summary:'通过色彩与纸张质感探索手绘字形。', image:'./assets/portfolio-lettering.jpg', published:true}
  ]
};
let data = copy(defaults), draft = null, preview = false, category = '全部';
let db, toastTimer, letteringCleanup = () => {};
const audio = $('#hum');

function toast(message) {
  const el = $('#toast'); el.textContent = message; el.classList.add('visible');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('visible'), 2600);
}
function openStore() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('illustrated-portfolio', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('settings');
    request.onsuccess = () => { db = request.result; resolve(); };
    request.onerror = () => reject(request.error);
  });
}
function readStore() {
  return new Promise((resolve, reject) => {
    const r = db.transaction('settings').objectStore('settings').get('portfolio');
    r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error);
  });
}
function writeStore(value) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('settings', 'readwrite');
    tx.objectStore('settings').put(value, 'portfolio');
    tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error);
  });
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
// One page-wide pointer listener drives every visible pair of eyes.
let eyeFrame = 0, eyePointer = null;
function updateEyes() {
  eyeFrame = 0;
  $$('.pupil').forEach(p => {
    if (!eyePointer || reduced.matches || !finePointer.matches) {
      p.style.transform = ''; return;
    }
    const r = p.parentElement.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const dx = eyePointer.x - (r.left + r.width/2);
    const dy = eyePointer.y - (r.top + r.height/2);
    const length = Math.hypot(dx,dy) || 1;
    const distance = Math.min(r.width*.31, length*.22);
    p.style.transform = `translate(${dx/length*distance}px,${dy/length*distance}px)`;
  });
}
document.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || reduced.matches || !finePointer.matches) return;
  eyePointer = {x:e.clientX,y:e.clientY};
  if (!eyeFrame) eyeFrame = requestAnimationFrame(updateEyes);
}, {passive:true});
document.documentElement.addEventListener('pointerleave', () => {
  eyePointer = null;
  if (!eyeFrame) eyeFrame = requestAnimationFrame(updateEyes);
});
window.addEventListener('blur', () => {
  eyePointer = null;
  if (!eyeFrame) eyeFrame = requestAnimationFrame(updateEyes);
});
window.addEventListener('scroll', () => {
  if (eyePointer && !eyeFrame) eyeFrame = requestAnimationFrame(updateEyes);
}, {passive:true});

function actionMarkup() {
  const eyes = '<span class="eyes" aria-hidden="true"><i class="eye"><i class="pupil"></i></i><i class="eye"><i class="pupil"></i></i></span>';
  const resume = data.resume
    ? `<a class="pill resume-control" href="${escapeHTML(data.resume)}" target="_blank" rel="noopener">我的简历${eyes}</a>`
    : `<button type="button" class="pill resume-control" data-no-resume>我的简历${eyes}</button>`;
  return resume + `<button type="button" class="pill email-pill" data-email aria-label="复制邮箱 ${escapeHTML(data.email)}"><span class="email-label">Copy email</span><span class="email-address" aria-hidden="true">${escapeHTML(data.email || '尚未设置邮箱')}</span></button>`;
}
function bindActions(root) {
  root.querySelectorAll('[data-no-resume]').forEach(b => b.onclick = () => toast('请在编辑页面添加简历链接'));
  root.querySelectorAll('[data-email]').forEach(b => {
    b.addEventListener('pointerleave', () => b.classList.remove('is-revealed'));
    b.addEventListener('blur', () => b.classList.remove('is-revealed'));
    b.onclick = async e => {
      // Touch users can reveal the address first, then tap again to copy.
      if (matchMedia('(hover: none)').matches && !b.classList.contains('is-revealed')) {
        b.classList.add('is-revealed'); return;
      }
      if (!data.email) {toast('请先设置邮箱'); return;}
      try {
        if (!navigator.clipboard) throw new Error('Clipboard unavailable');
        await navigator.clipboard.writeText(data.email);
        toast('邮箱已复制');
      } catch {
        b.classList.add('is-revealed');
        toast('无法自动复制，请选择邮箱手动复制');
      }
    };
  });
}
function setupLettering() {
  letteringCleanup();
  const holder = $('#lettering'); holder.replaceChildren();
  const cleanups = [];
  if (!data.useArtwork) {
    const h = document.createElement('h1'); h.setAttribute('aria-label',data.title);
    for (const c of data.title) { const span = document.createElement('span'); span.textContent = c === ' ' ? '\u00a0' : c; span.setAttribute('aria-hidden','true'); h.append(span); }
    holder.append(h);
    const spans = [...h.children];
    const move = e => {
      if (reduced.matches || !finePointer.matches) return;
      spans.forEach(s => {
        const r = s.getBoundingClientRect(), d = Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2);
        s.style.transform = `scaleY(${1 + .24*Math.max(0,1-d/140)})`;
      });
    };
    const leave = () => spans.forEach(s => s.style.transform = '');
    h.addEventListener('pointermove',move); h.addEventListener('pointerleave',leave);
    spans.forEach(s => s.style.transition = 'transform 160ms ease-out');
    letteringCleanup = () => {h.removeEventListener('pointermove',move);h.removeEventListener('pointerleave',leave);};
    return;
  }
  const h = document.createElement('h1'); h.className = 'sr-only'; h.textContent = data.title;
  const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden','true');
  const fallback = document.createElement('img'); fallback.className = 'letter-image'; fallback.alt = ''; fallback.src = data.lettering;
  holder.append(h, fallback);
  const img = new Image();
  let disposed = false, frame = 0, pointer = null, active = false, strength = 0;
  img.onload = () => {
    if (disposed) return;
    const base = document.createElement('canvas');
    base.width = img.naturalWidth; base.height = img.naturalHeight;
    const ctx = base.getContext('2d'); ctx.drawImage(img,0,0);
    if (data.originalLettering || data.lettering === './assets/portfolio-lettering.jpg') {
      const pixel = ctx.getImageData(1108,100,1,1).data;
      const paper = `rgb(${pixel[0]},${pixel[1]},${pixel[2]})`;
      document.documentElement.style.setProperty('--paper', paper);
      document.documentElement.style.backgroundColor = paper;
      ctx.fillStyle = `rgb(${pixel[0]},${pixel[1]},${pixel[2]})`;
      ctx.fillRect(1045,0,base.width-1045,90);
    }
    canvas.width = base.width; canvas.height = base.height;
    const out = canvas.getContext('2d');
    const draw = () => {
      frame = 0;
      const target = active ? 1 : 0;
      strength += (target-strength)*.23;
      if (Math.abs(target-strength)<.005) strength = target;
      out.clearRect(0,0,canvas.width,canvas.height);
      if (!strength || !pointer || reduced.matches || !finePointer.matches) out.drawImage(base,0,0);
      else {
        // Narrow strips retain the supplied paper texture while nearby lettering stretches.
        const w = base.width, height = base.height;
        const px = pointer.x*w, py = pointer.y*height;
        const radius = w*.17;
        for(let x=0;x<w;x+=4) {
          const width = Math.min(4,w-x);
          for(const [top,bottom] of [[0,height*.46],[height*.46,height]]) {
            const rowHeight = bottom-top;
            const distance = Math.hypot(x-px,(top+bottom)/2-py);
            const factor = 1 + .16*strength*Math.max(0,1-distance/radius);
            out.drawImage(base,x,top,width,rowHeight,x,bottom-rowHeight*factor,width,rowHeight*factor);
          }
        }
      }
      if (strength !== target) frame = requestAnimationFrame(draw);
    };
    const schedule = () => {if (!frame) frame = requestAnimationFrame(draw);};
    const move = e => {
      if (reduced.matches || !finePointer.matches) return;
      const r = canvas.getBoundingClientRect();
      pointer = {x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height}; active = true; schedule();
    };
    const leave = () => {active = false; schedule();};
    canvas.addEventListener('pointermove',move); canvas.addEventListener('pointerleave',leave);
    fallback.replaceWith(canvas); draw();
    letteringCleanup = () => {disposed = true; cancelAnimationFrame(frame); canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerleave',leave);};
  };
  img.onerror = () => toast('文字图片无法加载，请在编辑中替换');
  img.src = data.lettering;
  letteringCleanup = () => {disposed = true; cancelAnimationFrame(frame);};
}

// The flower controls a looping background track. Navigation leaves playback alone.
let currentSound = '';
audio.loop = true;
function updateSoundControl() {
  const playing = !audio.paused;
  $('#flower').classList.toggle('playing', playing);
  $('#flower').setAttribute('aria-pressed', String(playing));
  $('#flower').setAttribute('aria-label', playing ? '暂停背景音乐' : '播放背景音乐');
  $('#sound-hint').textContent = playing ? '♫ 播放中 · 点击暂停' : '♫ 点击播放';
}
function configureSound() {
  const next = data.soundEnabled ? (data.sound || '') : '';
  $('#flower').disabled = !next;
  if (next === currentSound) return;
  const wasPlaying = !audio.paused;
  currentSound = next;
  audio.pause();
  if (next) audio.src = next;
  else audio.removeAttribute('src');
  updateSoundControl();
  if (wasPlaying && next) audio.play().catch(() => toast('请点击花朵继续播放'));
}
$('#flower').addEventListener('click', async () => {
  if (!currentSound) return;
  if (!audio.paused) {audio.pause(); return;}
  try {await audio.play();}
  catch {toast('音频无法播放，请检查音效设置');}
});
audio.addEventListener('play', updateSoundControl);
audio.addEventListener('pause', updateSoundControl);
audio.addEventListener('error', () => {
  if (currentSound) toast('音频加载失败，请在编辑页面替换');
});

function renderProjects() {
  const projects = data.projects.filter(p => p.published);
  const categories = ['全部', ...new Set(projects.map(p => p.category).filter(Boolean))];
  if (!categories.includes(category)) category = '全部';
  $('#work-count').textContent = `${projects.length} 个项目`;
  $('#filters').innerHTML = categories.map(c => `<button type="button" aria-pressed="${c === category}" data-category="${escapeHTML(c)}">${escapeHTML(c)}</button>`).join('');
  $$('#filters button').forEach(b => b.onclick = () => {category = b.dataset.category; renderProjects();});
  const visible = projects.filter(p => category === '全部' || p.category === category);
  $('#projects').innerHTML = visible.length ? visible.map(p => `<button type="button" class="project-card" data-id="${escapeHTML(p.id)}"><span class="card-inner">${p.image ? `<img src="${escapeHTML(p.image)}" alt="">` : `<span class="cover-placeholder" aria-hidden="true">✳</span>`}<span class="card-info"><small>${escapeHTML(p.category)}</small><strong>${escapeHTML(p.title)}</strong><span class="card-view">查看项目 ↗</span></span></span></button>`).join('') : '<p>暂无作品，可在编辑页面添加。</p>';
  $$('.project-card').forEach(b => {
    const inner = b.querySelector('.card-inner');
    b.onpointermove = e => {
      if (reduced.matches || !finePointer.matches) return;
      const r = b.getBoundingClientRect(), x = (e.clientX-r.left)/r.width-.5, y = (e.clientY-r.top)/r.height-.5;
      inner.style.transform = `rotateX(${-y*9}deg) rotateY(${x*9}deg) scale(1.015)`;
    };
    b.onpointerleave = () => inner.style.transform = '';
    b.onclick = () => {
      const p = projects.find(p => p.id === b.dataset.id);
      if (!p) return;
      $('#project-detail').innerHTML = `${p.image ? `<img src="${escapeHTML(p.image)}" alt="">` : ''}<p class="eyebrow">${escapeHTML(p.category)}</p><h2>${escapeHTML(p.title)}</h2><p>${escapeHTML(p.summary)}</p>`;
      $('#project-dialog').showModal();
    };
  });
}
$('#close-detail').onclick = () => $('#project-dialog').close();
function renderSite() {
  document.title = data.title + ' · 个人作品集';
  setupLettering();
  $('#hero-actions').innerHTML = actionMarkup(); bindActions($('#hero-actions'));
  $('#contact-actions').innerHTML = actionMarkup(); bindActions($('#contact-actions'));
  $('#flower-image').src = data.flower;
  configureSound();
  $('#about-copy').textContent = data.about;
  renderProjects();
}
$('#menu-toggle').onclick = () => {
  const open = $('#menu-toggle').getAttribute('aria-expanded') !== 'true';
  $('#menu-toggle').setAttribute('aria-expanded', String(open)); $('#nav-links').classList.toggle('open',open);
};
$$('#nav-links a').forEach(a => a.onclick = () => {
  $('#menu-toggle').setAttribute('aria-expanded','false'); $('#nav-links').classList.remove('open');
});
let storedData = copy(defaults);
function setPath(path, value) {
  const parts = path.split('.'); let obj = draft;
  for (const part of parts.slice(0,-1)) obj = obj[part];
  obj[parts.at(-1)] = value;
}
function getPath(path) {return path.split('.').reduce((o,k) => o?.[k], draft);}
function field(label, path, type = 'text') {
  const value = getPath(path) ?? '';
  if (type === 'checkbox') return `<label><input type="checkbox" data-bind="${path}" ${value ? 'checked' : ''}> ${label}</label>`;
  if (type === 'textarea') return `<label>${label}<textarea data-bind="${path}">${escapeHTML(value)}</textarea></label>`;
  return `<label>${label}<input type="${type}" data-bind="${path}" value="${escapeHTML(value)}"></label>`;
}
function upload(label, path, accept) {
  return `<label>${label}<input type="file" accept="${accept}" data-upload="${path}"></label>`;
}
function readFile(file) {
  return new Promise((resolve,reject) => {
    const reader = new FileReader(); reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error); reader.readAsDataURL(file);
  });
}
function renderEditor() {
  $('#editor').innerHTML = `
    <div class="toolbar">
      <button class="secondary" type="button" id="exit-editor">返回网站</button>
      <button class="secondary" type="button" id="preview-draft">预览修改</button>
      <button class="secondary" type="button" id="export-draft">导出发布内容</button>
      <button type="button" id="save-draft">保存到本机</button>
    </div>
    <h1>作品集编辑</h1>
    <p class="help">修改后可先预览。保存的数据仅保留在当前浏览器中。</p>
    <section><h2>首页主图</h2>
      ${field('标题文字','title')}
      <p class="help">图片模式使用手绘字形。修改标题会切换为可编辑文字。</p>
      ${field('使用手绘文字图片','useArtwork','checkbox')}
      <p class="help">关闭图片模式后，标题将使用可编辑的文字。</p>
      <div class="lettering-upload" ${draft.useArtwork ? '' : 'hidden'}><img class="thumb" src="${escapeHTML(draft.lettering)}" alt="当前文字图片">${upload('替换文字图片','lettering','image/*')}</div>
      <img class="thumb" src="${escapeHTML(draft.flower)}" alt="当前花朵图片">
      ${upload('替换花朵图片','flower','image/*')}
    </section>
    <section><h2>花朵声音</h2>
      ${field('启用花朵背景音乐','soundEnabled','checkbox')}
      ${upload('替换音效','sound','audio/*')}
      <div class="row"><button class="secondary" id="test-sound" type="button">试听音效</button>
      <button class="secondary" id="default-sound" type="button">恢复默认音效</button></div>
    </section>
    <section><h2>联系与介绍</h2>
      <div class="fields">${field('联系邮箱','email','email')}${field('简历网址（可留空）','resume','url')}</div>
      ${field('个人介绍','about','textarea')}
    </section>
    <section><h2>作品管理</h2>
      <p class="help">可持续添加作品。勾选“在精选作品中展示”后，保存即可在首页显示。</p>
      <button type="button" class="add-project">＋ 添加精选作品</button>
      <div id="project-editor-list">
      ${draft.projects.map((p,i) => `<div class="project-edit">
        <div class="fields">${field('作品名称',`projects.${i}.title`)}${field('分类',`projects.${i}.category`)}</div>
        ${field('简介',`projects.${i}.summary`,'textarea')}
        ${p.image ? `<img class="thumb" src="${escapeHTML(p.image)}" alt="作品封面">` : `<p class="help">请上传作品封面</p>`}
        ${upload('替换封面',`projects.${i}.image`,'image/*')}
        ${field('在精选作品中展示',`projects.${i}.published`,'checkbox')}
        <div class="row"><button class="secondary" data-up="${i}" type="button" ${i===0?'disabled':''}>向前移动</button>
        <button class="secondary" data-remove="${i}" type="button">删除作品</button></div>
      </div>`).join('')}
      </div>
      <button type="button" class="add-project">＋ 添加精选作品</button>
    </section>
    <section><button class="secondary" id="reset-data" type="button">恢复初始内容</button></section>`;
  $$('#editor [data-bind]').forEach(input => input.addEventListener('input', () => {
    const value = input.type === 'checkbox' ? input.checked : input.value;
    setPath(input.dataset.bind,value);
    if (input.dataset.bind === 'title' && draft.useArtwork) {
      draft.useArtwork = false;
      $('#editor [data-bind="useArtwork"]').checked = false;
      $('#editor .lettering-upload').hidden = true;
    }
    if (input.dataset.bind === 'useArtwork') renderEditor();
  }));
  $$('#editor [data-upload]').forEach(input => input.onchange = async () => {
    if (!input.files[0]) return;
    try {
      setPath(input.dataset.upload, await readFile(input.files[0]));
      if (input.dataset.upload === 'lettering') draft.originalLettering = false;
      renderEditor(); toast('文件已加入草稿');
    }
    catch {toast('文件读取失败');}
  });
  $('#exit-editor').onclick = () => {
    if (JSON.stringify(draft) !== JSON.stringify(storedData) && !confirm('放弃尚未保存的修改？')) return;
    draft = null; location.hash = 'home'; route();
  };
  $('#preview-draft').onclick = () => {
    const email = $('#editor [data-bind="email"]');
    const resume = $('#editor [data-bind="resume"]');
    if (!email.reportValidity() || !resume.reportValidity()) return;
    if (draft.resume && !/^https?:\/\//i.test(draft.resume)) {toast('请填写以 http 或 https 开头的简历网址'); return;}
    preview = true; location.hash = 'preview'; route();
  };
  $('#export-draft').onclick = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = 'portfolio-content.json'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('发布内容已导出');
  };
  $('#save-draft').onclick = async () => {
    const email = $('#editor [data-bind="email"]'), resume = $('#editor [data-bind="resume"]');
    if (!email.reportValidity() || !resume.reportValidity()) return;
    if (draft.resume && !/^https?:\/\//i.test(draft.resume)) {toast('请填写以 http 或 https 开头的简历网址'); return;}
    try {
      await writeStore(draft); storedData = copy(draft); draft = null; preview = false;
      location.hash = 'home'; route(); toast('修改已保存到本机');
    } catch {toast('保存失败，请检查浏览器存储空间');}
  };
  $('#test-sound').onclick = async () => {
    const test = new Audio(draft.sound);
    try {await test.play();} catch {toast('音效无法播放');}
  };
  $('#default-sound').onclick = () => {draft.sound = defaults.sound; renderEditor();};
  $$('.add-project').forEach(button => button.onclick = () => {
    draft.projects.push({id:crypto.randomUUID(), title:'新作品',category:'未分类',summary:'',image:'',published:true});
    renderEditor();
    const added = $$('#project-editor-list .project-edit').at(-1);
    added.scrollIntoView({block:'center'});
    added.querySelector('[data-bind]').focus({preventScroll:true});
    toast('已添加作品，请填写名称并上传封面');
  });
  $$('#editor [data-remove]').forEach(b => b.onclick = () => {
    if (!confirm('删除这个作品？')) return;
    draft.projects.splice(Number(b.dataset.remove),1); renderEditor();
  });
  $$('#editor [data-up]').forEach(b => b.onclick = () => {
    const i = Number(b.dataset.up); if (!i) return;
    [draft.projects[i-1],draft.projects[i]] = [draft.projects[i],draft.projects[i-1]]; renderEditor();
  });
  $('#reset-data').onclick = () => {
    if (confirm('将草稿恢复为初始内容？保存前不会覆盖已保存内容。')) {draft = copy(defaults); renderEditor();}
  };
}
function route() {
  const hash = location.hash.slice(1);
  const editing = hash === 'edit';
  if (editing) {
    if (!draft) draft = copy(storedData);
    preview = false; data = copy(storedData);
    $('#site').hidden = true; $('#editor').hidden = false; $('#preview-bar').hidden = true;
    renderEditor(); window.scrollTo(0,0); return;
  }
  if (hash === 'preview' && draft) preview = true;
  $('#site').hidden = false; $('#editor').hidden = true; $('#preview-bar').hidden = !preview;
  data = copy(preview && draft ? draft : storedData);
  renderSite();
  if (hash === 'preview' || !hash || hash === 'home') window.scrollTo(0,0);
  else requestAnimationFrame(() => document.getElementById(hash)?.scrollIntoView());
}
$('#back-editor').onclick = () => {preview = false; location.hash = 'edit'; route();};
window.addEventListener('hashchange', route);
async function init() {
  try {
    const response = await fetch('./portfolio-content.json');
    if (response.ok) Object.assign(defaults, await response.json());
  } catch { /* Use bundled defaults if the content file is unavailable. */ }
  storedData = copy(defaults);
  try {
    await openStore();
    const saved = await readStore();
    if (saved) {
      if (saved.soundRevision !== defaults.soundRevision) {
        saved.sound = defaults.sound;
        saved.soundRevision = defaults.soundRevision;
        await writeStore(saved);
      }
      storedData = saved;
    }
  }
  catch {toast('浏览器存储不可用，修改无法保存');}
  route();
}
init();
