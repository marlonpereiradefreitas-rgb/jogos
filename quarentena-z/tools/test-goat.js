// Morro do Bode: sino, Bode Dourado e determinismo.
const assert=require('assert'),G=require('../modules/goat-map.js');
const L=require('../modules/map-mechanics.js');
assert(L.MAPS.bode&&L.MAPS.bode.special&&L.unlocked('bode',{kills:0,wins:0,medals:0}),'mapa bode existe e já vem liberado');
const mk=(dist,extra)=>Object.assign({dist,max:1000,hp:1000,D:{},dead:false,reached:false},extra);
function run(){
  const zs=[mk(900),mk(500),mk(700,{D:{boss:true}}),mk(600,{D:{flying:true}})],S=G.create(),paid=[],stunned=[];
  let wave=3;
  const env={get wave(){return wave;},active:true,zombies:zs,pathLen:1500,hurt:(z,d)=>z.hp-=d,stun:z=>stunned.push(z),move:(z,d)=>z.dist=d,reward:c=>paid.push(c)};
  assert(G.ring(S,env),'sino toca');assert(!G.ring(S,env),'não toca em recarga');
  for(let i=0;i<180;i++)G.step(S,1/60,env);
  assert.strictEqual(zs[0].dist,900-G.RULES.push,'empurra o infectado comum');
  assert.strictEqual(zs[2].dist,700-G.RULES.bossPush,'chefe recua menos');
  assert.strictEqual(zs[3].dist,600,'voador não é atropelado');
  assert.strictEqual(zs[3].hp,1000);assert(zs[1].hp<1000&&stunned.length===3,'cada um é atingido uma vez');
  assert(!S.charge&&!S.gold,'o dourado não aparece na onda 3');
  wave=4;for(let i=0;i<60*5;i++)G.step(S,1/60,env);
  assert(S.gold&&S.gold.d>0,'dourado aparece na onda 4');
  assert.strictEqual(G.catchGold(S,env),190);assert.strictEqual(G.catchGold(S,env),false,'paga só uma vez');
  for(let i=0;i<60*6;i++)G.step(S,1/60,env);
  assert(!S.gold,'um dourado por onda');
  wave=8;for(let i=0;i<60*40;i++)G.step(S,1/60,env);
  assert(!S.gold&&S.goldWave===8,'se ninguém tocar, ele foge');
  assert(S.cd===0&&G.ring(S,env),'o sino recarrega');
  return JSON.stringify([zs.map(z=>[z.dist,z.hp]),paid,S]);
}
assert.strictEqual(run(),run(),'determinístico');
console.log('BODE OK');

// toda zona do jogo precisa da miniatura pronta (node tools/make-thumbs.js)
const fs=require('fs'),path=require('path');
const srv=fs.readFileSync(path.join(__dirname,'..','server.js'),'utf8');
const ids=srv.match(/VALID_MAPS = new Set\(\[([\s\S]*?)\]\)/)[1].match(/[a-z]+/g);
assert(ids.length>=31,'lista de mapas: '+ids.length);
for(const id of ids)assert(fs.existsSync(path.join(__dirname,'..','assets','thumbs',id+'.jpg')),'falta a miniatura de '+id);
console.log('MINIATURAS OK: '+ids.length);
