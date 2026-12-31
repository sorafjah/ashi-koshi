// 音。時計は AudioContext の時刻を使う（声と動きを 同じ時計で動かすため）
import { CFG, VERSION } from './cfg.js?v=2026-12-31a';
import { LINES } from './lines.js?v=2026-12-31a';
// 声の名前が 'none' のときは 音を出さず、吹き出しを読む長さだけを返す
const readLen = (k) => (/^(n\d|k\d|go)/.test(k) ? 0.8 : Math.min(/^(g\d|left|half|f_)/.test(k) ? 2.3 : 9, 0.6 + LINES[k].length * 0.12));
export const A = { ctx: null, bufs: {}, meta: null, shift: {}, manual: null, music: true };
let vg, mg, sg, live = [];
const comp = () => { const c = A.ctx.createDynamicsCompressor(); c.threshold.value = -8; c.ratio.value = 6; c.connect(A.ctx.destination); return c; };
let raw = {};
export function prefetch(v) { if (v === 'none') return Promise.resolve(); return raw[v] || (raw[v] = Promise.all([fetch(`voice/${v}.mp3?v=${VERSION}`).then((r) => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }), fetch(`voice/${v}.json?v=${VERSION}`).then((r) => r.json())]).catch((e) => { delete raw[v]; throw e; })); }
export async function unlock() {
  if (!A.ctx) {
    A.ctx = new (window.AudioContext || window.webkitAudioContext)(); const c = comp();
    [vg, mg, sg] = ['voice', 'music', 'sfx'].map((k) => { const g = A.ctx.createGain(); g.gain.value = CFG.vol[k]; g.connect(c); return g; });
  }
  if (A.ctx.state !== 'running') await Promise.race([A.ctx.resume().catch(() => 0), new Promise((r) => setTimeout(r, 700))]);
}
export async function loadVoice(v) {
  if (v === 'none' || A.bufs[v]) return; const [ab, m] = await prefetch(v);
  const buf = await new Promise((ok, ng) => { const p = A.ctx.decodeAudioData(ab.slice(0), ok, ng); if (p && p.catch) p.catch(ng); });
  // 端末によって mp3 の頭に すきまが付くので、頭の目印の音で ずれを測る
  const d = buf.getChannelData(0); let i = 0; const n = Math.floor(buf.sampleRate * 0.35); while (i < n && Math.abs(d[i]) < 0.35) i++;
  A.shift[v] = i < n ? i / buf.sampleRate - m.mark : 0; A.bufs[v] = { buf, m };
}
export const vlen = (v, k) => (v === 'none' ? readLen(k) : A.bufs[v] ? A.bufs[v].m.clips[k][1] : 1.5);
// 時計。音が動かない端末では ふつうの時計で進める
let perfBase = null;
export function now() {
  if (A.manual !== null) return A.manual;
  if (A.ctx && A.ctx.state === 'running') { perfBase = A.ctx.currentTime - performance.now() / 1000; return A.ctx.currentTime; }
  return performance.now() / 1000 + (perfBase || 0);
}
export const running = () => !A.ctx || A.ctx.state === 'running';
const lat = () => (A.ctx && (A.ctx.outputLatency || A.ctx.baseLatency)) || 0;
export const latency = () => Math.min(0.35, lat());     // 耳に届くまでの おくれ。動きのほうを この分だけ待たせる
// k の声を、声の立ち上がりが 時刻 t に来るように鳴らす
export function say(v, k, t, lead = false) {
  A.log.push([k, t]); const b = A.bufs[v]; if (!b || A.manual !== null) return;
  const [s, d, on] = b.m.clips[k], n = A.ctx.createBufferSource(); n.buffer = b.buf; n.connect(vg);
  let at = lead ? t - on : t, off = 0; const c = A.ctx.currentTime; if (at < c) { off = c - at; at = c; } if (off > d) return;
  n.start(at, Math.max(0, s + A.shift[v] + off), d - off); live.push(n); n.onended = () => { live = live.filter((x) => x !== n); };
}
A.log = [];
export function hush() { live.forEach((n) => { try { n.stop(); } catch (e) { /* もう止まっている */ } }); live = []; }
const tone = (g, f, t, d, type = 'sine', v = 0.5, f2) => { const o = A.ctx.createOscillator(), e = A.ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(v, t + 0.008); e.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(e); e.connect(g); o.start(t); o.stop(t + d + 0.02); if (g === mg) { live.push(o); o.onended = () => { live = live.filter((x) => x !== o); }; } };
export const sfx = {
  tap() { if (A.ctx) tone(sg, 620, A.ctx.currentTime, 0.07, 'triangle', 0.35); },
  tick(i) { if (A.ctx) tone(sg, 780 + (i % 2) * 120, A.ctx.currentTime, 0.05, 'triangle', 0.5); },
  win() { if (A.ctx) [523, 659, 784, 1047].forEach((f, i) => tone(sg, f, A.ctx.currentTime + i * 0.09, 0.4, 'triangle', 0.5)); },
  start() { if (A.ctx) tone(sg, 880, A.ctx.currentTime, 0.3, 'triangle', 0.5); },
};
// 伴奏：拍ごとに 低い太鼓、1拍目に 和音。下げる2拍と 上げる2拍で 音の高さを変えて、耳でも分かるようにする
const CH = [[220, 277.2, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7], [164.8, 207.7, 246.9]];
export function beat(t, i, n, b) {
  if (!A.ctx || !A.music || A.manual !== null) return; t = Math.max(t, A.ctx.currentTime);
  tone(mg, 120, t, 0.16, 'sine', 1.0, 48); if (i % 2) tone(mg, 1900, t, 0.03, 'square', 0.05); tone(mg, 1500, t + b / 2, 0.025, 'square', 0.04);
  if (i === 0 || i === 2) CH[(n * 2 + i / 2) % 4].forEach((f) => tone(mg, f * (i ? 2 : 1), t, b * 1.9, 'triangle', 0.16));
}
