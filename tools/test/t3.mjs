import {open} from './srv.mjs';
const {p,close}=await open({w:375,h:553});await p.waitForFunction('window.__game&&__game.frames>2',null,{timeout:60000});await p.click('[data-a=help2]');await p.click('[data-a=enter]');await p.waitForFunction('__game.audio.A.bufs.oneesan');
console.log('声の頭',await p.evaluate(async()=>{const Au=__game.audio,o={};await Au.loadVoice('sasayaki');for(const v of ['oneesan','sasayaki']){const {buf,m}=Au.A.bufs[v],d=buf.getChannelData(0),sr=buf.sampleRate;o[v]={shift:Au.A.shift[v],on:['n1','n2','n3','n4'].map(k=>{const [s,l,on]=m.clips[k];const a=Math.round((s+Au.A.shift[v])*sr),n=Math.round(l*sr),w=Math.round(sr*.01);const e=[];for(let i=0;i<n;i+=w){let q=0;for(let j=0;j<w;j++)q+=(d[a+i+j]||0)**2;e.push(Math.sqrt(q/w))}const r=[...e].sort((x,y)=>y-x)[Math.floor(e.length*.12)];return [on,+(e.findIndex(x=>x>r*.35)*.01).toFixed(2),l]})}}return JSON.stringify(o)}));
// 予定表を最後まで進める
for(const [v,tempo] of [['oneesan','fast'],['sasayaki','mid'],['sasayaki','fast']]){console.log(v,tempo,await p.evaluate(async([v,tempo])=>{const g=__game,A=g.audio;g.stage.render=()=>{};Object.assign(g.set,{voice:v,tempo,sets:2,reps:8,rest:30,hold:30});g.state.list=g.ex.map(e=>e.id);A.A.manual=null;await g.api.start();A.A.log.length=0;const b=g.CFG.beat[tempo];let bad=[],P=g.state.P;const base0=A.now()-g.state.pt;let n=0;while(g.state.mode==='play'&&n++<200000)g.api.tick(30,1/30);
 const log=A.A.log.slice(),t0=log[0][1]-P[0].voice[0][1];let ov=0,off=0,rep=0,prev=null;const reps=P.filter(x=>x.k==='rep');
 for(let i=0;i<log.length-1;i++){const e=log[i][1]+A.vlen(v,log[i][0]);if(e>log[i+1][1]+.02){ov++;bad.push(log[i][0]+'>'+log[i+1][0]+' '+(e-log[i+1][1]).toFixed(2))}}
 const ns=log.filter(x=>/^n\d/.test(x[0]));let k=0;for(const r of reps)for(let j=0;j<4;j++){const hit=ns.find(x=>x[0]==='n'+(j+1)&&Math.abs(x[1]-t0-(r.t+j*b))<.001);if(!hit)off++}
 const ph=log.map(x=>x[0]).filter(x=>/^(g|f_|s\d|r0|h\d)/.test(x));ph.forEach((x,i)=>{if(i&&ph[i-1]===x)rep++});
 return `声${log.length} 重なり${ov} ${bad.slice(0,8)} 数のずれ${off}/${reps.length*4} 同じ言葉の連続${rep} 種類${new Set(ph).size} 全体${(P.at(-1).t/60).toFixed(1)}分 終わり=${g.state.mode} 回数${g.state.done.reps}`},[v,tempo]))}
// 足のすべり・床
console.log(await p.evaluate(async()=>{const T=await import('three'),g=__game,S=g.stage,m=S.mesh,a=m.geometry.attributes,bn=m.skeleton.bones.map(b=>b.name),out=[];const dom=[];for(let i=0;i<a.position.count;i+=5){let b=0,w=0;for(let k=0;k<4;k++){const q=a.skinWeight.getComponent(i,k);if(q>w){w=q;b=a.skinIndex.getComponent(i,k)}}dom.push([i,bn[b]])}
 const V=(i)=>{const v=new T.Vector3().fromBufferAttribute(a.position,i);m.applyBoneTransform(i,v);return v.applyMatrix4(m.matrixWorld)};
 for(const e of g.ex)for(const c of e.clip){let low=9,slip=0,ref={},lowB='';for(let j=0;j<=20;j++){S.pose(c,j/20);S.scene.updateMatrixWorld(true);m.skeleton.update();for(const [i,n] of dom){if(/hair/.test(n))continue;const foot=/ball/.test(n),v=V(i);if(v.y<low){low=v.y;lowB=n}
   if(foot){const s=n.slice(-1);const pl=e.alt?(c.endsWith('_R')?'l':'r'):null;if(pl&&s!==pl)continue;if(j===0){if(v.y<.012)ref[i]=v.clone()}else if(ref[i])slip=Math.max(slip,Math.hypot(v.x-ref[i].x,v.z-ref[i].z))}}}
  out.push(c+' 最低'+(low*100).toFixed(1)+'cm('+lowB+') 足のすべり'+(slip*100).toFixed(2)+'cm')}return out.join('\n')}));
await close();
