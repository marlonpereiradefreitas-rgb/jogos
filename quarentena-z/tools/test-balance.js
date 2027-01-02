const assert=require('assert'),B=require('../modules/balance.js');
assert.strictEqual(B.factor('sniper',[0,0,0],false),1,'sem ajuste na base');
assert(B.factor('minefactory',[0,5,0],false)<B.factor('minefactory',[0,0,0],false),'linha forte demais é reduzida');
const m=B.factor('poison',[3,0,0],false);assert(m>B.factor('poison',[0,0,0],false)&&m<B.factor('poison',[5,0,0],false),'ajuste cresce com o nível');
for(const e of Object.values(B.TABLE))for(const v of [e.base,e.asc,...(e.top||[])])if(v!==undefined)assert(v>=.25&&v<=2,'fator fora da faixa: '+v);
const s={dmg:10,burnDps:4,range:100};B.apply(s,.5);assert.deepStrictEqual(s,{dmg:5,burnDps:2,range:100},'só o dano muda');
console.log('BALANCE OK');
