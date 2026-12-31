const fs=require('fs');const {ev}=require('./fast.js')(process.argv[2]);ev(fs.readFileSync('pl.js','utf8'));const gap=+process.argv[3]||6;
console.log(ev(`(()=>{const m=globalThis.PL.mk({difficulty:'hard',seed:3,player:'kai',foe:'mara'});const L=[],sent=[];let on=false,t0=0;m.controllers[1]={think(f,o,mm,it){clearIntent(it);return it;},reset(){}};
m.controllers[0]={think(f,o,mm,it){clearIntent(it);if(!on)return it;const t=m.tick-t0;for(let i=0;i<3;i++){const at=1+${gap}*i;if(t>=at&&!sent[i]){sent[i]=1;it.kick=true;}if(i===2&&t>=at&&t<at+60)it.kickHeld=true;}return it;},reset(){}};
for(let i=0;i<400&&m.phase!=='fight';i++){m.step();if(m.phase==='waiting')m.startRound();}
const f=m.fighters[0],g=m.fighters[1];f.x=0;f.z=0;g.x=0;g.z=1.3;f.yaw=0;g.yaw=Math.PI;g.hp=g.maxHp=9999;on=true;t0=m.tick;
for(let i=0;i<50;i++){m.step();g.x=0;g.z=1.3;const b=(x)=>x?x.btn+'@'+(x.tick)+'/'+x.age:'-';L.push([m.tick-t0,f.state,f.move&&f.move.id,'mt'+f.moveTick+'/'+f.mStartup,'hs'+f.hitStop,'str '+f.stringKeys,b(f.buffer),b(f.bufferNext),f.holdBroke?'broke':'',f.charging?'CHG':''].join(' '));}return L.join('\\n')})()`));
