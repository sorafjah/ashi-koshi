// 声と動きの予定表。すべて「時刻 t からの秒」で並べる。動きも声も この1本の予定表から出すので ずれない
import { CFG } from './cfg.js?v=2026-12-29c';
import { byId } from './ex.js?v=2026-12-29c';
const bag = {}; let last = '';
function pick(name, arr) { let b = bag[name]; if (!b || !b.length) { b = bag[name] = arr.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } if (b[b.length - 1] === last && b.length > 1) b.unshift(b.pop()); } return (last = b.pop()); }
const keys = (p, n) => Array.from({ length: n }, (_, i) => p + String(i + 1).padStart(2, '0'));
const G = keys('g', 20), F = (id) => [1, 2, 3, 4].map((i) => `f_${id}${i}`), SE = keys('s', 6), RA = keys('r', 4), RB = ['r05', 'r06', 'r07', 'r08'], H = keys('h', 9), E = ['e01', 'e02', 'e03'];
export const E2 = 'e04';

// items: { k, t, d, ex, set, rep, n, side, voice:[[鍵, 開始秒, 拍に合わせるか]], beats:[[秒, 何拍め]] }
export function buildPlan(list, st, len) {
  const b = CFG.beat[st.tempo], P = []; let t = 0;
  const add = (o) => { o.t = t; o.voice = o.voice || []; o.beats = o.beats || []; P.push(o); t += o.d; return o; };
  const L = (k) => len(k), fit = (s) => Math.max(CFG.gapBeats, Math.ceil((s + 0.12) / b)) * b;
  const chain = (ks, at = 0.15, gap = 0.3) => { const v = []; for (const k of ks) { v.push([k, at]); at += L(k) + gap; } return [v, at]; };
  const count = (base) => add({ ...base, k: 'count', d: 4 * b, voice: [['k3', 0, 1], ['k2', b, 1], ['k1', 2 * b, 1], ['go', 3 * b, 1]], beats: [0, 1, 2, 3].map((i) => [i * b, i]) });
  list.forEach((id, ei) => {
    const ex = byId(id);
    for (let set = 1; set <= st.sets; set++) {
      const base = { ex, ei, set, side: 0 };
      if (set === 1) {
        const [v, end] = chain(ei === 0 ? ['n_' + id, 'i_' + id, 'ready'] : ['n_' + id, 'i_' + id]); add({ ...base, k: 'intro', d: end + 0.3, voice: v });
      }
      count(base);
      if (ex.hold) {
        add({ ...base, k: 'down', d: 2 * b, voice: [['n1', 0, 1], ['n2', b, 1]], beats: [[0, 0], [b, 1]] });
        const s = st.hold, v = [['hkeep', 0.1]]; let at = 5.5, mid = s >= 20;
        while (at < s - 8) { let k; if (mid && at >= s / 2 - 1) { k = 'h10'; mid = false; at = Math.max(at, s / 2); if (at >= s - 6.5) break; } else k = pick('h', H); v.push([k, at]); at += L(k) + 3.2; }
        for (let i = 5; i >= 1; i--) v.push(['k' + i, s - i, 1]);
        add({ ...base, k: 'hold', d: s, voice: v });
        add({ ...base, k: 'up', d: 2 * b, voice: [['n3', 0, 1], ['n4', b, 1]], beats: [[0, 2], [b, 3]] });
      } else {
        const sides = ex.swap ? [0, 1] : [0];
        for (const sd of sides) {
          if (sd) { add({ ...base, side: 1, k: 'swap', d: Math.max(4, L('swap') + 0.8), voice: [['swap', 0.3]] }); count({ ...base, side: 1 }); }
          for (let i = 1; i <= st.reps; i++) {
            const side = ex.swap ? sd : ex.alt ? (i - 1) % 2 : 0, B = { ...base, side, rep: i, n: st.reps };
            add({ ...B, k: 'rep', d: 4 * b, b, voice: [1, 2, 3, 4].map((c, j) => ['n' + c, j * b, 1]), beats: [0, 1, 2, 3].map((j) => [j * b, j]) });
            const m = st.reps - i; if (!m) break;
            const key = m === 1 ? 'left1' : m === 2 && st.reps >= 6 ? 'left2' : m === 3 && st.reps >= 12 ? 'left3' : st.reps >= 8 && m === Math.floor(st.reps / 2) ? 'half' : i % 3 === 1 ? pick('f' + id, F(id)) : pick('g', G);
            const d = fit(L(key) + 0.1); add({ ...B, k: 'gap', nextSide: ex.alt ? i % 2 : side, d, voice: [[key, 0.1]], beats: Array.from({ length: Math.round(d / b) }, (_, j) => [j * b, 4 + j]) });
          }
        }
      }
      const s = pick('s', SE); add({ ...base, k: 'setend', d: L(s) + 0.7, voice: [[s, 0.15]] });
      const lastSet = set === st.sets, lastEx = ei === list.length - 1; if (lastSet && lastEx) break;
      const R = st.rest, v = [[pick('ra', RA), 0.3]]; if (R >= 30) v.push([pick('rb', RB), Math.max(7, R * 0.4)]);
      if (R >= 20) v.push(['r10', R - 10]);
      const nk = lastSet ? 'nextex' : set + 1 === st.sets && st.sets > 1 ? 'last1' : pick('nx', ['next1', 'next2']); v.push([nk, Math.max(5, R - 0.4 - L(nk))]);
      add({ k: 'rest', ex: lastSet ? byId(list[ei + 1]) : ex, ei, set: lastSet ? 1 : set + 1, newEx: lastSet, side: 0, d: R, voice: v });
    }
  });
  if (st.cool) add({ k: 'cool', d: 10, voice: [['cool', 0.2], ['coolb', 5.1]], ex: byId(list[list.length - 1]) });
  const e = pick('e', E); add({ k: 'end', d: L(e) + 1, voice: [[e, 0.2]], ex: byId(list[list.length - 1]) });
  return P;
}
// 拍の中での 深さ（0〜1）。2拍かけて下げ、2拍かけて上げる
const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, x)));
export const depth = (x, d) => (x < d / 2 ? ease(x / (d / 2)) : 1 - ease((x - d / 2) / (d / 2)));
export { ease };
// 予定の長さ（分）
export function estimate(list, st) { return Math.max(1, Math.round(buildPlan(list, st, () => 1.7).reduce((s, x) => s + x.d, 0) / 60)); }
