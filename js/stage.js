// 3D：部屋・トレーナー・カメラ
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CFG, VERSION } from './cfg.js?v=2026-12-31a';
import { COACHES } from './coach.js?v=2026-12-31a';
const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
const lerp = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

export function makeStage(canvas) {
  const S = { ready: null, B: {}, rect: [0, 0, 1, 1], clip: null, t: 0 };
  const r = S.renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(CFG.pixelRatio, devicePixelRatio)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.NoToneMapping;
  const sc = S.scene = new T.Scene(); sc.background = new T.Color(0xdfe9ee); sc.fog = new T.Fog(0xdfe9ee, 9, 19);
  const cam = S.camera = new T.PerspectiveCamera(CFG.fov, 1, 0.1, 60);
  sc.add(new T.HemisphereLight(0xf4faff, 0xd9c2a5, 2.15));
  const sun = new T.DirectionalLight(0xfff0dc, 1.75); sun.position.set(-2.4, 5, 3.4); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -1.7, right: 1.7, top: 1.9, bottom: -1.4, near: 1, far: 11 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.015; sun.shadow.radius = 5; sc.add(sun, sun.target);

  // 床（木）とマット。足の裏が y=0 なので、マットの上面を 0 にそろえる
  const wood = cv(1024, 1024, (x, w, h) => { let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 8; i++) for (let j = -1; j < 3; j++) { const px = i * 128, py = j * 420 + (i % 2) * 210, l = 71 + R() * 6; x.fillStyle = `hsl(${31 + R() * 4},${40 + R() * 8}%,${l}%)`; x.fillRect(px, py, 128, 420); x.strokeStyle = `hsla(28,35%,50%,.12)`; for (let k = 0; k < 9; k++) { const q = px + 6 + R() * 116; x.beginPath(); x.moveTo(q, py); x.bezierCurveTo(q + R() * 12 - 6, py + 140, q + R() * 12 - 6, py + 280, q, py + 420); x.stroke(); } x.strokeStyle = 'rgba(110,75,40,.32)'; x.lineWidth = 2; x.strokeRect(px, py, 128, 420); x.lineWidth = 1; } });
  wood.wrapS = wood.wrapT = T.RepeatWrapping; wood.repeat.set(9, 9);
  const floor = new T.Mesh(new T.PlaneGeometry(24, 24), new T.MeshStandardMaterial({ map: wood, roughness: 0.85 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.014; floor.receiveShadow = true; sc.add(floor);
  const rr = (w, h, q) => { const s = new T.Shape(), a = -w / 2, b = -h / 2; s.moveTo(a + q, b); s.lineTo(-a - q, b); s.quadraticCurveTo(-a, b, -a, b + q); s.lineTo(-a, -b - q); s.quadraticCurveTo(-a, -b, -a - q, -b); s.lineTo(a + q, -b); s.quadraticCurveTo(a, -b, a, -b - q); s.lineTo(a, b + q); s.quadraticCurveTo(a, b, a + q, b); return s; };
  const mat = S.mat = new T.Mesh(new T.ExtrudeGeometry(rr(2.5, 2.1, 0.12), { depth: 0.014, bevelEnabled: false, curveSegments: 8 }), new T.MeshStandardMaterial({ color: 0x8fb9bd, roughness: 0.95 })); mat.rotation.x = -Math.PI / 2; mat.position.y = -0.0145; mat.receiveShadow = true; sc.add(mat);

  // 部屋：四方のどこから見ても 窓と壁が見える、丸い部屋
  const wall = cv(2048, 512, (x, w, h) => {
    x.fillStyle = '#e9eeee'; x.fillRect(0, 0, w, h); const n = 8, g = w / n;
    for (let i = 0; i < n; i++) { const a = i * g + 34, ww = g - 68; if (i % 2 === 0) { const s = x.createLinearGradient(0, 40, 0, 390); s.addColorStop(0, '#9fd0e6'); s.addColorStop(0.62, '#d8eef2'); s.addColorStop(1, '#ffe9cf'); x.fillStyle = s; x.fillRect(a, 40, ww, 350); x.fillStyle = '#b9d3c4'; x.beginPath(); x.moveTo(a, 390); for (let k = 0; k <= 12; k++) x.lineTo(a + ww * k / 12, 338 + Math.sin(k * 1.7 + i) * 12); x.lineTo(a + ww, 390); x.fill(); x.strokeStyle = '#fbfcfb'; x.lineWidth = 10; x.strokeRect(a, 40, ww, 350); x.beginPath(); x.moveTo(a + ww / 2, 40); x.lineTo(a + ww / 2, 390); x.moveTo(a, 160); x.lineTo(a + ww, 160); x.stroke(); }
    } x.fillStyle = '#c9a884'; x.fillRect(0, 490, w, 22);
  });
  const room = new T.Mesh(new T.CylinderGeometry(7.5, 7.5, 5.2, 48, 1, true), new T.MeshBasicMaterial({ map: wall, side: T.BackSide, fog: false })); room.position.y = 2.58; room.rotation.y = Math.PI / 8; wall.wrapS = T.RepeatWrapping; wall.repeat.x = -1; sc.add(room);
  // ウォールシット用の壁
  const panel = S.panel = new T.Mesh(new T.BoxGeometry(1.7, 2.05, 0.1), new T.MeshStandardMaterial({ color: 0xf3ece0, roughness: 0.95 })); panel.position.set(0, 1.011, -0.165); panel.receiveShadow = panel.castShadow = true; panel.visible = false; sc.add(panel);

  let cur0 = null; const spring = { a: 0, v: 0, y: null }, coaches = {};
  // 画像は ふつうの <img> と同じ道で読む（きびしい設定のページでも 色が出るように）
  const gl = new GLTFLoader(); gl.register((p) => { p.textureLoader = new T.TextureLoader(); return { name: 'img' }; });
  const load = (id) => coaches[id] || (coaches[id] = gl.loadAsync(`model/${COACHES[id].file}.glb?v=${VERSION}`).then((g) => {
    const done = new Set(), c = { ...COACHES[id], id, root: g.scene, mixer: new T.AnimationMixer(g.scene), acts: {}, B: {}, base: {} };
    c.root.traverse((o) => { if (o.isBone) c.B[o.name] = o; if (o.isMesh) { c.mesh = o; o.frustumCulled = false; o.castShadow = o.receiveShadow = true; const m = o.material; if (id === 'woman') { m.map.anisotropy = 4; o.material = new T.MeshStandardMaterial({ map: m.map, roughness: 0.8, metalness: 0 }); } else if (!done.has(m)) { done.add(m); m.metalness = 0.1;
      // パーカーの女性の 顔と手は、頬に かたい影が出ないように 色の一部を 自分で光らせる（threejs の megane-girl.js と同じ）
      if (id === 'parka' && /^(Skin|SkinPlain|Ear)$/.test(m.name)) { m.emissive.copy(m.color).multiplyScalar(0.45); if (m.map) m.emissiveMap = m.map; m.color.multiplyScalar(0.7); } } } });
    g.animations.forEach((a) => { c.acts[a.name] = c.mixer.clipAction(a); }); c.root.visible = false; sc.add(c.root); return c;
  }).catch((e) => { delete coaches[id]; throw e; }));
  // 先生を切りかえる（はじめて呼ぶ先生は 読みこんでから）
  let want0 = 'woman';
  S.use = (id) => { want0 = id; return load(id).then((c) => { if (want0 !== id || cur0 === c) return; if (cur0) cur0.root.visible = false; cur0 = c; c.root.visible = true; S.coach = id; S.B = c.B; S.mesh = c.mesh; S.clip = null; S.pose('Idle_Loop', 0); }); };
  S.dur = (n) => cur0.acts[n].getClip().duration;
  S.ready = S.use('woman');
  // clip の t 秒の姿勢にする（運動の動きは t = 深さ 0〜1）
  // 同じ姿勢が続くと mixer は骨を書きなおさない。息づかいなどを重ねる前の向きに いつも戻しておく（戻さないと 少しずつ回り続ける）
  const added = () => cur0.breath.concat(cur0.hair);
  const back = () => { for (const n of added()) if (cur0.base[n]) S.B[n].quaternion.copy(cur0.base[n]); }, keep = () => { for (const n of added()) (cur0.base[n] || (cur0.base[n] = new T.Quaternion())).copy(S.B[n].quaternion); };
  S.pose = (name, t) => { if (!cur0) return; const { mixer, acts } = cur0; back(); if (S.clip !== name) { mixer.stopAllAction(); const a = acts[name]; a.reset(); a.setLoop(T.LoopRepeat); a.play(); S.clip = name; spring.y = null; } const d = S.dur(name); acts[name].time = name.endsWith('_Loop') || name === 'Stretch' ? t % d : cl(t, 0, 0.99999); mixer.update(0); keep(); S.t = t; };
  const q = new T.Quaternion(), ax = new T.Vector3(1, 0, 0), v = new T.Vector3();
  // 息づかいと 髪のゆれ（足もとには さわらない）
  S.alive = (now, dt, still) => {
    if (!cur0) return; const B = S.B, idle = S.clip.endsWith('_Loop');
    if (!idle) { const b = Math.sin(now * 1.9) * 0.011; B[cur0.breath[0]].quaternion.multiply(q.setFromAxisAngle(ax, -b)); B[cur0.breath[1]].quaternion.multiply(q.setFromAxisAngle(ax, b)); }
    if (still || !cur0.hair.length) return; cur0.root.updateMatrixWorld(true); const y = B[cur0.head].getWorldPosition(v).y; if (spring.y === null) { spring.y = y; spring.a = spring.v = 0; }
    if (dt > 0) { const vy = cl((y - spring.y) / dt, -1.5, 1.5); spring.y = y; spring.v += ((-vy * 0.5 - spring.a) * 60 - spring.v * 7) * dt; spring.a = cl(spring.a + spring.v * dt, -0.6, 0.6); }
    cur0.hair.forEach((n, i) => B[n].quaternion.multiply(q.setFromAxisAngle(ax, spring.a * [0.5, 0.35, 0.3][i])));
  };
  // 先生の頭の 画面での位置（CSS の px）。吹き出しを そばに出すのに使う
  const hv = new T.Vector3();
  S.head = () => { if (!cur0) return null; cur0.B[cur0.head].getWorldPosition(hv); hv.y += 0.1; hv.project(cam); return [(hv.x + 1) / 2 * canvas.clientWidth, (1 - hv.y) / 2 * canvas.clientHeight]; };
  // カメラ：box が 画面の空いている所 rect（左・上・幅・高さ、0〜1）に ちょうど入るようにする
  const cur = { a: 20, e: 4, d: 6, c: new T.Vector3(0, 0.85, 0), ox: 0, oy: 0 }; let init = false; const want = { a: 20, e: 4, box: [0, 0.85, 0, 1, 1.8, 0.6] };
  S.look = (a, box, e = 4, snap = false) => { want.a = a; want.box = box; want.e = e; if (snap) init = false; };
  S.update = (dt) => {
    const W = canvas.clientWidth, H = canvas.clientHeight; if (!W || !H) return; const [rx, ry, rw, rh] = S.rect, [x, y, z, w, h, dp] = want.box, a = want.a * Math.PI / 180, e = want.e * Math.PI / 180;
    const tw = Math.tan(CFG.fov * Math.PI / 360), hw = (Math.abs(Math.cos(a)) * w + Math.abs(Math.sin(a)) * dp) / 2, near = (Math.abs(Math.sin(a)) * w + Math.abs(Math.cos(a)) * dp) / 2, hh = (h * Math.cos(e) + Math.sin(e) * dp) / 2;
    const d = Math.max(hh / (tw * rh), hw / (tw * (W / H) * rw)) * 1.04 + near * 0.8;
    const k = init ? 1 - Math.exp(-dt * 4.5) : 1; init = true; cur.a = lerp(cur.a, want.a, k); cur.e = lerp(cur.e, want.e, k); cur.d = lerp(cur.d, d, k); cur.c.lerp(v.set(x, y, z), k); cur.ox = lerp(cur.ox, 0.5 - (rx + rw / 2), k); cur.oy = lerp(cur.oy, 0.5 - (ry + rh / 2), k);
    const A = cur.a * Math.PI / 180, E = cur.e * Math.PI / 180; cam.aspect = W / H; cam.setViewOffset(W, H, cur.ox * W, cur.oy * H, W, H);
    cam.position.set(cur.c.x + Math.sin(A) * Math.cos(E) * cur.d, Math.max(0.12, cur.c.y + Math.sin(E) * cur.d), cur.c.z + Math.cos(A) * Math.cos(E) * cur.d); cam.lookAt(cur.c); cam.updateProjectionMatrix();
    const R2 = Math.hypot(cam.position.x, cam.position.z); if (R2 > 7.2) { /* 部屋の外に出たら 壁の向こうから見ることになるので、部屋を広げる */ const s = R2 / 7.2; room.scale.set(s, s, s); room.position.y = 2.58 * s; } else { room.scale.set(1, 1, 1); room.position.y = 2.58; }
  };
  S.render = () => r.render(sc, cam);
  S.size = () => { const W = canvas.clientWidth, H = canvas.clientHeight; r.setSize(W, H, false); };
  return S;
}
