// threejs の人型（青ジャージの男性 jersey、パーカーの女性 parka）に、お姉さんの動きを写して model/{who}.glb を作る
// 元のモデルは tools/{who}_base.glb（threejs の jersey-boy/jersey-boy.glb と megane-girl/megane-girl.glb の写し）
import {open} from './srv.mjs';import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {prune,dedup} from '@gltf-transform/functions';import fs from 'fs';
import {sharpenKnees} from '/home/user/ashi-koshi/tools/knees.js';
const APP='/home/user/ashi-koshi';
for(const who of (process.env.WHO||'jersey,parka').split(',')){
const {p,close}=await open({q:'tools/ojisan.html?who='+who});await p.waitForFunction('window.ready',null,{timeout:60000});
const clips=await p.evaluate(()=>{const names=['Idle_Loop','Idle_Talking_Loop','Stretch','WideSquat','SplitSquat','SplitSquat_R','BackLunge','BackLunge_R','SideLunge','SideLunge_R','HipLift','CalfRaise','WallSit'];
 const B=[];mg.scene.traverse(o=>{if(o.isBone)B.push(o)});
 return names.map(n=>{const d=dur(n),ex=!/Loop|Stretch/.test(n),N=ex?41:Math.round(d*20)+1,times=[],pos=[],q={};for(const b of B)q[back[b.name]||b.name]=[];
  for(let i=0;i<N;i++){const t=d*i/(N-1);apply(n,ex?Math.min(t,.9999):(i===N-1?0:t));times.push(t);pos.push(...mg.scene.getObjectByName('hips').position.toArray());
   for(const b of B){const a=q[back[b.name]||b.name],v=b.quaternion.toArray();if(a.length){const l=a.length-4;if(v[0]*a[l]+v[1]*a[l+1]+v[2]*a[l+2]+v[3]*a[l+3]<0)v.forEach((x,k)=>v[k]=-x)}a.push(...v)}}
  return{name:n,times,pos,q}})});
if(p.errs.length)throw Error(p.errs.join());await close();
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS),doc=await io.read(`${APP}/tools/${who}_base.glb`),r=doc.getRoot(),buf=r.listBuffers()[0];
for(const a of r.listAnimations()){a.listChannels().forEach(c=>c.dispose());a.listSamplers().forEach(c=>c.dispose());a.dispose()}
const nodes=Object.fromEntries(r.listNodes().map(n=>[n.getName(),n]));
for(const c of clips){const an=doc.createAnimation(c.name),t=doc.createAccessor().setType('SCALAR').setArray(new Float32Array(c.times)).setBuffer(buf);
 const add=(n,path,arr,type)=>{if(!nodes[n])throw Error('node '+n);const s=doc.createAnimationSampler().setInput(t).setOutput(doc.createAccessor().setType(type).setArray(arr).setBuffer(buf)).setInterpolation('LINEAR');an.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(nodes[n]).setTargetPath(path).setSampler(s))};
 add('Hips','translation',new Float32Array(c.pos),'VEC3');for(const b in c.q)add(b,'rotation',new Float32Array(c.q[b]),'VEC4')}
if(who==='parka'){const done=new Set();for(const n of r.listNodes()){const sk=n.getSkin(),mesh=n.getMesh();if(!sk||!mesh)continue;const jn=sk.listJoints().map(j=>j.getName()),pairs=['Left','Right'].map(s=>[jn.indexOf(s+'UpperLeg'),jn.indexOf(s+'LowerLeg')]);
 for(const pr of mesh.listPrimitives()){const J=pr.getAttribute('JOINTS_0'),W=pr.getAttribute('WEIGHTS_0');if(done.has(W))continue;done.add(W);const j=[],w=[];for(let i=0;i<W.getCount();i++){j.push(...J.getElement(i,[]));w.push(...W.getElement(i,[]))}sharpenKnees(j,w,pairs);for(let i=0;i<W.getCount();i++)W.setElement(i,w.slice(i*4,i*4+4))}}}
await doc.transform(dedup(),prune({keepLeaves:true}));await io.write(`${APP}/model/${who}.glb`,doc);console.log(who,fs.statSync(`${APP}/model/${who}.glb`).size);
}
