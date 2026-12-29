// お手本の動きを作る（tools/build.mjs からブラウザで動かす）。
// どの動きも「深さ u = 0〜1」の姿勢の並びにする。アプリは声の拍に合わせて u を動かすので、声とずれない。
// 0 = 始めの姿勢、1 = いちばん下げた（カーフレイズとヒップリフトは いちばん上げた）姿勢。
import * as T from 'three';
export const N = 41;
const V = (x, y, z) => new T.Vector3(x, y, z), Q = () => new T.Quaternion();
const lerp = (a, b, t) => a + (b - a) * t, cl = (x) => Math.max(0, Math.min(1, x));
const ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const frame = (dir, pole) => { const y = dir.clone().normalize(), x = new T.Vector3().crossVectors(y, pole).normalize(), z = new T.Vector3().crossVectors(x, y); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); };
const ax = (a, d) => new T.Quaternion().setFromAxisAngle(a, d * Math.PI / 180), X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);

export function makeRig(gltf) {
  const S = gltf.scene, B = {}, mixer = new T.AnimationMixer(S);
  S.traverse((o) => { if (o.isBone) B[o.name] = o; });
  const clip = (n) => gltf.animations.find((c) => c.name === n);
  const setClip = (n, t) => { mixer.stopAllAction(); const a = mixer.clipAction(clip(n)); a.reset(); a.setLoop(T.LoopOnce); a.clampWhenFinished = true; a.play(); mixer.setTime(t); S.updateMatrixWorld(true); };
  const wp = (n) => B[n].getWorldPosition(V()), wq = (n) => B[n].getWorldQuaternion(Q());
  const setQ = (n, q) => { const p = B[n].parent; p.updateWorldMatrix(true, false); B[n].quaternion.copy(p.getWorldQuaternion(Q()).invert().multiply(q)); B[n].updateMatrixWorld(true); };
  const setP = (n, v) => { const p = B[n].parent; p.updateWorldMatrix(true, false); B[n].position.copy(p.worldToLocal(v.clone())); B[n].updateMatrixWorld(true); };
  const rot = (n, q) => setQ(n, q.clone().multiply(wq(n)));       // 世界の軸で回す
  const snap = () => { const o = { p: B.pelvis.position.clone() }; for (const k in B) o[k] = B[k].quaternion.clone(); return o; };
  const put = (s, f = () => true) => { for (const k in B) if (f(k)) B[k].quaternion.copy(s[k]); if (f('pelvis')) B.pelvis.position.copy(s.p); S.updateMatrixWorld(true); };

  // 基準：まっすぐ立った姿勢（Squat の始め）。足首・つま先の向きと位置を おぼえる
  setClip('Squat', 0); const stand = snap(), ref = {};
  for (const s of ['l', 'r']) {
    const h = wp('thigh_' + s), k = wp('calf_' + s), a = wp('foot_' + s), b = wp('ball_' + s), f = b.clone().sub(a).setY(0).normalize();
    ref[s] = { yaw: Math.atan2(f.x, f.z), fwd: f, L1: h.distanceTo(k), L2: k.distanceTo(a), off: a.clone().sub(b),
      th: frame(k.clone().sub(h), f).invert().multiply(wq('thigh_' + s)), ca: frame(a.clone().sub(k), f).invert().multiply(wq('calf_' + s)), fo: wq('foot_' + s), ba: wq('ball_' + s) };
    const sh = wp('upperarm_' + s), e = wp('lowerarm_' + s), w = wp('hand_' + s); ref[s].A1 = sh.distanceTo(e); ref[s].A2 = e.distanceTo(w); ref[s].hand = wq('hand_' + s);
  }
  ref.pel = wp('pelvis'); ref.pq = wq('pelvis');
  setClip('SplitSquat', 0); const hips = snap(); setClip('WideSquat', 0); const palms = snap();
  const upper = (k) => /spine|clav|arm|hand|thumb|index|middle|ring|pinky|neck|Head|hair|headphones/.test(k);

  // 足：つま先のつけ根（母指球）の位置 ball、向き yaw（度・外向きが＋）、かかとの上がり heel（度）、浮き toe
  function foot(s, ball, yaw, heel) {
    const r = ref[s], sg = s === 'l' ? 1 : -1, yq = ax(Y, yaw * sg - r.yaw * 180 / Math.PI), side = X.clone().applyQuaternion(ax(Y, yaw * sg)), pq = ax(side, heel);
    const q = pq.clone().multiply(yq);
    return { ankle: ball.clone().add(r.off.clone().applyQuaternion(q)), fq: q.clone().multiply(r.fo), bq: yq.clone().multiply(r.ba), fwd: Z.clone().applyQuaternion(ax(Y, yaw * sg)) };
  }
  function leg(s, f, pole) {
    const r = ref[s], h = wp('thigh_' + s), d = f.ankle.clone().sub(h); let L = d.length(); const max = (r.L1 + r.L2) * 0.9985;
    const over = L - max; if (L > max) L = max; const dir = d.normalize();
    const c = (r.L1 * r.L1 + L * L - r.L2 * r.L2) / (2 * r.L1 * L), a = Math.acos(Math.max(-1, Math.min(1, c)));
    const po = (pole || f.fwd).clone(); po.addScaledVector(dir, -po.dot(dir)).normalize();
    const k = h.clone().addScaledVector(dir, Math.cos(a) * r.L1).addScaledVector(po, Math.sin(a) * r.L1);
    const an = h.clone().addScaledVector(dir, L);
    setQ('thigh_' + s, frame(k.clone().sub(h), po).multiply(r.th)); setQ('calf_' + s, frame(an.clone().sub(k), po).multiply(r.ca));
    setQ('foot_' + s, f.fq); setQ('ball_' + s, f.bq); return over;
  }
  // 腰を置く：q は「まっすぐ立った向き」からの回転
  const pelvis = (v, q = Q()) => { setP('pelvis', v); setQ('pelvis', q.clone().multiply(ref.pq)); };
  const straight = () => ref.l.L1 + ref.l.L2;
  return { S, B, setClip, clip, wp, wq, setQ, setP, rot, snap, put, stand, hips, palms, upper, foot, leg, pelvis, ref, straight, mixer };
}

const both = (f) => ({ l: f('l', 1), r: f('r', -1) });

export function solvers(R) {
  const { wp, rot, put, foot, leg, pelvis, ref, stand, hips, palms, upper } = R, B0 = { y: 0.0137 };
  const hipOff = {}; put(stand); for (const s of ['l', 'r']) hipOff[s] = wp('thigh_' + s).sub(wp('pelvis'));
  // 上半身を かたむける（腰から前へ deg 度。頭は 前を向いたまま）
  const lean = (deg, head = 0.75, axis = X) => { for (const n of ['spine_01', 'spine_02']) rot(n, ax(axis, deg / 2)); rot('neck_01', ax(axis, -deg * head / 2)); rot('Head', ax(axis, -deg * head / 2)); };
  const O = {};
  const aim = (n, c, dir) => rot(n, new T.Quaternion().setFromUnitVectors(wp(c).sub(wp(n)).normalize(), dir.clone().normalize()));
  const tail = (a, b, c, d) => { aim('hair_01', 'hair_02', a); aim('hair_02', 'hair_03', b); aim('hair_03', 'hair_04', c); rot('hair_04', ax(Y, 0)); void d; };
  // 足を z に置いて ひざを ほぼ のばして立つときの 腰の高さ
  const standY = (f, z, x = 0, k = 0.992) => { const len = R.straight() * k, dz = z + hipOff.l.z - f.ankle.z, dx = Math.abs(f.ankle.x - x) - hipOff.l.x; return f.ankle.y + Math.sqrt(len * len - dz * dz - dx * dx) - hipOff.l.y; };

  // カーフレイズ：母指球とつま先は床に置いたまま、かかとを上げる。ひざは のばしたまま
  O.CalfRaise = (u) => {
    put(stand); put(hips, upper); const heel = 40 * u, f = both((s, g) => foot(s, V(0.105 * g, B0.y, 0.1), 5, heel));
    const z = lerp(-0.012, 0.072, u), len = R.straight() * 0.996, a = f.l.ankle, dz = z - a.z, dx = a.x - hipOff.l.x;
    pelvis(V(0, a.y + Math.sqrt(len * len - dz * dz - dx * dx) - hipOff.l.y, z - hipOff.l.z)); leg('l', f.l); leg('r', f.r);
  };
  // バックランジ：s の足を後ろへ ふみ出してから、まっすぐ下げる
  const back = (s) => (u) => {
    put(stand); put(hips, upper); const g = s === 'l' ? 1 : -1, o = s === 'l' ? 'r' : 'l';
    const step = ss(0, 0.5, u), low = ss(0.12, 1, u), air = Math.sin(Math.PI * cl(u / 0.5));
    const zb = lerp(0.1, -0.66, step), heel = lerp(lerp(0, 52, ss(0, 0.32, u)), 74, ss(0.4, 1, u));
    const fb = foot(s, V(0.1 * g, B0.y + 0.07 * air, zb), 0, heel), ff = foot(o, V(-0.1 * g, B0.y, 0.1), 0, 0);
    const y0 = standY(foot('l', V(0.1, B0.y, 0.1), 0, 0), -0.045);
    pelvis(V(-0.028 * g * air, lerp(y0, 0.545, low), lerp(-0.045, -0.40, ss(0, 0.8, u))), ax(X, 0));
    lean(7 * low); leg(o, ff); leg(s, fb, V(0, 0, 1));
  };
  O.BackLunge = back('l'); O.BackLunge_R = back('r');
  // サイドランジ：s の足を横へ ふみ出し、おしりを後ろに引いて しずむ。反対の足は のばして床に つけたまま
  const side = (s) => (u) => {
    put(stand); put(palms, upper); const g = s === 'l' ? 1 : -1, o = s === 'l' ? 'r' : 'l';
    const step = ss(0, 0.48, u), low = ss(0.06, 1, u), air = Math.sin(Math.PI * cl(u / 0.48));
    const fo = foot(o, V(-0.1 * g, B0.y, 0.1), lerp(6, 6, u), 0), fs = foot(s, V(lerp(0.1, 0.74, step) * g, B0.y + 0.06 * air, 0.1), lerp(6, 14, step), 0);
    const y = lerp(standY(foot('l', V(0.1, B0.y, 0.1), 6, 0), -0.045), 0.615, low), z = lerp(-0.045, -0.225, low), pitch = ax(X, 30 * low);
    const h = hipOff[o].clone().applyQuaternion(pitch), len = R.straight() * 0.992, dy = y + h.y - fo.ankle.y, dz = z + h.z - fo.ankle.z;
    const far = Math.sqrt(Math.max(0, len * len - dy * dy - dz * dz)), xs = (fo.ankle.x - h.x) + far * g;      // のばした足が ちょうど とどく所
    pelvis(V(lerp(0, xs, ss(0, 0.62, u)) - 0.03 * g * air * (1 - step), y, z), pitch); lean(9 * low, 1.6); leg(o, fo); leg(s, fs);
  };
  O.SideLunge = side('l'); O.SideLunge_R = side('r');
  // ウォールシット：せなかを壁につけたまま、ももが床と平行になるまで下げる
  O.WallSit = (u) => {
    put(stand); put(palms, upper); const f = both((s, g) => foot(s, V(0.13 * g, B0.y, 0.52), 6, 0));
    pelvis(V(0, lerp(0.822, 0.525, u), 0)); wallBack(); leg('l', f.l); leg('r', f.r);
  };
  const wallBack = () => { rot('spine_01', ax(X, -5)); rot('spine_02', ax(X, 1)); rot('neck_01', ax(X, 14)); rot('Head', ax(X, -12)); tail(V(0.6, 0.1, 0.02), V(0.7, -0.7, 0.05), V(0.25, -1, 0.1)); };
  // ヒップリフト：あおむけ。かたと足は床に置いたまま、かたから ひざまで 一直線になるまで おしりを上げる
  O.HipLift = (u) => {
    put(stand); const th = lerp(0, 27, u);
    const q = ax(X, -90 - th); pelvis(V(0, 0.3, 0), q);
    // 首のつけ根を 動かさない
    const s3 = wp('neck_01'), want = V(0, lerp(0.112, 0.116, u), -0.48); const p = wp('pelvis').add(want.sub(s3)); pelvis(p, q);
    // 首と頭と かたは 床に ねかせたまま
    rot('neck_01', ax(X, th * 0.6 + 25)); rot('Head', ax(X, th * 0.4 - 13));
    for (const [s, g] of [['l', 1], ['r', -1]]) { const f = foot(s, V(0.1 * g, B0.y, 0.62), 4, 0); leg(s, f, V(0, 1, 0.25)); arm(s, V(0.27 * g, 0.045, 0.06), V(0.5 * g, -0.1, -1)); }
    rot('headphones', ax(X, 38));
    tail(V(0.25, 0.3, -1), V(0.4, -0.05, -1), V(0.4, -0.12, -1));
  };
  function arm(s, hand, pole) {
    const r = ref[s], sh = wp('upperarm_' + s), d = hand.clone().sub(sh); const L = Math.min(d.length(), (r.A1 + r.A2) * 0.995), dir = d.normalize();
    const a = Math.acos((r.A1 * r.A1 + L * L - r.A2 * r.A2) / (2 * r.A1 * L)), po = pole.clone(); po.addScaledVector(dir, -po.dot(dir)).normalize();
    const e = sh.clone().addScaledVector(dir, Math.cos(a) * r.A1).addScaledVector(po, Math.sin(a) * r.A1), w = sh.clone().addScaledVector(dir, L);
    const al = (n, from, to) => rot(n, new T.Quaternion().setFromUnitVectors(from.normalize(), to.normalize()));
    al('upperarm_' + s, wp('lowerarm_' + s).sub(wp('upperarm_' + s)), e.clone().sub(sh)); al('lowerarm_' + s, wp('hand_' + s).sub(wp('lowerarm_' + s)), w.clone().sub(e));
  }
  return O;
}

// もとからある動き（下げる部分）を、腰の下がり方で 0〜1 に並べ直す
export function fromClip(R, name) {
  const d = R.clip(name).duration, a = []; for (let i = 0; i <= 200; i++) { const t = d * 0.5 * i / 200; R.setClip(name, t); a.push([t, R.wp('pelvis').y]); }
  const y0 = a[0][1], y1 = a[200][1];
  return (u) => { const y = lerp(y0, y1, u); let i = 0; if (u >= 0.9999) { const e = a.findIndex((k) => k[1] <= y1 + 1e-4); R.setClip(name, a[e][0]); return; } while (i < 199 && a[i + 1][1] > y) i++; const [t0, p] = a[i], [t1, q] = a[i + 1]; R.setClip(name, lerp(t0, t1, p === q ? 0 : cl((p - y) / (p - q)))); };
}
export function bake(R, solve, name) {
  const times = [], q = {}, pos = []; for (const b in R.B) q[b] = [];
  for (let i = 0; i < N; i++) { const u = i / (N - 1); times.push(u); solve(u); pos.push(...R.B.pelvis.position.toArray());
    for (const b in R.B) { const c = R.B[b].quaternion.toArray(), p = q[b]; if (i && c.reduce((s, v, k) => s + v * p[p.length - 4 + k], 0) < 0) for (let k = 0; k < 4; k++) c[k] = -c[k]; p.push(...c); } }
  return { name, times, pos, q };
}

// ポニーテールが 髪の骨で動くように、頭に ついていた重みを 付けかえる（ゆれ・寝る・壁によりかかる ために必要）
export function reweightHair(mesh, R) {
  R.put(R.stand); mesh.skeleton.update(); const a = mesh.geometry.attributes, bn = mesh.skeleton.bones.map((b) => b.name), H = bn.indexOf('Head');
  const jt = ['hair_01', 'hair_02', 'hair_03', 'hair_04'], id = jt.map((n) => bn.indexOf(n)), P = jt.map((n) => R.wp(n)), out = []; let n = 0;
  P.push(P[3].clone().add(P[3].clone().sub(P[2])));
  for (let i = 0; i < a.position.count; i++) {
    let w = 0; for (let k = 0; k < 4; k++) { const b = a.skinIndex.getComponent(i, k); if (b === H || id.includes(b)) w += a.skinWeight.getComponent(i, k); }
    if (w < 0.5) continue; const v = V().fromBufferAttribute(a.position, i); mesh.applyBoneTransform(i, v); v.applyMatrix4(mesh.matrixWorld);
    const m = ss(-0.128, -0.158, v.z) * ss(1.38, 1.41, v.y); if (m <= 0) continue; n++;
    let best = 9, bs = 0; for (let s = 0; s < 4; s++) { const d = P[s + 1].clone().sub(P[s]), t = cl(v.clone().sub(P[s]).dot(d) / d.lengthSq()), q = P[s].clone().addScaledVector(d, t).distanceTo(v); if (q < best) { best = q; bs = s + t; } }
    const j = Math.min(3, Math.floor(Math.max(0, bs - 0.5))), k = Math.min(3, j + 1), t = k === j ? 0 : cl(bs - 0.5 - j);
    a.skinIndex.setXYZW(i, H, id[j], id[k], 0); a.skinWeight.setXYZW(i, 1 - m, m * (1 - t), m * t, 0); out.push(i);
  }
  a.skinIndex.needsUpdate = a.skinWeight.needsUpdate = true; return n;
}
