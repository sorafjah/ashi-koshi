import {open} from './srv.mjs';
const {p,close}=await open({q:'__/w/build.html'});await p.waitForFunction('window.ready');
console.log(await p.evaluate(()=>{const out=[];const G={foot:/foot|ball/,calf:/calf/,thigh:/thigh/,pelvis:/pelvis/,spine:/spine|clav/,head:/^Head|neck/,hp:/headph/,hair:/hair/,hand:/hand|index|thumb|middle|ring|pinky/,arm:/arm/};
for(const n of Object.keys(O)){for(const u of [0,.25,.5,.75,1]){pose(n,u);const r=[];for(const k in G){const v=verts(G[k],7);let a=9,z=9;for(const q of v){a=Math.min(a,q.y);z=Math.min(z,q.z)}if(n==='WallSit'||n==='HipLift'||k==='foot'||k==='calf')r.push(k+':'+a.toFixed(3)+(n==='WallSit'?'/z'+z.toFixed(3):''))}
 for(const s of ['l','r']){const h=P2('thigh_'+s),k=P2('calf_'+s),a=P2('foot_'+s),b=P2('ball_'+s);const kn=Math.round(h.clone().sub(k).angleTo(a.clone().sub(k))*57.3);r.push(s+` knee${kn} k(${k.x.toFixed(2)},${k.y.toFixed(2)},${k.z.toFixed(2)}) a(${a.x.toFixed(2)},${a.z.toFixed(2)}) b(${b.x.toFixed(3)},${b.y.toFixed(3)},${b.z.toFixed(3)})`)}
 out.push(n+' '+u+' '+r.join(' '))}}
 return out.join('\n')}).catch(e=>e.message));await close();
