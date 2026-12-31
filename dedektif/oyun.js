/* Gece Dosyası — grupça cinayet çözme oyunu. MBD Production
   TV (sunucu) ve telefonlar PeerJS (WebRTC) ile konuşur; ayrı sunucu gerekmez.
   Vaka metinleri her iki tarafta da vaka1.js'den okunur; ağda sadece numaralar gider. */
(() => {
'use strict';
const V = window.VAKA;
const Q = new URLSearchParams(location.search);
const SPD = Math.max(1, +Q.get('hiz') || 1); // test hızlandırma
const PEER_OPTS = Q.get('ph') ? { host: Q.get('ph'), port: +(Q.get('pp') || 9000), path: '/', secure: false, debug: 1 } : { debug: 1 };
const PREFIX = 'gecedosyasi-';
const T_INTERRO = 90000 / SPD, T_ACCUSE = 240000 / SPD, T_CHAPTER = 4500 / SPD, T_SLIDE = 20000 / SPD;
const AVATARS = ['🕵️','🕵️‍♀️','🔎','🎩','🧥','🦉','🐈‍⬛','🦊','🐺','🦝','🐍','🌹','🃏','🗝️','🕯️','☕'];
const COLORS = ['#c0283a','#3d6fb6','#3f9b5a','#d9a441','#8b5cf6','#d9468f','#14a3a3','#e0702a','#6366f1','#84a51c'];
const SUS = V.supheliler, SID = SUS.map(s => s.id);
const app = document.getElementById('app');

// ---------- yardımcılar ----------
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const rid = () => Math.random().toString(36).slice(2, 10);
const sus = id => SUS.find(s => s.id === id);
const av = p => `<span class="av" style="--c:${p.color}">${esc(p.av)}</span>`;
const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const card = (r, i) => V.bolumler[r].prv[i];
function toast(m, ms = 2200) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), ms); }
function qrSvg(text) { try { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); } catch (e) { return ''; } }
let AC = null;
function beep(f = 440, d = .15, type = 'sine', vol = .12, when = 0) {
  try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
    const t = AC.currentTime + when, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + .02); } catch (e) {}
}
const SFX = {
  join: () => { beep(330, .12, 'triangle'); beep(494, .16, 'triangle', .12, .1); },
  sting: () => { beep(110, .9, 'sawtooth', .07); beep(116.5, .9, 'sawtooth', .07); beep(55, 1.2, 'sine', .25); },
  clue: () => { for (let i = 0; i < 4; i++) beep(1800 + Math.random() * 600, .03, 'square', .03, i * .07); },
  reveal: () => [196, 233, 294, 392].forEach((f, i) => beep(f, .5, 'triangle', .12, i * .18)),
};
const vibrate = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };
let wake = null;
async function keepAwake() { try { if ('wakeLock' in navigator && !wake) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => wake = null); } } catch (e) {} }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') keepAwake(); });

// ---------- giriş ----------
function landing() {
  app.innerHTML = `<div class="landing">
    <div class="stamp">GİZLİ · VAKA DOSYASI</div>
    <h1 class="title"><small>MBD PRODUCTION</small>Gece Dosyası</h1>
    <div class="muted" style="font-size:19px;max-width:560px">Grupça cinayet çözme oyunu. Vaka TV'de açılır, herkesin telefonuna <b>sadece ona özel</b> ipuçları gelir. Bildiklerinizi paylaşın, şüphelileri sorgulayın, katili birlikte bulun.</div>
    <div class="choices">
      <button class="btn" id="host">📺 Oyunu Kur (TV / bilgisayar)</button>
      <button class="btn ghost" id="join">📱 Telefondan Katıl</button>
    </div>
    <div class="muted" style="font-size:14px;max-width:520px">3–10 kişi · 45–60 dakika · Oyunu TV'ye bağlı bir bilgisayarda kurun, herkes ekrandaki QR kodla telefonundan katılsın.</div>
  </div>`;
  document.getElementById('host').onclick = hostStart;
  document.getElementById('join').onclick = () => phoneStart('');
}

// =====================================================================
// SUNUCU (TV)
// =====================================================================
const H = { peer: null, code: '', players: new Map(), phase: 'boot', r: -1, deadline: 0, dur: 8, ilog: [], icount: {}, interro: [], step: 0, tick: null, auto: null };

function hostStart() {
  beep(1, .01); keepAwake();
  const A = 'ABCDEFGHJKLMNPRSTUVYZ';
  H.code = Array.from({ length: 4 }, () => pick(A.split(''))).join('');
  H.phase = 'boot'; renderHost();
  const peer = new Peer(PREFIX + H.code, PEER_OPTS); H.peer = peer;
  peer.on('open', () => { if (H.phase === 'boot') H.phase = 'lobby'; renderHost(); });
  peer.on('connection', c => {
    c.on('data', m => { try { hostMsg(c, m); } catch (e) { console.error(e); } });
    c.on('close', () => { for (const p of H.players.values()) if (p.conn === c) { p.online = false; p.conn = null; renderHost(); } });
    c.on('error', () => {});
  });
  peer.on('disconnected', () => setTimeout(() => { try { peer.reconnect(); } catch (e) {} }, 1000));
  peer.on('error', e => { if (e.type === 'unavailable-id') { peer.destroy(); hostStart(); } else if (H.phase === 'boot') { app.innerHTML = `<div class="landing"><h2>Bağlantı kurulamadı</h2><div class="muted">${esc(e.type || e)}</div><button class="btn" onclick="location.reload()">Tekrar dene</button></div>`; } });
  H.tick = setInterval(hostTick, 500);
  document.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); next(); } });
}
const plist = () => [...H.players.values()].sort((a, b) => a.joinedAt - b.joinedAt);
const send = (p, m) => { if (p.conn && p.conn.open) try { p.conn.send(m); } catch (e) {} };

function hostMsg(c, m) {
  if (!m || typeof m !== 'object') return;
  if (m.t === 'join') {
    const pid = String(m.pid || '').slice(0, 20); if (!pid) return;
    let p = H.players.get(pid);
    if (!p) {
      if (H.players.size >= 12) { c.send({ t: 'full' }); return; }
      p = { pid, cards: [], joinedAt: Date.now(), ready: false, ivote: null, final: {}, locked: false, color: COLORS[H.players.size % COLORS.length] };
      H.players.set(pid, p);
      if (H.r >= 0) for (let r = 0; r <= H.r; r++) lateDeal(p, r); // geç katılana da ipucu
      SFX.join();
    }
    if (p.conn && p.conn !== c) try { p.conn.close(); } catch (e) {}
    p.conn = c; p.online = true;
    p.name = String(m.name || 'Dedektif').slice(0, 16); p.av = AVATARS.includes(m.av) ? m.av : '🕵️';
    renderHost(); sendView(p); return;
  }
  const p = [...H.players.values()].find(x => x.conn === c); if (!p) return;
  if (m.t === 'ready') { p.ready = !!m.v; if (allReady()) next(); else { renderHost(); sendView(p); } }
  else if (m.t === 'ivote' && H.phase === 'round' && SID.includes(m.sid)) { p.ivote = m.sid; renderHost(); sendView(p); }
  else if (m.t === 'final' && H.phase === 'accuse' && !p.locked) {
    const q = V.sorular.find(x => x.k === m.k); if (!q) return;
    const ok = q.sec === 'supheli' ? SID.includes(m.v) : (Number.isInteger(m.v) && m.v >= 0 && m.v < q.sec.length);
    if (ok) { p.final[m.k] = m.v; sendView(p); }
  }
  else if (m.t === 'lock' && H.phase === 'accuse') {
    if (V.sorular.every(q => p.final[q.k] !== undefined)) { p.locked = true; if (plist().every(x => x.locked || !x.online)) next(); else { renderHost(); sendView(p); } }
  }
}
const allReady = () => { const on = plist().filter(p => p.online); return on.length > 0 && on.every(p => p.ready); };

// ipuçlarını dağıt: her kart en az bir kişiye gider, kart azsa kalanlara kopya
function deal(r) {
  const ps = shuffle(plist()); if (!ps.length) return;
  const pool = shuffle(V.bolumler[r].prv.map((_, i) => i));
  pool.forEach((i, k) => ps[k % ps.length].cards.push([r, i]));
  for (let k = pool.length; k < ps.length; k++) ps[k].cards.push([r, pool[k % pool.length]]);
}
function lateDeal(p, r) { const pool = shuffle(V.bolumler[r].prv.map((_, i) => i)); pool.slice(0, 2).forEach(i => p.cards.push([r, i])); }

function setPhase(ph, ms) {
  H.phase = ph; H.deadline = ms ? Date.now() + ms : 0;
  for (const p of H.players.values()) p.ready = false;
  clearTimeout(H.auto);
  renderHost(); sendAll();
}
function next() {
  const ph = H.phase;
  if (ph === 'lobby') { if (!H.players.size) return toast('Önce en az bir kişi katılmalı'); SFX.sting(); setPhase('intro'); }
  else if (ph === 'intro') startRound(0);
  else if (ph === 'chapter') { setPhase('round', H.dur * 60000 / SPD); }
  else if (ph === 'round') doInterro();
  else if (ph === 'interro') { if (H.r < V.bolumler.length - 1) startRound(H.r + 1); else { SFX.sting(); setPhase('accuse', T_ACCUSE); } }
  else if (ph === 'accuse') { H.step = 0; SFX.reveal(); setPhase('reveal'); autoSlide(); }
  else if (ph === 'reveal') { H.step++; if (H.step > V.cozum.length) { SFX.reveal(); setPhase('end'); } else { beep(220, .3, 'triangle'); renderHost(); sendAll(); autoSlide(); } }
}
function autoSlide() { clearTimeout(H.auto); if (H.step > 0) H.auto = setTimeout(() => { if (H.phase === 'reveal') next(); }, T_SLIDE); }
function startRound(r) {
  H.r = r; deal(r);
  for (const p of H.players.values()) p.ivote = null;
  SFX.sting(); setPhase('chapter'); setTimeout(SFX.clue, 900);
  H.auto = setTimeout(() => { if (H.phase === 'chapter') next(); }, T_CHAPTER);
  for (const p of H.players.values()) send(p, { t: 'buzz' });
}
function doInterro() {
  // en çok oy alan 2 şüpheli; eşitlikte daha az sorgulanan, sonra rastgele. Oy yoksa en az sorgulananlar.
  const cnt = {}; SID.forEach(s => cnt[s] = 0);
  for (const p of H.players.values()) if (p.ivote) cnt[p.ivote]++;
  const order = shuffle(SID).filter(s => (H.icount[s] || 0) < 3)
    .sort((a, b) => (cnt[b] - cnt[a]) || ((H.icount[a] || 0) - (H.icount[b] || 0)));
  H.interro = order.slice(0, 2).map(s => { const n = H.icount[s] || 0; H.icount[s] = n + 1; H.ilog.push([s, n, H.r]); return [s, n]; });
  SFX.sting(); setPhase('interro', T_INTERRO);
}
function hostTick() {
  if (H.deadline && Date.now() > H.deadline && ['round', 'interro', 'accuse'].includes(H.phase)) { H.deadline = 0; next(); return; }
  const t = document.getElementById('timer');
  if (t && H.deadline) { const l = H.deadline - Date.now(); t.textContent = '⏱ ' + mmss(l); t.className = 'timer' + (l < 30000 ? ' low' : ''); }
}

// ---- telefona giden görünüm ----
function viewFor(p) {
  const v = { ph: H.phase, r: H.r, left: H.deadline ? H.deadline - Date.now() : 0, ready: p.ready, cards: p.cards, ilog: H.ilog, name: p.name, av: p.av, color: p.color };
  if (H.phase === 'round') v.ivote = p.ivote;
  if (H.phase === 'interro') v.interro = H.interro;
  if (H.phase === 'accuse') { v.final = p.final; v.locked = p.locked; }
  if (H.phase === 'reveal') { v.step = H.step; v.my = scoreOf(p); if (H.step === 0) v.verdict = verdict(); }
  if (H.phase === 'end') { v.my = scoreOf(p); v.rank = ranking().findIndex(x => x.pid === p.pid) + 1; }
  return v;
}
const sendView = p => send(p, { t: 'view', v: viewFor(p) });
const sendAll = () => { for (const p of H.players.values()) sendView(p); };
function scoreOf(p) { return V.sorular.reduce((a, q) => a + (p.final[q.k] === q.dogru ? q.p : 0), 0); }
const maxScore = V.sorular.reduce((a, q) => a + q.p, 0);
function ranking() { return plist().filter(p => Object.keys(p.final).length).sort((a, b) => scoreOf(b) - scoreOf(a)); }
function tally(k) { const c = {}; for (const p of H.players.values()) if (p.final[k] !== undefined) c[p.final[k]] = (c[p.final[k]] || 0) + 1; return c; }
function verdict() { // her soru için ekibin çoğunluk cevabı
  const out = {}; V.sorular.forEach(q => { const c = tally(q.k); const top = Object.entries(c).sort((a, b) => b[1] - a[1]); out[q.k] = top.length ? (q.sec === 'supheli' ? top[0][0] : +top[0][0]) : null; }); return out;
}

// ---- TV çizimi ----
function joinUrl() { return location.origin + location.pathname + '?kod=' + H.code; }
function susCard(s, extra = '') {
  return `<div class="sus fadeup ${extra}"><div class="ic">${s.ic}</div><div class="nm">${esc(s.ad)}</div><div class="rl">${esc(s.rol)}</div>${extra.includes('withds') ? `<div class="ds">${esc(s.ds)}</div>` : ''}<div class="vt" data-s="${s.id}"></div></div>`;
}
const evCard = (c, cls = '') => `<div class="ev fadeup ${cls}"><h4>${c.ic} ${esc(c.t)}</h4>${c.x}</div>`;
function renderHost() {
  const ph = H.phase; let main = '', bar = '';
  const top = `<div class="tvtop"><div class="case">🕵️ ${esc(V.baslik)}</div><div>${ph !== 'lobby' && ph !== 'boot' ? `<span class="muted">Oda ${H.code} · ${plist().filter(p => p.online).length} dedektif</span>` : ''}</div><div id="timer" class="timer">${H.deadline ? '⏱ ' + mmss(H.deadline - Date.now()) : ''}</div></div>`;
  const readyChips = (fn) => `<div class="chips" style="margin-top:2vh">${plist().map(p => `<div class="chip ${p.online ? '' : 'off'} ${fn(p) ? 'ok' : ''}">${av(p)}${esc(p.name)} ${fn(p) ? '✓' : ''}</div>`).join('')}</div>`;
  if (ph === 'boot') main = `<div class="big">Dosya açılıyor…</div>`;
  else if (ph === 'lobby') {
    main = `<div class="lobby">
      <div class="joinbox"><div class="qr">${qrSvg(joinUrl())}</div><div class="code">${H.code}</div><div class="url">${esc(location.host + location.pathname)}</div><div style="font-size:2vh;margin-top:1vh">Telefonun kamerasıyla QR'ı okut ya da adrese girip kodu yaz</div></div>
      <div><h1 class="title" style="font-size:9vh;margin:0 0 1vh">Gece Dosyası</h1>
        <div class="type" style="color:var(--gold);font-size:3vh;margin-bottom:2vh">Vaka: ${esc(V.baslik)}</div>
        <div class="chips">${plist().map(p => `<div class="chip pop ${p.online ? '' : 'off'}">${av(p)}${esc(p.name)}</div>`).join('') || '<div class="muted" style="font-size:2.6vh">Dedektifler bekleniyor…</div>'}</div>
        <div style="margin-top:4vh;font-size:2.3vh" class="muted">Her bölümde tartışma süresi:
          ${[5, 8, 12].map(m => `<button class="btn sm ${H.dur === m ? '' : 'ghost'}" data-dur="${m}">${m} dk</button>`).join(' ')}</div>
        <div style="margin-top:3vh"><button class="btn" id="go" ${H.players.size ? '' : 'disabled'}>🔦 Soruşturmayı Başlat</button></div>
        <div class="muted" style="margin-top:2vh;font-size:1.9vh">En iyi 3–8 kişiyle oynanır. Herkes aynı odada olsun; ipuçlarını yüksek sesle okuyup tartışın.</div>
      </div></div>`;
  }
  else if (ph === 'intro') {
    main = `<div class="intro">${V.giris.map((t, i) => `<p class="fadeup" style="animation-delay:${i * .5}s">${t}</p>`).join('')}</div>
      <div class="sgrid" style="margin-top:3vh">${SUS.map(s => susCard(s, 'withds')).join('')}</div>`;
    bar = `<span class="muted">Telefonlarda vaka dosyasını okuyun, hazır olunca "Hazırım"a basın</span>${readyChips(p => p.ready)}<button class="btn" id="nx">Soruşturmaya geç ▶</button>`;
  }
  else if (ph === 'chapter') {
    const b = V.bolumler[H.r];
    main = `<div class="chapter pop"><div class="n">BÖLÜM ${H.r + 1} / ${V.bolumler.length}</div><h2>${esc(b.baslik)}</h2><div class="type muted" style="font-size:3vh">${esc(b.ds)}</div><div style="font-size:2.6vh;margin-top:4vh">📱 Telefonlarınıza yeni gizli ipuçları geldi</div></div>`;
  }
  else if (ph === 'round') {
    const nw = V.bolumler[H.r].pub.map(c => evCard(c, 'new')).join('');
    const old = V.bolumler.slice(0, H.r).flatMap(b => b.pub).map(c => evCard(c, 'old')).join('');
    main = `<div style="display:flex;flex-direction:column;gap:2vh;height:100%;min-height:0">
      <div class="board" style="flex:1">${nw}${old}</div>
      <div class="sgrid">${SUS.map(s => susCard(s)).join('')}</div></div>`;
    bar = `<span class="muted" style="font-size:2vh">Telefondaki ipuçlarını paylaşın · Telefondan sorgulanacak şüpheliye oy verin</span>${readyChips(p => p.ready)}<button class="btn ghost sm" id="plus">+2 dk</button><button class="btn" id="nx">Sorguya geç ▶</button>`;
  }
  else if (ph === 'interro') {
    main = `<div class="type" style="text-align:center;color:var(--gold);font-size:3vh;letter-spacing:.3em">SORGU ODASI</div>
      ${H.interro.map(([s, n], i) => { const x = sus(s); return `<div class="quote fadeup" style="animation-delay:${i * .6}s"><div class="ic">${x.ic}</div><div><div class="who">${esc(x.ad)} <span class="muted" style="font-size:2vh;color:#2a1d1499">· ${n + 1}. sorgu</span></div><div class="q">${esc(V.ifade[s][n])}</div></div></div>`; }).join('')}`;
    bar = `${readyChips(p => p.ready)}<button class="btn" id="nx">${H.r < V.bolumler.length - 1 ? 'Sonraki bölüm ▶' : 'Suçlamaya geç ▶'}</button>`;
  }
  else if (ph === 'accuse') {
    main = `<div class="chapter"><div class="n">SON KARAR</div><h2 style="font-size:8vh">Katil kim?</h2><div class="muted" style="font-size:2.8vh">Son kez konuşun. Herkes telefonundan kendi suçlamasını yapıp kilitlesin.</div></div>
      <div class="sgrid" style="margin-top:4vh">${SUS.map(s => susCard(s)).join('')}</div>`;
    bar = `${readyChips(p => p.locked)}<button class="btn ghost sm" id="plus">+2 dk</button><button class="btn" id="nx">Sonucu aç ▶</button>`;
  }
  else if (ph === 'reveal' && H.step === 0) {
    const vd = verdict(), qs = V.sorular;
    main = `<div class="type" style="text-align:center;color:var(--gold);font-size:3vh;letter-spacing:.3em;margin-bottom:2vh">DEDEKTİFLERİN KARARI</div><div class="res">${qs.map(q => {
      const c = tally(q.k), tot = Object.values(c).reduce((a, b) => a + b, 0) || 1;
      const opts = q.sec === 'supheli' ? SUS.map(s => [s.id, s.ic + ' ' + s.ad]) : q.sec.map((t, i) => [i, t]);
      return `<div class="rq fadeup"><h4>${esc(q.t)}</h4>${opts.filter(([k]) => c[k]).sort((a, b) => c[b[0]] - c[a[0]]).map(([k, t]) => `<div class="rrow"><span style="min-width:40%">${esc(t)}</span><div class="bar" style="width:${c[k] / tot * 40}%"></div><b>${c[k]}</b></div>`).join('') || '<div class="muted">Cevap yok</div>'}</div>`; }).join('')}</div>
      <div class="big fadeup" style="margin-top:3vh;font-size:5vh;animation-delay:1s">Ekibin suçladığı: ${vd.katil ? sus(vd.katil).ic + ' ' + esc(sus(vd.katil).ad) : '—'}</div>`;
    bar = `<button class="btn" id="nx">Gerçek ne? ▶</button>`;
  }
  else if (ph === 'reveal') {
    const c = V.cozum[H.step - 1];
    main = `<div class="sol pop"><div class="ic">${c.ic}</div><div><h3>${esc(c.t)}</h3><p>${c.x}</p></div></div>
      <div class="dots">${V.cozum.map((_, i) => `<i class="${i < H.step ? 'on' : ''}"></i>`).join('')}</div>`;
    bar = `<button class="btn" id="nx">${H.step === V.cozum.length ? 'Puanlar ▶' : 'İleri ▶'}</button>`;
  }
  else if (ph === 'end') {
    const vd = verdict(), win = vd.katil === 'defne', r = ranking();
    main = `<p class="big pop">${win ? '🎉 Vaka çözüldü!' : '🕯️ Katil kaçtı…'}</p>
      <div class="muted" style="text-align:center;font-size:2.8vh">${win ? 'Ekibin çoğunluğu Defne Tan\'ı doğru suçladı.' : 'Ekibin çoğunluğu yanlış kişiyi suçladı. Defne Tan sabah ilk teleferikle ortadan kayboldu.'}</div>
      <div class="scores">${r.map((p, i) => `<div class="srow fadeup" style="animation-delay:${i * .1}s">${i === 0 ? '🏅' : i + 1 + '.'} ${av(p)} ${esc(p.name)} ${p.final.katil === 'defne' ? '✔️' : '❌'}<span class="p">${scoreOf(p)} / ${maxScore}</span></div>`).join('')}</div>
      ${r[0] ? `<div class="muted" style="text-align:center;margin-top:2vh;font-size:2.4vh">Baş Dedektif: <b style="color:var(--gold)">${esc(r[0].name)}</b></div>` : ''}`;
    bar = `<button class="btn ghost" id="again">↺ Yeniden oyna</button>`;
  }
  app.innerHTML = `<div class="tv">${top}<div class="tvmain">${main}</div><div class="tvbar">${bar}</div></div>`;
  // oy rozetleri
  if (ph === 'round') document.querySelectorAll('.vt').forEach(el => { el.innerHTML = plist().filter(p => p.ivote === el.dataset.s).map(av).join(''); });
  const $ = id => document.getElementById(id);
  if ($('go')) $('go').onclick = next;
  if ($('nx')) $('nx').onclick = next;
  if ($('plus')) $('plus').onclick = () => { H.deadline += 120000; sendAll(); hostTick(); };
  if ($('again')) $('again').onclick = () => { for (const p of H.players.values()) { p.cards = []; p.final = {}; p.locked = false; p.ivote = null; } H.r = -1; H.ilog = []; H.icount = {}; setPhase('lobby'); };
  document.querySelectorAll('[data-dur]').forEach(b => b.onclick = () => { H.dur = +b.dataset.dur; renderHost(); });
  document.body.classList.toggle('ingame', ph !== 'lobby');
}

// =====================================================================
// TELEFON
// =====================================================================
const P = { peer: null, conn: null, code: '', pid: '', name: '', av: '', v: null, tab: 'ipucu', joined: false, retry: null, seen: new Set(JSON.parse(localStorage.getItem('gd_seen') || '[]')), notes: JSON.parse(localStorage.getItem('gd_notes') || '{}'), tick: null, deadline: 0 };
function phoneStart(kod) {
  P.pid = localStorage.getItem('gd_pid') || rid(); localStorage.setItem('gd_pid', P.pid);
  P.name = localStorage.getItem('gd_name') || ''; P.av = localStorage.getItem('gd_av') || pick(AVATARS);
  P.code = (kod || localStorage.getItem('gd_code') || '').toUpperCase();
  joinForm();
}
function joinForm() {
  app.innerHTML = `<div class="ph form"><h1 class="title" style="font-size:40px;margin:10px 0">🕵️ Gece Dosyası</h1>
    <label>Oda kodu</label><input id="kod" maxlength="4" autocapitalize="characters" value="${esc(P.code)}" placeholder="ABCD">
    <label>Dedektif adın</label><input id="ad" maxlength="16" value="${esc(P.name)}" placeholder="Adın">
    <div class="avgrid">${AVATARS.map(a => `<button class="${a === P.av ? 'on' : ''}" data-av="${a}">${a}</button>`).join('')}</div>
    <button class="btn" id="gir" style="width:100%">Vakaya katıl</button></div>`;
  document.querySelectorAll('[data-av]').forEach(b => b.onclick = () => { P.av = b.dataset.av; document.querySelectorAll('[data-av]').forEach(x => x.classList.toggle('on', x === b)); });
  document.getElementById('gir').onclick = () => {
    P.code = document.getElementById('kod').value.trim().toUpperCase(); P.name = document.getElementById('ad').value.trim();
    if (P.code.length !== 4) return toast('4 harfli oda kodunu yaz'); if (!P.name) return toast('Adını yaz');
    localStorage.setItem('gd_name', P.name); localStorage.setItem('gd_av', P.av);
    if (localStorage.getItem('gd_code') !== P.code) { P.seen = new Set(); P.notes = {}; localStorage.setItem('gd_seen', '[]'); localStorage.setItem('gd_notes', '{}'); }
    localStorage.setItem('gd_code', P.code);
    keepAwake(); connect();
  };
}
function status(msg) { app.innerHTML = `<div class="ph center"><div class="ic">🔦</div><h2>${esc(msg)}</h2></div>`; }
function connect() {
  status('Bağlanıyor…');
  const go = () => {
    if (P.conn) try { P.conn.close(); } catch (e) {}
    const c = P.peer.connect(PREFIX + P.code, { reliable: true }); P.conn = c;
    const to = setTimeout(() => { if (!c.open) { try { c.close(); } catch (e) {} retry(); } }, 9000);
    c.on('open', () => { clearTimeout(to); P.joined = true; c.send({ t: 'join', pid: P.pid, name: P.name, av: P.av }); });
    c.on('data', m => { if (!m) return; if (m.t === 'view') phoneView(m.v); else if (m.t === 'buzz') vibrate([80, 60, 80]); else if (m.t === 'full') { toast('Oda dolu'); } });
    c.on('close', () => { if (P.conn === c) retry(); });
    c.on('error', () => {});
  };
  const retry = () => { clearTimeout(P.retry); if (P.joined) toast('Bağlantı koptu, yeniden bağlanıyor…'); P.retry = setTimeout(() => { if (P.peer && P.peer.open) go(); else newPeer(); }, 1800); };
  const newPeer = () => {
    try { P.peer && P.peer.destroy(); } catch (e) {}
    const peer = new Peer(PEER_OPTS); P.peer = peer;
    peer.on('open', go);
    peer.on('error', e => { if (e.type === 'peer-unavailable') { if (!P.joined) { toast('Bu kodda oda bulunamadı'); joinForm(); try { peer.destroy(); } catch (x) {} return; } retry(); } else if (e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error' || e.type === 'socket-closed') retry(); });
    peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) {} });
  };
  P.retryFn = retry; newPeer();
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && P.joined && (!P.conn || !P.conn.open) && P.retryFn) P.retryFn(); });
const psend = m => { if (P.conn && P.conn.open) P.conn.send(m); else toast('Bağlantı bekleniyor…'); };

function phoneView(v) {
  const prevPh = P.v && P.v.ph + P.v.r;
  P.v = v; P.deadline = v.left ? Date.now() + v.left : 0;
  if (prevPh !== v.ph + v.r) { if (v.ph === 'round' || v.ph === 'chapter') P.tab = 'ipucu'; window.scrollTo(0, 0); app.scrollTop = 0; }
  renderPhone();
  clearInterval(P.tick); P.tick = setInterval(() => { const t = document.getElementById('ptimer'); if (t && P.deadline) t.textContent = '⏱ ' + mmss(P.deadline - Date.now()); }, 500);
}
function cardsHtml(v, onlyNew) {
  const list = v.cards.slice().reverse();
  if (!list.length) return '<div class="muted">Henüz gizli ipucun yok.</div>';
  return list.map(([r, i]) => { const c = card(r, i), k = r + '.' + i, nw = !P.seen.has(k); return `<div class="pcard ${nw ? 'new' : ''}"><span class="tag">B${r + 1}${nw ? ' · YENİ' : ''}</span><h4>${c.ic} ${esc(c.t)}</h4>${c.x}</div>`; }).join('');
}
function markSeen(v) { v.cards.forEach(([r, i]) => P.seen.add(r + '.' + i)); localStorage.setItem('gd_seen', JSON.stringify([...P.seen])); }
function dosyaHtml(v) {
  const pubs = V.bolumler.slice(0, Math.max(0, v.r + 1)).flatMap(b => b.pub);
  const marks = { '': '❔', t: '✅', s: '⚠️' };
  return `<div class="secret">ŞÜPHELİLER · dokun: ❔ → ✅ temiz → ⚠️ şüpheli</div><div class="slist">${SUS.map(s => `<button class="sbtn" data-note="${s.id}"><span class="ic">${s.ic}</span><span><b>${esc(s.ad)}</b><small>${esc(s.rol)} · ${esc(s.ds)}</small></span><span class="mk">${marks[P.notes[s.id] || '']}</span></button>`).join('')}</div>
    <div class="secret">KURBAN</div><div class="pcard"><h4>${V.kurban.ic} ${esc(V.kurban.ad)}</h4>${esc(V.kurban.ds)}</div>
    <div class="secret">KÖŞK</div><div class="pcard">${esc(V.mekan)}</div>
    ${pubs.length ? `<div class="secret">ORTAK KANITLAR (TV'dekiler)</div>${pubs.map(c => `<div class="pcard"><h4>${c.ic} ${esc(c.t)}</h4>${c.x}</div>`).join('')}` : ''}
    ${v.ilog.length ? `<div class="secret">SORGU KAYITLARI</div>${v.ilog.map(([s, n, r]) => `<div class="pcard"><h4>${sus(s).ic} ${esc(sus(s).ad)} <small style="opacity:.6">· B${r + 1}</small></h4><span class="type">"${esc(V.ifade[s][n])}"</span></div>`).join('')}` : ''}
    <div class="secret">HİKÂYE</div><div class="pcard">${V.giris.join('<br><br>')}</div>`;
}
function renderPhone() {
  const v = P.v; if (!v) return;
  const head = `<div class="phhead"><span class="av" style="--c:${v.color}">${esc(v.av)}</span><span class="nm">${esc(v.name)}</span><span class="st" id="ptimer">${P.deadline ? '⏱ ' + mmss(P.deadline - Date.now()) : ''}</span></div>`;
  let body = '', tabs = '';
  const readyBtn = (lbl = 'Hazırım ✋') => `<button class="btn readybtn ${v.ready ? 'ghost' : ''}" id="ready">${v.ready ? '✓ Hazırsın (geri al)' : lbl}</button>`;
  const tabbar = list => `<div class="tabs">${list.map(([k, t]) => `<button class="${P.tab === k ? 'on' : ''}" data-tab="${k}">${t}</button>`).join('')}</div>`;
  if (v.ph === 'lobby') body = `<div class="center"><div class="ic">🕵️</div><h2>Vakaya katıldın!</h2><div class="muted">Herkes gelince oyun TV'den başlayacak.<br>Telefonunu kimseye gösterme: ipuçların sana özel.</div><button class="btn ghost sm" id="edit" style="margin-top:24px">✏️ Adını değiştir</button></div>`;
  else if (v.ph === 'intro') body = `<h2 class="title">${esc(V.baslik)}</h2><div class="muted">${esc(V.alt)}</div>${dosyaHtml(v)}${readyBtn('Okudum, hazırım ✋')}`;
  else if (v.ph === 'chapter') body = `<div class="center"><div class="ic">📂</div><h2>Bölüm ${v.r + 1}: ${esc(V.bolumler[v.r].baslik)}</h2><div class="muted">Yeni gizli ipuçların geliyor…</div></div>`;
  else if (v.ph === 'round' || v.ph === 'interro') {
    tabs = tabbar([['ipucu', '🔒 İpuçlarım'], ['sorgu', v.ph === 'round' ? '🗣️ Sorgu oyu' : '🗣️ Sorgu'], ['dosya', '📁 Dosya']]);
    if (P.tab === 'ipucu') { body = `<div class="secret">SADECE SENİN BİLDİKLERİN · yüksek sesle oku, paylaş</div>${cardsHtml(v)}`; setTimeout(() => markSeen(v), 4000); }
    else if (P.tab === 'sorgu' && v.ph === 'round') body = `<div class="secret">BU BÖLÜMÜN SONUNDA KİMİ SORGULAYALIM?</div><div class="muted" style="margin-bottom:8px">En çok oy alan 2 şüpheli TV'de ifade verir. Aynı kişiyi tekrar sorgularsanız daha derin şeyler anlatır.</div>
      <div class="slist">${SUS.map(s => { const n = v.ilog.filter(x => x[0] === s.id).length; return `<button class="sbtn ${v.ivote === s.id ? 'on' : ''}" data-iv="${s.id}" ${n >= 3 ? 'disabled style="opacity:.4"' : ''}><span class="ic">${s.ic}</span><span><b>${esc(s.ad)}</b><small>${n ? n + ' kez sorgulandı' : 'henüz sorgulanmadı'}</small></span><span class="mk">${v.ivote === s.id ? '✓' : ''}</span></button>`; }).join('')}</div>`;
    else if (P.tab === 'sorgu') body = `<div class="secret">SORGU ODASI</div>${v.interro.map(([s, n]) => `<div class="pcard"><h4>${sus(s).ic} ${esc(sus(s).ad)}</h4><span class="type">"${esc(V.ifade[s][n])}"</span></div>`).join('')}`;
    else body = dosyaHtml(v);
    body += readyBtn(v.ph === 'round' ? 'Tartıştık, sorguya geçelim ✋' : 'Devam edelim ✋');
  }
  else if (v.ph === 'accuse') {
    if (v.locked) body = `<div class="center"><div class="ic">🔒</div><h2>Suçlaman kilitlendi</h2><div class="muted">Diğer dedektifler bekleniyor…</div></div>`;
    else {
      tabs = tabbar([['karar', '⚖️ Suçlama'], ['ipucu', '🔒 İpuçlarım'], ['dosya', '📁 Dosya']]);
      if (P.tab === 'ipucu') body = cardsHtml(v); else if (P.tab === 'dosya') body = dosyaHtml(v);
      else { P.tab = 'karar'; body = V.sorular.map(q => `<div class="qh">${esc(q.t)} <small class="muted">(${q.p} puan)</small></div>` + (q.sec === 'supheli'
        ? `<div class="slist">${SUS.map(s => `<button class="sbtn ${v.final.katil === s.id ? 'on' : ''}" data-f="${q.k}" data-v="${s.id}"><span class="ic">${s.ic}</span><b>${esc(s.ad)}</b></button>`).join('')}</div>`
        : q.sec.map((t, i) => `<button class="opt ${v.final[q.k] === i ? 'on' : ''}" data-f="${q.k}" data-v="${i}">${esc(t)}</button>`).join(''))).join('')
        + `<button class="btn readybtn" id="lock" ${V.sorular.every(q => v.final[q.k] !== undefined) ? '' : 'disabled'}>🔒 Suçlamamı kilitle</button>`; }
    }
  }
  else if (v.ph === 'reveal') {
    if (v.step === 0) body = `<div class="center"><div class="ic">⚖️</div><h2>Kararlar TV'de</h2><div class="muted">Bakalım ekip haklı mı…</div></div>`;
    else { const c = V.cozum[v.step - 1]; body = `<div class="center" style="padding-top:4vh"><div class="ic">${c.ic}</div><h2>${esc(c.t)}</h2></div><div class="pcard">${c.x}</div>`; }
  }
  else if (v.ph === 'end') body = `<div class="center"><div class="ic">${v.my === maxScore ? '🏅' : v.my >= 3 ? '🔎' : '🕯️'}</div><h2>${v.my} / ${maxScore} puan</h2><div class="muted">${v.rank ? v.rank + '. sıradasın' : ''}</div></div>`;
  app.innerHTML = `<div class="ph">${head}${body}</div>${tabs}`;
  const $ = id => document.getElementById(id);
  document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { if (P.tab === 'ipucu') markSeen(v); P.tab = b.dataset.tab; renderPhone(); });
  document.querySelectorAll('[data-iv]').forEach(b => b.onclick = () => { psend({ t: 'ivote', sid: b.dataset.iv }); vibrate(30); });
  document.querySelectorAll('[data-note]').forEach(b => b.onclick = () => { const s = b.dataset.note, cyc = { '': 't', t: 's', s: '' }; P.notes[s] = cyc[P.notes[s] || '']; localStorage.setItem('gd_notes', JSON.stringify(P.notes)); renderPhone(); });
  document.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { const k = b.dataset.f, val = k === 'katil' ? b.dataset.v : +b.dataset.v; v.final[k] = val; psend({ t: 'final', k, v: val }); renderPhone(); });
  if ($('ready')) $('ready').onclick = () => { psend({ t: 'ready', v: !v.ready }); vibrate(30); };
  if ($('lock')) $('lock').onclick = () => psend({ t: 'lock' });
  if ($('edit')) $('edit').onclick = () => { try { P.conn && P.conn.close(); P.peer && P.peer.destroy(); } catch (e) {} P.joined = false; P.conn = null; clearTimeout(P.retry); joinForm(); };
}

// ---------- başlat ----------
const kod = Q.get('kod');
if (kod) phoneStart(kod); else landing();
})();
