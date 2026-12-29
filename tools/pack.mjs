// 1人分の声を 1本の mp3 にまとめる。頭に目印の音。clips[k] = [始まり, 長さ, 声が立ち上がるまで]
import fs from 'fs';import {execFileSync} from 'child_process';import {LINES} from './lines.mjs';
const SR=24000,OUT='/home/user/ashi-koshi/voice/';fs.mkdirSync(OUT,{recursive:true});
for(const v of (process.env.V||'oneesan,sasayaki,yamato').split(',')){const parts=[],clips={};let n=0;const push=a=>{parts.push(a);n+=a.length};
 const mk=new Float32Array(SR*.4);for(let i=0;i<240;i++)mk[2400+i]=.8*Math.sin(i*2*Math.PI*1000/SR+Math.PI/2);push(mk);
 for(const k in LINES){const b=fs.readFileSync(`raw/${v}_${k}.f32`),a=new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));
  const w=240,e=[];for(let i=0;i<a.length;i+=w){let s=0;for(let j=i;j<Math.min(a.length,i+w);j++)s+=a[j]*a[j];e.push(Math.sqrt(s/w))}
  const so=[...e].sort((x,y)=>y-x),ref=so[Math.floor(so.length*.12)],tgt=v==='sasayaki'?.13:.16;let pk=0;for(const x of a)pk=Math.max(pk,Math.abs(x));const g=Math.min(tgt/ref,v==='sasayaki'?1.3/pk:.98/pk);
  for(let i=0;i<a.length;i++){const x=a[i]*g;a[i]=Math.tanh(x*1.05)/1.0}
  const on=Math.max(0,e.findIndex(x=>x>ref*.35)*w/SR);clips[k]=[+(n/SR).toFixed(4),+(a.length/SR).toFixed(3),+on.toFixed(3)];push(a);push(new Float32Array(SR*.12))}
 const all=new Float32Array(n);let o=0;for(const p of parts){all.set(p,o);o+=p.length}fs.writeFileSync('/tmp/all.f32',Buffer.from(all.buffer));
 execFileSync('ffmpeg',['-y','-loglevel','error','-f','f32le','-ar',SR,'-ac',1,'-i','/tmp/all.f32','-b:a','48k',OUT+v+'.mp3']);fs.writeFileSync(OUT+v+'.json',JSON.stringify({mark:.1,clips}));
 console.log(v,(n/SR).toFixed(0)+'s',fs.statSync(OUT+v+'.mp3').size,'n1-4 on',['n1','n2','n3','n4','k3','k2','k1'].map(k=>clips[k][2]).join())}
