// おじさん（man_base.glb = black-suits の model/man.glb）に、お姉さんの動きを写して model/ojisan.glb を作る
import {open} from './srv.mjs';import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {prune,dedup} from '@gltf-transform/functions';import fs from 'fs';
const APP='/home/user/ashi-koshi';
const {p,close}=await open({q:'tools/ojisan.html'});await p.waitForFunction('window.ready',null,{timeout:60000});
const clips=await p.evaluate(()=>{const names=['Idle_Loop','Idle_Talking_Loop','Stretch','WideSquat','SplitSquat','SplitSquat_R','BackLunge','BackLunge_R','SideLunge','SideLunge_R','HipLift','CalfRaise','WallSit'];
 const B=[];mg.scene.traverse(o=>{if(o.isBone)B.push(o)});
 // 立ち姿は おじさん自身の「きちんと立つ」動きを使う
 const mx=new T.AnimationMixer(mg.scene),own=mg.animations.find(a=>a.name==='Idle');
 return names.map(n=>{const idle=n.startsWith('Idle'),d=idle?own.duration:dur(n),ex=!/Loop|Stretch/.test(n),N=ex?41:Math.round(d*20)+1,times=[],pos=[],q={};for(const b of B)q[b.name]=[];
  for(let i=0;i<N;i++){const t=d*i/(N-1);if(idle){mx.stopAllAction();mx.clipAction(own).play();mx.setTime(i===N-1?0:t)}else{mx.stopAllAction();apply(n,ex?Math.min(t,.9999):(i===N-1?0:t))}times.push(t);pos.push(...mg.scene.getObjectByName('hips').position.toArray());
   for(const b of B){const a=q[b.name],v=b.quaternion.toArray();if(a.length){const l=a.length-4;if(v[0]*a[l]+v[1]*a[l+1]+v[2]*a[l+2]+v[3]*a[l+3]<0)v.forEach((x,k)=>v[k]=-x)}a.push(...v)}}
  return{name:n,times,pos,q}})});
await close();
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS),doc=await io.read(APP+'/tools/man_base.glb'),r=doc.getRoot(),buf=r.listBuffers()[0];
for(const a of r.listAnimations()){a.listChannels().forEach(c=>c.dispose());a.listSamplers().forEach(c=>c.dispose());a.dispose()}
const nodes=Object.fromEntries(r.listNodes().map(n=>[n.getName(),n]));
for(const c of clips){const an=doc.createAnimation(c.name),t=doc.createAccessor().setType('SCALAR').setArray(new Float32Array(c.times)).setBuffer(buf);
 const add=(n,path,arr,type)=>{if(!nodes[n])throw Error('node '+n);const s=doc.createAnimationSampler().setInput(t).setOutput(doc.createAccessor().setType(type).setArray(arr).setBuffer(buf)).setInterpolation('LINEAR');an.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(nodes[n]).setTargetPath(path).setSampler(s))};
 add('hips','translation',new Float32Array(c.pos),'VEC3');for(const b in c.q)add(b,'rotation',new Float32Array(c.q[b]),'VEC4')}
// 手袋を はずして素手に（tools/bare_hands.py で作った絵に差しかえる）
for(const [n,f] of [['t_color','ojisan_color.jpg'],['t_orm','ojisan_orm.jpg']]){const t=r.listTextures().find(t=>t.getName()===n);if(!t)throw Error('texture '+n);t.setImage(fs.readFileSync(APP+'/tools/'+f))}
await doc.transform(dedup(),prune({keepLeaves:true}));await io.write(APP+'/model/ojisan.glb',doc);console.log(fs.statSync(APP+'/model/ojisan.glb').size);
