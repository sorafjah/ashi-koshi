// お姉さんの動き（model/trainer.glb）を、別の人の体に写す。tools/bake_ojisan.mjs・bake_human.mjs からブラウザで動かす。
// 黒服のおじさん（29本の骨）はそのまま。threejs の人型（Hips・LeftUpperArm…）は humanNames() で同じ呼び名にしてから使う。
// 足は 床の同じ所に置き、ひざ・ひじの向きは そのまま。背骨と頭は 回り方を そのまま、手は 胸からの位置を写す。
import * as T from 'three';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), D = Math.PI / 180;
const cl = (x, a, b) => Math.max(a, Math.min(b, x));
const frame = (dir, pole) => { const y = dir.clone().normalize(), x = V().crossVectors(y, pole).normalize(), z = V().crossVectors(x, y); return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); };
const ax = (a, d) => Q().setFromAxisAngle(a, d), X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), FW = V(0, 0, 1);

// threejs の人型の骨の名前を、おじさんの呼び名に付けかえる。戻り値は [新しい名前, 元の名前]
export function humanNames(g) {
  const M = { Hips: 'hips', Spine: 'spine', Chest: 'chest', Neck: 'neck', Head: 'head' };
  for (const [s, c] of [['Left', 'L'], ['Right', 'R']]) for (const [a, b] of [['Shoulder', 'clav'], ['UpperArm', 'arm'], ['LowerArm', 'fore'], ['Hand', 'hand'], ['MiddleProximal', 'fing'], ['UpperLeg', 'leg'], ['LowerLeg', 'shin'], ['Foot', 'foot'], ['Toes', 'toe'], ['ThumbDistal', 'thumb']]) M[s + a] = b + c;
  const back = {}; g.scene.traverse((o) => { if (M[o.name]) { back[M[o.name]] = o.name; o.name = M[o.name]; } }); return back;
}

export function makeRetarget(tg, mg, opt = {}) {
  const { armX = 1.04, armZ = 1.08, liftLie = 0.062, lie = 0 } = opt;
  const bones = (g) => { const B = {}; g.scene.traverse((o) => { if (o.name) B[o.name] = o; }); return B; };
  const t = bones(tg), m = bones(mg), mix = new T.AnimationMixer(tg.scene);
  const tset = (n, s) => { mix.stopAllAction(); const a = mix.clipAction(tg.animations.find((c) => c.name === n)); a.reset().play(); a.setLoop(T.LoopRepeat); a.time = s; mix.update(0); tg.scene.updateMatrixWorld(true); };
  const tp = (n) => t[n].getWorldPosition(V()), tq = (n) => t[n].getWorldQuaternion(Q());
  const names = ['hips', 'spine', 'chest', 'neck', 'head', 'clavL', 'armL', 'foreL', 'handL', 'fingL', 'clavR', 'armR', 'foreR', 'handR', 'fingR', 'legL', 'shinL', 'footL', 'toeL', 'legR', 'shinR', 'footR', 'toeR', 'coatFL', 'coatFR', 'coatBL', 'coatBR', 'thumbL', 'thumbR'].filter((n) => m[n]);
  const human = !m.coatFL, curls = {};
  mg.scene.updateMatrixWorld(true); const R = {};
  for (const n of names) { const b = m[n]; R[n] = { q: b.getWorldQuaternion(Q()), p: b.getWorldPosition(V()), l: b.quaternion.clone(), lp: b.position.clone() }; }
  const setQ = (n, q) => { const p = m[n].parent; p.updateWorldMatrix(true, false); m[n].quaternion.copy(p.getWorldQuaternion(Q()).invert().multiply(q)); m[n].updateMatrixWorld(true); };
  const mp = (n) => m[n].getWorldPosition(V()), mq = (n) => m[n].getWorldQuaternion(Q());

  tset('BackLunge', 0); const S = {}; for (const n in t) if (t[n].isBone) S[n] = { p: tp(n), q: tq(n) };
  const d = (n) => tq(n).multiply(S[n].q.clone().invert());   // まっすぐ立った姿勢からの 回り方
  const tLeg = S.thigh_l.p.distanceTo(S.calf_l.p) + S.calf_l.p.distanceTo(S.foot_l.p);
  const mL1 = R.legL.p.distanceTo(R.shinL.p), mL2 = R.shinL.p.distanceTo(R.footL.p), k = (mL1 + mL2) / tLeg;
  const tA = S.foot_l.p.y, mA = R.footL.p.y, tB = S.ball_l.p.y, mB = R.toeL.p.y;
  const map = (v) => V(v.x * k, mA + (v.y - tA) * k, v.z * k);
  const hipMidR = R.legL.p.clone().add(R.legR.p).multiplyScalar(0.5), midOff = hipMidR.clone().sub(R.hips.p);
  const tArm = S.upperarm_l.p.distanceTo(S.lowerarm_l.p) + S.lowerarm_l.p.distanceTo(S.hand_l.p);
  const ua = R.armL.p.distanceTo(R.foreL.p), fa = R.foreL.p.distanceTo(R.handL.p), ks = (ua + fa) / tArm;
  const rest = {};   // 骨の「のびる向き」と「曲がる向き」の わく
  for (const [s, g] of [['L', 1], ['R', -1]]) {
    const dir = (a, b) => R[b].p.clone().sub(R[a].p).normalize(), f = V().copy(R['toe' + s].p).sub(R['foot' + s].p).setY(0).normalize();
    const fix = ax(Y, -Math.atan2(f.x, f.z));                  // おじさんの つま先は はじめ外向きなので、前にそろえる
    const lf = (a, b, pole) => frame(dir(a, b), pole).invert().multiply(R[a].q);
    const hd = dir('hand' + s, 'fing' + s), pn = V(-0.801 * g, -0.356, -0.481);
    const hf = frame(hd, human ? V().crossVectors(dir('hand' + s, 'thumb' + s), hd) : V().crossVectors(hd, pn).multiplyScalar(g));
    rest[s] = { fix, leg: lf('leg' + s, 'shin' + s, FW), shin: lf('shin' + s, 'foot' + s, FW), arm: lf('arm' + s, 'fore' + s, V(0, 0, -1)), fore: lf('fore' + s, 'hand' + s, V(0, 0, -1)), hand: hf.clone().invert().multiply(R['hand' + s].q), thumb: V(1, 0, 0).applyQuaternion(hf).applyQuaternion(R['hand' + s].q.clone().invert()), ankle: R['foot' + s].p.clone().sub(R['toe' + s].p) };
    // 人型は 指が4本・2節ずつ。どの節も 同じ向きに 曲げる
    if (human) { const axis = V(1, 0, 0).applyQuaternion(hf); curls[s] = []; m['hand' + s].traverse((o) => { if (o.isBone && o !== m['hand' + s] && !/thumb/i.test(o.name)) curls[s].push({ o, l: o.quaternion.clone(), a: axis.clone().applyQuaternion(o.parent.getWorldQuaternion(Q()).invert()), w: /Distal/.test(o.name) ? 0.8 : 1 }); }); }
  }
  function ik(a, b, L1, L2, target, pole, ra, rb) {
    const h = mp(a), v = target.clone().sub(h), L = Math.min(v.length(), (L1 + L2) * 0.999), u = v.normalize();
    const c = cl((L1 * L1 + L * L - L2 * L2) / (2 * L1 * L), -1, 1), po = pole.clone().addScaledVector(u, -pole.dot(u)).normalize();
    const j = h.clone().addScaledVector(u, c * L1).addScaledVector(po, Math.sqrt(1 - c * c) * L1), end = h.clone().addScaledVector(u, L);
    setQ(a, frame(j.clone().sub(h), po).multiply(ra)); setQ(b, frame(end.sub(j), po).multiply(rb));
  }

  // trainer の clip の s 秒を、おじさんに写す。lift = 体を持ち上げる高さ（床に めりこむとき）
  return function apply(clip, s, lift = 0) {
    tset(clip, s); const lying = clip === 'HipLift';
    if (lying) lift += lie + Math.max(0, Math.min(s, 1) - 0.5) * liftLie;   // 上着のぶん 背中が厚いので、上げきるとき 床に めりこまないように
    for (const n of names) { m[n].quaternion.copy(R[n].l); m[n].position.copy(R[n].lp); } mg.scene.updateMatrixWorld(true);
    const dp = d('pelvis'), mid = map(tp('thigh_l').add(tp('thigh_r')).multiplyScalar(0.5)); mid.y += lift;
    const hp = mid.sub(midOff.clone().applyQuaternion(dp));
    m.hips.position.copy(m.hips.parent.worldToLocal(hp)); m.hips.updateMatrixWorld(true); setQ('hips', dp.clone().multiply(R.hips.q));
    setQ('spine', d('spine_02').multiply(R.spine.q)); setQ('chest', d('spine_03').multiply(R.chest.q));
    setQ('neck', d('neck_01').multiply(R.neck.q)); setQ('head', d('Head').multiply(R.head.q));
    for (const [sd, sl] of [['L', 'l'], ['R', 'r']]) {
      const r = rest[sd], df = d('foot_' + sl), tb = tp('ball_' + sl);
      const ball = V(tb.x * k, mB + (tb.y - tB) * k, tb.z * k), fq = df.clone().multiply(r.fix), ankle = ball.clone().add(r.ankle.clone().applyQuaternion(fq));
      const h = tp('thigh_' + sl), kn = tp('calf_' + sl), an = tp('foot_' + sl), u = an.clone().sub(h).normalize(), po = kn.clone().sub(h); po.addScaledVector(u, -po.dot(u)); po.addScaledVector(FW.clone().applyQuaternion(df), 0.012);
      ik('leg' + sd, 'shin' + sd, mL1, mL2, ankle, po, r.leg, r.shin);
      setQ('foot' + sd, fq.clone().multiply(R['foot' + sd].q)); setQ('toe' + sd, d('ball_' + sl).multiply(r.fix).multiply(R['toe' + sd].q));
      // 腕
      setQ('clav' + sd, d('clavicle_' + sl).multiply(R['clav' + sd].q));
      const tw = tp('hand_' + sl), el = tp('lowerarm_' + sl), sh = tp('upperarm_' + sl);
      let w; if (lying) { const o = mp('arm' + sd); w = o.add(tw.clone().sub(sh).multiplyScalar(ks)); w.y = Math.max(0.05, map(tw).y); }
      else { const c = tw.clone().sub(tp('spine_03')).multiplyScalar(ks); c.x *= armX; if (c.z > 0) c.z *= armZ; w = mp('chest').add(c); }
      ik('arm' + sd, 'fore' + sd, ua, fa, w, el.clone().sub(sh.clone().add(tw).multiplyScalar(0.5)), r.arm, r.fore);
      const th = tp('thumb_01_' + sl).sub(tw).normalize(), hd = tp('middle_01_' + sl).sub(tw).normalize(), hq = frame(hd, V().crossVectors(th, hd)).multiply(r.hand);
      // 前うでも 手のねじれに 半分つきあう
      const fq2 = mq('fore' + sd), a = mp('hand' + sd).sub(mp('fore' + sd)).normalize(), ta = r.thumb.clone().applyQuaternion(hq), fb = r.thumb.clone().applyQuaternion(fq2.clone().multiply(R['hand' + sd].l));
      ta.addScaledVector(a, -ta.dot(a)).normalize(); fb.addScaledVector(a, -fb.dot(a)).normalize();
      setQ('fore' + sd, ax(a, cl(Math.atan2(V().crossVectors(fb, ta).dot(a), fb.dot(ta)), -1.5, 1.5) * 0.4).multiply(fq2)); setQ('hand' + sd, hq);
      const curl = hd.angleTo(tp('middle_02_' + sl).sub(tp('middle_01_' + sl)).normalize());
      const bend = (sd === 'L' ? 1 : -1) * cl(curl, 0.1, 1.2);
      if (human) for (const f of curls[sd]) f.o.quaternion.copy(f.l).premultiply(ax(f.a, bend * f.w));
      else m['fing' + sd].quaternion.copy(R['fing' + sd].l).premultiply(ax(r.thumb, bend));
    }
    // 上着のすそ：もも の上がり・開きに ついていく
    const inv = mq('hips').multiply(R.hips.q.clone().invert()).invert();
    for (const [sd, g] of human ? [] : [['L', 1], ['R', -1]]) {
      const v = mp('shin' + sd).sub(mp('leg' + sd)).applyQuaternion(inv).normalize(), flex = Math.atan2(v.z, -v.y), out = Math.atan2(v.x * g, Math.max(0.3, -v.y)) * g;
      const zq = ax(Z, cl(out * 0.75, -0.8, 0.8));
      m['coatF' + sd].quaternion.copy(R['coatF' + sd].l).premultiply(zq.clone().multiply(ax(X, -cl(flex * 0.93, 0, 1.75))));
      m['coatB' + sd].quaternion.copy(R['coatB' + sd].l).premultiply(zq.clone().multiply(ax(X, lying ? -cl(flex * 0.8, 0, 1.4) : -cl(flex * 0.25 + Math.min(0, flex) * 0.75, -0.9, 0.3))));
    }
    mg.scene.updateMatrixWorld(true);
  };
}
