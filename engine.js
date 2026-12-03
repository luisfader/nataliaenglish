/* Natalia English — shared lesson engine.
   Each lesson page defines window.LESSON before loading this file. */
(function(){
const L = window.LESSON;
const LESSONS = [
  {n:1, href:'index.html',   t:'Hello'},
  {n:2, href:'lesson2.html', t:'This is Luis'},
  {n:3, href:'lesson3.html', t:'Our day'},
  {n:4, href:'lesson4.html', t:'A date'},
  {n:5, href:'test.html', t:'Test', label:'Test ♥'}
];
const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const plain = s => s.replace(/\[([^\]|]+)(\|[^\]]+)?\]/g,'$1');
const store = {
  get(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } },
  set(k,v){ try{ localStorage.setItem(k,v); }catch(e){} }
};

/* ---------- Page skeleton ---------- */
const app = document.getElementById('app');
const navHtml = LESSONS.map(x =>
  `<a href="${x.href}" class="${x.n===L.num?'cur':''}">${x.label || 'Lesson ' + x.n}${store.get('ne-done-'+x.n)?'<span class="ck">✓</span>':''}</a>`).join('');
const prev = LESSONS.find(x => x.n === L.num-1), next = LESSONS.find(x => x.n === L.num+1);

app.innerHTML = `
  <nav class="lnav">${navHtml}</nav>
  <header class="hero">
    <img class="fox-hero" src="fox.png" alt="Лисёнок LitFader">
    <span class="badge">Lesson ${L.num} · Урок ${L.num}</span>
    <h1>${esc(L.title)}</h1>
    <p class="script">${esc(L.script)}</p>
    <p class="lead">${esc(L.lead)}</p>
    <div class="heart-line">♥</div>
  </header>

  <section class="card">
    <h2>${esc(L.textTitle)}</h2>
    <p class="sub">${esc(L.textSub)}</p>
    <div class="fox-say"><img src="fox.png" alt=""><p>👆 Нажмите на любое подчёркнутое слово. 🔊 Кнопка внизу прочитает весь текст.</p></div>
    ${L.portrait ? `<div class="portrait"><div class="avatar">${esc(L.portrait.initial)}</div>
      <div><div class="name">${esc(L.portrait.name)}</div><div class="place">${esc(L.portrait.place)}</div></div></div>` : ''}
    <div class="story" id="story"></div>
    <div class="tools">
      <button class="btn" id="readAll">🔊 Listen · Слушать</button>
      <button class="btn ghost" id="toggleRu">Показать перевод</button>
    </div>
  </section>

  <section class="card">
    <h2>New words</h2>
    <p class="sub">Новые слова · нажмите на карточку, чтобы перевернуть её</p>
    <div class="vocab" id="vocab"></div>
  </section>

  <section class="card">
    <h2>Little secrets</h2>
    <p class="sub">Маленькие секреты грамматики</p>
    <div class="gram" id="gram"></div>
  </section>

  <section class="card">
    <h2>Exercise 1</h2>
    <p class="sub">Выберите правильный перевод</p>
    <div id="quiz1"></div><div class="score" id="score1"></div>
  </section>

  <section class="card">
    <h2>Exercise 2</h2>
    <p class="sub">Вставьте пропущенное слово</p>
    <div id="quiz2"></div><div class="score" id="score2"></div>
  </section>

  <section class="card yt">
    <h2>Your turn</h2>
    <p class="sub">${esc(L.turn.sub)}</p>
    <div id="rows"></div>
    <div class="tools">
      <button class="btn" id="makeLetter">♥ Готово · Done</button>
      <button class="btn ghost" id="sayLetter">🔊 Listen</button>
    </div>
    <div class="letter" id="letter"></div>
  </section>

  <footer>
    <img class="fox-foot" src="fox.png" alt="">
    <p class="script">${esc(L.footerEn)}</p>
    <p>${esc(L.footerRu)}</p>
    <div class="pager">
      ${prev ? `<a class="btn ghost" href="${prev.href}">← Lesson ${prev.n}</a>` : '<span></span>'}
      ${next ? `<a class="btn" href="${next.href}">${next.label || 'Lesson ' + next.n} →</a>` : '<span></span>'}
    </div>
  </footer>`;

const tipEl = document.createElement('div');
tipEl.id = 'tip';
tipEl.innerHTML = '<div class="en"></div><div class="pr"></div><div class="ru"></div><div class="note"></div><button class="say">🔊 Послушать</button>';
document.body.appendChild(tipEl);

/* ---------- Speech ---------- */
let enVoice = null;
function pickVoice(){
  const vs = speechSynthesis.getVoices();
  enVoice = vs.find(v => /en[-_]US/i.test(v.lang) && /female|samantha|zira|jenny|aria/i.test(v.name))
         || vs.find(v => /en[-_](US|GB)/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null;
}
if ('speechSynthesis' in window){ pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function say(text, rate){
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US'; u.rate = rate || 0.8; if (enVoice) u.voice = enVoice;
  speechSynthesis.speak(u);
}

/* ---------- Story ---------- */
const story = document.getElementById('story');
const spkClass = {};
L.story.forEach(([en, ru, speaker]) => {
  const p = document.createElement('p'); p.className = 'line';
  let html = '';
  if (speaker){
    if (!(speaker in spkClass)) spkClass[speaker] = 's' + (Object.keys(spkClass).length + 1);
    html += `<span class="spk ${spkClass[speaker]}">${esc(speaker)}</span>`;
  }
  html += esc(en).replace(/\[([^\]|]+)(?:\|([^\]]+))?\]/g, (m, w, key) =>
    `<span class="w" tabindex="0" data-k="${(key || w).toLowerCase()}">${w}</span>`);
  p.innerHTML = html;
  story.appendChild(p);
  const r = document.createElement('div'); r.className = 'ru-line'; r.textContent = ru;
  story.appendChild(r);
});
// sanity: report words with no translation
story.querySelectorAll('.w').forEach(w => { if (!L.dict[w.dataset.k]) console.warn('No translation for:', w.dataset.k); });

let current = null;
function showTip(el){
  const d = L.dict[el.dataset.k]; if (!d) return;
  document.querySelectorAll('.w.active').forEach(x => x.classList.remove('active'));
  el.classList.add('active'); current = el;
  tipEl.querySelector('.en').textContent = el.textContent;
  tipEl.querySelector('.pr').textContent = d[1] || '';
  tipEl.querySelector('.ru').textContent = d[0];
  tipEl.querySelector('.note').textContent = d[2] || '';
  tipEl.classList.add('on');
  const r = el.getBoundingClientRect(), t = tipEl.getBoundingClientRect();
  let left = r.left + r.width/2 - t.width/2;
  left = Math.max(10, Math.min(left, window.innerWidth - t.width - 10));
  let top = r.top - t.height - 10;
  if (top < 10) top = r.bottom + 10;
  tipEl.style.left = left + 'px'; tipEl.style.top = top + 'px';
  say(el.textContent);
}
function hideTip(){ tipEl.classList.remove('on'); document.querySelectorAll('.w.active').forEach(x => x.classList.remove('active')); current = null; }
story.addEventListener('click', e => { const w = e.target.closest('.w'); if (w){ e.stopPropagation(); showTip(w); } });
story.addEventListener('keydown', e => { if ((e.key==='Enter'||e.key===' ') && e.target.classList.contains('w')){ e.preventDefault(); showTip(e.target); } });
tipEl.querySelector('.say').addEventListener('click', e => { e.stopPropagation(); if (current) say(current.textContent, .7); });
tipEl.addEventListener('click', e => e.stopPropagation());
document.addEventListener('click', hideTip);
window.addEventListener('scroll', hideTip, {passive:true});

document.getElementById('readAll').onclick = () => say(L.story.map(s => plain(s[0])).join(' '), .78);
const tg = document.getElementById('toggleRu');
tg.onclick = () => {
  const on = story.classList.toggle('show-ru');
  tg.textContent = on ? 'Скрыть перевод' : 'Показать перевод';
};

/* ---------- Vocabulary ---------- */
const vocab = document.getElementById('vocab');
L.vocab.forEach(([w, emo, ru, pr]) => {
  const c = document.createElement('div'); c.className = 'flip';
  c.innerHTML = `<div class="flip-in">
    <div class="face front"><span class="emoji">${emo}</span><span class="e">${esc(w)}</span><span class="p">${esc(pr)}</span></div>
    <div class="face back">${esc(ru)}</div></div>`;
  c.onclick = () => { c.classList.toggle('turned'); if (c.classList.contains('turned')) say(w); };
  vocab.appendChild(c);
});

/* ---------- Grammar ---------- */
const gram = document.getElementById('gram');
L.grammar.forEach(g => {
  const d = document.createElement('div'); d.className = 'rule';
  let ex = g.ex ? g.ex.map(([en, ru]) => `<b>${esc(en)}</b> — ${esc(ru)}`).join('<br>') : '';
  if (g.chips) ex += `<div class="chips">${g.chips.map(([en, ru, col]) =>
      `<span class="chip" data-say="${esc(en)}">${col ? `<span class="dot" style="background:${col}"></span>` : ''}<b>${esc(en)}</b>${esc(ru)}</span>`).join('')}</div>`;
  d.innerHTML = `<div class="l">${esc(g.l)}</div><div class="r">${esc(g.r)}</div>${ex ? `<div class="ex">${ex}</div>` : ''}`;
  gram.appendChild(d);
});
gram.addEventListener('click', e => { const c = e.target.closest('.chip'); if (c) say(c.dataset.say); });

/* ---------- Quizzes ---------- */
const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
const tidy = s => s.replace(/\s+([.,!?])/g, '$1').replace(/\s+/g, ' ').trim();
let finished = 0;
function buildQuiz(boxId, scoreId, items, render, sayFn){
  const box = document.getElementById(boxId), sc = document.getElementById(scoreId);
  let done = 0, good = 0;
  items.forEach(it => {
    const q = document.createElement('div'); q.className = 'q';
    q.innerHTML = `<div class="qt">${render(it)}</div><div class="opts"></div>`;
    const opts = q.querySelector('.opts');
    let tried = false;
    shuffle(it.options).forEach(o => {
      const b = document.createElement('button'); b.className = 'opt'; b.textContent = o;
      b.onclick = () => {
        if (o === it.answer){
          b.classList.add('right');
          opts.querySelectorAll('.opt').forEach(x => x.disabled = true);
          const bl = q.querySelector('.blank'); if (bl) bl.textContent = o;
          say(sayFn(it, o));
          done++; if (!tried) good++;
          if (done === items.length){
            sc.innerHTML = `<img class="fox-pop" src="fox.png" alt="">` + (good === items.length ? `Perfect! ${good}/${items.length} ♥ Отлично!` : `Good! ${good}/${items.length} ♥ Хорошо!`);
            if (++finished === 2) store.set('ne-done-' + L.num, '1');
          }
        } else { tried = true; b.classList.add('wrong'); setTimeout(() => b.classList.remove('wrong'), 400); }
      };
      opts.appendChild(b);
    });
    box.appendChild(q);
  });
}
buildQuiz('quiz1', 'score1', L.quiz1, it => `<span class="big">${esc(it.q)}</span> — это…`, it => it.q);
buildQuiz('quiz2', 'score2', L.quiz2,
  it => `<span class="big">${esc(it.pre)} <span class="blank">…</span> ${esc(it.post)}</span><br><small style="color:var(--muted);font-weight:400">${esc(it.ru)}</small>`,
  (it, o) => tidy(`${it.pre} ${o} ${it.post}`));

/* ---------- Your turn ---------- */
const rows = document.getElementById('rows');
L.turn.rows.forEach(([pre, ph, post], i) => {
  const d = document.createElement('div'); d.className = 'row';
  d.innerHTML = `${esc(pre)} <input id="t${i}" placeholder="${esc(ph)}"> ${esc(post || '')}`;
  rows.appendChild(d);
});
let letterText = '';
document.getElementById('makeLetter').onclick = () => {
  const lines = L.turn.rows.map(([pre, ph, post], i) => {
    const v = document.getElementById('t' + i).value.trim() || ph;
    return tidy(`${pre} ${v} ${post || '.'}`);
  });
  letterText = [L.turn.opener, ...lines].filter(Boolean).join('\n');
  const l = document.getElementById('letter');
  l.textContent = letterText + '\n♥';
  l.classList.add('on');
};
document.getElementById('sayLetter').onclick = () => {
  if (!letterText) document.getElementById('makeLetter').click();
  say(letterText.replace(/\n/g, ' '), .8);
};

/* ---------- Petals ---------- */
const petals = document.createElement('div'); petals.className = 'petals';
document.body.prepend(petals);
const kinds = L.petals || ['🌸','♥','🌷','♡'];
for (let i = 0; i < 14; i++){
  const s = document.createElement('span'); s.className = 'petal';
  s.textContent = kinds[i % kinds.length];
  s.style.left = Math.random() * 100 + 'vw';
  s.style.animationDuration = 12 + Math.random() * 14 + 's';
  s.style.animationDelay = -Math.random() * 20 + 's';
  s.style.fontSize = 12 + Math.random() * 12 + 'px';
  s.style.color = i % 2 ? '#e8a1b0' : '#c9a36a';
  petals.appendChild(s);
}
})();
