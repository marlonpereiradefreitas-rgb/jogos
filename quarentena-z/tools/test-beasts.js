/* Feras do Domador: só aparecem com melhoria, cada uma com a sua mecânica, e a da água não sai da água. */
const path=require('path');
const harness=require('./harness');
const assert=require('assert');
const {ZTD:Z}=harness(process.argv[2]||path.join(__dirname,'..','game.js'));
const W=require('../modules/water.js');
function fresh(map){Z.selectMap(map);Z.resetGame(7);Z.G.money=1e6;Z.G.life=1e6;}
function spot(map,need){   // lugar de construção, com ou sem água ao alcance
  for(let y=60;y<600;y+=8)for(let x=60;x<830;x+=8){if(Z.validSpot(x,y))continue;if(!!W.nearest(map,Z.MAPS[map],x,y,165*1.22)===need)return [x,y];}
  throw new Error('sem lugar em '+map);
}
const run=s=>{for(let i=0;i<s*60;i++)Z.update(1/60);};
const put=(type,d)=>{const z=Z.acquireZombie(type,1);z.dist=d;z.place();Z.zombies.push(z);return z;};

// sem melhoria não há fera: só os dardos do domador
fresh('clareira');
let [x,y]=spot('clareira',true), t=Z.placeTower('dino',x,y);
assert.strictEqual(t.def.cost,260);
for(let i=0;i<20;i++)put('walker',i*Z.PATH_LEN/24);
run(20);
assert.strictEqual(t._dino.atkCount,0,'sem melhoria não há mordida');
assert.strictEqual(t._dino.moving,false);

// fera da água: só se compra com água ao alcance, e nunca sai dela
fresh('forest');
[x,y]=spot('forest',false); t=Z.placeTower('dino',x,y);
assert.strictEqual(Z.upgradeTower(t,undefined,1),false,'sem água não compra a fera da água');
assert.strictEqual(t.tier,0);
assert(Z.upgradeTower(t,undefined,0),'a fera de terra compra em qualquer lugar');
for(const map of ['forest','clareira','laboratorio','four']){
  fresh(map); [x,y]=spot(map,true); t=Z.placeTower('dino',x,y);
  for(let i=0;i<5;i++)assert(Z.upgradeTower(t,0,1),'melhoria de água '+map);
  const b=W.nearest(map,Z.MAPS[map],t.x,t.y,t.s.range*1.22);
  let hurt=0;
  for(let i=0;i<30;i++){put('walker',i*Z.PATH_LEN/34);}
  for(let s=0;s<60*40;s++){Z.update(1/60);const d=t._dino;const c=W.clamp(b,d.x,d.y);assert(Math.hypot(c.x-d.x,c.y-d.y)<1.5,'saiu da água em '+map+' '+d.x+','+d.y);hurt=Math.max(hurt,t.dmgDone||0,(d.atkCount||0));}
  assert(hurt>0,'a fera da água não atacou nada em '+map);
}
// lagos novos não recebem torre; partidas antigas (regras 4) continuam como eram
fresh('forest'); const p=W.ponds('forest')[0];
assert(/água/.test(Z.validSpot(p.x,p.y)||''),'lago deve bloquear');
Z.G._pendingRules=4;Z.resetGame(7);assert(!Z.validSpot(p.x,p.y),'regras 4 não têm lago');
assert.strictEqual(Z.TOWERS.dino.cost,520);
// ascensão: golpe supremo cai sozinho e fere o grupo
fresh('four'); [x,y]=spot('four',false); t=Z.placeTower('gunner',x,y); t.paragon=true; t.recalc();
for(let i=0;i<12;i++){const w=put('walker',300+i*6);w.speed=0;w.hp=w.max=1e7;}
const before=Z.zombies.reduce((n,q)=>n+q.hp,0); t.cd=1e9; run(6);
assert(t._supAt>0,'golpe supremo agendado');
assert(before-Z.zombies.reduce((n,q)=>n+q.hp,0)>(t.def.cost)*5,'o golpe supremo não feriu o grupo');
console.log('FERAS OK');
