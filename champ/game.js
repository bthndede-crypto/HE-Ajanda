/* The Champ — Yılbaşı Bilgi Yarışması
   MBD Production
   TV (sunucu) ekranı ile telefonlar PeerJS (WebRTC) üzerinden konuşur. Sunucu gerekmez. */
(() => {
'use strict';

// ================== ayarlar ==================
const ROUNDS = 4;                 // tur sayısı
const CHOICE_PER_ROUND = 3;       // her turda şıklı soru
const SPD = Math.max(1, +new URLSearchParams(location.search).get('hiz') || 1); // sadece test için hızlandırma
const T_VOTE = 12000 / SPD, T_CATSHOW = 3500 / SPD, T_HAMLE = 10000 / SPD, T_CHOICE = 15000 / SPD, T_GUESS = 25000 / SPD,
      T_REVEAL = 6500 / SPD, T_BOARD = 7000 / SPD, T_RACE = 5500 / SPD, T_FXBANNER = 2200 / SPD;
const PTS_BASE = 500, PTS_SPEED = 500;               // doğru cevap: 500 + hıza göre 0-500
const GUESS_PTS = [800, 500, 300], GUESS_EXACT = 400; // tahmin: en yakın 3 kişi + tam bilme bonusu
const ICE_TAPS = 7;
const AVATARS = ['🎅','🦌','⛄','🐧','🦊','🐻','🐼','🐨','🦁','🐯','🐸','🐵','🦄','🐙','🐳','🦉','🐱','🐶','🐰','🐹','🍕','🌮','🍩','⭐'];
const COLORS = ['#ef4655','#3d8bff','#22c55e','#f59e0b','#a855f7','#ec4899','#14b8a6','#f97316','#6366f1','#84cc16','#06b6d4','#e11d48'];
const TEAMS = [
  { name: 'Kızıl Geyikler', icon: '🦌', color: '#ef4655' },
  { name: 'Kar Taneleri', icon: '❄️', color: '#3d8bff' },
];
const HAMLE = {
  ice:     { ic: '🧊', nm: 'Buz',          ds: 'Ekranı dondur, 7 kez vurup kırsın', atk: true },
  snow:    { ic: '🌨️', nm: 'Kar Fırtınası', ds: 'Ekranı karla kapla, silerek açsın', atk: true },
  shuffle: { ic: '🔀', nm: 'Karışık',      ds: 'Şıklar/tuşlar durmadan yer değiştirsin', atk: true },
  flip:    { ic: '🙃', nm: 'Baş Aşağı',    ds: 'Ekranı ters çevir', atk: true },
  shield:  { ic: '🛡️', nm: 'Kalkan',       ds: 'Bu soruda sana hamle işlemez', atk: false },
  double:  { ic: '✨', nm: 'Çifte Puan',   ds: 'Bu soruda puanın 2 katı', atk: false },
};
const LETTERS = ['A','B','C','D'];
const OPT_COLORS = ['var(--opt)','var(--opt)','var(--opt)','var(--opt)'];

const params = new URLSearchParams(location.search);
const PEER_OPTS = params.get('ph')
  ? { host: params.get('ph'), port: +(params.get('pp') || 9000), path: '/', secure: false, debug: 1 }
  : { debug: 1 };
const PREFIX = 'thechamp-yb-';
const app = document.getElementById('app');

// ================== yardımcılar ==================
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const fmt = n => Number(n).toLocaleString('tr-TR', { maximumFractionDigits: 2 });
// yıl sorularında (birimsiz, 1000-2100 arası tam sayı) binlik ayırıcı kullanma: 1991
const sg = n => (n > 0 ? '+' : '') + fmt(n);
const fq = (q, v) => (!q.unit && Number.isInteger(+q.answer) && q.answer >= 1000 && q.answer <= 2100) ? String(v) : fmt(v);
const PHOTO_RE = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
const okPhoto = s => typeof s === 'string' && s.length < 40000 && PHOTO_RE.test(s);
const av = (p, cls = '') => okPhoto(p.photo)
  ? `<span class="av ${cls}" style="--c:${p.color};background-image:url(${p.photo});background-size:cover;background-position:center"></span>`
  : `<span class="av ${cls}" style="--c:${p.color}">${esc(p.av)}</span>`;
const firstEmoji = s => { s = String(s || '').trim(); if (!s) return '';
  try { return [...new Intl.Segmenter('tr', { granularity: 'grapheme' }).segment(s)][0].segment; } catch (e) { return [...s][0]; } };
const catById = id => CATS.find(c => c.id === id);
const rid = () => Math.random().toString(36).slice(2, 10);
function toast(msg, ms = 2200) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t); setTimeout(() => t.remove(), ms);
}
function confetti(n = 120) {
  const box = document.createElement('div'); box.className = 'confetti';
  const cols = ['#ff3db8', '#2ee6ff', '#8b5cf6', '#fff', '#ffd23f', '#3d8bff'];
  for (let i = 0; i < n; i++) {
    const c = document.createElement('i');
    c.style.left = Math.random() * 100 + 'vw'; c.style.background = pick(cols);
    c.style.animationDuration = 2.5 + Math.random() * 2.5 + 's'; c.style.animationDelay = Math.random() * 1.5 + 's';
    box.appendChild(c);
  }
  document.body.appendChild(box); setTimeout(() => box.remove(), 7000);
}
function snowInit() {
  const s = document.getElementById('snow'); const n = innerWidth > 800 ? 40 : 18;
  for (let i = 0; i < n; i++) {
    const f = document.createElement('i'); f.textContent = Math.random() < .5 ? '❄' : '•';
    f.style.left = Math.random() * 100 + 'vw'; f.style.fontSize = 6 + Math.random() * 14 + 'px';
    f.style.animationDuration = 8 + Math.random() * 14 + 's'; f.style.animationDelay = -Math.random() * 20 + 's';
    s.appendChild(f);
  }
}
let wakeLock = null;
async function keepAwake() {
  try { if ('wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => wakeLock = null); } } catch (e) {}
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') keepAwake(); });
const vibrate = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

// ---- ses (sadece TV) ----
let AC = null;
function beep(freq = 660, dur = .12, type = 'sine', vol = .15, when = 0) {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const t = AC.currentTime + when, o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + .02);
  } catch (e) {}
}
// melodi çalar: "E5/1 D#5/.5 R/1", b = birim süre (sn)
const NOTE_I = { C: -9, 'C#': -8, D: -7, 'D#': -6, E: -5, F: -4, 'F#': -3, G: -2, 'G#': -1, A: 0, 'A#': 1, B: 2 };
let melStop = 0;
const melLen = m => m.n.split(' ').reduce((a, t) => a + +t.split('/')[1], 0) * m.b;
function playMel(m) {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    const id = ++melStop; let t = AC.currentTime + .05;
    const out = AC.createGain(); out.gain.value = .9; out.connect(AC.destination);
    m.n.split(' ').forEach(tok => {
      const [nm, d] = tok.split('/'), dur = +d * m.b;
      if (nm !== 'R') {
        const mm = nm.match(/^([A-G]#?)(\d)$/), f = 440 * Math.pow(2, (NOTE_I[mm[1]] + (+mm[2] - 4) * 12) / 12);
        [[1, 'triangle', .22], [2, 'sine', .06], [3, 'sine', .025]].forEach(([h, ty, v]) => {
          const o = AC.createOscillator(), g = AC.createGain(), len = Math.max(dur * .95, .12);
          o.type = ty; o.frequency.value = f * h;
          g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(v * .35, t + len * .6); g.gain.exponentialRampToValueAtTime(.0008, t + len + .15);
          o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .2);
        });
      }
      t += dur;
    });
    window.__melEnd = t;
  } catch (e) {}
}
// gerilim müziği (soru süresince, son 5 saniyede hızlanır)
let tense = null;
function tenseStart(T) {
  tenseStop();
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
    const g = AC.createGain(); g.gain.value = .55; g.connect(AC.destination);
    const t0 = AC.currentTime + .05, dur = T / 1000, osc = [];
    const note = (f, t, d, v, ty) => { const o = AC.createOscillator(), e = AC.createGain(); o.type = ty; o.frequency.value = f; e.gain.setValueAtTime(v, t); e.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(e); e.connect(g); o.start(t); o.stop(t + d + .02); osc.push(o); };
    const seq = [110, 110, 131, 110, 147, 110, 131, 98]; let t = 0, i = 0;
    while (t < dur - .05) {
      const hurry = dur - t <= 5, step = hurry ? .25 : .5;
      note(seq[i % 8] * (hurry ? 2 : 1), t0 + t, step * .9, hurry ? .15 : .1, 'triangle');
      if (i % 2 === 0) note(55, t0 + t, .14, .22, 'sine');
      t += step; i++;
    }
    tense = { g, osc };
  } catch (e) {}
}
function tenseStop() { if (!tense) return; try { tense.g.gain.value = 0; tense.osc.forEach(o => { try { o.stop(); } catch (e) {} }); tense.g.disconnect(); } catch (e) {} tense = null; }

// yılbaşı geri sayımı (TV): son 10 dakikada köşede sayaç, gece yarısı kutlama
const NY_TEST = +(new URLSearchParams(location.search).get('ny') || 0), NY_T0 = Date.now();
let nyDone = false;
function nyTick() {
  const now = new Date(); let left;
  if (NY_TEST) left = NY_TEST - (Date.now() - NY_T0) / 1000;
  else { const y = now.getMonth() === 0 && now.getDate() === 1 && now.getHours() === 0 && now.getMinutes() < 2 ? now.getFullYear() : now.getFullYear() + 1; left = (new Date(y, 0, 1).getTime() - now.getTime()) / 1000; }
  let el = document.getElementById('ny');
  if (left > 600 || left < -25) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'ny'; document.body.appendChild(el); }
  if (left > 0) {
    const s = Math.ceil(left); el.className = s <= 10 ? 'big' : '';
    el.textContent = s <= 10 ? String(s) : `🎆 Yeni yıla ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    if (s <= 10 && el.dataset.s !== String(s)) { el.dataset.s = String(s); beep(880, .15, 'triangle', .2); }
  } else {
    el.className = 'party'; el.innerHTML = '🎆 MUTLU YILLAR! 🎆<small>' + (NY_TEST ? new Date().getFullYear() + 1 : new Date().getFullYear()) + '</small>';
    if (!nyDone) { nyDone = true; SFX.win(); confetti(220); setTimeout(() => confetti(220), 1500); setTimeout(() => confetti(220), 3200); }
  }
}

// gerçek şarkılar: YouTube oynatıcısı (sadece TV)
let YTP = null, ytReady = false, ytQueue = null;
function ytInit() {
  if (document.getElementById('ytbox')) return;
  const d = document.createElement('div'); d.id = 'ytbox'; d.innerHTML = '<div id="ytp"></div>'; document.body.appendChild(d);
  window.onYouTubeIframeAPIReady = () => {
    YTP = new YT.Player('ytp', { width: 320, height: 180, playerVars: { autoplay: 0, controls: 0, disablekb: 1, fs: 0, rel: 0, playsinline: 1 },
      events: { onReady: () => { ytReady = true; if (ytQueue) { const q = ytQueue; ytQueue = null; ytPlay(q); } }, onError: ytErr } });
  };
  const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => toast('YouTube açılamadı: şarkı soruları sessiz kalır'); document.head.appendChild(s);
}
function ytPlay(y) { if (!ytReady) { ytQueue = y; return; } try { YTP.unMute(); YTP.setVolume(100); YTP.loadVideoById({ videoId: y.id, startSeconds: y.s }); } catch (e) {} }
function ytStop() { ytQueue = null; document.body.classList.remove('ytshow'); try { if (ytReady) YTP.stopVideo(); } catch (e) {} }
function ytErr() { // video çalmıyorsa (kaldırılmış ya da gömme kapalı) başka şarkıya geç
  const G = H.game; if (!G || H.phase !== 'question' || !G.q || !G.q.yt) return;
  if ((G.ytTry = (G.ytTry || 0) + 1) > 3) return toast('Şarkı çalınamadı');
  G.q = drawQuestion(G.cat, 'c'); G.ans = {}; G.key += 'x'; G.qStart = Date.now();
  setPhase('question', T_CHOICE, reveal); if (G.q.yt) ytPlay(G.q.yt);
}
const SFX = {
  join: () => { beep(520, .1, 'triangle'); beep(780, .14, 'triangle', .15, .09); },
  tick: () => beep(1000, .05, 'square', .05),
  go: () => { beep(523, .12, 'triangle'); beep(659, .12, 'triangle', .15, .1); beep(784, .2, 'triangle', .15, .2); },
  reveal: () => { beep(392, .15, 'sine', .2); beep(523, .3, 'sine', .2, .14); },
  win: () => [523, 659, 784, 1046, 784, 1046].forEach((f, i) => beep(f, .22, 'triangle', .18, i * .16)),
  hamle: () => { beep(200, .25, 'sawtooth', .08); beep(300, .25, 'sawtooth', .08, .12); },
};

// ---- sesli okuma (sadece TV, tarayıcının Türkçe sesiyle) ----
const VOICE = { on: localStorage.getItem('champ_voice') !== '0', v: null };
function pickVoice() {
  try { const vs = speechSynthesis.getVoices().filter(v => /^tr/i.test(v.lang));
    VOICE.v = vs.find(v => /google|yelda|tolga|neural|online/i.test(v.name)) || vs[0] || null; } catch (e) {}
}
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = () => { pickVoice(); if (H.phase === 'lobby') renderHost(); }; }
// sunucu sesi: önceden kaydedilmiş anonslar (ses/*.mp3) ve soru okumaları (ses/q/*.mp3)
let sayEl = null, sayQ = [];
function sayStop() { sayQ = []; try { if (sayEl) sayEl.pause(); } catch (e) {} sayEl = null; }
function say(...names) { sayStop(); if (!VOICE.on) return; sayQ = names.filter(Boolean); sayNext(); }
function sayNext() {
  const n = sayQ.shift(); if (!n) { sayEl = null; return; }
  const a = new Audio('ses/' + n + '.mp3'); sayEl = a;
  a.onended = a.onerror = () => { if (sayEl === a) sayNext(); };
  a.play().catch(() => { if (sayEl === a) sayNext(); });
}
function speak(text) {
  if (!VOICE.on || !VOICE.v || !('speechSynthesis' in window)) return;
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.voice = VOICE.v; u.lang = VOICE.v.lang; u.rate = 1.02; speechSynthesis.speak(u); } catch (e) {}
}

// ================== landing ==================
function landing() {
  const kod = (params.get('kod') || '').toUpperCase();
  if (kod) return phoneStart(kod);
  const isPhone = matchMedia('(max-width: 700px)').matches;
  app.innerHTML = `
  <div class="landing">
    <img class="logoimg pop" src="logo.webp" alt="The Champ" style="width:min(92vw,760px)">
    <div class="sub">Yılbaşı Bilgi Yarışması 🎄</div>
    <div class="choices">
      ${isPhone ? '' : '<button class="btn" id="host">📺 Ekranda Oyun Kur</button>'}
      <button class="btn ${isPhone ? '' : 'ghost'}" id="join">📱 Telefondan Katıl</button>
      ${isPhone ? '<button class="btn ghost" id="host">📺 Bu cihazda oyun kur</button>' : ''}
    </div>
    <div class="hint">Oyunu TV'ye bağlı bilgisayarda kur. Herkes telefonundan ekrandaki kodu okutup katılsın. En iyi sonuç için herkes aynı Wi‑Fi'a bağlansın.</div>
  </div>`;
  document.getElementById('host').onclick = hostStart;
  document.getElementById('join').onclick = () => phoneStart('');
}

// =====================================================================
// =========================== SUNUCU (TV) =============================
// =====================================================================
const H = {
  peer: null, code: '', players: new Map(), mode: 'solo', phase: 'boot', game: null,
  timer: null, deadline: 0, total: 0, tickT: null, lastTick: -1,
};

function hostStart() {
  keepAwake(); beep(1, .01, 'sine', .001); // ses izni
  app.innerHTML = `<div class="landing"><img class="logoimg pop" src="logo.webp" alt="The Champ" style="width:min(80vw,520px)"><div class="sub">Oda hazırlanıyor…</div></div>`;
  openRoom();
  setInterval(hostTick, 200); setInterval(nyTick, 500);
  window.addEventListener('beforeunload', e => { if (H.phase !== 'lobby' && H.phase !== 'boot') { e.preventDefault(); e.returnValue = ''; } });
}

function openRoom() {
  ytInit(); say('hos');
  const A = 'ABCDEFGHJKLMNPRSTUVYZ';
  H.code = Array.from({ length: 4 }, () => pick(A.split(''))).join('');
  const peer = new Peer(PREFIX + H.code, PEER_OPTS);
  H.peer = peer;
  peer.on('open', () => { if (H.phase === 'boot') { H.phase = 'lobby'; } renderHost(); });
  peer.on('connection', conn => hostConn(conn));
  peer.on('disconnected', () => { setTimeout(() => { try { peer.reconnect(); } catch (e) {} }, 1000); });
  peer.on('error', err => {
    console.warn('peer error', err.type, err);
    if (err.type === 'unavailable-id') { peer.destroy(); openRoom(); }
    else if (err.type === 'network' || err.type === 'server-error' || err.type === 'socket-error') {
      if (H.phase === 'boot') app.innerHTML = `<div class="landing"><div class="sub">Bağlantı sunucusuna ulaşılamadı. İnternetini kontrol edip sayfayı yenile.</div><button class="btn" onclick="location.reload()">Yenile</button></div>`;
    }
  });
}

function hostConn(conn) {
  conn.on('data', msg => { try { hostMsg(conn, msg); } catch (e) { console.error(e); } });
  conn.on('close', () => {
    for (const p of H.players.values()) if (p.conn === conn) { p.online = false; p.conn = null; renderHostPartial(); }
  });
  conn.on('error', () => {});
}

function send(p, msg) { if (p.conn && p.conn.open) { try { p.conn.send(msg); } catch (e) {} } }

function hostMsg(conn, m) {
  if (!m || !m.t) return;
  if (m.t === 'join') {
    let p = H.players.get(m.pid);
    const name = String(m.name || '').trim().slice(0, 14) || 'Oyuncu';
    if (!p) {
      const used = new Set([...H.players.values()].map(x => x.color));
      p = { pid: m.pid, name, av: firstEmoji(m.av) || '⭐', photo: okPhoto(m.photo) ? m.photo : null, color: COLORS.find(c => !used.has(c)) || pick(COLORS),
            score: 0, team: 0, joinedAt: Date.now() };
      if (H.mode === 'team') p.team = smallerTeam();
      H.players.set(m.pid, p);
      SFX.join();
    } else { p.name = name; p.av = firstEmoji(m.av) || p.av; p.photo = okPhoto(m.photo) ? m.photo : null; }
    if (p.conn && p.conn !== conn) { try { p.conn.close(); } catch (e) {} }
    p.conn = conn; p.online = true;
    renderHostPartial(); if (H.phase === 'lobby') renderHost();
    sendView(p);
    return;
  }
  const p = [...H.players.values()].find(x => x.conn === conn);
  if (!p) return;
  const G = H.game;
  if (m.t === 'vote' && H.phase === 'vote' && G.voteOpts.includes(m.cat)) {
    G.votes[p.pid] = m.cat; renderHostPartial(); sendView(p);
    if (activePlayers().every(x => G.votes[x.pid])) endPhaseSoon(700);
  }
  if (m.t === 'hamle' && H.phase === 'hamle' && G.hamleBy[p.pid] === null) {
    const h = HAMLE[m.kind]; if (!h) return;
    const target = h.atk ? H.players.get(m.target) : p;
    if (!target || (h.atk && target.pid === p.pid) || (h.atk && H.mode === 'team' && target.team === p.team)) return;
    G.hamleBy[p.pid] = { kind: m.kind, target: target.pid };
    G.pendingFx.push({ from: p.pid, kind: m.kind, target: target.pid });
    SFX.hamle(); renderHostPartial(); sendView(p);
    if (Object.values(G.hamleBy).every(v => v)) endPhaseSoon(800);
  }
  if (m.t === 'bet' && H.phase === 'bet' && G.bets && !G.bets[p.pid] && [10, 30, 50].includes(m.pct)) {
    G.bets[p.pid] = m.pct; SFX.hamle(); renderHost(); sendView(p);
    if (activePlayers().every(x => G.bets[x.pid])) endPhaseSoon(800);
  }
  if (m.t === 'ans' && H.phase === 'question' && m.key === G.key && !G.ans[p.pid]) {
    const q = G.q;
    let val;
    if (q.type === 'c') { val = +m.v; if (!(val >= 0 && val < 4)) return; }
    else { val = parseFloat(String(m.v).replace(',', '.')); if (!isFinite(val)) return; }
    G.ans[p.pid] = { v: val, ms: Date.now() - G.qStart };
    renderHostPartial(); sendView(p); // doğru cevap süre bitince herkese aynı anda gösterilir
  }
}

const activePlayers = () => [...H.players.values()].filter(p => p.online);
const allPlayers = () => [...H.players.values()];
function smallerTeam() {
  const c = [0, 0]; for (const p of H.players.values()) c[p.team]++; return c[0] <= c[1] ? 0 : 1;
}

// ---------- zamanlayıcı ----------
function setPhase(phase, ms, next) {
  H.phase = phase; clearTimeout(H.timer);
  if (phase !== 'question' && phase !== 'reveal') ytStop();
  if (phase !== 'question') tenseStop();
  if (phase === 'reveal' && H.game && H.game.q && H.game.q.yt) document.body.classList.add('ytshow');
  H.total = ms || 0; H.deadline = ms ? Date.now() + ms : 0; H.next = next; H.lastTick = -1;
  if (ms) H.timer = setTimeout(() => { H.timer = null; next(); }, ms);
  renderHost(); sendAll();
}
function endPhaseSoon(ms) {
  if (!H.next || !H.deadline) return;
  const left = H.deadline - Date.now(); if (left <= ms) return;
  clearTimeout(H.timer); H.deadline = Date.now() + ms;
  const n = H.next; H.timer = setTimeout(() => { H.timer = null; n(); }, ms);
  sendAll();
}
const leftMs = () => Math.max(0, H.deadline - Date.now());
function hostTick() {
  if (!H.deadline) { document.body.classList.remove('hurry'); return; }
  const l = leftMs(), frac = H.total ? l / H.total : 0;
  const sec = Math.ceil(l / 1000);
  document.querySelectorAll('[data-left]').forEach(e => e.textContent = sec);
  document.querySelectorAll('[data-bar]').forEach(e => e.style.width = (frac * 100) + '%');
  const ring = document.getElementById('ring');
  if (ring) ring.style.strokeDashoffset = String(283 * (1 - frac));
  if (H.phase === 'question' && sec <= 5 && sec > 0 && sec !== H.lastTick) { H.lastTick = sec; SFX.tick(); }
  document.body.classList.toggle('hurry', H.phase === 'question' && sec <= 5 && sec > 0);
}

// ---------- oyun akışı ----------
function usedSet() { try { return new Set(JSON.parse(localStorage.getItem('champ_used') || '[]')); } catch (e) { return new Set(); } }
function markUsed(id) { const s = usedSet(); s.add(id); localStorage.setItem('champ_used', JSON.stringify([...s])); }
function drawQuestion(cat, type) {
  const list = QB[cat][type];
  let used = usedSet();
  let free = list.map((_, i) => i).filter(i => !used.has(`${cat}.${type}.${i}`) && !H.game.asked.has(`${cat}.${type}.${i}`));
  if (!free.length) { // kategori bitti: bu kategorinin kayıtlarını sıfırla
    const keep = [...used].filter(x => !x.startsWith(`${cat}.${type}.`));
    localStorage.setItem('champ_used', JSON.stringify(keep));
    free = list.map((_, i) => i).filter(i => !H.game.asked.has(`${cat}.${type}.${i}`));
    if (!free.length) free = list.map((_, i) => i);
  }
  const i = pick(free), id = `${cat}.${type}.${i}`, raw = list[i];
  H.game.asked.add(id); markUsed(id);
  if (type === 'c') {
    const order = shuffle([0, 1, 2, 3]);
    return { id, type, cat, text: raw[0], opts: order.map(k => raw[1 + k]), correct: order.indexOf(0), mel: raw[5] && raw[5].n ? raw[5] : null, yt: raw[5] && raw[5].id ? raw[5] : null };
  }
  return { id, type, cat, text: raw[0], answer: raw[1], unit: raw[2] || '' };
}

function startGame() {
  H.gameNo = (H.gameNo || 0) + 1;
  if (!activePlayers().length) return toast('Önce en az bir oyuncu katılmalı');
  for (const p of H.players.values()) { p.score = 0; p.delta = 0; p.streak = 0; p.streakBonus = 0; p.betDelta = 0; }
  H.game = { round: 0, qInRound: 0, qNo: 0, asked: new Set(), recentCats: [], pendingFx: [],
             votes: {}, voteOpts: [], cat: null, q: null, ans: {}, key: '', fx: {}, hamleBy: {}, lastResult: null };
  SFX.go(); nextRound();
}
const TOTAL_Q = ROUNDS * (CHOICE_PER_ROUND + 1);
function nextRound() {
  const G = H.game; G.round++; G.qInRound = 0; G.rs = { t: {}, hit: {}, guess: null }; G.awards = [];
  const pool = CATS.filter(c => !G.recentCats.includes(c.id));
  G.voteOpts = shuffle(pool).slice(0, 3).map(c => c.id).concat('rnd');
  G.votes = {};
  say(G.round === 1 ? 'basla' : '', G.round === ROUNDS ? 'final' : 'tur' + G.round, 'oyla');
  setPhase('vote', T_VOTE, resolveVote);
}
function resolveVote() {
  const G = H.game, tally = {};
  Object.values(G.votes).forEach(c => tally[c] = (tally[c] || 0) + 1);
  const max = Math.max(0, ...Object.values(tally));
  const top = Object.keys(tally).filter(k => tally[k] === max);
  let cat = top.length === 1 ? top[0] : 'rnd';        // eşitlik ya da oy yoksa: rastgele
  G.wasRandom = cat === 'rnd';
  if (cat === 'rnd') cat = pick(CATS.filter(c => !G.recentCats.includes(c.id))).id;
  G.cat = cat; G.recentCats = [...G.recentCats, cat].slice(-3);
  setPhase('catshow', T_CATSHOW, nextQuestion);
  say(G.wasRandom ? 'rastgele' : '', 'k-' + cat);
}
function leaderPid() { // bireysel modda tek başına lider olan oyuncu
  if (H.mode !== 'solo') return null; const r = ranked();
  return r.length >= 3 && r[0].score > 0 && r[0].score > r[1].score ? r[0].pid : null;
}
function hamleChoosers() {
  const G = H.game, res = G.lastResult; if (!res) return [];
  const act = activePlayers(); if (act.length < 2) return [];
  const ch = new Set();
  // önceki soruda en hızlı doğru bilen 2 kişi
  res.fastest.filter(pid => H.players.get(pid)?.online).slice(0, 2).forEach(pid => ch.add(pid));
  if (H.mode === 'solo' && act.length >= 3) { // sonuncuya da teselli hamlesi
    const last = act.slice().sort((a, b) => a.score - b.score)[0];
    ch.add(last.pid);
  }
  if (!ch.size) ch.add(pick(act).pid);
  return [...ch];
}
function nextQuestion() {
  const G = H.game;
  const last = G.qNo + 1 === TOTAL_Q; // oyunun son sorusu: final düellosu (şıklı + bahis)
  const type = (G.qInRound < CHOICE_PER_ROUND || !QB[G.cat].n.length || last) ? 'c' : 'n';
  G.q = drawQuestion(G.cat, type); G.qNo++; G.qInRound++;
  G.key = 'q' + G.qNo; G.ytTry = 0; G.ans = {}; G.pendingFx = []; G.hamleBy = {}; G.bets = null;
  if (last && activePlayers().some(p => p.score > 0)) { G.bets = {}; SFX.go(); return setPhase('bet', T_HAMLE * 1.2, startQuestion); }
  G.leader = leaderPid();
  const ch = hamleChoosers();
  if (ch.length) { ch.forEach(pid => G.hamleBy[pid] = null); say('hamle'); setPhase('hamle', T_HAMLE, startQuestion); }
  else startQuestion();
}
function startQuestion() {
  const G = H.game;
  // hamleleri uygula
  G.fx = {}; G.shield = {}; G.double = {}; G.fxList = []; G.fxHard = {};
  G.pendingFx.filter(f => f.kind === 'shield').forEach(f => G.shield[f.target] = true);
  G.pendingFx.forEach(f => {
    if (f.kind === 'double') { G.double[f.target] = true; G.fxList.push(f); return; }
    if (f.kind === 'shield') { G.fxList.push(f); return; }
    if (G.shield[f.target]) { G.fxList.push({ ...f, blocked: true }); return; }
    (G.fx[f.target] = G.fx[f.target] || []).push(f.kind); G.fxList.push(f);
    G.rs.hit[f.target] = (G.rs.hit[f.target] || 0) + 1;
    if (f.target === G.leader) G.fxHard[f.target] = true; // lider hedefte: ona gelen hamle 2 kat güçlü
  });
  G.mult = G.round === ROUNDS ? 2 : 1;
  const T = G.q.type === 'c' ? T_CHOICE : T_GUESS;
  const goQ = () => { G.qStart = Date.now(); SFX.go(); setPhase('question', T, reveal);
    const k = G.key;
    if (G.q.yt) { G.ytTry = G.ytTry || 0; say('dinle'); ytPlay(G.q.yt); }
    else if (G.q.mel) { setTimeout(() => { if (H.phase === 'question' && G.key === k) playMel(G.q.mel); }, 700); const L = melLen(G.q.mel) * 1000, t2 = 700 + L + 1500; if (t2 + L < T) setTimeout(() => { if (H.phase === 'question' && G.key === k) playMel(G.q.mel); }, t2); }
    else { tenseStart(T); setTimeout(() => { if (H.phase === 'question' && G.key === k) say(G.q.type === 'n' ? 'tahmin' : '', 'q/' + G.q.id); }, 350); } };
  if (G.fxList.length) setPhase('fxshow', T_FXBANNER, goQ);
  else goQ();
}
function reveal() {
  const G = H.game, q = G.q, res = { gains: {}, fastest: [] };
  const ps = allPlayers();
  if (q.type === 'c') {
    const T = T_CHOICE;
    ps.forEach(p => {
      const a = G.ans[p.pid]; let g = 0;
      if (a && a.v === q.correct) {
        const speed = Math.max(0, 1 - a.ms / T);
        g = Math.round((PTS_BASE + PTS_SPEED * speed) / 10) * 10;
      }
      if (g && G.double[p.pid]) g *= 2;
      res.gains[p.pid] = g * G.mult;
    });
    res.fastest = ps.filter(p => G.ans[p.pid] && G.ans[p.pid].v === q.correct)
      .sort((a, b) => G.ans[a.pid].ms - G.ans[b.pid].ms).map(p => p.pid);
  } else {
    const withAns = ps.filter(p => G.ans[p.pid]).map(p => ({ p, d: Math.abs(G.ans[p.pid].v - q.answer), ms: G.ans[p.pid].ms }))
      .sort((a, b) => a.d - b.d || a.ms - b.ms);
    // eşit uzaklık aynı sırayı paylaşır
    let rank = 0, prevD = null;
    withAns.forEach((x, i) => {
      if (x.d !== prevD) { rank = i; prevD = x.d; }
      let g = rank < GUESS_PTS.length ? GUESS_PTS[rank] : 0;
      if (x.d === 0) g += GUESS_EXACT;
      if (g && G.double[x.p.pid]) g *= 2;
      res.gains[x.p.pid] = g * G.mult; x.rank = rank;
    });
    ps.forEach(p => { if (!(p.pid in res.gains)) res.gains[p.pid] = 0; });
    res.fastest = withAns.filter(x => res.gains[x.p.pid] > 0).map(x => x.p.pid);
    res.guessRows = withAns.map(x => ({ pid: x.p.pid, v: G.ans[x.p.pid].v, g: res.gains[x.p.pid] }));
  }
  // tur istatistikleri (ödüller için)
  if (q.type === 'c') res.fastest.forEach(pid => { const t = G.rs.t[pid] = G.rs.t[pid] || [0, 0]; t[0] += G.ans[pid].ms; t[1]++; });
  else if (res.guessRows && res.guessRows.length) G.rs.guess = res.guessRows[0].pid;
  ps.forEach(p => {
    const ok = (res.gains[p.pid] || 0) > 0;
    // seri bonusu: üst üste 3 ve fazlası
    p.streak = ok ? (p.streak || 0) + 1 : 0; p.streakBonus = p.streak >= 3 ? 100 * G.mult : 0;
    // final düellosu: ortaya konan puan
    p.betDelta = 0;
    if (G.bets && G.bets[p.pid]) { const stake = Math.round(p.score * G.bets[p.pid] / 100 / 10) * 10; p.betDelta = ok ? stake : -stake; }
    p.delta = (res.gains[p.pid] || 0) + p.streakBonus + p.betDelta; p.prevScore = p.score; p.score = Math.max(0, p.score + p.delta);
  });
  G.lastResult = res;
  SFX.reveal();
  say('sure', 'dogru', 'a/' + q.id);
  const endOfRound = G.qInRound >= CHOICE_PER_ROUND + 1;
  setPhase('reveal', T_REVEAL, () => {
    const after = () => G.round >= ROUNDS ? finish() : nextRound();
    G.raceEnd = endOfRound; if (endOfRound) say('yaris');
    if (endOfRound) { // tur sonu ödülleri
      const A = [], nm = pid => H.players.get(pid);
      const fast = Object.entries(G.rs.t).map(([pid, t]) => [pid, t[0] / t[1]]).sort((a, b) => a[1] - b[1])[0];
      if (fast && nm(fast[0])) A.push({ ic: '⚡', t: 'En hızlı parmak', p: fast[0], x: (fast[1] / 1000).toFixed(1).replace('.', ',') + ' sn' });
      if (G.rs.guess && nm(G.rs.guess)) A.push({ ic: '🍀', t: 'Keskin tahminci', p: G.rs.guess });
      const hit = Object.entries(G.rs.hit).sort((a, b) => b[1] - a[1])[0];
      if (hit && nm(hit[0])) A.push({ ic: '🧊', t: 'Turun kurbanı', p: hit[0], x: hit[1] + ' hamle yedi' });
      const st = allPlayers().filter(p => p.streak >= 3).sort((a, b) => b.streak - a.streak)[0];
      if (st) A.push({ ic: '🔥', t: 'Alev aldı', p: st.pid, x: st.streak + ' seri' });
      G.awards = A;
    }
    if (endOfRound && H.mode === 'team') setPhase('race', T_RACE, () => setPhase('board', T_BOARD, after));
    else setPhase('race', endOfRound ? T_BOARD : T_RACE, endOfRound ? after : nextQuestion);
  });
}
function finish() { setPhase('end', 0, null); SFX.win(); confetti(160); setTimeout(() => say('sampiyon'), 900); }

// ---------- sıralama ----------
function ranked() { return allPlayers().sort((a, b) => b.score - a.score); }
function teamStats() {
  return TEAMS.map((t, i) => {
    const mem = allPlayers().filter(p => p.team === i);
    const avg = mem.length ? Math.round(mem.reduce((s, p) => s + p.score, 0) / mem.length) : 0;
    const dl = mem.length ? Math.round(mem.reduce((s, p) => s + (p.delta || 0), 0) / mem.length) : 0;
    return { ...t, i, mem, score: avg, delta: dl };
  });
}
function rankOf(p) {
  if (H.mode === 'team') { const ts = teamStats(); const me = ts[p.team], other = ts[1 - p.team]; return me.score >= other.score ? 1 : 2; }
  return ranked().findIndex(x => x.pid === p.pid) + 1;
}

// ---------- telefonlara görünüm ----------
function viewFor(p) {
  const G = H.game;
  const v = { phase: H.phase, left: leftMs(), total: H.total, mode: H.mode,
    me: { name: p.name, av: p.av, photo: p.photo, color: p.color, score: p.score, team: p.team }, code: H.code, gid: H.gameNo || 0 };
  if (H.mode === 'team') v.me.teamName = TEAMS[p.team].icon + ' ' + TEAMS[p.team].name;
  if (!G || H.phase === 'lobby') return v;
  v.round = G.round; v.rounds = ROUNDS; v.final = G.round === ROUNDS;
  v.rank = rankOf(p); v.n = H.mode === 'team' ? 2 : allPlayers().length;
  if (H.phase === 'vote') { v.opts = G.voteOpts.map(id => id === 'rnd' ? { id, name: 'Rastgele', icon: '🎲' } : catById(id)); v.my = G.votes[p.pid] || null; }
  if (H.phase === 'catshow') v.cat = catById(G.cat);
  if (H.phase === 'hamle') {
    v.key = G.key + 'h';
    v.choosers = Object.keys(G.hamleBy).map(pid => H.players.get(pid)?.name).filter(Boolean);
    if (p.pid in G.hamleBy) {
      v.canHamle = true; v.chosen = G.hamleBy[p.pid];
      v.targets = allPlayers().filter(x => x.pid !== p.pid && (H.mode !== 'team' || x.team !== p.team))
        .map(x => ({ pid: x.pid, name: x.name, av: x.av, photo: x.photo, color: x.color, score: x.score, lead: x.pid === G.leader }));
    }
  }
  if (H.phase === 'bet') { v.key = G.key + 'b'; v.bet = G.bets[p.pid] || 0; v.cat = catById(G.cat); }
  if (H.phase === 'fxshow' || H.phase === 'question') {
    v.fxHard = !!G.fxHard[p.pid]; v.streak = p.streak || 0;
    v.key = G.key; v.cat = catById(G.cat); v.qtype = G.q.type; v.qNo = G.qNo; v.totalQ = TOTAL_Q;
    v.text = G.q.text; v.unit = G.q.unit;
    if (G.q.type === 'c') v.opts = G.q.opts;
    v.fx = G.fx[p.pid] || []; v.double = !!G.double[p.pid]; v.shield = !!G.shield[p.pid];
    v.hitBy = G.fxList.filter(f => f.target === p.pid && HAMLE[f.kind].atk).map(f => ({ from: H.players.get(f.from)?.name, kind: f.kind, blocked: !!f.blocked }));
    v.answered = !!G.ans[p.pid]; v.myAns = G.ans[p.pid]?.v;
  }
  if (H.phase === 'reveal') {
    v.streak = p.streak || 0; v.streakBonus = p.streakBonus || 0; v.betDelta = p.betDelta || 0;
    v.key = G.key + 'r'; v.qtype = G.q.type; v.gain = p.delta; v.answered = !!G.ans[p.pid];
    v.correctText = G.q.type === 'c' ? G.q.opts[G.q.correct] : fq(G.q, G.q.answer) + (G.q.unit ? ' ' + G.q.unit : '');
    v.ok = G.q.type === 'c' ? (G.ans[p.pid]?.v === G.q.correct) : p.delta > 0;
    if (G.q.type === 'n' && G.ans[p.pid]) v.myAns = fq(G.q, G.ans[p.pid].v);
  }
  if (H.phase === 'end') { v.winner = H.mode === 'team' ? (() => { const t = teamStats().sort((a, b) => b.score - a.score)[0]; return t.icon + ' ' + t.name; })() : ranked()[0]?.name; }
  return v;
}
function sendView(p) { send(p, { t: 'view', v: viewFor(p) }); }
function sendAll() { for (const p of H.players.values()) sendView(p); }

// ---------- TV çizimi ----------
function topBar(extra = '') {
  const G = H.game;
  return `<div class="tv-top">
    <img class="logoimg " src="logo.webp" alt="The Champ" style="height:10vh;margin:-2vh 0">
    <div style="display:flex;gap:1vw;align-items:center">
      ${G && H.phase !== 'lobby' && H.phase !== 'end' ? `<span class="pill">${G.round === ROUNDS ? '🔥 Final Turu · 2x puan' : G.round + '. Tur'}</span>` : ''}
      ${extra}
      <span class="pill">Kod: <b>${H.code}</b></span>
      ${H.phase !== 'lobby' && H.phase !== 'boot' ? '<button class="tinybtn" id="toLobby">Oyunu bitir</button>' : ''}
    </div></div>`;
}
function joinUrl() { return location.origin + location.pathname + '?kod=' + H.code; }
function qrSvg(text) {
  try { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); }
  catch (e) { return ''; }
}

function renderHost() {
  const G = H.game; let main = '';
  const ph = H.phase;
  if (ph === 'boot') return;
  if (ph === 'lobby') {
    const ps = allPlayers();
    const chips = list => list.map(p => `<div class="pchip pop ${p.online ? '' : 'off'}" data-pid="${p.pid}">${av(p)}${esc(p.name)}</div>`).join('');
    let pl;
    if (H.mode === 'team') {
      pl = `<div class="teamsplit">${TEAMS.map((t, i) => `<div class="teamcol" style="--tc:${t.color}"><h3>${t.icon} ${t.name}</h3><div class="players">${chips(ps.filter(p => p.team === i))}</div></div>`).join('')}</div>
        <div class="tip">Takım değiştirmek için oyuncunun adına tıkla</div>`;
    } else {
      pl = `<div class="players">${ps.length ? chips(ps) : '<div class="subtitle">Oyuncular bekleniyor… 📱</div>'}</div>`;
    }
    app.innerHTML = `<div class="tv"><div class="tv-main"><div class="lobby">
      <div class="joinbox fadeup">
        <div class="step">📱 Telefon kamerasıyla okut</div>
        <div class="qr">${qrSvg(joinUrl())}</div>
        <div class="step">ya da şu adrese gir ve kodu yaz:</div>
        <div class="url">${esc(location.host + location.pathname)}</div>
        <div class="code">${H.code}</div>
      </div>
      <div>
        <img class="logoimg " src="logo.webp" alt="The Champ" style="width:100%;max-width:70vh;display:block;margin:0 auto">
        <div class="modes"><button data-mode="solo" class="${H.mode === 'solo' ? 'on' : ''}">🙋 Herkes tek</button><button data-mode="team" class="${H.mode === 'team' ? 'on' : ''}">🤝 Takımlı</button><button id="voiceBtn" class="${VOICE.on ? 'on' : ''}" title="${VOICE.v ? '' : 'Bu cihazda Türkçe ses bulunamadı'}">${VOICE.on ? '🔊 Sesli okuma' : '🔇 Sessiz'}</button></div>
        <div id="lobbyPlayers">${pl}</div>
        <div class="hostbar"><button class="btn" id="startBtn" ${activePlayers().length ? '' : 'disabled'}>Oyunu Başlat (${activePlayers().length} kişi) ▶</button></div>
        <div class="tip">${ROUNDS} tur · ${TOTAL_Q} soru · yaklaşık 12-15 dakika · her turda konuyu siz oylayın</div>
      </div></div></div></div>`;
    document.getElementById('voiceBtn').onclick = () => {
      VOICE.on = !VOICE.on; localStorage.setItem('champ_voice', VOICE.on ? '1' : '0'); renderHost(); if (VOICE.on) say('hos'); else sayStop();
    };
    app.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => {
      H.mode = b.dataset.mode;
      if (H.mode === 'team') { let i = 0; shuffle(allPlayers()).forEach(p => p.team = (i++) % 2); }
      renderHost(); sendAll();
    });
    if (H.mode === 'team') app.querySelectorAll('.teamcol .pchip').forEach(c => c.onclick = () => {
      const p = H.players.get(c.dataset.pid); p.team = 1 - p.team; renderHost(); sendView(p);
    });
    document.getElementById('startBtn').onclick = startGame;
    return;
  }
  if (ph === 'vote') {
    main = `<div class="bigtitle fadeup">${G.round === ROUNDS ? '🔥 Final Turu!' : G.round + '. Tur'}</div>
      <div class="subtitle">Telefonundan konuyu oyla! Eşitlik olursa rastgele seçilir.</div>
      <div class="votegrid">${G.voteOpts.map(id => { const c = id === 'rnd' ? { name: 'Rastgele', icon: '🎲' } : catById(id);
        return `<div class="votecard pop" data-cat="${id}"><div class="ic">${c.icon}</div><div class="nm">${c.name}</div><div class="votes"></div></div>`; }).join('')}</div>
      <div class="timerbar"><i data-bar></i></div>`;
  }
  if (ph === 'catshow') {
    const c = catById(G.cat);
    main = `<div class="subtitle">${G.wasRandom ? '🎲 Rastgele seçildi' : 'Oylamayı kazanan konu'}</div>
      <div class="pop" style="font-size:22vh;text-align:center;line-height:1.1">${c.icon}</div>
      <div class="bigtitle pop">${c.name}</div>
      <div class="subtitle" style="margin-top:2vh">${CHOICE_PER_ROUND} şıklı soru + 1 tahmin sorusu${G.round === ROUNDS ? ' · puanlar 2 kat!' : ''}</div>`;
  }
  if (ph === 'hamle') {
    const names = Object.keys(G.hamleBy).map(pid => H.players.get(pid)).filter(Boolean);
    main = `<div class="pop" style="font-size:16vh;text-align:center">⚡</div>
      <div class="bigtitle">Hamle Zamanı!</div>
      <div class="subtitle">Önceki soruda en hızlılar${H.mode === 'solo' && activePlayers().length >= 3 ? ' ve sonuncu' : ''} rakiplerine bir sürpriz hazırlıyor…</div>
      <div class="players" id="hamlers" style="margin-top:4vh">${names.map(p => `<div class="pchip">${av(p)}${esc(p.name)} <span>${G.hamleBy[p.pid] ? '✅' : '🤔'}</span></div>`).join('')}</div>
      ${G.leader && H.players.get(G.leader) ? `<div class="subtitle" style="margin-top:3vh;color:#ffd166">🎯 Lider hedefte: <b>${esc(H.players.get(G.leader).name)}</b>. Ona yapılan hamle 2 kat güçlü!</div>` : ''}
      <div class="timerbar"><i data-bar></i></div>`;
  }
  if (ph === 'bet') {
    main = `<div class="pop" style="font-size:15vh;text-align:center">🎰</div>
      <div class="bigtitle">Final Düellosu!</div>
      <div class="subtitle">Son soru geliyor. Puanının ne kadarını ortaya koyuyorsun? Bilirsen kazanırsın, bilemezsen kaybedersin.</div>
      <div class="players" style="margin-top:4vh">${allPlayers().map(p => `<div class="pchip">${av(p)}${esc(p.name)} <span>${G.bets[p.pid] ? '🔒' : '🤔'}</span></div>`).join('')}</div>
      <div class="timerbar"><i data-bar></i></div>`;
  }
  if (ph === 'fxshow') {
    main = `<div class="bigtitle pop" style="margin-bottom:4vh">💥 Hamleler!</div>
      <div class="board">${G.fxList.map(f => { const a = H.players.get(f.from), b = H.players.get(f.target); const h = HAMLE[f.kind];
        return `<div class="brow fadeup">${av(a)} ${esc(a.name)} <span style="font-size:6vh">${h.ic}</span> ${h.atk ? `→ ${av(b)} ${esc(b.name)}` : ''} <span class="sc">${h.nm}${f.blocked ? ' · 🛡️ engellendi!' : ''}</span></div>`; }).join('')}</div>`;
  }
  if (ph === 'question' || ph === 'reveal') {
    const q = G.q, c = catById(G.cat), rev = ph === 'reveal';
    const head = `<div class="qhead"><span class="pill qcat">${c.icon} ${c.name}</span><span class="qnum">Soru ${G.qNo}/${TOTAL_Q}${q.type === 'n' ? ' · ✍️ Tahmin sorusu' : ''}</span>
      ${rev ? '' : `<div class="clock"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" stroke="rgba(255,255,255,.15)" stroke-width="9" fill="none"/><circle id="ring" cx="50" cy="50" r="45" stroke="#ff3db8" stroke-width="9" fill="none" stroke-linecap="round" stroke-dasharray="283" stroke-dashoffset="0"/></svg><span data-left></span></div>`}</div>`;
    let body = '';
    if (q.type === 'c') {
      body = `<div class="opts">${q.opts.map((o, i) => {
        const who = rev ? allPlayers().filter(p => G.ans[p.pid]?.v === i).map(p => av(p)).join('') : '';
        return `<div class="opt ${rev ? (i === q.correct ? 'ok' : 'dim') : 'fadeup'}" style="--oc:${OPT_COLORS[i]};animation-delay:${i * .08}s"><span class="L">${LETTERS[i]}</span><span>${esc(o)}</span><span class="who">${who}</span></div>`; }).join('')}</div>`;
    } else if (rev) {
      const rows = (G.lastResult.guessRows || []).slice(0, 6);
      body = `<div class="guessbig pop">${fq(q, q.answer)}<span style="font-size:5vh"> ${esc(q.unit)}</span></div>
        <div class="guesslist">${rows.map(r => { const p = H.players.get(r.pid); return `<div class="grow fadeup">${av(p)} ${esc(p.name)} <span class="v">${fq(q, r.v)}</span><span class="pts">${r.g ? '+' + fmt(r.g) : ''}</span></div>`; }).join('') || '<div class="subtitle">Kimse tahmin yapmadı 🙈</div>'}</div>`;
    } else {
      body = `<div class="subtitle" style="font-size:4vh">✍️ Telefonundan sayıyı yaz. En yakın tahmin kazanır!</div>`;
    }
    const bottom = rev && q.type === 'c'
      ? `<div class="answered">${ranked().filter(p => p.delta).map(p => `<span class="pill">${av(p)} ${sg(p.delta)}${p.streak >= 3 ? ' 🔥' + p.streak : ''}${p.betDelta ? ' 🎰' : ''}</span>`).join('') || '<div class="subtitle">Bu soruyu kimse bilemedi 😅</div>'}</div>`
      : rev ? '' : `<div class="answered" id="answered"></div>`;
    const melViz = (q.mel || q.yt) && !rev ? `<div class="melviz">${[...Array(14)].map((_, i) => `<i style="animation-delay:${(i * .13) % .9}s"></i>`).join('')}</div>` : '';
    main = `<div class="qwrap">${head}<div class="qtext ${rev ? '' : 'pop'}">${esc(q.text)}</div>${melViz}${body}${bottom}</div>`;
  }
  if (ph === 'race') {
    let lanes;
    if (H.mode === 'team') {
      lanes = teamStats().map(t => ({ key: 't' + t.i, label: t.icon + ' ' + t.name, icon: t.icon, color: t.color, score: t.score,
        prev: t.mem.length ? Math.round(t.mem.reduce((a, p) => a + (p.prevScore || 0), 0) / t.mem.length) : 0, delta: t.delta, team: true }))
        .sort((a, b) => b.score - a.score);
    } else {
      lanes = ranked().map(p => ({ key: p.pid, label: p.name, p, score: p.score, prev: p.prevScore || 0, delta: p.delta }));
    }
    const top = Math.max(1, ...lanes.map(l => l.score));
    const pos = v => 4 + (v / top) * 76;
    const remaining = TOTAL_Q - G.qNo;
    main = `<div class="bigtitle fadeup" style="font-size:6vh;margin-bottom:.6vh">${G.raceEnd ? G.round + '. Tur sonu' : 'Yarış durumu'}</div>
      <div class="subtitle" style="margin-bottom:2.5vh">${remaining ? `Kalan soru: ${remaining}${G.round === ROUNDS - 1 && G.raceEnd ? ' · Sırada 🔥 Final (2x puan)' : ''}` : 'Son soru bitti!'}</div>
      <div class="race">${lanes.map((l, i) => `<div class="lane ${l.team ? 'tlane' : ''}" style="${l.team ? '--tc:' + l.color : ''}">
        <div class="lname"><span class="rk">${i === 0 && l.score > 0 ? '👑' : i + 1}</span>${esc(l.label)}${l.p && l.p.streak >= 3 ? ' <span title="seri">🔥' + l.p.streak + '</span>' : ''}${l.p && l.p.pid === leaderPid() ? ' 🎯' : ''}</div>
        <div class="track"><div class="finish">🏁</div>
          <div class="runner" data-to="${pos(l.score)}" style="left:${pos(l.prev)}%">${l.team ? `<span class="av" style="--c:${l.color}">${l.icon}</span>` : av(l.p)}<span class="rs">${fmt(l.score)}${l.delta ? ` <b${l.delta < 0 ? ' style="color:#ff6b7a"' : ''}>${sg(l.delta)}</b>` : ''}</span></div>
        </div></div>`).join('')}</div>
      ${G.raceEnd && G.awards && G.awards.length ? `<div class="awards">${G.awards.map((a, i) => `<div class="award fadeup" style="animation-delay:${.8 + i * .35}s"><span class="ic">${a.ic}</span><div><b>${a.t}</b><br>${esc(H.players.get(a.p)?.name || '')}${a.x ? ' · ' + a.x : ''}</div></div>`).join('')}</div>` : ''}`;
  }
  if (ph === 'board') {
    let b;
    if (H.mode === 'team') {
      const ts = teamStats(), lead = ts[0].score >= ts[1].score ? 0 : 1;
      b = `<div class="teamsboard">${ts.map(t => `<div class="tcard pop ${t.i === lead ? 'lead' : ''}" style="--tc:${t.color}"><div class="tn">${t.icon} ${t.name}</div><div class="ts">${fmt(t.score)}</div><div class="subtitle">ortalama puan ${t.delta ? '· +' + fmt(t.delta) : ''}</div>
        <div class="tm">${t.mem.sort((a, b) => b.score - a.score).map(p => `<span class="pill">${av(p)} ${esc(p.name)} · ${fmt(p.score)}</span>`).join('')}</div></div>`).join('')}</div>`;
    } else {
      const r = ranked(), top = Math.max(1, r[0]?.score || 1);
      b = `<div class="board">${r.map((p, i) => `<div class="brow fadeup" style="animation-delay:${i * .06}s"><div class="bar" style="width:${p.score / top * 100}%"></div><span class="rk">${i === 0 ? '👑' : i + 1}</span>${av(p)}<span>${esc(p.name)}</span><span class="sc">${fmt(p.score)}</span><span class="dl">${p.delta ? '+' + fmt(p.delta) : ''}</span></div>`).join('')}</div>`;
    }
    main = `<div class="bigtitle fadeup" style="font-size:6vh;margin-bottom:3vh">${G.round}. Tur sonu${G.round === ROUNDS - 1 ? ' · Sırada 🔥 Final (2x puan)' : ''}</div>${b}<div class="timerbar" style="max-width:80vw;margin:3vh auto 0;width:100%"><i data-bar></i></div>`;
  }
  if (ph === 'end') {
    let inner;
    if (H.mode === 'team') {
      const ts = teamStats().sort((a, b) => b.score - a.score), w = ts[0];
      const mvp = ranked()[0];
      inner = `<div class="champname pop">👑 ${w.icon} ${w.name}</div><div class="subtitle">${ts[0].score === ts[1].score ? 'Berabere! İkiniz de şampiyonsunuz 🤝' : 'THE CHAMP takımı!'}</div>
        <div class="teamsboard" style="margin-top:3vh">${ts.map(t => `<div class="tcard" style="--tc:${t.color}"><div class="tn">${t.icon} ${t.name}</div><div class="ts">${fmt(t.score)}</div></div>`).join('')}</div>
        ${mvp ? `<div class="subtitle" style="margin-top:2vh">⭐ Gecenin yıldızı: ${av(mvp)} <b>${esc(mvp.name)}</b> · ${fmt(mvp.score)} puan</div>` : ''}`;
    } else {
      const r = ranked(), order = [r[1], r[0], r[2]];
      inner = `<div class="champname pop">👑 THE CHAMP: ${esc(r[0]?.name || '')}</div>
        <div class="podium">${order.map((p, k) => p ? `<div class="pod p${[2, 1, 3][k]} fadeup" style="animation-delay:${[.4, .9, .1][k]}s">${av(p)}<div class="nm">${esc(p.name)}</div><div class="sc">${fmt(p.score)}</div><div class="blk">${[2, 1, 3][k]}</div></div>` : '<div class="pod"></div>').join('')}</div>
        ${r.length > 3 ? `<div class="answered" style="margin-top:2vh">${r.slice(3).map((p, i) => `<span class="pill">${i + 4}. ${av(p)} ${esc(p.name)} · ${fmt(p.score)}</span>`).join('')}</div>` : ''}`;
    }
    main = `${inner}<div class="hostbar"><button class="btn" id="again">🔁 Tekrar Oyna</button><button class="btn ghost" id="lobbyBtn">👥 Lobiye Dön</button></div>`;
  }
  app.innerHTML = `<div class="tv">${topBar()}<div class="tv-main">${main}</div></div>`;
  const tl = document.getElementById('toLobby'); if (tl) tl.onclick = () => { if (confirm('Oyun bitirilip lobiye dönülsün mü?')) toLobby(); };
  const ag = document.getElementById('again'); if (ag) ag.onclick = startGame;
  const lb = document.getElementById('lobbyBtn'); if (lb) lb.onclick = toLobby;
  renderHostPartial(); hostTick();
  if (ph === 'race') setTimeout(() => app.querySelectorAll('.runner[data-to]').forEach(r => r.style.left = r.dataset.to + '%'), 350);
}
function toLobby() {
  sayStop();
  clearTimeout(H.timer); H.deadline = 0; H.game = null;
  for (const [pid, p] of H.players) if (!p.online) H.players.delete(pid);
  for (const p of H.players.values()) { p.score = 0; p.delta = 0; }
  setPhase('lobby', 0, null);
}
function renderHostPartial() {
  const G = H.game;
  if (H.phase === 'lobby') {
    const sb = document.getElementById('startBtn');
    if (sb) { sb.disabled = !activePlayers().length; sb.textContent = `Oyunu Başlat (${activePlayers().length} kişi) ▶`; }
    app.querySelectorAll('.pchip[data-pid]').forEach(c => { const p = H.players.get(c.dataset.pid); if (p) c.classList.toggle('off', !p.online); });
  }
  if (H.phase === 'vote' && G) {
    app.querySelectorAll('.votecard').forEach(card => {
      const id = card.dataset.cat;
      card.querySelector('.votes').innerHTML = allPlayers().filter(p => G.votes[p.pid] === id).map(p => av(p, 'pop')).join('');
    });
  }
  if (H.phase === 'hamle' && G) {
    const el = document.getElementById('hamlers');
    if (el) el.innerHTML = Object.keys(G.hamleBy).map(pid => H.players.get(pid)).filter(Boolean)
      .map(p => `<div class="pchip">${av(p)}${esc(p.name)} <span>${G.hamleBy[p.pid] ? '✅' : '🤔'}</span></div>`).join('');
  }
  if (H.phase === 'question' && G) {
    const el = document.getElementById('answered');
    if (el) el.innerHTML = allPlayers().filter(p => p.online || G.ans[p.pid]).map(p => av(p, G.ans[p.pid] ? 'done' : 'wait')).join('');
  }
}

// =====================================================================
// ============================== TELEFON ==============================
// =====================================================================
const P = { peer: null, conn: null, code: '', pid: '', name: '', av: '', view: null, key: '', local: {}, retry: null, joined: false, fxKey: '', tick: null };

function phoneStart(kod) {
  P.pid = localStorage.getItem('champ_pid') || rid(); localStorage.setItem('champ_pid', P.pid);
  P.name = localStorage.getItem('champ_name') || '';
  P.av = localStorage.getItem('champ_av') || pick(AVATARS);
  P.photo = localStorage.getItem('champ_photo') || null;
  P.code = kod || localStorage.getItem('champ_code') || '';
  if (P.name && P.code && localStorage.getItem('champ_live') === P.code) { keepAwake(); return connectPhone(true); } // sayfa yenilendi: otomatik geri bağlan
  joinForm(!!kod);
}

function joinForm(hasCode) {
  app.innerHTML = `<div class="ph">
    <img class="logoimg " src="logo.webp" alt="The Champ" style="width:100%;max-width:360px;display:block;margin:0 auto -10px">
    <div class="phcenter" style="justify-content:flex-start">
      <div class="phmut">Oda kodu</div>
      <input class="field codefield" id="code" maxlength="4" autocomplete="off" autocapitalize="characters" value="${esc(P.code)}" placeholder="ABCD">
      <div class="phmut">Adın</div>
      <input class="field" id="name" maxlength="14" autocomplete="off" value="${esc(P.name)}" placeholder="Adını yaz">
      <div class="phmut">Karakterini seç</div>
      <div id="avprev" style="display:flex;align-items:center;gap:12px;justify-content:center"></div>
      <div class="avgrid">${AVATARS.map(a => `<button class="${a === P.av && !P.photo ? 'on' : ''}" data-av="${a}">${a}</button>`).join('')}</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;width:100%">
        <label class="btn ghost" style="font-size:16px;padding:10px;text-align:center;cursor:pointer">📷 Fotoğrafım<input type="file" accept="image/*" id="photo" style="display:none"></label>
        <input class="field" id="emo" maxlength="8" placeholder="✏️ Emoji yaz" style="font-size:16px;padding:10px">
      </div>
      <button class="btn phbtn" id="go">Katıl 🎉</button>
    </div></div>`;
  const prev = () => { document.getElementById('avprev').innerHTML = av({ av: P.av, photo: P.photo, color: '#ff3db8' }).replace('class="av ', 'class="av big ') + (P.photo ? '<button class="tinybtn" id="nophoto">Fotoğrafı kaldır</button>' : '');
    const np = document.getElementById('nophoto'); if (np) np.onclick = () => { P.photo = null; localStorage.removeItem('champ_photo'); prev(); }; };
  prev();
  app.querySelectorAll('[data-av]').forEach(b => b.onclick = () => {
    P.av = b.dataset.av; P.photo = null; localStorage.removeItem('champ_photo');
    app.querySelectorAll('[data-av]').forEach(x => x.classList.toggle('on', x === b)); prev();
  });
  document.getElementById('emo').oninput = e => { const f = firstEmoji(e.target.value); if (f) { P.av = f; P.photo = null; app.querySelectorAll('[data-av]').forEach(x => x.classList.remove('on')); prev(); } };
  document.getElementById('photo').onchange = e => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    const url = URL.createObjectURL(f), img = new Image();
    img.onload = () => {
      const S = 112, c = document.createElement('canvas'); c.width = c.height = S;
      const k = Math.min(img.width, img.height), cx = c.getContext('2d');
      cx.drawImage(img, (img.width - k) / 2, (img.height - k) / 2, k, k, 0, 0, S, S);
      P.photo = c.toDataURL('image/jpeg', .72); URL.revokeObjectURL(url);
      try { localStorage.setItem('champ_photo', P.photo); } catch (x) {}
      app.querySelectorAll('[data-av]').forEach(x => x.classList.remove('on')); prev();
    };
    img.onerror = () => toast('Fotoğraf açılamadı');
    img.src = url;
  };
  const code = document.getElementById('code'), name = document.getElementById('name');
  if (hasCode && !P.name) setTimeout(() => name.focus(), 300);
  document.getElementById('go').onclick = () => {
    const c = code.value.trim().toUpperCase().replace(/[^A-Z]/g, ''), n = name.value.trim();
    if (c.length !== 4) { code.classList.add('shake'); setTimeout(() => code.classList.remove('shake'), 500); return toast('4 harfli kodu yaz'); }
    if (!n) { name.classList.add('shake'); setTimeout(() => name.classList.remove('shake'), 500); return toast('Adını yaz'); }
    P.code = c; P.name = n;
    localStorage.setItem('champ_code', c); localStorage.setItem('champ_name', n); localStorage.setItem('champ_av', P.av);
    keepAwake(); connectPhone(true);
  };
}

function phoneStatus(msg) {
  let s = document.getElementById('pstatus');
  if (!msg) { if (s) s.remove(); return; }
  if (!s) { s = document.createElement('div'); s.id = 'pstatus'; s.className = 'status'; document.body.appendChild(s); }
  s.textContent = msg;
}

function connectPhone(first) {
  if (first) app.innerHTML = `<div class="ph"><div class="phcenter"><div class="result">⏳</div><div class="phbig">Bağlanıyor…</div></div></div>`;
  const go = () => {
    if (P.conn) { try { P.conn.close(); } catch (e) {} P.conn = null; }
    const conn = P.peer.connect(PREFIX + P.code, { reliable: true });
    P.conn = conn;
    const timeout = setTimeout(() => { if (!conn.open) { try { conn.close(); } catch (e) {} retry(); } }, 9000);
    conn.on('open', () => {
      clearTimeout(timeout); P.joined = true; phoneStatus(''); localStorage.setItem('champ_live', P.code);
      conn.send({ t: 'join', pid: P.pid, name: P.name, av: P.av, photo: P.photo || null });
    });
    conn.on('data', m => { if (m && m.t === 'view') phoneView(m.v); });
    conn.on('close', () => { if (P.conn === conn) retry(); });
    conn.on('error', () => {});
  };
  const retry = () => {
    clearTimeout(P.retry);
    if (P.joined) phoneStatus('Bağlantı koptu, yeniden bağlanıyor…');
    P.retry = setTimeout(() => { if (P.peer && !P.peer.destroyed && P.peer.open) go(); else newPeer(); }, 1800);
  };
  const newPeer = () => {
    if (P.peer) { try { P.peer.destroy(); } catch (e) {} }
    const peer = new Peer(PEER_OPTS); P.peer = peer;
    peer.on('open', go);
    peer.on('error', err => {
      console.warn('peer err', err.type);
      if (err.type === 'peer-unavailable') {
        if (!P.joined) { localStorage.removeItem('champ_live'); toast('Bu kodda oda bulunamadı'); joinForm(false); try { peer.destroy(); } catch (e) {} P.peer = null; return; }
        retry();
      } else if (['network', 'server-error', 'socket-error', 'disconnected'].includes(err.type)) retry();
    });
    peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) {} });
  };
  P.retryFn = retry;
  newPeer();
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && P.joined && (!P.conn || !P.conn.open) && P.retryFn) P.retryFn();
});

function phTop(v) {
  return `<div class="phtop">${av(v.me)}<span>${esc(v.me.name)}</span>${v.me.teamName ? `<span class="pill" style="font-size:13px;padding:2px 10px">${esc(v.me.teamName)}</span>` : ''}<span class="sc">${fmt(v.me.score)}</span></div>`;
}
function phTimer(v) {
  if (!v.left) return '';
  return `<div class="phtimer"><i id="ptbar" style="width:${v.left / v.total * 100}%"></i></div>`;
}
function phoneTimerStart(v) {
  clearInterval(P.tick); if (!v.left) return;
  const end = Date.now() + v.left, total = v.total;
  P.tick = setInterval(() => { const b = document.getElementById('ptbar'); if (!b) return; b.style.width = Math.max(0, (end - Date.now()) / total * 100) + '%'; }, 200);
}

function phoneView(v) {
  const prevKey = P.key;
  P.view = v; P.key = v.phase + '|' + (v.key || '') + '|' + (v.round || '');
  if (P.key !== prevKey) P.local = {};
  if (v.phase !== 'question' && v.phase !== 'fxshow') clearFx();
  let h = '';
  const ph = v.phase;
  document.body.classList.toggle('ingame', !['lobby', 'end'].includes(ph));
  if (ph === 'lobby') {
    h = `<div class="phcenter"><div class="result pop">${esc(v.me.av)}</div><div class="phbig">Hazırsın ${esc(v.me.name)}!</div>
      ${v.mode === 'team' ? `<div class="pill" style="font-size:20px">${esc(v.me.teamName)}</div>` : ''}
      <div class="phmut">Oyun birazdan başlayacak.<br>Gözün TV'de olsun 📺</div>
      <button class="btn ghost" id="edit" style="font-size:16px;padding:8px 16px;margin-top:20px">İsmi / karakteri değiştir</button></div>`;
  } else if (ph === 'vote') {
    h = `<div class="phcenter" style="justify-content:flex-start"><div class="phbig">${v.final ? '🔥 Final turu' : v.round + '. Tur'}: Konuyu seç!</div>
      <div class="votebtns">${v.opts.map(o => `<button class="votebtn ${v.my === o.id ? 'on' : ''}" data-vote="${o.id}"><span class="ic">${o.icon}</span>${esc(o.name)}${v.my === o.id ? ' ✓' : ''}</button>`).join('')}</div>
      <div class="phmut">Oyunu değiştirebilirsin. En çok oyu alan konu gelir.</div></div>`;
  } else if (ph === 'catshow') {
    h = `<div class="phcenter"><div class="result pop" style="font-size:100px">${v.cat.icon}</div><div class="phbig">${esc(v.cat.name)}</div><div class="phmut">Hazır ol!</div></div>`;
  } else if (ph === 'hamle') {
    if (!v.canHamle) {
      h = `<div class="phcenter"><div class="result pop">⚡</div><div class="phbig">Hamle zamanı</div><div class="phmut">${esc(v.choosers.join(', '))} hamle seçiyor…<br>Sana bir şey gelebilir, dikkat! 😬</div></div>`;
    } else if (v.chosen) {
      const hm = HAMLE[v.chosen.kind];
      h = `<div class="phcenter"><div class="result pop">${hm.ic}</div><div class="phbig">${hm.nm} hazır!</div><div class="phmut">Soru gelince devreye girecek 😈</div></div>`;
    } else if (P.local.kind && HAMLE[P.local.kind].atk) {
      const hm = HAMLE[P.local.kind];
      h = `<div class="phcenter" style="justify-content:flex-start"><div class="phbig">${hm.ic} ${hm.nm}: kime?</div>
        <div class="targets">${v.targets.sort((a, b) => b.score - a.score).map(t => `<button class="target" data-target="${t.pid}">${av(t)} ${esc(t.name)}${t.lead ? ' 🎯 2x' : ''} <span style="margin-left:auto;color:var(--gold)">${fmt(t.score)}</span></button>`).join('')}</div>
        <button class="btn ghost" id="back" style="font-size:16px;padding:8px 16px">← Geri</button></div>`;
    } else {
      h = `<div class="phcenter" style="justify-content:flex-start"><div class="phbig">⚡ Bir hamle seç!</div><div class="phmut">Önceki soruda öne çıktın, şimdi sıra sende.</div>
        <div class="hamlegrid">${Object.entries(HAMLE).filter(([k, hm]) => hm.atk ? v.targets.length : true).map(([k, hm]) => `<button class="hcard ${hm.atk ? '' : 'self'}" data-kind="${k}"><div class="ic">${hm.ic}</div><div class="nm">${hm.nm}</div><div class="ds">${hm.ds}</div></button>`).join('')}</div></div>`;
    }
  } else if (ph === 'bet') {
    const sc = v.me.score, st = pct => fmt(Math.round(sc * pct / 100 / 10) * 10);
    if (v.bet || P.local.bet) h = `<div class="phcenter"><div class="result pop">🔒</div><div class="phbig">Bahsin kilitlendi!</div><div class="phmut">%${v.bet || P.local.bet} ortada. Son soru geliyor…</div></div>`;
    else h = `<div class="phcenter" style="justify-content:flex-start"><div class="phbig">🎰 Final Düellosu</div><div class="phmut">Son soru: ${v.cat.icon} ${esc(v.cat.name)}<br>Bilirsen kazanırsın, bilemezsen kaybedersin.</div>
      <div class="votebtns">${[[10, '🙂 Temkinli'], [30, '😎 Cesur'], [50, '🤑 Kumarbaz']].map(([p, n]) => `<button class="votebtn" data-bet="${p}">${n}<span style="margin-left:auto;color:var(--gold)">±${st(p)}</span></button>`).join('')}</div></div>`;
  } else if (ph === 'fxshow') {
    const hits = v.hitBy || [];
    h = `<div class="phcenter"><div class="result pop">${hits.length ? '😱' : '👀'}</div>
      <div class="phbig">${hits.length ? 'Sana hamle geldi!' : 'Hamleler geliyor…'}</div>
      <div class="phmut">${hits.map(x => `${HAMLE[x.kind].ic} ${esc(x.from)}: ${HAMLE[x.kind].nm}${x.blocked ? ' (kalkanın engelledi 🛡️)' : ''}`).join('<br>')}${v.double ? '<br>✨ Bu soruda çifte puan!' : ''}</div></div>`;
  } else if (ph === 'question') {
    h = phoneQuestion(v);
  } else if (ph === 'reveal') {
    h = `<div class="phcenter"><div class="result pop">${v.gain > 0 ? '🎉' : (v.answered ? '😬' : '⏰')}</div>
      ${v.streakBonus ? `<div class="pill" style="font-size:18px">🔥 ${v.streak} seri! +${fmt(v.streakBonus)} bonus</div>` : ''}${v.betDelta ? `<div class="pill" style="font-size:18px">🎰 Düello: ${sg(v.betDelta)}</div>` : ''}
      <div class="phbig">${v.gain !== 0 ? sg(v.gain) + ' puan' : (v.answered ? (v.qtype === 'c' ? 'Yanlış!' : 'Puan yok') : 'Süre doldu')}</div>
      ${v.qtype === 'n' && v.myAns ? `<div class="phmut">Senin tahminin: ${esc(v.myAns)}</div>` : ''}
      <div class="phmut">Doğru cevap: <b style="color:#fff">${esc(v.correctText)}</b></div>
      <div class="pill" style="font-size:18px">${v.mode === 'team' ? (v.rank === 1 ? 'Takımın önde 💪' : 'Takımın geride, yetiş! 🏃') : `Sıran: ${v.rank}/${v.n}`}</div></div>`;
  } else if (ph === 'board' || ph === 'race') {
    h = `<div class="phcenter"><div class="result pop">${v.rank === 1 ? '👑' : '📊'}</div><div class="phbig">${v.mode === 'team' ? (v.rank === 1 ? 'Takımın önde!' : 'Takımın geride!') : v.rank + '. sıradasın'}</div><div class="phmut">${v.phase === 'board' && v.round + 1 === v.rounds ? 'Sırada 🔥 Final turu: puanlar 2 kat!' : 'Yarış durumu TV\'de 📺'}</div></div>`;
  } else if (ph === 'end') {
    const won = v.rank === 1;
    h = `<div class="phcenter"><div class="result pop">${won ? '👑' : '🎄'}</div><div class="phbig">${won ? 'THE CHAMP sensin!' : 'Şampiyon: ' + esc(v.winner)}</div>
      <div class="phmut">${v.mode === 'team' ? '' : 'Sıran: ' + v.rank + '/' + v.n + ' · '}${fmt(v.me.score)} puan</div><div class="phmut">Mutlu yıllar! 🎆</div></div>`;
    if (won && P.lastEndKey !== P.key + v.gid) { P.lastEndKey = P.key + v.gid; confetti(80); vibrate([100, 50, 100, 50, 200]); }
  }
  app.innerHTML = `<div class="ph">${phTop(v)}${['vote', 'hamle', 'bet', 'question'].includes(ph) ? phTimer(v) : ''}${h}</div>`;
  phoneTimerStart(v);
  bindPhone(v);
  if (ph === 'question') applyFx(v);
}

function phoneQuestion(v) {
  const L = P.local;
  if (v.answered || L.sent) {
    return `<div class="phcenter"><div class="result pop">👍</div><div class="phbig">Cevabın alındı!</div>
      ${v.qtype === 'c' && v.myAns != null ? `<div class="phopt" style="--oc:${OPT_COLORS[v.myAns]};width:100%"><span class="L">${LETTERS[v.myAns]}</span>${esc(v.opts[v.myAns])}</div>` : ''}
      ${v.qtype === 'n' && (v.myAns != null || L.val) ? `<div class="guessdisp">${esc(v.myAns != null ? fmt(v.myAns) : L.val)}</div>` : ''}
      <div class="phmut">Diğerlerini bekliyoruz… ⏳</div></div>`;
  }
  const flip = v.fx.includes('flip') ? 'rot' : '';
  const head = `<div class="phmut" style="text-align:center">${v.cat.icon} Soru ${v.qNo}/${v.totalQ}${v.double ? ' · ✨ 2x' : ''}${v.final ? ' · 🔥 2x' : ''}${v.streak >= 2 ? ' · 🔥 seri ' + v.streak : ''}</div>
    <div style="font-size:19px;font-weight:700;text-align:center;line-height:1.25">${esc(v.text)}</div>`;
  if (v.qtype === 'c') {
    L.order = L.order || [0, 1, 2, 3];
    return `<div id="qarea" class="${flip}" style="display:flex;flex-direction:column;gap:12px;flex:1">${head}
      <div class="phopts" id="phopts">${L.order.map(i => `<button class="phopt" style="--oc:${OPT_COLORS[i]}" data-ans="${i}"><span class="L">${LETTERS[i]}</span>${esc(v.opts[i])}</button>`).join('')}</div></div>`;
  }
  L.val = L.val || '';
  L.keys = L.keys || ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', '⌫'];
  return `<div id="qarea" class="${flip}" style="display:flex;flex-direction:column;gap:12px;flex:1;align-items:center">${head}
    <div class="guessdisp" id="gdisp">${esc(L.val) || '<span style="opacity:.3">?</span>'}${v.unit ? `<span style="font-size:20px;color:var(--muted)"> ${esc(v.unit)}</span>` : ''}</div>
    <div class="pad" id="pad">${L.keys.map(k => `<button data-key="${k}">${k}</button>`).join('')}</div>
    <button class="btn phbtn" id="gsend">Gönder ✔</button></div>`;
}

function bindPhone(v) {
  const s = m => { if (P.conn && P.conn.open) P.conn.send(m); else toast('Bağlantı bekleniyor…'); };
  const e = document.getElementById('edit'); if (e) e.onclick = () => { try { P.conn && P.conn.close(); P.peer && P.peer.destroy(); } catch (x) {} P.joined = false; P.conn = null; P.peer = null; clearTimeout(P.retry); localStorage.removeItem('champ_live'); joinForm(false); };
  app.querySelectorAll('[data-vote]').forEach(b => b.onclick = () => { vibrate(20); s({ t: 'vote', cat: b.dataset.vote }); app.querySelectorAll('[data-vote]').forEach(x => x.classList.toggle('on', x === b)); });
  app.querySelectorAll('[data-kind]').forEach(b => b.onclick = () => {
    const k = b.dataset.kind; vibrate(20);
    if (HAMLE[k].atk) { P.local.kind = k; phoneView(P.view); }
    else s({ t: 'hamle', kind: k });
  });
  app.querySelectorAll('[data-target]').forEach(b => b.onclick = () => { vibrate(30); s({ t: 'hamle', kind: P.local.kind, target: b.dataset.target }); });
  app.querySelectorAll('[data-bet]').forEach(b => b.onclick = () => { vibrate(30); P.local.bet = +b.dataset.bet; s({ t: 'bet', pct: +b.dataset.bet }); phoneView(P.view); });
  const bk = document.getElementById('back'); if (bk) bk.onclick = () => { P.local.kind = null; phoneView(P.view); };
  app.querySelectorAll('[data-ans]').forEach(b => b.onclick = () => {
    if (P.local.sent || P.blocked()) return;
    vibrate(25); P.local.sent = true; s({ t: 'ans', key: v.key, v: +b.dataset.ans });
    b.classList.add('sel'); app.querySelectorAll('[data-ans]').forEach(x => x !== b && x.classList.add('dim'));
    clearInterval(P.shuffleT);
  });
  app.querySelectorAll('[data-key]').forEach(b => b.onclick = () => {
    if (P.blocked()) return;
    const k = b.dataset.key, L = P.local; vibrate(10);
    if (k === '⌫') L.val = L.val.slice(0, -1);
    else if (k === ',') { if (!L.val.includes(',') && L.val.length) L.val += ','; }
    else if (L.val.replace(',', '').length < 9) L.val = (L.val === '0' ? '' : L.val) + k;
    const d = document.getElementById('gdisp');
    if (d) d.innerHTML = (esc(L.val) || '<span style="opacity:.3">?</span>') + (v.unit ? `<span style="font-size:20px;color:var(--muted)"> ${esc(v.unit)}</span>` : '');
  });
  const gs = document.getElementById('gsend'); if (gs) gs.onclick = () => {
    if (P.blocked()) return;
    if (!P.local.val) return toast('Önce bir sayı yaz');
    vibrate(25); P.local.sent = true; s({ t: 'ans', key: v.key, v: P.local.val }); phoneView(P.view);
  };
}
P.blocked = () => !!document.querySelector('.fx-ice, .fx-snow');

// ---------- hamle efektleri (telefon) ----------
function clearFx() {
  document.querySelectorAll('.fx-ice,.fx-snow').forEach(e => e.remove());
  clearInterval(P.shuffleT); P.fxKey = '';
}
function applyFx(v) {
  if (v.answered || P.local.sent) { clearFx(); return; }
  const fx = v.fx || [];
  // karışık: sürekli yer değiştir
  if (fx.includes('shuffle')) {
    clearInterval(P.shuffleT);
    P.shuffleT = setInterval(() => {
      if (P.local.sent || P.blocked()) return;
      if (v.qtype === 'c') {
        const box = document.getElementById('phopts'); if (!box) return;
        P.local.order = shuffle(P.local.order || [0, 1, 2, 3]);
        P.local.order.forEach(i => box.appendChild(box.querySelector(`[data-ans="${i}"]`)));
      } else {
        const pad = document.getElementById('pad'); if (!pad) return;
        P.local.keys = shuffle(P.local.keys);
        P.local.keys.forEach(k => pad.appendChild(pad.querySelector(`[data-key="${k}"]`)));
      }
    }, 1300);
  }
  if (P.fxKey === v.key) return; // buz/kar bu soru için zaten kuruldu (ya da kırıldı)
  P.fxKey = v.key;
  if (fx.length) vibrate([200, 80, 200]);
  if (fx.includes('ice')) {
    const TAPS = v.fxHard ? ICE_TAPS * 2 : ICE_TAPS; let n = TAPS;
    const d = document.createElement('div'); d.className = 'fx-ice';
    d.innerHTML = `<div class="crack" style="opacity:0"></div><div class="ic">🧊</div><div class="t">${v.fxHard ? '🎯 Lider hedefte! ' : ''}Donduruldun!</div><div class="n">Kırmak için <b>${n}</b> kez dokun</div>`;
    d.addEventListener('pointerdown', () => {
      n--; vibrate(15); d.classList.remove('shake'); void d.offsetWidth; d.classList.add('shake');
      d.querySelector('.crack').style.opacity = String(1 - n / TAPS);
      d.querySelector('.n').innerHTML = n > 0 ? `Kırmak için <b>${n}</b> kez dokun` : 'Kırıldı!';
      if (n <= 0) { d.remove(); if (fx.includes('snow')) snowFx(v.fxHard); }
    });
    document.body.appendChild(d);
  } else if (fx.includes('snow')) snowFx(v.fxHard);
}
function snowFx(hard) {
  const wrap = document.createElement('div'); wrap.className = 'fx-snow';
  const cv = document.createElement('canvas'); const dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; cv.style.width = '100%'; cv.style.height = '100%';
  wrap.appendChild(cv);
  const lbl = document.createElement('div'); lbl.className = 'lbl'; lbl.innerHTML = '🌨️ Kar fırtınası!<br><span style="font-size:18px">Parmağınla silerek aç</span>';
  wrap.appendChild(lbl);
  document.body.appendChild(wrap);
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#eef6ff'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.fillStyle = '#c9def5';
  for (let i = 0; i < 160; i++) { ctx.font = (14 + Math.random() * 30) * dpr + 'px serif'; ctx.fillText('❄', Math.random() * cv.width, Math.random() * cv.height); }
  ctx.globalCompositeOperation = 'destination-out';
  let moves = 0, last = null;
  const R = 34 * dpr;
  const erase = ev => {
    ev.preventDefault();
    const r = cv.getBoundingClientRect(), x = (ev.clientX - r.left) * dpr, y = (ev.clientY - r.top) * dpr;
    ctx.lineWidth = R * 2; ctx.lineCap = 'round';
    ctx.beginPath(); if (last) { ctx.moveTo(last.x, last.y); ctx.lineTo(x, y); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fill(); last = { x, y };
    lbl.style.opacity = .25;
    if (++moves % 12 === 0) {
      const W = 40, Hh = 70, s = document.createElement('canvas'); s.width = W; s.height = Hh;
      const sc = s.getContext('2d'); sc.drawImage(cv, 0, 0, W, Hh);
      const d = sc.getImageData(0, 0, W, Hh).data; let clear = 0;
      for (let i = 3; i < d.length; i += 4) if (d[i] < 60) clear++;
      if (clear / (W * Hh) > (hard ? .85 : .62)) { wrap.style.transition = 'opacity .3s'; wrap.style.opacity = 0; setTimeout(() => wrap.remove(), 300); }
    }
  };
  cv.addEventListener('pointerdown', e => { last = null; erase(e); cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch') erase(e); });
  cv.addEventListener('pointerup', () => last = null);
}

// ================== başlat ==================
snowInit();
landing();
window.__H = H; window.__P = P; // test için
})();
