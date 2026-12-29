// 動きを作って model/trainer.glb に入れる
import {open} from './srv.mjs';import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {quantize,prune,dedup} from '@gltf-transform/functions';import fs from 'fs';
const {p,close}=await open({q:'__/w/build.html'});await p.waitForFunction('window.ready');
const d=await p.evaluate(()=>{const a=mesh.geometry.attributes;return{clips:['WideSquat','SplitSquat','SplitSquat_R','BackLunge','BackLunge_R','SideLunge','SideLunge_R','HipLift','CalfRaise','WallSit'].map(n=>M.bake(R,O[n],n)),si:Array.from(a.skinIndex.array),sw:Array.from(a.skinWeight.array)}});await close();
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS),doc=await io.read('/home/user/sorafjah/threejs/trainer/trainer.glb'),r=doc.getRoot(),buf=r.listBuffers()[0];
const keep=['Idle_Loop','Idle_Talking_Loop','Stretch','Dance_Loop'];for(const a of r.listAnimations())if(!keep.includes(a.getName())){a.listChannels().forEach(c=>c.dispose());a.listSamplers().forEach(c=>c.dispose());a.dispose()}
const pr=r.listMeshes()[0].listPrimitives()[0];const J=pr.getAttribute('JOINTS_0'),W=pr.getAttribute('WEIGHTS_0');
// three は読みこみ時に 重みの順を変えない。整数の重みは 0〜1 に直されている
J.setArray(d.si.some(x=>x>255)?new Uint16Array(d.si):new Uint8Array(d.si));W.setArray(new Float32Array(d.sw)).setNormalized(false);
const nodes=Object.fromEntries(r.listNodes().map(n=>[n.getName(),n]));
for(const c of d.clips){const an=doc.createAnimation(c.name),t=doc.createAccessor().setType('SCALAR').setArray(new Float32Array(c.times)).setBuffer(buf);
 const add=(n,path,arr,type)=>{const s=doc.createAnimationSampler().setInput(t).setOutput(doc.createAccessor().setType(type).setArray(arr).setBuffer(buf)).setInterpolation('LINEAR');an.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(nodes[n]).setTargetPath(path).setSampler(s))};
 add('pelvis','translation',new Float32Array(c.pos),'VEC3');for(const b in c.q)add(b,'rotation',new Float32Array(c.q[b]),'VEC4')}
await doc.transform(dedup(),prune({keepLeaves:true}),quantize({quantizePosition:14,quantizeNormal:10,quantizeTexcoord:12,quantizeWeight:8}));
fs.mkdirSync('/home/user/ashi-koshi/model',{recursive:true});await io.write('/home/user/ashi-koshi/model/trainer.glb',doc);console.log(fs.statSync('/home/user/ashi-koshi/model/trainer.glb').size,r.listAnimations().map(a=>a.getName()).join())
