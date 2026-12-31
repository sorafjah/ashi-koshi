import { CFG, VERSION } from './cfg.js?v=2026-12-31a';
import { EX, byId } from './ex.js?v=2026-12-31a';
import { LINES } from './lines.js?v=2026-12-31a';
import { R } from './text.js?v=2026-12-31a';
import { makeStage } from './stage.js?v=2026-12-31a';
import { COACHES } from './coach.js?v=2026-12-31a';
import { buildPlan, depth, ease, estimate, E2 } from './plan.js?v=2026-12-31a';
import * as Au from './audio.js?v=2026-12-31a';
const $ = (i) => document.getElementById(i), html = (e, s) => { if (e._h !== s) { e._h = s; e.innerHTML = s; } };
const A = Au.A, st = { ...CFG.start }, G = { mode: 'load', list: ['wide'], P: [], i: 0, base: 0, pt: 0, frames: 0, done: null, preview: 'wide', cam: 0, paused: false, scrub: null };
const KEY = 'ashikoshi';
const store = { get() { if (!CFG.SAVE) return {}; try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }, set(o) { if (CFG.SAVE) try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* 記録できない設定でも 運動はできる */ } } };
const day = (n = 0) => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

const S = makeStage($('view'));
// 先生ごとの声（coach.js）。おじさんは 声を出さず 吹き出しで話す
const voice = () => COACHES[st.coach].voice || st.voice;
const mute = () => voice() === 'none';
let talk = null;   // 吹き出しに 出している言葉 { k, until }
function say(k, sec) { talk = k ? { k, until: sec ? performance.now() + sec * 1000 : 0 } : null; }
function bubble() {
  const b = $('bubble'); if (talk && talk.until && performance.now() > talk.until) talk = null;
  const h = talk && mute() && S.coach === st.coach && ($('over').hidden || $('over').classList.contains('low')) && S.head();
  if (!h) { b.hidden = true; return; }
  b.hidden = false; html(b, R(LINES[talk.k])); b.classList.toggle('count', /^(n\d|k\d|go)/.test(talk.k));
  // 横向きでは、右の板（えらぶ画面・運動中・おわり）に かぶせない
  const panel = innerWidth > innerHeight && (G.mode === 'home' ? document.querySelector('.panel') : G.mode === 'play' ? document.querySelector('#play footer') : document.querySelector('#over .box'));
  const W = panel ? panel.getBoundingClientRect().left : innerWidth, H = innerHeight; b.style.maxWidth = Math.min(300, W - 16, innerWidth > innerHeight && H < 600 ? 230 : innerWidth * 0.78) + 'px';
  const bw = b.offsetWidth, bh = b.offsetHeight, lie = S.clip === 'HipLift', top = G.mode === 'play' ? $('ttl').getBoundingClientRect().bottom + 4 : 6;
  const low = W > H && H < 600 && !lie, side = low && h[0] - 46 - bw > 6, other = low && !side && h[0] + 46 + bw < W - 6;   // 横向きの低い画面では 顔の左（せまければ 右）に出す
  let x, y; if (side || other) { x = side ? h[0] - 46 - bw : h[0] + 46; y = Math.max(top, h[1] - bh / 2); }
  else { y = Math.max(top, h[1] - bh - (lie ? 40 : 26)); x = Math.max(8, Math.min(W - bw - (y < 58 && W === innerWidth ? 58 : 8), h[0] - bw / 2)); b.style.setProperty('--tail', Math.max(18, Math.min(bw - 18, h[0] - x)) + 'px'); }
  b.classList.toggle('right', side); b.classList.toggle('left', other); b.classList.toggle('down', !side && !other); b.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
}
const show = (m) => { G.mode = m; document.body.dataset.mode = m; $('home').hidden = m !== 'home'; $('play').hidden = m !== 'play'; $('ver').hidden = m === 'play'; layout(true); };
const dip = () => { const d = $('dip'); d.getAnimations().forEach((a) => a.cancel()); d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: 'ease-out' }); };

// ── 画面の空いている所を カメラに伝える
function layout(snap) {
  S.size(); const W = innerWidth, H = innerHeight, land = W > H; let x = 0, y = 0, w = W, h = H;
  if (G.mode === 'home') { const p = document.querySelector('.panel').getBoundingClientRect(); if (land) w = p.left; else h = p.top; y = 8; h -= 14; if (mute()) { y += 56; h -= 56; } }
  else if (G.mode === 'play') { const f = document.querySelector('#play footer').getBoundingClientRect(), hd = $('ttl').getBoundingClientRect(); y = Math.min(hd.bottom + 6, H * 0.3); if (land) { w = f.left - ($('ring').hidden ? 84 : $('ring').offsetWidth + 20); h = H - y - 14; } else { h = f.top - y - (byId(G.exId) && byId(G.exId).side ? 46 : 14); w = W - (item() && ['rest', 'hold'].includes(item().k) ? $('ring').offsetWidth + 6 : $('ball').offsetWidth + 14); }
    if (mute() && !(land && H < 600)) { y += 52; h -= 52; }
    const rail = $('rail'); rail.style.top = y + 36 + 'px'; rail.style.height = Math.max(90, h - 60) + 'px'; $('ring').style.top = y + h * 0.4 + 'px'; }
  S.rect = [x / W, y / H, w / W, Math.max(60, h) / H]; if (snap) look(true);
}
const CAMS = [['見やすい向き', null], ['正面から', 0], ['横から', 90]];
let lookNow = '';
function look(snap) {
  if (G.mode === 'done') return;
  const it = G.mode === 'play' ? G.P[G.i] : null, ex = it ? it.ex : byId(G.preview) || EX[0]; let a = ex.view, box = ex.box, e = ex.elev || 4;
  if (it && (it.k === 'rest' || it.k === 'end' || it.k === 'cool')) { a = 8; box = it.k === 'rest' ? [0, 0.86, 0, 0.9, 1.8, 0.5] : [0, 0.95, 0, 1.7, 2.05, 0.5]; e = 4; }
  else if (G.mode === 'play' && CAMS[G.cam][1] !== null) { a = CAMS[G.cam][1]; if (ex.lie) e = a === 0 ? 24 : 6; }
  const key = [a, e, box].join(); if (key !== lookNow || snap) { lookNow = key; S.look(a, box, e, snap); }
}

// ── 姿勢
function poseEx(ex, side, u) { S.panel.visible = !!ex.wall; S.pose(ex.clip[side] || ex.clip[0], u); }
let lastPose = '';
function posed(key) { if (key !== lastPose) { if (lastPose) dip(); lastPose = key; return true; } return false; }
function drawPose(now) {
  let k, f; const it = G.mode === 'play' ? G.P[G.i] : null, idle = (c) => { k = c; f = () => { S.panel.visible = false; S.pose(c, now); }; };
  if (!it || G.mode !== 'play') {
    const ex = byId(G.preview); if (G.mode === 'home' && ex) { const p = 4.8 + 1.2, n = Math.floor(now / p), x = now % p, s = ex.clip[1] ? n % 2 : 0; k = ex.id + (ex.swap ? s : ''); f = () => poseEx(ex, s, ex.hold ? ease(Math.min(1, x / 1.5)) * (x > 5 ? 1 - ease((x - 5) / 1) : 1) : x < 4.8 ? depth(x, 4.8) : 0); } else idle('Idle_Loop');
  } else {
    const x = G.pt - it.t, ex = it.ex, sd = it.side || 0;
    if (it.k === 'rest' || it.k === 'end') idle(it.k === 'end' ? 'Idle_Talking_Loop' : x < 5 ? 'Idle_Talking_Loop' : 'Idle_Loop');
    else if (it.k === 'cool') { k = 'Stretch'; f = () => { S.panel.visible = false; S.pose('Stretch', Math.min(9.99, x)); }; }
    else {
      k = ex.id + (ex.swap ? sd : ''); let u = 0, s = sd;
      if (it.k === 'rep') u = depth(x, it.d); else if (it.k === 'gap') s = it.nextSide;
      else if (it.k === 'down') u = ease(x / it.d); else if (it.k === 'hold') u = 1; else if (it.k === 'up') u = 1 - ease(x / it.d);
      else if (it.k === 'intro' && x > 1.6) { const c = 4.8, y = x - 1.6; u = ex.hold ? ease(y / 2.4) * (x > it.d - 1.4 ? 1 - ease((x - it.d + 1.4) / 1.3) : 1) : y + c <= it.d - 1.6 + c && Math.floor(y / c) * c + c <= it.d - 1.6 ? depth(y % c, c) : 0; if (ex.alt) s = Math.floor(y / c) % 2; }
      f = () => poseEx(ex, s, u); G.u = u;
    }
  }
  posed(k); f();
}

// ── 進行
const item = () => G.P[G.i];
function jump(i, off = 0) { Au.hush(); G.i = i; G.base = clock() - (G.P[i].t + off); G.pt = G.P[i].t + off; G.said = new Set(); G.P.forEach((p, n) => { if (n < i) return; }); for (const [n, v] of G.P[i].voice.entries()) if (v[1] < off - 0.02) G.said.add(i + ':' + n); for (const [n, v] of G.P[i].beats.entries()) if (v[0] < off - 0.02) G.said.add(i + 'b' + n); hud(true); }
const clock = () => Au.now();
function schedule() {
  for (let i = G.i; i < G.P.length && G.P[i].t < G.pt + 0.45; i++) {
    const it = G.P[i];
    it.voice.forEach((v, n) => { const id = i + ':' + n, at = it.t + v[1]; if (!G.said.has(id) && at < G.pt + 0.4) { G.said.add(id); Au.say(voice(), v[0], G.base + at, !!v[2]); G.caps.push([at, v[0], at + Au.vlen(voice(), v[0])]); } });
    it.beats.forEach((q, n) => { const id = i + 'b' + n, at = it.t + q[0]; if (!G.said.has(id) && at < G.pt + 0.4) { G.said.add(id); Au.beat(G.base + at, q[1], it.rep || 0, CFG.beat[st.tempo]); } });
  }
}
function step() {
  G.pt = clock() - G.base; let ch = false;
  while (G.i < G.P.length && G.pt >= item().t + item().d) { finishItem(item()); if (G.i === G.P.length - 1) { finish(true); return; } G.i++; ch = true; }
  schedule(); if (ch) hud(true);
}
function finishItem(it) {
  const r = G.done, x = r.ex[it.ex && it.ex.id] || (it.ex && (r.ex[it.ex.id] = { reps: 0, sec: 0 }));
  if (it.k === 'rep') { r.reps++; x.reps++; } if (it.k === 'hold') { r.hold += it.d; x.sec += it.d; } if (['rep', 'gap', 'down', 'hold', 'up', 'count', 'swap', 'setend'].includes(it.k)) r.sec += it.d;
}
async function start() {
  if (!G.list.length || G.busy) return; G.busy = true; const b = $('go'); b.disabled = true; html(b, 'よみこみ中…'); A.music = st.music;
  await Au.unlock(); wake(); let ok = true; try { await Au.loadVoice(voice()); } catch (e) { ok = false; }
  b.disabled = false; G.busy = false; if (!ok) { home(); modal(`<h2>${R('声を読みこめませんでした')}</h2><p>${R('通信の通じる場所で、もう一回 押してください。')}</p>${btn('とじる')}`); return; }
  G.P = buildPlan(G.list, st, (k) => Au.vlen(voice(), k)); G.done = { reps: 0, hold: 0, sec: 0, ex: {} }; G.caps = []; G.paused = false; G.exId = G.P[0].ex.id; lastPose = ''; say(); show('play'); jump(0); look(true);
}
// とちゅうから もどるときは、その回の はじめから。3つ数えてから 動きだす
function pause(auto) {
  if (G.mode !== 'play' || G.paused || G.i >= G.P.length) return; G.paused = true; Au.hush(); G.pausePt = G.pt; if (auto !== 'quiet') openPause();
}
function resume() {
  close(); if (!G.paused) return; G.paused = false; Au.unlock().then(() => {
    let i = G.i, it = item(), off = G.pausePt - it.t; if (it.k === 'gap') { i++; it = G.P[i]; }
    G.caps = []; G.P = G.P.filter((p, n) => { if (p.k === 'resume' && n < i) { i--; return false; } return true; });
    if (['rep', 'hold', 'down', 'up', 'swap'].includes(it.k)) {
      const b = CFG.beat[st.tempo], ins = []; const base = { ex: it.ex, ei: it.ei, set: it.set, side: it.side, rep: it.rep, n: it.n };
      ins.push({ ...base, k: 'resume', d: 4 * b, voice: [['k3', 0, 1], ['k2', b, 1], ['k1', 2 * b, 1], ['go', 3 * b, 1]], beats: [0, 1, 2, 3].map((x) => [x * b, x]) });
      if (it.k === 'hold' && off > 1) {   // がまんは のこりの秒だけ
        ins.push({ ...base, k: 'down', d: 2 * b, voice: [['n1', 0, 1], ['n2', b, 1]], beats: [[0, 0], [b, 1]] });
        const rest = Math.max(3, Math.ceil(it.d - off)); G.done.hold += it.d - rest; it.voice = it.voice.filter((v) => v[1] >= it.d - rest).map((v) => [v[0], v[1] - it.d + rest, v[2]]); it.d = rest;
      }
      G.P.splice(i, 0, ...ins); retime(); jump(i);
    } else jump(i, ['rest', 'end', 'cool'].includes(it.k) ? Math.max(0, off) : 0);
  });
}
function retime() { let t = 0; for (const p of G.P) { p.t = t; t += p.d; } }
function skip() {
  const it = item(); if (it.k === 'rest' || it.k === 'intro' || it.k === 'cool') { Au.hush(); if (G.i === G.P.length - 1) finish(true); else { G.caps = []; jump(G.i + 1); } }
}
function more() { const it = item(); if (it.k !== 'rest') return; const x = G.pt - it.t, left = it.d - x; it.d += 10; it.voice.forEach((v) => { if (v[1] >= x) v[1] += 10; }); if (left <= 10) it.voice = it.voice.filter((v) => v[0] !== 'r10'); retime(); Au.hush(); G.caps = []; jump(G.i, x); }
function finish(all) {
  Au.hush(); G.paused = false; const d = G.done, any = d.reps || d.hold >= 1; let rec = store.get();
  if (any) { rec.d = rec.d || {}; const t = rec.d[day()] || { r: 0, s: 0 }; t.r += d.reps; t.s += Math.round(d.sec); rec.d[day()] = t; store.set(rec); }
  if (!all && !any) { home(); return; }
  if (!all) { Au.say(voice(), E2, clock() + 0.1); } say(all ? G.P[G.P.length - 1].voice[0][0] : E2, 8); sfxWin(); show('done'); lookNow = ''; S.look(8, [0, 0.95, 0, 1.5, 2, 0.5], 4, true); G.t0 = clock(); lastPose = '';
  const min = Math.floor(d.sec / 60), sec = Math.round(d.sec % 60), names = Object.keys(d.ex).filter((k) => d.ex[k].reps || d.ex[k].sec);
  over(`<div class="box"><h2>${R(all ? 'さいごまで、やりきりました！' : 'ここまでの分も、りっぱな一回です。')}</h2>
    <div class="res">${d.reps ? `<div><b>${d.reps}</b>${R('回')}</div>` : ''}${d.hold >= 1 ? `<div><b>${Math.round(d.hold)}</b>${R('秒')} キープ</div>` : ''}<div><b>${min}:${String(sec).padStart(2, '0')}</b>${R('動いた時間')}</div></div>
    <p class="c">${names.map((k) => byId(k).name).join('、')}</p>${CFG.SAVE ? `<p class="c" id="lg2">${logText()}</p>` : ''}
    <div class="row"><button class="sub" data-a="again">もう${R('一回')}</button><button class="big" data-a="home">おわる</button></div></div>`, 'low'); layoutDone();
}
const sfxWin = () => { if (A.manual === null) Au.sfx.win(); };
function layoutDone() { S.size(); const b = document.querySelector('#over .box').getBoundingClientRect(), l = innerWidth > innerHeight; S.rect = l ? [0, 0.04, b.left / innerWidth, 0.92] : [0, 0.03, 1, Math.max(0.2, b.top / innerHeight - 0.05)]; }
function home() { Au.hush(); say(); close(); lastPose = ''; if (!G.list.length) G.list = [G.preview || 'wide']; G.preview = G.list[0]; drawHome(); show('home'); unwake(); }

// ── 画面：運動中
function hud(force) {
  const it = item(); if (!it) return; const x = G.pt - it.t, ex = it.ex;
  if (force) {
    G.exId = ex.id; const rest = it.k === 'rest', free = rest || it.k === 'cool' || it.k === 'end';
    html($('ttl'), rest ? `${R('休けい')}<small>${it.newEx ? R('次は ') + ex.name : R('次は ') + it.set + 'セットめ'}</small>` : it.k === 'cool' ? R('さいごに 伸び') : it.k === 'end' ? 'おつかれさま' : `${ex.name}<small>${it.set} / ${st.sets}セット</small>`);
    const rep = it.k === 'gap' ? it.rep + 1 : it.rep; let r = '';
    if (['rep', 'gap'].includes(it.k) || (it.k === 'resume' && it.rep)) r = `${rep}<small> / ${it.n}${R('回')}</small>`; else if (rest) r = ''; else if (ex.hold && ['count', 'down', 'hold', 'up', 'intro', 'resume'].includes(it.k)) r = `${st.hold}<small>${R('秒')} キープ</small>`; else if (['count', 'swap', 'intro'].includes(it.k)) r = `${st.reps}<small>${R(ex.swap ? '回ずつ' : ex.alt ? '回・左右こうご' : '回')}</small>`;
    html($('rep'), r); $('rep').style.display = r ? '' : 'none';
    const sd = it.k === 'gap' ? it.nextSide : it.side; html($('side'), !free && ex.side && it.k !== 'setend' && !(it.k === 'intro' && ex.alt) ? R(ex.side[sd || 0]) : '');
    $('skip').hidden = !(rest || it.k === 'intro' || it.k === 'cool'); $('more').hidden = !rest; $('cam').hidden = free; html($('cam'), R(CAMS[G.cam][0]));
    $('rail').hidden = !['rep', 'gap', 'down', 'up', 'count', 'resume'].includes(it.k); $('ring').hidden = !(rest || it.k === 'hold'); document.querySelector('.btns').classList.toggle('four', rest); layout(false); look(false);
  }
  // 声の字幕
  let c = null; for (const q of G.caps) if (q[0] <= G.pt + 0.02 && G.pt < q[2] + 1.4) c = q; if (G.caps.length > 40) G.caps.splice(0, 20);
  const small = c && /^(n\d|k\d)$/.test(c[1]); const b = CFG.beat[st.tempo], up = ex.up;
  const quiet = mute(); if (quiet) say(c && c[1]);
  let cap = c && !small && !quiet ? R(LINES[c[1]]) : '';
  if (it.k === 'rep' || it.k === 'down' || it.k === 'up') { const first = it.k === 'down' || (it.k === 'rep' && x < it.d / 2); cap = R((first ? !up : up) ? '下げる' : '上げる'); }
  html($('cap'), `<span>${cap}</span>`);
  const ball = $('ball');
  if (it.k === 'rep' || it.k === 'down' || it.k === 'up') { const n = Math.min(3, Math.floor(x / b + 0.0001) + (it.k === 'up' ? 2 : 0)), first = n < 2, u = it.k === 'rep' ? depth(x, it.d) : it.k === 'down' ? ease(x / it.d) : 1 - ease(x / it.d); ball.style.top = (up ? 1 - u : u) * 100 + '%'; html(ball, String(n + 1)); ball.className = (first ? !up : up) ? '' : 'up'; }
  else { ball.style.top = up ? '100%' : '0%'; ball.className = 'q'; html(ball, it.k === 'count' || it.k === 'resume' ? String(['3', '2', '1', 'GO'][Math.min(3, Math.floor(x / b))]) : ''); ball.style.fontSize = ball.textContent === 'GO' ? '22px' : ''; }
  if (!$('ring').hidden) { const left = Math.max(0, it.d - x); $('arc').style.strokeDashoffset = 100 * (1 - left / it.d); html($('num'), `<small>のこり</small>${Math.ceil(left - 0.001)}<small>${R('秒')}</small>`); }
}

// ── 画面：えらぶ
const DICE = '<svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="23" fill="#fff"/><g stroke="#1f2b47" stroke-width="2"><path d="M26 26V3A23 23 0 0 1 44 11.7Z" fill="#0f87ab"/><path d="M26 26 48.4 31.1A23 23 0 0 1 36 46.7Z" fill="#d9482b"/><path d="M26 26 16 46.7A23 23 0 0 1 3.6 31.1Z" fill="#0f87ab"/><path d="M26 26 8 11.7A23 23 0 0 1 26 3Z" fill="#d9482b"/></g><circle cx="26" cy="26" r="5" fill="#1f2b47"/></svg>';
$('cards').innerHTML = EX.map((e) => `<button class="card" data-id="${e.id}" aria-pressed="false"><img src="img/${e.id}.webp?v=${VERSION}" alt=""><span>${e.name.replace('スプリット', 'スプリット<wbr>').replace('ワイド', 'ワイド<wbr>').replace('ウォール', 'ウォール<wbr>')}</span></button>`).join('') + `<button class="card dice" id="dice">${DICE}<span>ルーレット</span></button>`;
const VN = { oneesan: 'お姉さん', sasayaki: 'ささやき' };
function drawHome() {
  document.querySelectorAll('.card[data-id] img').forEach((i) => { const u = `img/${COACHES[st.coach].pre}${i.parentNode.dataset.id}.webp?v=${VERSION}`; if (i.getAttribute('src') !== u) i.src = u; });
  document.querySelectorAll('.card[data-id]').forEach((c) => { const n = G.list.indexOf(c.dataset.id); c.setAttribute('aria-pressed', n >= 0); c.classList.remove('lit'); const e = c.querySelector('em'); if (e) e.remove(); if (n >= 0 && G.list.length > 1) c.insertAdjacentHTML('afterbegin', `<em>${n + 1}</em>`); });
  const h = G.list.includes('wall'), o = G.list.some((x) => x !== 'wall'); html($('sum'), `<span>${R([o ? st.reps + '回' : '', h ? st.hold + '秒' : ''].filter(Boolean).join('・') || st.reps + '回')} × ${st.sets}セット、${R('休けい')}${st.rest}${R('秒')}</span><u>${R('設定を変える')}</u>`);
  $('go').disabled = !G.list.length; html($('go'), G.list.length ? `はじめる<small style="font-weight:400;font-size:.7em">　${R('約')}${estimate(G.list, st)}<ruby>分<rt>${/[134680]$/.test(estimate(G.list, st)) ? 'ぷん' : 'ふん'}</rt></ruby></small>` : R('運動を選んでください'));
  const l = logText(); $('log').hidden = !l; html($('log'), l);
}
const YOMI = ['', 'いちにち', 'ふつか', 'みっか', 'よっか', 'いつか', 'むいか', 'なのか', 'ようか', 'ここのか', 'とおか'];
const DAYS = (n) => (YOMI[n] ? `<ruby><b>${n}</b>日<rt>${YOMI[n]}</rt></ruby>` : `<b>${n}</b>${R('日')}`);
function logText() {
  const d = store.get().d; if (!d || !Object.keys(d).length) return ''; const w = Array.from({ length: 7 }, (_, i) => day(6 - i)), n = w.filter((k) => d[k]).length;
  return `<span class="wk">${w.map((k) => `<i class="${d[k] ? 'on' : ''}"></i>`).join('')}</span>${R('この1週間で')} ${DAYS(n)}　${R('合計')} ${DAYS(Object.keys(d).length)}`;
}
function toggle(id) { const n = G.list.indexOf(id); if (n >= 0) G.list.splice(n, 1); else { G.list.push(id); G.preview = id; } if (n >= 0 && G.list.length) G.preview = G.list[G.list.length - 1]; G.t0 = clock(); drawHome(); look(false); }
// ルーレット：だんだん ゆっくりになって 1つに止まる
let spinning = false;
function spin(add) {
  if (spinning) return; spinning = true; const cs = [...document.querySelectorAll('.card[data-id]')], pool = add ? EX.filter((e) => !G.list.includes(e.id)) : EX.filter((e) => EX.length < 2 || !(G.list.length === 1 && G.list[0] === e.id)); const hit = pool[Math.floor(Math.random() * pool.length)], to = EX.indexOf(hit), total = 14 + to; close();
  if (!add) { G.list = []; drawHome(); } $('go').disabled = true; sayUI('roul');
  let i = 0; const go = () => { cs.forEach((c, n) => c.classList.toggle('lit', n === i % 7)); Au.sfx.tick(i); if (i >= total) { setTimeout(() => { spinning = false; G.list.push(hit.id); G.preview = hit.id; G.t0 = clock(); drawHome(); look(false); if (A.ctx) Au.sfx.win(); sayUI('roul2'); if (G.mode === 'home') result(hit); }, 450); return; } i++; setTimeout(go, 55 + Math.pow(i / total, 3) * 330); }; go();
}
function sayUI(k) { if (mute()) { say(k, Math.max(2.5, Au.vlen('none', k) + 1)); return; } if (A.bufs[voice()] && A.ctx) { Au.hush(); Au.say(voice(), k, A.ctx.currentTime + 0.05); } }
function result(ex) {
  over(`<div class="box"><p class="c">${R('今日は…')}</p><h2>${ex.name}</h2><p class="c">${R('使う場所：' + ex.part)}</p><button class="big" data-a="start">これで はじめる</button><div class="row"><button class="sub" data-a="spin">もう${R('一回')} まわす</button>${G.list.length < 4 ? '<button class="sub" data-a="spin+">もう1つ ふやす</button>' : ''}</div><button class="sub" data-a="close">えらぶ${R('画面')}に もどる</button></div>`, 'low');
}

// ── かさねる画面
const btn = (t, a = 'close') => `<button class="big" data-a="${a}">${t}</button>`;
function over(h, cls = '') { $('home').style.visibility = cls ? 'hidden' : ''; const o = $('over'); o.className = 'veil ' + cls; o.innerHTML = h; o.hidden = false; const b = o.querySelector('.box'); if (b) b.scrollTop = 0; }
const modal = (h, c) => over(`<div class="box">${h}</div>`, c);
function close() { $('home').style.visibility = ''; $('over').hidden = true; $('over').innerHTML = ''; }
function openPause() { modal(`<h2>${R('一時停止中')}</h2><p class="c">${R('ひと休みしましょう。続けるときは、3つ数えてから始まります。')}</p>${btn('つづける', 'resume')}<div class="row"><button class="sub" data-a="stop">ここで おわる</button><button class="sub" data-a="help">${R('使いかた')}</button></div>`); }
const BODY = (x, y, s, sq) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="#1f2b47" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"><circle cx="0" cy="${sq ? -30 : -44}" r="6" fill="#1f2b47"/>${sq ? '<path d="M0-22V-4M-8-14H8M0-4-15-3-14 14M0-4 15-3 14 14"/>' : '<path d="M0-36V-14M-8-28H8M0-14-7 0-9 14M0-14 7 0 9 14"/>'}</g>`;
const FIG = [
  `<svg viewBox="0 0 104 78" aria-hidden="true"><rect x="6" y="8" width="27" height="29" rx="6" fill="#d5edf3" stroke="#1f2b47" stroke-width="3"/><rect x="39" y="8" width="27" height="29" rx="6" fill="#fff" stroke="#c9d5dc" stroke-width="3"/><rect x="6" y="43" width="27" height="29" rx="6" fill="#fff" stroke="#c9d5dc" stroke-width="3"/><g transform="translate(39 43) scale(.56)">${DICE.replace('<svg viewBox="0 0 52 52" aria-hidden="true">', '').replace('</svg>', '')}</g>${BODY(19.5, 28, .3)}${BODY(52.5, 28, .3, 1)}${BODY(19.5, 63, .3, 1)}<path d="M76 34l14 34 5-13 9-3z" fill="#1f2b47"/></svg>`,
  `<svg viewBox="0 0 104 78" aria-hidden="true"><rect x="5" y="26" width="17" height="31" rx="3" fill="#1f2b47"/><rect x="7.500" y="29" width="12" height="24" fill="#9fd0e6"/><path d="M2 62H102" stroke="#c9a884" stroke-width="4"/><path d="M30 69h36m-31-4-5 4 5 4m26-8 5 4-5 4" stroke="#53617c" stroke-width="2.500" fill="none"/>${BODY(84, 47, .9)}</svg>`,
  `<svg viewBox="0 0 104 78" aria-hidden="true">${BODY(22, 56, .82)}${BODY(80, 56, .82, 1)}<path d="M40 27h22m-7-6 7 6-7 6" stroke="#0f87ab" stroke-width="5" fill="none"/><path d="M62 47H40m7-6-7 6 7 6" stroke="#d9482b" stroke-width="5" fill="none"/><g font-family="sans-serif" font-weight="700" font-size="13" text-anchor="middle"><text x="51" y="17" fill="#0f87ab">1・2</text><text x="51" y="68" fill="#d9482b">3・4</text></g></svg>`,
];
const CRED = `<details class="cred"><summary>クレジット・このアプリについて</summary><p>${R('声：')}chibi-tts / chibi-runtime（Copyright 2026 Sakasegawa、simulacra-inc、Apache License 2.0）、Irodori-TTS（Aratako、MIT License）。「お${R('姉')}さん」「ささやき」は chibi-tts の${R('声')}の${R('追加')}${R('機能')}で${R('学習')}した${R('声')}で、AIによる${R('合成')}${R('音声')}です。青ジャージの${R('男性')}の${R('声')}は chibi-tts の「やまと」で、AIによる${R('合成')}${R('音声')}です。${R('録音')}は${R('制作者')}が${R('利用')}を${R('確認')}したものです。</p><p>3Dモデル：threejs モデル${R('置き場')}の「${R('運動のお手本')}トレーナー」（Blender で${R('作成')}）。${R('立つ')}・${R('話す')}${R('動き')}は Quaternius「Universal Animation Library」（CC0）。パーカーの${R('女性')}、青ジャージの${R('男性')}、黒スーツのおじさんは threejs モデル${R('置き場')}のモデルをもとにしています。</p><p>${R('表示')}：three.js（MIT License）</p></details>`;
function openHelp(first) {
  G.helpFirst = first; const play = G.mode === 'play';
  modal(`<p class="c app">${R('筋トレしよう')}</p><h2>${R('使いかた')}</h2><div class="how"><div>${FIG[0]}<p>${R('やりたい運動を選びます。いくつでも選べます。迷ったらルーレット。')}</p></div><div>${FIG[1]}<p>${R('画面を立てて置き、体ぜんぶが動かせる広さまで離れます。')}</p></div><div>${FIG[2]}<p>${R('「1、2」で下げて「3、4」で上げます。声とお手本に合わせましょう。')}</p></div></div>
  <ul><li>${R('先生は「設定を変える」で、お姉さん、パーカーの女性、青ジャージの男性、黒スーツのおじさんから選べます。おじさんは、吹き出しで話します。')}</li><li>${R('先生は鏡のように動きます。画面と同じ側の足を動かしてください。')}</li><li>${R('ヒップリフトとカーフレイズは「1、2」で上げて「3、4」で下げます。')}</li><li>${R('音が出ないときは、スマホの消音を切ってください。')}</li><li>${R('続けた日の記録は、この端末の中だけに残ります。')}</li></ul>
  <div class="stick">${btn(play ? 'つづける' : 'はじめる', play ? 'resume' : 'enter')}</div>${CRED}`);
}
const SEG = (k, o) => `<div class="seg${o.length > 3 ? ' two' : ''}" role="group">${o.map(([v, t]) => `<button data-seg="${k}" data-v="${v}" aria-pressed="${String(st[k]) === String(v)}">${R(t)}</button>`).join('')}</div>`;
const STEP = (k, u) => { const a = CFG[k], i = a.indexOf(st[k]); return `<div class="step"><button data-step="${k}" data-d="-1" aria-label="へらす" ${i <= 0 ? 'disabled' : ''}>−</button><b>${st[k]}${R(u)}</b><button data-step="${k}" data-d="1" aria-label="ふやす" ${i >= a.length - 1 ? 'disabled' : ''}>＋</button></div>`; };
function openSet() {
  const y = ($('over').querySelector('.box') || {}).scrollTop || 0;
  modal(`<h2>${R('設定')}</h2><div class="set">
  <div><label>${R('先生')}</label>${SEG('coach', Object.entries(COACHES).map(([k, c]) => [k, c.name]))}</div>
  <div><label>${R('回数')}<small>${R('前後に開くスクワットは左右それぞれ')}</small></label>${STEP('reps', '回')}</div><div><label>セット${R('数')}</label>${STEP('sets', 'セット')}</div><div><label>${R('休けい')}</label>${STEP('rest', '秒')}</div><div><label>ウォールシット<small>${R('がまんする長さ')}</small></label>${STEP('hold', '秒')}</div>
  <div><label>${R('声')}</label>${mute() ? `<p>${R('なし（吹き出しで話します）')}</p>` : COACHES[st.coach].voice ? `<p>${R('男の人の声')}</p>` : SEG('voice', [['oneesan', 'お姉さん'], ['sasayaki', 'ささやき']])}</div><div><label>${R('数える速さ')}</label>${SEG('tempo', [['slow', 'ゆっくり'], ['mid', 'ふつう'], ['fast', 'はやめ']])}</div><div><label>${R('音楽')}</label>${SEG('music', [[true, 'あり'], [false, 'なし']])}</div><div><label>${R('さいごの伸び')}</label>${SEG('cool', [[true, 'あり'], [false, 'なし']])}</div></div><div class="stick">${btn(R('決める'), 'setok')}</div>`); $('over').querySelector('.box').scrollTop = y;
}
$('over').addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a; if (b.dataset.seg) { const k = b.dataset.seg, v = b.dataset.v; if (k === 'coach') { await coach(v); if (!$('over').hidden && $('over').querySelector('.set')) openSet(); return; } st[k] = v === 'true' ? true : v === 'false' ? false : v; openSet(); if (k === 'voice') { await Au.unlock(); try { await Au.loadVoice(v); if (st.voice === v) sayUI('g17'); } catch (x) { /* 始めるときに もう一回 読みこむ */ } } return; }
  if (b.dataset.step) { const k = b.dataset.step, l = CFG[k]; st[k] = l[Math.max(0, Math.min(l.length - 1, l.indexOf(st[k]) + +b.dataset.d))]; openSet(); Au.sfx.tap(); return; }
  if (a === 'enter') { close(); Au.unlock().then(() => Au.loadVoice(voice())).then(() => { if (!G.greeted) { G.greeted = true; sayUI('hello'); } }).catch(() => 0); }
  if (a === 'close') { close(); if (G.mode === 'done') home(); } if (a === 'setok') { if (G.busy) return; close(); drawHome(); if (G.newCoach) { G.newCoach = false; sayUI('hello'); } } if (a === 'help') openHelp(false); if (a === 'resume') resume(); if (a === 'stop') { finish(false); }
  if (a === 'home') home(); if (a === 'again') { close(); start(); } if (a === 'start') { close(); start(); } if (a === 'spin') spin(false); if (a === 'spin+') spin(true);
});
// 先生を切りかえる。モデルの読みこみに 失敗したら 元の先生のまま
async function coach(id) {
  if (G.busy || id === st.coach) return; const old = st.coach; G.busy = true; st.coach = id; say(); Au.hush(); openSet(); html($('wait'), 'よみこみ中…'); $('wait').hidden = false;
  try { await Au.unlock(); await S.use(id); await Au.loadVoice(voice()); }
  catch (err) { st.coach = old; await S.use(old).catch(() => 0); G.busy = false; $('wait').hidden = true; modal(`<h2>${R('先生を読みこめませんでした')}</h2><p>${R('通信の通じる場所で、もう一回 押してください。')}</p>${btn('とじる')}`); return; }
  G.busy = false; $('wait').hidden = true; lastPose = ''; G.t0 = clock(); G.newCoach = true; drawHome(); layout(true);
}
$('cards').addEventListener('click', (e) => { const c = e.target.closest('.card'); if (!c || spinning) return; Au.unlock().then(() => { if (c.id === 'dice') spin(false); else { Au.sfx.tap(); } }); if (c.id !== 'dice') toggle(c.dataset.id); });
$('sum').onclick = () => { Au.unlock(); if (!spinning) openSet(); }; $('go').onclick = start; $('pause').onclick = () => pause(); $('skip').onclick = skip; $('more').onclick = more;
$('end').onclick = () => { pause('quiet'); modal(`<h2>${R('ここで終わりますか？')}</h2>${btn('つづける', 'resume')}<button class="sub" data-a="stop">おわる</button>`); };
$('cam').onclick = () => { G.cam = (G.cam + 1) % 3; hud(true); };
$('help').onclick = () => { if (spinning) return; if (G.mode === 'play') pause('quiet'); if (G.mode === 'done') return; openHelp(false); };
html($('pause'), R('一時停止')); html($('end'), 'おわる'); html($('skip'), 'とばす'); html($('more'), `＋10${R('秒')}`); $('ver').textContent = 'v' + VERSION;

// ── スマホ：拡大・スクロール・スリープを防ぐ
document.addEventListener('gesturestart', (e) => e.preventDefault()); document.addEventListener('dblclick', (e) => e.preventDefault());
document.addEventListener('touchmove', (e) => { const b = e.target.closest && e.target.closest('.box'); if (e.touches.length > 1 || !b || b.scrollHeight <= b.clientHeight) e.preventDefault(); }, { passive: false });
let lt = 0, lx = 0, ly = 0; document.addEventListener('touchend', (e) => { const n = Date.now(), q = e.changedTouches[0]; if (n - lt < 300 && Math.hypot(q.clientX - lx, q.clientY - ly) < 30) { e.preventDefault(); const b = e.target.closest && e.target.closest('button,summary'); if (b && !b.disabled) b.click(); } lt = n; lx = q.clientX; ly = q.clientY; }, { passive: false });
let wl = null; async function wake() { try { if (!wl && navigator.wakeLock) { wl = await navigator.wakeLock.request('screen'); wl.addEventListener('release', () => { wl = null; }); } } catch (e) { /* 使えない端末もある */ } } function unwake() { if (wl) wl.release().catch(() => 0); }
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); else if (G.mode === 'play') wake(); });
addEventListener('keydown', (e) => { if (e.repeat) return; const o = !$('over').hidden; if (e.code === 'Space' && G.mode === 'play') { e.preventDefault(); if (document.activeElement) document.activeElement.blur(); if (G.paused) resume(); else pause(); } else if (e.code === 'Escape' && G.mode === 'play' && !o) $('end').click(); else if (e.key === 'c' && G.mode === 'play') $('cam').click(); });
addEventListener('resize', () => { if (G.mode === 'done') layoutDone(); else layout(true); });

// ── くり返し
let last = null, stuck = 0;
function frame(dt) {
  G.frames++;
  if (G.mode === 'play' && !G.paused) { // 電話などで音の時計が止まったら、いったん止める
    if (A.ctx && A.manual === null && !Au.running()) { if ((stuck += dt) > 0.6 && A.ctx.state === 'interrupted') { stuck = 0; pause(); } } else stuck = 0;
    step();
  }
  if (G.mode === 'play' && G.i < G.P.length) hud(false);
  const t = G.mode === 'play' ? G.pt : Math.max(0, clock() - (G.t0 || 0));
  // 音が耳に届くまでの おくれの分だけ、動きも待たせる
  const keep = G.pt; if (G.mode === 'play' && A.manual === null) { const it = item(), q = G.pt - Au.latency(); G.pt = Math.max(it.t, q); }
  drawPose(t); G.pt = keep; look(false); S.alive(t, G.paused ? 0 : dt, ['HipLift', 'WallSit'].includes(S.clip)); S.update(dt); S.render(); bubble();
}
function loop(ms) { requestAnimationFrame(loop); if (A.manual !== null && !G.live) return; const dt = last === null ? 0 : Math.min(1 / 30, (ms - last) / 1000); last = ms; if (G.mode !== 'load') frame(dt); }
window.__game = { state: G, set: st, stage: S, audio: Au, ex: EX, CFG, camera: S.camera, entities: [S],
  api: { tick(n, dt = 1 / 60) { if (A.manual === null) A.manual = Au.now(); for (let i = 0; i < n; i++) { A.manual += dt; if (i === n - 1) frame(dt); else if (G.mode === 'play' && !G.paused) step(); } }, state: () => ({ mode: G.mode, i: G.i, k: item() && item().k, pt: G.pt, u: G.u, paused: G.paused, rep: item() && item().rep }), start, pause, resume, skip, toggle, spin, jump, home } };
Object.defineProperty(window.__game, 'frames', { get: () => G.frames });
S.ready.then(() => { $('load').remove(); G.t0 = 0; drawHome(); show('home'); openHelp(true); Au.prefetch(voice()).catch(() => 0); requestAnimationFrame(loop); }).catch((e) => { console.error(e); $('load').innerHTML = '<p>よみこめませんでした。<br>もういちど ひらいてください。</p>'; });
