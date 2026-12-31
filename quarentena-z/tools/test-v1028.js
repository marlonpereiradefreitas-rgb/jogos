// Testa as mecânicas da v1.0.28: Sequência de Abates e Onda Impecável.
const load=require('./harness.js');const file=process.argv[2];let ok=true;
const chk=(c,m)=>{console.log((c?'OK    ':'FALHA ')+m);if(!c)ok=false;};
global.__store={};
const T=load(file),Z=T.ZTD;let t=0;
const frame=()=>{t+=16;T.frame(t);};
frame();
T.els.mapSelect.value='four';
Z.resetGame(7);
Z.G.mode='play';

// 1) Sequência de Abates: 5 abates em sequência geram marco com bônus
Z.G.combo=0;Z.G.comboT=0;
let reward=0;const m0=Z.G.money;
for(let i=0;i<5;i++){const z=Z.acquireZombie('common',1);Z.zombies.push(z);reward+=z.reward;Z.killZombie(z);}
chk(Z.G.combo===5,'5 abates seguidos -> sequência = 5 ('+Z.G.combo+')');
const cb=Math.min(Z.CFG.comboBonusCap,Math.round(5*0.6));
chk(Z.G.money-m0===reward+cb,'marco de 5 paga recompensas + bônus de '+cb+' ('+(Z.G.money-m0)+')');

// 2) a sequência expira após a janela (sem novos abates)
Z.update(Z.CFG.comboWindow+0.1);
chk(Z.G.combo===0,'sequência zera após '+Z.CFG.comboWindow+'s sem abates');

// 3) abates espaçados no tempo NÃO encadeiam
const z1=Z.acquireZombie('common',1);Z.zombies.push(z1);Z.killZombie(z1);
Z.update(Z.CFG.comboWindow+0.5);
const z2=Z.acquireZombie('common',1);Z.zombies.push(z2);Z.killZombie(z2);
chk(Z.G.combo===1,'abates com intervalo maior que a janela reiniciam a sequência ('+Z.G.combo+')');

// 4) Onda Impecável: sem perder vida, bônus da onda sai +25%
Z.resetGame(11);Z.G.mode='play';
Z.G.combo=0;Z.G.comboT=0;
Z.WM.send();
Z.zombies.length=0;Z.WM.queue.length=0;
let before=Z.G.money;Z.WM.checkClear();
const base=Z.CFG.waveBonusBase+Z.CFG.waveBonusPer*1;
chk(Z.G.money-before===base+Math.round(base*Z.CFG.perfectBonus),'onda impecável paga '+(base+Math.round(base*Z.CFG.perfectBonus))+' (base '+base+' +25%) -> '+(Z.G.money-before));

// 5) Onda com vida perdida: sem bônus extra
Z.resetGame(12);Z.G.mode='play';
Z.WM.send();
Z.zombies.length=0;Z.WM.queue.length=0;
Z.G.life=Z.G.life-5;
before=Z.G.money;Z.WM.checkClear();
chk(Z.G.money-before===base,'onda com dano na base paga só a recompensa base ('+(Z.G.money-before)+')');

// 6) determinismo: mesma semente e mesmos comandos = mesmo estado
Z.resetGame(99);Z.G.mode='play';
const seq=()=>{Z.resetGame(99);Z.G.mode='play';Z.WM.send();for(let k=0;k<400;k++)Z.update(1/60);return Z.stateHash();};
chk(seq()===seq(),'mesmo cenário gera mesmo hash de estado');

console.log(ok?'\nTESTE v1.0.28 OK':'\nTESTE v1.0.28 FALHOU');
process.exit(ok?0:1);
