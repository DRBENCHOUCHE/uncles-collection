/* THE UNCLES COLLECTION — main logic */
{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ===== SETTINGS — change names, lines or the deadline here ===== */
  const DEADLINE = new Date(2027, 6, 19);           // Monday 19 July 2027 (month 6 = July)
  const DEADLINE_TXT = 'MONDAY, 19 JULY';
  const ULTRASOUND = 'assets/baby/ultrasound.jpg';
  const PEOPLE = {
    abderraouf: { name: 'ABDERRAOUF', photo: 'assets/brothers/abderraouf.jpg', side: 'l', ref: 'A',
                  line: 'ABDERRAOUF, YOU HAVE BEEN PROMOTED TO UNCLE. AGAIN.', other: 'riad' },
    riad:      { name: 'RIAD', photo: 'assets/brothers/riad.jpg', side: 'r', ref: 'R',
                  line: 'RIAD, YOUR UNCLE DUTIES START NOW. TWICE AS MANY.', other: 'abderraouf' },
    both:       { name: 'RIAD & ABDERRAOUF', side: 'c', ref: 'RA',
                  line: 'RIAD & ABDERRAOUF, YOU HAVE BOTH BEEN PROMOTED TO UNCLE. FOR THE SECOND TIME.', other: null }
  };
  /* =============================================================== */

  const views = { home: $('#home'), file: $('#file'), reveal: $('#reveal') };
  const curtain = $('#curtain');
  const homeBtn = $('#homeBtn');
  let current = 'both', busy = false, run = 0, fast = false;

  function show(name) {
    Object.entries(views).forEach(([k, v]) => v.classList.toggle('is-active', k === name));
    homeBtn.hidden = name === 'home';
    document.body.dataset.view = name;
  }

  /* ---------- portraits: the real photo if present, a silhouette otherwise ---------- */
  const silhouette = side => {
    const lx = side === 'l' ? 28 : 72, g1 = side === 'l' ? 0 : 1, g2 = side === 'l' ? 1 : 0;
    return `<svg viewBox="0 0 300 450" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <radialGradient id="bg${side}" cx="${lx}%" cy="32%" r="78%"><stop offset="0" stop-color="#5c5c5c"/><stop offset=".55" stop-color="#191919"/><stop offset="1" stop-color="#000"/></radialGradient>
        <linearGradient id="rim${side}" x1="${g1}" y1="0" x2="${g2}" y2="0"><stop offset="0" stop-color="#a6a6a6"/><stop offset=".16" stop-color="#262626"/><stop offset="1" stop-color="#080808"/></linearGradient>
      </defs>
      <rect width="300" height="450" fill="url(#bg${side})"/>
      <g fill="url(#rim${side})">
        <path d="M10 450 C22 362 78 330 122 318 L178 318 C222 330 278 362 290 450 Z"/>
        <rect x="127" y="250" width="46" height="84" rx="18"/>
        <ellipse cx="150" cy="208" rx="52" ry="64"/>
        <path d="M90 176 C92 122 208 122 210 176 C228 178 236 187 216 193 C182 182 118 182 84 193 C66 187 72 178 90 176 Z"/>
      </g>
      <path d="M128 318 L150 404 L172 318 Z" fill="#d6d6d6"/>
      <path d="M144 332 L150 324 L156 332 L154 412 L150 420 L146 412 Z" fill="#0e0e0e"/>
      <path d="M120 318 L150 412 L92 362 Z M180 318 L150 412 L208 362 Z" fill="#0c0c0c" stroke="#3a3a3a" stroke-width="1"/>
    </svg>`;
  };

  const portraitCache = {};
  function loadPortrait(key) {
    if (portraitCache[key]) return portraitCache[key];
    const p = PEOPLE[key];
    portraitCache[key] = new Promise(res => {
      const img = new Image();
      img.decoding = 'async';
      img.alt = p.name;
      img.onload = () => res({ img: true, html: img.outerHTML });
      img.onerror = () => res({ img: false, html: silhouette(p.side) });
      img.src = p.photo;
    });
    return portraitCache[key];
  }
  function paintPortrait(el, key) {
    return loadPortrait(key).then(r => {
      el.innerHTML = r.html;
      el.classList.toggle('is-placeholder', !r.img);
    });
  }

  /* ---------- intro ---------- */
  Promise.all($$('#home .portrait').map(el => paintPortrait(el, el.dataset.key))).then(() => {
    setTimeout(() => views.home.classList.add('go'), reduce ? 0 : 450);
  });
  const ALIAS = { riyad: 'riad', abdelraouf: 'abderraouf' };
  let hash = location.hash.replace('#', '').toLowerCase();
  hash = ALIAS[hash] || hash;
  if (PEOPLE[hash] && hash !== 'both') {
    const b = $(`.brother[data-brother="${hash}"]`);
    if (b) { b.classList.add('is-yours'); $('.brother__cta', b).textContent = '— This file is yours'; }
  }

  /* ---------- typewriter ---------- */
  async function typeInto(el, text, token) {
    el.classList.add('caret');
    for (const ch of text) {
      if (token !== run) return;
      el.textContent += ch;
      if (!fast) { if (ch !== ' ') FX.key(); await wait(30 + Math.random() * 42); }
    }
    el.classList.remove('caret');
  }
  async function typeLines(box, lines, token) {
    box.innerHTML = '';
    for (const [k, v] of lines) {
      if (token !== run) return;
      const row = document.createElement('div'); row.className = 'fl';
      const a = document.createElement('span'); a.className = 'fl-k';
      const b = document.createElement('span'); b.className = 'fl-v';
      row.append(a, b); box.appendChild(row);
      await typeInto(a, k, token);
      await typeInto(b, v, token);
      if (!fast) await wait(240);
    }
  }

  /* ---------- 2. open a personal file ---------- */
  async function renderFile(key) {
    const box = $('#filePhotos');
    box.innerHTML = '';
    const keys = key === 'both' ? ['abderraouf', 'riad'] : [key];
    for (const k of keys) {
      const pol = document.createElement('div'); pol.className = 'polaroid';
      const pt = document.createElement('div'); pt.className = 'portrait';
      const cap = document.createElement('span'); cap.textContent = PEOPLE[k].name;
      pol.append(pt, cap); box.appendChild(pol);
      await paintPortrait(pt, k);
    }
    $('#fileRef').textContent = `File Nº 0719-${PEOPLE[key].ref} · Family Recovery Office`;
    $('#fileLines').innerHTML = '';
    $('#fileCard').classList.remove('stamped', 'ready');
  }

  async function openFile(key) {
    if (busy) return;
    busy = true; current = key; fast = false;
    const token = ++run;
    FX.unlock(); FX.whoosh();
    const home = views.home;
    if (home.classList.contains('is-active') && !reduce) {
      home.classList.add('zooming');
      if (key === 'both') home.classList.add('zoom-both');
      $$('.brother').forEach(b => b.classList.toggle('zoom-target', key === 'both' || b.dataset.brother === key));
      await wait(900);
    }
    curtain.classList.add('on');
    await wait(380);
    await renderFile(key);
    show('file');
    views.file.scrollTop = 0;
    home.classList.remove('zooming', 'zoom-both');
    $$('.brother').forEach(b => b.classList.remove('zoom-target'));
    curtain.classList.remove('on');
    busy = false;
    await wait(500);
    if (token !== run) return;
    await typeLines($('#fileLines'), [
      ['SUBJECT: ', PEOPLE[key].name],
      ['STATUS: ', 'PAYMENT REQUIRED'],
      ['PRIOR RECORD: ', 'ALREADY UNCLE ONCE'],
      ['OUTSTANDING BALANCE: ', 'ONE MORE FAMILY MEMBER'],
      ['DEADLINE: ', DEADLINE_TXT]
    ], token);
    if (token !== run) return;
    await wait(fast ? 0 : 250);
    $('#fileCard').classList.add('stamped'); FX.stamp();
    await wait(fast ? 150 : 650);
    if (token !== run) return;
    $('#fileCard').classList.add('ready');
  }

  /* ---------- 3. the reveal ---------- */
  function daysLeft() {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const d = Math.round((DEADLINE - today) / 864e5);
    if (d > 1) return `${d} days`;
    if (d === 1) return '1 day';
    if (d === 0) return 'Today';
    return 'Overdue';
  }

  function resetReveal() {
    $('#revealMain').classList.remove('on');
    $$('#seq p').forEach(p => p.classList.remove('on', 'dim'));
    $('#seq').classList.remove('on', 'out', 'shake');
    $('#personalLine').textContent = PEOPLE[current].line;
    $('#daysLeft').textContent = daysLeft();
    const other = PEOPLE[current].other;
    const ob = $('#otherBtn');
    ob.hidden = !other;
    if (other) ob.textContent = `Open ${PEOPLE[other].name}'s file`;
  }

  async function settle() {
    if (busy) return;
    busy = true;
    const token = ++run;
    FX.unlock(); FX.duck(true);
    curtain.classList.add('on');
    await wait(450);
    resetReveal();
    views.reveal.classList.add('locked');
    show('reveal');
    views.reveal.scrollTop = 0;
    const cd = $('#countdown'), num = $('#cdNum');
    cd.classList.add('on');
    curtain.classList.remove('on');
    busy = false;
    for (const n of [3, 2, 1]) {
      if (token !== run) return;
      num.textContent = n;
      cd.classList.remove('pulse'); void cd.offsetWidth; cd.classList.add('pulse');
      FX.tick();
      await wait(1000);
    }
    if (token !== run) return;
    FX.boom();
    const seq = $('#seq'), lines = $$('#seq p');
    seq.classList.add('on');
    cd.classList.remove('on');
    for (let i = 0; i < lines.length; i++) {
      if (token !== run) return;
      if (i > 0) lines[i - 1].classList.add('dim');
      lines[i].classList.add('on');
      const last = i === lines.length - 1;
      if (last) { FX.hit(); seq.classList.add('shake'); }
      await wait(last ? 2800 : 1500);
    }
    if (token !== run) return;
    seq.classList.add('out');
    await wait(700);
    seq.classList.remove('on', 'out', 'shake');
    views.reveal.classList.remove('locked');
    $('#revealMain').classList.add('on');
    FX.reveal(); FX.duck(false);
  }

  async function goHome() {
    ++run; busy = false; fast = false;
    FX.duck(false);
    $('#countdown').classList.remove('on');
    $('#seq').classList.remove('on', 'out', 'shake');
    curtain.classList.add('on');
    await wait(380);
    show('home');
    views.reveal.classList.remove('locked');
    curtain.classList.remove('on');
  }

  /* ultrasound */
  const us = new Image();
  us.alt = 'Ultrasound of the new family member';
  us.onload = () => { const f = $('#ultraFrame'); f.innerHTML = ''; f.classList.add('has-img'); f.appendChild(us); };
  us.src = ULTRASOUND;

  /* ---------- events ---------- */
  $$('.brother').forEach(b => b.addEventListener('click', () => openFile(b.dataset.brother)));
  $('#sealBtn').addEventListener('click', () => openFile('both'));
  $('#settleBtn').addEventListener('click', e => { e.stopPropagation(); settle(); });
  $('#fileCard').addEventListener('click', () => { fast = true; });
  homeBtn.addEventListener('click', goHome);
  $('#backBtn').addEventListener('click', goHome);
  $('#footHome').addEventListener('click', goHome);
  $('#otherBtn').addEventListener('click', () => { const o = PEOPLE[current].other; if (o) openFile(o); });

  const soundBtn = $('#soundBtn');
  const paintSound = () => {
    const on = FX.isOn();
    soundBtn.setAttribute('aria-pressed', String(on));
    $('#soundTxt').textContent = on ? 'Sound on' : 'Sound off';
  };
  soundBtn.addEventListener('click', e => { e.stopPropagation(); FX.setOn(!FX.isOn()); paintSound(); });
  paintSound();

  /* the first tap anywhere starts the score (browsers block autoplay) */
  const first = () => { FX.unlock(); document.removeEventListener('pointerdown', first, true); document.removeEventListener('keydown', first, true); };
  document.addEventListener('pointerdown', first, true);
  document.addEventListener('keydown', first, true);

  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.dataset.view !== 'home') goHome(); });
}
