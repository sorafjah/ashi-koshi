import {load} from 'chibi-runtime/tts';import fs from 'fs';import {LINES,LIMIT} from './lines.mjs';
const M='/home/user/sorafjah/tts/models/';const f0=globalThis.fetch;globalThis.fetch=async(u,o)=>{u=String(u.url||u);return u.startsWith('file:')?new Response(fs.readFileSync(new URL(u))):f0(u,o)};
// やまとが 読みまちがえやすい所だけ、言いかたを少し変える（意味は同じ）
const YAMATO={g18:'力が、ついてますよ。',f_split1:'そのまま、まっすぐ下へ。',h09:'いっしょに、我慢、我慢。',r07:'つらいときは、浅くても大丈夫ですよ。',i_wall:'壁に背中をつけます。太ももが床と平行になるまで下げて、そのまま、がまんです。'};
fs.mkdirSync('raw',{recursive:true});const only=process.argv[2]&&new RegExp(process.argv[2]);
// yamato（おじさんの声）は もとのモデル chibi-tts に入っている
for(const v of (process.env.V||'oneesan,sasayaki,yamato').split(',')){const e=await load(v==='yamato'?'chibi-tts':new Uint8Array(fs.readFileSync(M+`chibi-tts-${v}-int4.gguf`)),{base:'file://'+M});
 for(const [k,t0] of Object.entries(LINES)){const t=v==='yamato'&&YAMATO[k]||t0;if(only&&!only.test(k))continue;let sp=1,r;const lim=(LIMIT.find(l=>l[0].test(k))||[0,99])[1];
  for(;;){r=e.speak(t,{voice:v,speed:sp});let a=r.audio,pk=0;for(const x of a)pk=Math.max(pk,Math.abs(x));let i=0,j=a.length-1;while(Math.abs(a[i])<pk*.02)i++;while(Math.abs(a[j])<pk*.02)j--;r.a=a.slice(Math.max(0,i-240),j+1200);r.d=r.a.length/r.sampleRate;if(r.d<=lim||sp>=1.35)break;sp+=.05}
  fs.writeFileSync(`raw/${v}_${k}.f32`,Buffer.from(r.a.buffer,r.a.byteOffset,r.a.byteLength));if(sp>1||/^n\d|^k/.test(k))console.log(v,k,r.d.toFixed(2),'x'+sp.toFixed(2),r.d>lim?'LONG':'',r.sampleRate)}}
