import fs from 'fs';import {execFileSync} from 'child_process';
export async function sheet(p,list,out,cols=8){fs.rmSync('/tmp/f',{recursive:true,force:true});fs.mkdirSync('/tmp/f');let i=0;for(const fn of list){const u=await p.evaluate(`(()=>{${fn};return document.querySelector('canvas').toDataURL('image/jpeg',.9)})()`);fs.writeFileSync(`/tmp/f/${String(i++).padStart(3,'0')}.jpg`,Buffer.from(u.split(',')[1],'base64'))}
execFileSync('ffmpeg',['-y','-loglevel','error','-i','/tmp/f/%03d.jpg','-vf',`tile=${cols}x${Math.ceil(i/cols)}`,'-frames:v','1',out])}
