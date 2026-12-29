import {createRequire} from 'node:module';import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
const {chromium}=createRequire('/opt/node-tools/node_modules/')('playwright');
const M={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.mp3':'audio/mpeg'};
export const APP='/home/user/ashi-koshi';
export const serve=()=>new Promise(k=>{const s=http.createServer((q,r)=>{const u=decodeURI(q.url.split('?')[0]);const f=u.startsWith('/__/')?'/home/user/'+u.slice(4):APP+u.replace(/\/$/,'/index.html');fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':M[path.extname(f)]||'application/octet-stream'});r.end(e?'':b)})}).listen(0,()=>k(s))});
export async function open(o={}){const s=await serve(),b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 const c=await b.newContext({viewport:{width:o.w||375,height:o.h||667},hasTouch:!!o.touch,isMobile:!!o.touch,deviceScaleFactor:o.dpr||1});const p=await c.newPage();
 await p.route('https://cdn.jsdelivr.net/npm/three@0.169.0/**',r=>r.fulfill({body:fs.readFileSync('/home/user/w/node_modules/three/'+r.request().url().split('three@0.169.0/')[1].split('?')[0]),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}}));
 p.errs=[];p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|fonts|ERR_FAILED|swiftshader/i.test(m.text())){p.errs.push(m.text());console.log('  !',m.text().slice(0,600))}});p.on('pageerror',e=>{p.errs.push(e.message);console.log('  !!',e.message,(e.stack||'').split('\n').slice(1,4).join(' | '))});
 p.base=`http://localhost:${s.address().port}/`;await p.goto(p.base+(o.q||''));
 return{p,b,s,close:async()=>{await b.close();s.close()}}}
