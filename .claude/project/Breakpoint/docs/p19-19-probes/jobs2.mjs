import fs from 'node:fs';
const J=[]; const have=new Set(fs.readdirSync('.'));
const grid=(tag,game,cells,env='')=>{for(const c of cells){const t=(tag+'~'+c.replace(/:/g,'-'));if(have.has('res-'+t+'.jsonl')&&fs.readFileSync('res-'+t+'.jsonl','utf8').includes('DONE'))continue;J.push(`${env} node grid.js ${t} ${game}.js 200 ${c}`)}};
const S='EXTRA=\'{"survival":true}\'';
const ST='boxer,kickboxer,karateka,wrestler,judoka,brawler,capoeira,wingchun,muaythai,taekwondo,sambo,bjj,hapkido,kali,kravmaga,mma'.split(',');
// 1 Block foes, every difficulty
for(const foe of ['brutus','zero','dmitri'])for(const g of ['basem','finm'])grid(`foe-${foe}-${g}`,g,['easy','normal','hard','expert'].flatMap(d=>['press','holdall','holdall1','smartall','smartall1'].filter(s=>g==='basem'||s!=='press').map(s=>`${s}:${d}:0:1`)),`FOE=${foe}`);
// 2 the 15 cells + level 1 scripts
const base=['press','mash','ai','holdall','smartall'], l1=['holdall1','smartall1'];
for(const g of ['basem','finm']){grid(g+'-duel',g,base.concat(l1).flatMap(s=>[`${s}:hard:0:1`,`${s}:hard:0:2`]));grid(g+'-arc',g,base.concat(l1).map(s=>`${s}:hard:3:1`),S);
 grid(g+'-dif',g,['easy','normal','expert'].flatMap(d=>['holdall','smartall','holdall1','smartall1'].map(s=>`${s}:${d}:0:1`)));
 grid('mhm-'+g+'-duel',g,['mashhold:hard:0:1','mashhold:hard:0:2']);grid('mhm-'+g+'-arc',g,['mashhold:hard:3:1'],S);}
// 3 tap checks on the final rule
for(let i=0;i<16;i+=2){const s=ST.slice(i,i+2).join(','),k=ST[i];
 J.push(`STYLES=${s} HOLDS=1,2,3,4,5,6,7,8,9,10,11,12,13,14 node tap1919c.js basem.js finm.js > out/tap-kai-${k}.txt`);
 J.push(`SPEED=10 STYLES=${s} HOLDS=1,2,3,4,5,6,7,8,9,10,11,12,13,14 node tap1919c.js basem.js finm.js > out/tap-sp10-${k}.txt`);}
for(const c of ['cases1','cases2'])J.push(`node unit1914.js finm.js ${c}.json > out/unit-${c}.txt`);
for(const from of [1,6001])for(const [a,b] of [['kai','kai'],['kai','kai_sway'],['kai_sway','kai_sway'],['kai_sway','kai']])J.push(`A=${a} B=${b} node sgrid19.js finm-${from}-${a}-${b} finm.js 200 ${from}`);
// 4 styles: Sway foe MARA, Block foe BRUTUS, three goons
for(const s of ST)for(const [g,n] of [['basem',[0,1,3]],['finm',[1,2,3,4]]]){const P=`PRELUDE=styles.pre.js POS=1 CFG='{"player":"st_${s}"}'`;
 grid(`sty-${g}-${s}`,g,n.map(x=>`rot${x}:hard:0:1`),P);grid(`styb-${g}-${s}`,g,n.map(x=>`rot${x}:hard:0:1`),P+' FOE=brutus');
 grid(`sty-${g}-${s}`,g,n.map(x=>`rot${x}:hard:3:1`),`PRELUDE=styles.pre.js POS=1 CFG='{"player":"st_${s}"}' EXTRA='{"survival":true,"playerId":"st_${s}"}'`);}
// 5 tap cells, switches off, variants
for(const g of ['basem','finm']){grid('tpm-'+g+'-duel',g,[1,4,8].flatMap(n=>[`tapmash${n}:hard:0:1`,`tappress${n}:hard:0:1`,`tapmash${n}:hard:0:2`,`tappress${n}:hard:0:2`]));grid('tpm-'+g+'-arc',g,[1,4,8].flatMap(n=>[`tapmash${n}:hard:3:1`,`tappress${n}:hard:3:1`]),S);}
grid('offm-duel','offm',base.flatMap(s=>[`${s}:hard:0:1`,`${s}:hard:0:2`]));grid('offm-arc','offm',base.map(s=>`${s}:hard:3:1`),S);
for(const g of ['t3m','gl2m']){grid(g+'-duel',g,['holdall:hard:0:1','smartall:hard:0:1','smartall1:hard:0:1']);grid(g+'-arc',g,['holdall:hard:3:1','smartall:hard:3:1','smartall1:hard:3:1'],S);grid('foe-brutus-'+g,g,['holdall1:hard:0:1','smartall1:hard:0:1'],'FOE=brutus');}
fs.writeFileSync('jobs.txt',J.join('\n')+'\n');console.log(J.length);
