import {open} from './srv.mjs';import {sheet} from './lib.mjs';
const {p,close}=await open({q:'__/w/build.html'});await p.waitForFunction('window.ready');
const names=(process.argv[2]||'CalfRaise,BackLunge,SideLunge,WallSit,HipLift').split(',');const L=[];
for(const c of names)for(const v of (process.argv[4]||'0,90').split(',')){const cx=/Side/.test(c)?(/_R/.test(c)?-.3:.3):0,cz=/Back/.test(c)?-.25:0;for(let i=0;i<=6;i++)L.push(`pose('${c}',${i}/6);shot(${v},${cx},${cz})`)}
await sheet(p,L,process.argv[3]||'/tmp/m.jpg',7);await close();
