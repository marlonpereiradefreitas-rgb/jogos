// Teste de ponta a ponta das salas online: dois ou três navegadores de verdade, o site servido
// como no GitHub Pages e um broker MQTT local no lugar dos públicos (com atraso e queda de rede).
// Precisa de: npm i --no-save playwright ws   |   Uso: node tools/e2e-salas.js   (leva ~4 min)
const fs=require('fs'),path=require('path'),http=require('http');
// Ambiente de teste: site servido como GitHub Pages + broker MQTT real local no lugar dos públicos.
let chromium;
try{({chromium}=require('playwright'));}catch(_){({chromium}=require(require('child_process').execSync('npm root -g').toString().trim()+'/playwright'));}
const {WebSocketServer}=require('ws');
const ROOT=path.join(__dirname,'..');
const SITE='https://marlonpereiradefreitas-rgb.github.io/jogos/';
const MIME={'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json','.jpg':'image/jpeg'};
// Broker MQTT mínimo (QoS 0), sem contrapressão: cada assinante recebe de forma independente.
// Broker MQTT mínimo (QoS 0). Atraso e queda são aplicados aqui, por aparelho.
const nets=new Map();
function startBroker(){return new Promise(res=>{const srv=http.createServer();const wss=new WebSocketServer({server:srv});
  const subs=new Map();
  const len=n=>{const o=[];do{let b=n%128;n=Math.floor(n/128);if(n)b|=128;o.push(b);}while(n);return Buffer.from(o);};
  wss.on('connection',(ws,req)=>{let buf=Buffer.alloc(0);
    const net=nets.get(decodeURIComponent(req.url.split('/')[1]))||{lag:0,drop:false};
    const later=f=>net.lag?setTimeout(f,net.lag):f();
    const send=d=>later(()=>{if(!net.drop&&ws.readyState===1)ws.send(d);});
    const handle=d=>{if(net.drop)return;buf=Buffer.concat([buf,d]);
      for(;;){if(buf.length<2)return;let m=1,v=0,i=1,c;do{if(i>=buf.length)return;c=buf[i++];v+=(c&127)*m;m*=128;}while(c&128);
        if(buf.length<i+v)return;const h=buf[0],body=buf.subarray(i,i+v);buf=buf.subarray(i+v);const t=h>>4;
        if(t===1)send(Buffer.from([0x20,2,0,0]));
        else if(t===8){const tl=body.readUInt16BE(2);const topic=body.subarray(4,4+tl).toString();if(!subs.has(topic))subs.set(topic,new Set());subs.get(topic).add(send);ws.on('close',()=>subs.get(topic).delete(send));send(Buffer.from([0x90,3,body[0],body[1],0]));}
        else if(t===12)send(Buffer.from([0xd0,0]));
        else if(t===3){const tl=body.readUInt16BE(0),topic=body.subarray(2,2+tl).toString(),q=(h>>1)&3;
          if(q)send(Buffer.from([0x40,2,body[2+tl],body[3+tl]]));
          const pay=body.subarray(2+tl+(q?2:0));const out=Buffer.concat([Buffer.from([0x30]),len(2+tl+pay.length),body.subarray(0,2+tl),pay]);
          for(const s of subs.get(topic)||[])s(out);}}};
    ws.on('message',d=>later(()=>handle(d)));ws.on('error',()=>{});});
  srv.listen(0,()=>res(srv.address().port));});}
async function boot(){
  const port=await startBroker();
  // Sem saída para a internet: só o broker local existe.
  const browser=await chromium.launch({args:['--no-sandbox','--autoplay-policy=no-user-gesture-required','--disable-web-security',
    '--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});
  async function client(name,opts={}){
    const ctx=await browser.newContext(Object.assign({viewport:{width:1366,height:768},serviceWorkers:'block'},opts.context||{}));
    await ctx.route('**/*',route=>{const u=route.request().url();
      if(u.startsWith(SITE)){let p=new URL(u).pathname.replace('/jogos/','')||'index.html';const f=path.join(ROOT,p);
        if(p==='modules/network-multiplayer.js'){let n=0;return route.fulfill({contentType:'application/javascript',body:fs.readFileSync(f,'utf8').replace(/'wss:\/\/(broker|test|mqtt)[^']*'/g,()=>"'ws://127.0.0.1:"+port+"/"+encodeURIComponent(name)+"/r"+(n++)+"'")});}
        if(fs.existsSync(f))return route.fulfill({body:fs.readFileSync(f),contentType:MIME[path.extname(f)]||'application/octet-stream'});
        return route.fulfill({status:404,body:''});}
      return route.abort();});
    const net={lag:opts.lag||0,drop:false};
    nets.set(name,net);
    const page=await ctx.newPage();const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{const t=m.text();if(/Quarentena-Z Guard/.test(t))errors.push(t.slice(0,160));});
    await page.goto(SITE+'index.html'+(opts.query||''));await page.waitForFunction(()=>window.ZTD&&window.QZ_NET_MP);
    await page.evaluate(n=>ZTD.setPlayerName(n),name);
    return {page,ctx,errors,name,net};
  }
  return {browser,client,close:async()=>{await browser.close();process.exit(process.exitCode||0);}};
}
let fail=0;const ok=(c,m)=>{console.log((c?'OK    ':'FALHA ')+m);if(!c)fail++;};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const snap=c=>c.page.evaluate(()=>ZTD.simSnapshot());
async function join(c,code){
  await c.page.click('#btnHomeCoop');await sleep(500);await c.page.click('#tabCoopJoin');
  await c.page.fill('#coopJoinInput',code);await c.page.click('#btnCoopJoinRoom');
  await c.page.waitForFunction(()=>/🟢|❌/.test(document.getElementById('coopJoinFeedback').textContent),null,{timeout:20000});
  return c.page.textContent('#coopJoinFeedback');
}
const place=(c,x,y,key='gunner')=>c.page.evaluate(([x,y,key])=>{
  for(let dy=0;dy<640;dy+=18)for(let dx=0;dx<960;dx+=18){const px=(x+dx)%930+15,py=(y+dy)%610+15;
    if(!ZTD.validSpot(px,py))return !!ZTD.dispatch({type:'place',key,x:px,y:py,playerSlot:ZTD.COOP.mySlot});}
  return false;},[x,y,key]);
async function same(a,b,label){
  await a.page.evaluate(()=>{if(!ZTD.G.paused)ZTD.dispatch({type:'pause',paused:true});});
  await sleep(1500);
  const t0=Date.now();let A=await snap(a),B=await snap(b);
  while(A.tick!==B.tick&&Date.now()-t0<30000){await sleep(500);A=await snap(a);B=await snap(b);}
  if(Date.now()-t0>3000)console.log('      (convergiu em '+Math.round((Date.now()-t0)/1000+1.5)+' s)');
  const diff=Object.keys(A).filter(k=>A[k]!==B[k]);
  ok(diff.length===0,label+' — simulações idênticas (tick '+A.tick+', onda '+A.wave+', torres '+A.towers.split(' ').filter(Boolean).length+', abates '+A.kills+', vida '+A.life+')'+(diff.length?' DIFERE: '+diff.map(k=>k+' '+String(A[k]).slice(0,80)+' | '+String(B[k]).slice(0,80)).join('; '):''));
  await a.page.evaluate(()=>ZTD.dispatch({type:'pause',paused:false}));
}
(async()=>{
  const env=await boot();
  const host=await env.client('Marlon',{lag:90}),guest=await env.client('Amigo',{lag:90});
  // QZ_MAP=bode repete o roteiro em outro mapa
  if(process.env.QZ_MAP)await host.page.evaluate(id=>{const m=document.getElementById('mapSelect');m.value=id;m.dispatchEvent(new Event('change'));},process.env.QZ_MAP);
  await host.page.click('#btnHomeCoop');await sleep(1500);
  const code=(await host.page.textContent('#coopRoomCodeDisplay')).trim();

  // voltar de outro app no meio da conexão não pode derrubar a entrada
  await guest.page.click('#btnHomeCoop');await sleep(400);await guest.page.click('#tabCoopJoin');
  await guest.page.fill('#coopJoinInput',code);await guest.page.click('#btnCoopJoinRoom');
  await guest.page.evaluate(()=>{window.dispatchEvent(new Event('focus'));document.dispatchEvent(new Event('visibilitychange'));});
  await guest.page.waitForFunction(()=>/🟢|❌/.test(document.getElementById('coopJoinFeedback').textContent),null,{timeout:20000});
  ok(/🟢/.test(await guest.page.textContent('#coopJoinFeedback')),'convidado entra mesmo com o navegador voltando ao foco');
  await sleep(800);
  ok((await host.page.textContent('#coopPlayersCountLabel')).trim()==='2/2','Host vê o convidado na sala');

  await host.page.click('#btnCoopStartMatch',{force:true});
  await guest.page.waitForFunction(()=>ZTD.G.mode==='play',null,{timeout:10000}).catch(()=>{});
  ok(await guest.page.evaluate(()=>ZTD.G.mode==='play'),'convidado entra na partida junto com o Host');
  await sleep(1000);
  ok(await place(host,150,120),'Host constrói');
  ok(await place(guest,650,120),'convidado constrói');
  await place(host,250,420,'sniper');await place(guest,650,420,'tesla');
  await sleep(1200);
  ok(await host.page.evaluate(()=>ZTD.towers.length===4)&&await guest.page.evaluate(()=>ZTD.towers.length===4),'as 4 torres aparecem nos dois');
  const money=await guest.page.evaluate(()=>ZTD.G.money);
  ok(money<750,'convidado pagou a própria torre ('+money+')');
  await guest.page.evaluate(()=>ZTD.dispatch({type:'wave'}));
  await sleep(1500);
  ok(await host.page.evaluate(()=>ZTD.WM.num>=1),'convidado consegue chamar a onda');
  await guest.page.evaluate(()=>ZTD.setSpeed(3));await sleep(1500);
  ok(await host.page.evaluate(()=>ZTD.G.speed===3)&&await guest.page.evaluate(()=>ZTD.G.speed===3),'velocidade 3x vale para os dois');
  await sleep(6000);
  await same(host,guest,'após 3x com latência');
  if(process.env.QZ_MAP==='bode'){
    // o convidado toca o sino e vale para os dois
    await sleep(1000);await guest.page.evaluate(()=>{ZTD.dispatch({type:'wave'});});await sleep(1500);
    await guest.page.evaluate(()=>ZTD.dispatch({type:'bell'}));await sleep(2500);
    await same(host,guest,'após o convidado tocar o Sino do Bode');
  }

  guest.net.drop=true;await sleep(4000);
  
  await host.page.evaluate(()=>ZTD.dispatch({type:'wave'}));await place(host,400,500);await sleep(2000);
  guest.net.drop=false;await sleep(18000);
  await same(host,guest,'após o convidado ficar 6 s sem rede');

  // upgrade e venda pelo convidado; tentar mexer na torre do outro é recusado
  const r=await guest.page.evaluate(()=>{const mine=ZTD.towers.find(t=>t.ownerSlot===1),other=ZTD.towers.find(t=>t.ownerSlot===0);
    const denied=ZTD.dispatch({type:'sell',id:other.id})===false;ZTD.G.money>100&&ZTD.dispatch({type:'up',id:mine.id,i:0,path:0});return denied;});
  ok(r,'convidado não vende torre do Host');
  await sleep(1500);
  await guest.page.evaluate(()=>{const mine=ZTD.towers.find(t=>t.ownerSlot===1);ZTD.dispatch({type:'sell',id:mine.id});});
  await sleep(1500);
  await same(host,guest,'após melhoria e venda');

  // reinício pelo Host
  await host.page.evaluate(()=>ZTD.dispatch({type:'restart',seed:4242}));await sleep(2000);
  ok(await guest.page.evaluate(()=>ZTD.G.seed===4242&&ZTD.towers.length===0),'reinício chega ao convidado');
  await place(guest,650,120);await guest.page.evaluate(()=>ZTD.dispatch({type:'wave'}));await sleep(5000);
  await same(host,guest,'depois do reinício');

  // queda definitiva do convidado e volta com outro aparelho, no meio da partida
  await guest.ctx.close();await sleep(16000);
  const late=await env.client('Voltou',{lag:90});
  const msg=await join(late,code);
  ok(/🟢/.test(msg),'entra no meio da partida na vaga de quem caiu: '+msg);
  await late.page.waitForFunction(()=>ZTD.G.mode==='play',null,{timeout:15000}).catch(()=>{});
  await sleep(6000);
  await same(host,late,'quem entrou no meio reconstrói a partida');

  await host.page.evaluate(()=>document.getElementById('btnInGameHome').click());await sleep(500);
  await host.page.click('#btnConfirmHomeExit');await sleep(1500);
  ok(await late.page.evaluate(()=>ZTD.G.paused===true&&!ZTD.COOP.guestOf),'saída do Host avisa o convidado');
  ok(!host.errors.length&&!late.errors.length&&!guest.errors.length,'sem erros de script '+JSON.stringify([host.errors,guest.errors,late.errors]));

  // IA aliada: 3 vagas, só 2 pessoas
  const h=await env.client('H',{lag:60}),g=await env.client('G',{lag:60});
  await h.page.click('#btnHomeCoop');await sleep(1200);await h.page.selectOption('#coopPlayersSelect','3');await sleep(500);
  const c2=(await h.page.textContent('#coopRoomCodeDisplay')).trim();
  await join(g,c2);await sleep(500);
  await h.page.click('#btnCoopStartMatch',{force:true});await sleep(2000);
  await h.page.evaluate(()=>{ZTD.dispatch({type:'wave'});ZTD.setSpeed(3);});await sleep(20000);
  ok(await h.page.evaluate(()=>ZTD.towers.some(t=>t.ownerSlot===2)),'IA aliada constrói');
  await same(h,g,'com IA aliada');
  ok(!h.errors.length&&!g.errors.length,'sem erros na partida com IA '+JSON.stringify([h.errors,g.errors]));
  console.log(fail?('\n'+fail+' FALHA(S)'):'\nSALAS ONLINE OK');process.exitCode=fail?1:0;
  await env.close();
})().catch(e=>{console.error(e);process.exit(2);});
