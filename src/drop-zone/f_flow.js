<script>
/* =====================================================================
   MAPS
   ===================================================================== */
const MAPS=512,mapImg=document.createElement('canvas');mapImg.width=mapImg.height=MAPS;
function drawMapImage(){
 const c=mapImg.getContext('2d'),img=c.createImageData(MAPS,MAPS),d=img.data;
 for(let j=0;j<MAPS;j++)for(let i=0;i<MAPS;i++){
  const x=i/MAPS*1000-500,z=j/MAPS*1000-500,h=H(x,z),k=(j*MAPS+i)*4;let r,g,b;
  if(h<-.3){const t=clamp(-h/8,0,1);r=40-t*15;g=150-t*40;b=215-t*30}else if(h<1.4){r=233;g=217;b=162}
  else{const s=clamp((h-2)/16,0,1);r=95-s*30;g=172-s*40;b=74-s*20;const p=poiAt(x,z);if(p&&p.kind!=='beach'){r=lerp(r,163,.35);g=lerp(g,139,.35);b=lerp(b,98,.35)}}
  d[k]=r;d[k+1]=g;d[k+2]=b;d[k+3]=255;
 }
 c.putImageData(img,0,0);
 c.fillStyle='rgba(60,50,40,.75)';for(const h of houses){if(h.fort)continue;const a=w2m(h.x0,h.z0,MAPS),b=w2m(h.x1,h.z1,MAPS);c.fillRect(a[0],a[1],Math.max(2,b[0]-a[0]),Math.max(2,b[1]-a[1]))}
 c.fillStyle='rgba(30,90,30,.55)';for(const t of roundTrees.concat(pineTrees)){const a=w2m(t.x,t.z,MAPS);c.fillRect(a[0]-1,a[1]-1,2,2)}
}
function w2m(x,z,S){return[(x+500)/1000*S,(z+500)/1000*S]}
function drawArrow(c,x,y,yaw,s,col){c.save();c.translate(x,y);c.rotate(-yaw);c.fillStyle=col;c.strokeStyle='#000';c.lineWidth=1.5;c.beginPath();c.moveTo(0,-s);c.lineTo(s*.7,s*.8);c.lineTo(0,s*.4);c.lineTo(-s*.7,s*.8);c.closePath();c.fill();c.stroke();c.restore()}
function drawShipPath(c,S){
 const a=w2m(ship.ax,ship.az,S),b=w2m(ship.bx,ship.bz,S);c.setLineDash([8,6]);c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=2.5;c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke();c.setLineDash([]);
 if(ship.t<ship.dur){const [x,,z]=shipPos(ship.t),p=w2m(x,z,S);c.fillStyle='#ffb02e';c.beginPath();c.arc(p[0],p[1],S/90,0,TAU);c.fill()}
}
const mini=$('mini'),mc=mini.getContext('2d');
function drawMini(){
 const S=380,p=player;mc.clearRect(0,0,S,S);
 if(p.mode==='ship'){mc.drawImage(mapImg,0,0,S,S);drawShipPath(mc,S);return}
 const span=240,sc=S/span;               // metres across the minimap
 mc.save();mc.translate(S/2,S/2);mc.scale(sc,sc);mc.translate(-p.x,-p.z);
 mc.drawImage(mapImg,-500,-500,1000,1000);mc.restore();
 for(const t of POIS){const x=(t.x-p.x)*sc+S/2,y=(t.z-p.z)*sc+S/2;if(x>-60&&x<S+60&&y>0&&y<S){mc.font='bold 20px sans-serif';mc.textAlign='center';mc.lineWidth=4;mc.strokeStyle='rgba(0,0,0,.6)';mc.strokeText(t.name,x,y);mc.fillStyle='#fff';mc.fillText(t.name,x,y)}}
 drawArrow(mc,S/2,S/2,p.yaw,13,'#ffb02e');
}
const bigmap=$('bigmap'),bc=bigmap.getContext('2d');let mapOpen=false;
function drawBigMap(){
 const S=800;bc.drawImage(mapImg,0,0,S,S);
 bc.textAlign='center';bc.font='bold 17px sans-serif';
 for(const t of POIS){const [x,y]=w2m(t.x,t.z,S);bc.lineWidth=4;bc.strokeStyle='rgba(0,0,0,.65)';bc.strokeText(t.name.toUpperCase(),x,y);bc.fillStyle='#fff';bc.fillText(t.name.toUpperCase(),x,y)}
 if(player.mode==='ship')drawShipPath(bc,S);
 const [x,y]=w2m(player.x,player.z,S);drawArrow(bc,x,y,player.yaw,12,'#ffb02e');
 bc.fillStyle='rgba(0,0,0,.5)';bc.fillRect(0,S-34,S,34);bc.fillStyle='#fff';bc.font='bold 15px sans-serif';bc.fillText('Press M to close the map',S/2,S-12);
}

/* =====================================================================
   HUD
   ===================================================================== */
let hurtFlash=0,toastT=0,bigShown='';
function toast(s){const t=$('toast');t.textContent=s;t.classList.remove('hide');toastT=2.2}
function showBig(h){if(bigShown===h)return;bigShown=h;$('big').innerHTML=h;$('big').classList.remove('hide')}
function hideBig(){bigShown='';$('big').classList.add('hide')}
const feedEl=$('feed');
function feedAdd(t,by,w){
 const d=document.createElement('div');
 d.innerHTML=by&&by!==t?`${esc(by.name)} <em>eliminated</em> ${esc(t.name)} <em>(${esc(w)})</em>`:`${esc(t.name)} <em>${w==='fall'?'fell too far':'was eliminated'}</em>`;
 if(t===player||by===player)d.className='me';
 feedEl.prepend(d);while(feedEl.children.length>6)feedEl.lastChild.remove();
 setTimeout(()=>{d.style.opacity=0;setTimeout(()=>d.remove(),700)},7000);
 if(by===player&&t!==player)toast('You eliminated '+t.name+'!');
}
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
let slotSig='',hudTick=0;
function updateHud(dt){
 const p=player;
 hudTick-=dt;toastT-=dt;if(toastT<=0)$('toast').classList.add('hide');
 // bars
 $('shBar').firstElementChild.style.width=p.sh+'%';$('shBar').lastElementChild.textContent=Math.ceil(p.sh);
 $('hpBar').firstElementChild.style.width=Math.max(0,p.hp)+'%';$('hpBar').lastElementChild.textContent=Math.max(0,Math.ceil(p.hp));
 // slots
 const sig=p.sel+'|'+p.slots.map(s=>s?s.kind+s.type+s.r+(s.n||''):'-').join(',');
 if(sig!==slotSig){slotSig=sig;
  let h=`<div class="slot${p.sel<0?' sel':''}" style="background:rgba(30,60,90,.6)"><span class="k">Q</span>⛏️</div>`;
  p.slots.forEach((s,i)=>{if(!s){h+=`<div class="slot${p.sel===i?' sel':''}"><span class="k">${i+1}</span></div>`;return}
   const c=itemColor(s),label=s.kind==='gun'?WEAP[s.type].short:HEALS[s.type].short;
   h+=`<div class="slot${p.sel===i?' sel':''}" style="background:linear-gradient(160deg,${c}cc,${c}44);border-color:${p.sel===i?'#fff':c}"><span class="k">${i+1}</span>${label}${s.kind==='heal'?`<span class="n">x${s.n}</span>`:''}</div>`});
  $('slots').innerHTML=h;
 }
 const g=heldGun(p);
 $('ammo').innerHTML=g?`${g.mag}<small> / ${p.ammo[WEAP[g.type].ammo]}</small>`:'';
 if(hudTick<=0){hudTick=.2;
  $('reserve').innerHTML=Object.keys(AMMO).filter(k=>p.ammo[k]>0).map(k=>`<span style="color:${AMMO[k].c}">●</span> ${AMMO[k].name.replace(' ammo','')}: ${p.ammo[k]}`).join('<br>');
  $('alive').textContent='👤 '+aliveCount();$('kills').textContent='💀 '+p.kills;
  const poi=p.mode==='ground'?poiAt(p.x,p.z):null;$('where').textContent=poi?poi.name:'';
 }
 // prompt
 const pr=$('prompt');
 if(p.alive&&p.mode==='ground'&&interactTarget){
  const c=interactTarget.lid!==undefined;
  pr.innerHTML=c?'<b>E</b>Hold to open chest':`<b>E</b><span style="color:${itemColor(interactTarget.it)}">${esc(itemName(interactTarget.it))}</span>`;pr.classList.remove('hide');
 }else pr.classList.add('hide');
 // progress bar
 const pg=$('prog');let label='',k=-1;
 if(p.using){const H_=HEALS[p.using.type];label='Using '+H_.name;k=1-p.useT/H_.time}
 else if(p.reloadT>0&&g){label='Reloading';k=1-p.reloadT/(WEAP[g.type].shell?WEAP[g.type].reload:wReload(g))}
 else if(openHold){label='Opening chest';k=openHold.hold/.45}
 if(k>=0){pg.firstElementChild.textContent=label;pg.querySelector('i').style.width=clamp(k,0,1)*100+'%';pg.classList.remove('hide')}else pg.classList.add('hide');
 // drop phase messages
 if(p.mode==='ship')showBig(ship.t>ship.open?'Press SPACE to jump<small>Look at the map (M) and pick where to land</small>':'Doors opening…<small>Move the mouse to look around</small>');
 else if(p.mode==='fall')showBig('Skydiving<small>Space opens your glider · look down to dive faster</small>');
 else if(bigShown&&bigShown.startsWith('Skydiving'))hideBig();
 const alt=$('alt');if(p.mode==='fall'||p.mode==='glide'){alt.textContent=Math.max(0,Math.round(p.y-groundAt(p.x,p.z,p.y)))+' m';alt.classList.remove('hide')}else alt.classList.add('hide');
}
const _p=new THREE.Vector3();
function drawFx(){
 g2.clearRect(0,0,VW,VH);
 if(!player||!matchOn&&!resultsUp)return;
 const p=player,cx=VW/2,cy=VH/2;
 // scope
 const g=heldGun(p),scoped=g&&WEAP[g.type].scope&&adsK>.6&&p.mode==='ground';
 if(scoped){const r=Math.min(VW,VH)*.42;g2.fillStyle='#000';g2.beginPath();g2.rect(0,0,VW,VH);g2.arc(cx,cy,r,0,TAU,true);g2.fill();
  g2.strokeStyle='rgba(0,0,0,.85)';g2.lineWidth=2;g2.beginPath();g2.moveTo(cx-r,cy);g2.lineTo(cx+r,cy);g2.moveTo(cx,cy-r);g2.lineTo(cx,cy+r);g2.stroke();
  g2.fillStyle='#e33';g2.beginPath();g2.arc(cx,cy,2.5,0,TAU);g2.fill()}
 // crosshair
 if(p.alive&&p.mode==='ground'&&!scoped&&!p.using){
  const s=currentSpread(p),r=Math.max(4,Math.tan(s)/Math.tan(camera.fov*Math.PI/360)*VH/2);
  g2.strokeStyle='rgba(255,255,255,.92)';g2.lineWidth=2;g2.shadowColor='#000';g2.shadowBlur=3;
  if(!g){g2.beginPath();g2.arc(cx,cy,3,0,TAU);g2.stroke()}
  else if(g.type==='shotgun'){g2.beginPath();g2.arc(cx,cy,r,0,TAU);g2.stroke();g2.fillStyle='#fff';g2.fillRect(cx-1,cy-1,2,2)}
  else{for(const [a,b] of[[1,0],[-1,0],[0,1],[0,-1]]){g2.beginPath();g2.moveTo(cx+a*(r+2),cy+b*(r+2));g2.lineTo(cx+a*(r+10),cy+b*(r+10));g2.stroke()}g2.fillStyle='#fff';g2.fillRect(cx-1,cy-1,2,2)}
  g2.shadowBlur=0;
 }
 if(hitMark>0){g2.strokeStyle=hitHead?'#ffd84a':'#fff';g2.lineWidth=2.5;const a=7,b=15;g2.beginPath();for(const [sx,sy] of[[1,1],[1,-1],[-1,1],[-1,-1]]){g2.moveTo(cx+sx*a,cy+sy*a);g2.lineTo(cx+sx*b,cy+sy*b)}g2.stroke()}
 // damage numbers
 g2.textAlign='center';g2.textBaseline='middle';
 for(const d of dmgNums){_p.set(d.x,d.y,d.z).project(camera);if(_p.z>1)continue;const x=(_p.x*.5+.5)*VW,y=(-_p.y*.5+.5)*VH;
  g2.globalAlpha=Math.min(1,d.t*2);g2.font=`900 ${d.big?26:20}px sans-serif`;g2.lineWidth=4;g2.strokeStyle='rgba(0,0,0,.7)';g2.strokeText(d.v,x,y);g2.fillStyle=d.c;g2.fillText(d.v,x,y)}
 g2.globalAlpha=1;
 // where damage came from
 for(const h of hurtMarks){const a=Math.atan2(h.x-p.x,h.z-p.z)-Math.atan2(-Math.sin(p.yaw),-Math.cos(p.yaw));
  g2.save();g2.translate(cx,cy);g2.rotate(-a);g2.strokeStyle=`rgba(255,50,40,${Math.min(1,h.t)*.85})`;g2.lineWidth=7;g2.beginPath();g2.arc(0,0,120,-Math.PI/2-.35,-Math.PI/2+.35);g2.stroke();g2.restore()}
 // red flash when hurt, red edges when low
 const low=p.alive?clamp((35-p.hp)/35,0,1)*.5:0,fl=Math.max(hurtFlash,low);
 if(fl>0){const gr=g2.createRadialGradient(cx,cy,Math.min(VW,VH)*.3,cx,cy,Math.max(VW,VH)*.7);gr.addColorStop(0,'rgba(255,0,0,0)');gr.addColorStop(1,`rgba(220,0,0,${fl})`);g2.fillStyle=gr;g2.fillRect(0,0,VW,VH)}
}

/* =====================================================================
   GAME FLOW
   ===================================================================== */
let paused=false,resultsUp=false,ended=false;
function clearMatch(){
 for(const f of fighters)scene.remove(f.char.root);fighters.length=0;
 for(const d of drops.slice())removeDrop(d);
 for(const c of chests)scene.remove(c.mesh);chests.length=0;
 dmgNums.length=0;hurtMarks.length=0;feedEl.innerHTML='';interactTarget=null;openHold=null;
}
function startMatch(){
 audioOn();clearMatch();
 spawnLoot();startShip();
 player=newFighter(true,'You',OUTFITS[settings.outfit]||OUTFITS[0]);
 player.yaw=Math.atan2(-(ship.bx-ship.ax),-(ship.bz-ship.az))+Math.PI/2;player.pitch=-.35;
 const names=TAGS.slice().sort(()=>Math.random()-.5);
 for(let i=0;i<25;i++)newBot(names[i]);
 mtime=0;matchOn=true;paused=false;resultsUp=false;ended=false;mapOpen=false;slotSig='';
 for(const id of['menu','results','pause','mapScr'])$(id).classList.add('hide');
 $('hud').classList.remove('hide');
 lockMouse();
}
function endMatch(win){
 if(ended)return;ended=true;
 resultsUp=true;matchOn=false;wind(0);if(document.pointerLockElement)document.exitPointerLock();
 const place=win?1:player.place;
 stats.matches++;if(win)stats.wins++;stats.bestKills=Math.max(stats.bestKills,player.kills);localStorage.setItem('dzStats',JSON.stringify(stats));
 $('resT').textContent=win?'#1 Last one standing!':'Eliminated';$('resT').className=win?'win':'';
 $('resBy').textContent=win?'You beat all 25 bots!':player.killedBy?`Taken out by ${player.killedBy.name} with a ${player.killedBy.w}`:'You fell too far.';
 $('resPlace').textContent='#'+place;$('resKills').textContent=player.kills;$('resDmg').textContent=Math.round(player.dmg);
 const s=Math.round(mtime);$('resTime').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
 $('results').classList.remove('hide');$('hud').classList.add('hide');$('mapScr').classList.add('hide');
 showStats();
}
function pauseGame(on){
 if(!matchOn)return;paused=on;$('pause').classList.toggle('hide',!on);
 if(on){lmb=rmb=false;for(const k in keys)keys[k]=false;wind(0)}else lockMouse();
}
function showMenu(){
 matchOn=false;resultsUp=false;paused=false;clearMatch();if(ship.mesh)ship.mesh.visible=false;
 for(const id of['results','pause','mapScr'])$(id).classList.add('hide');$('hud').classList.add('hide');$('menu').classList.remove('hide');showStats();
}
function showStats(){$('stWins').textContent=stats.wins;$('stMatches').textContent=stats.matches;$('stKills').textContent=stats.bestKills}

/* ---------- menu ---------- */
const outfitsEl=$('outfits');
OUTFITS.forEach((o,i)=>{const d=document.createElement('div');d.className='outfit'+(settings.outfit===i?' on':'');
 const hx=c=>'#'+c.toString(16).padStart(6,'0');
 d.innerHTML=`<i style="background:${hx(o.skin)};box-shadow:inset 0 6px 0 ${hx(o.hat||o.hair)}"></i><u style="background:${hx(o.shirt)}"></u>${o.name}`;
 d.onclick=()=>{settings.outfit=i;saveSettings();[...outfitsEl.children].forEach((c,k)=>c.classList.toggle('on',k===i))};outfitsEl.appendChild(d)});
for(const id of['sens','sens2']){const el=$(id);el.value=settings.sens;el.oninput=()=>{settings.sens=+el.value;$('sens').value=$('sens2').value=el.value;$('sensV').textContent=(+el.value).toFixed(2);saveSettings()}}
$('sensV').textContent=(+settings.sens).toFixed(2);
$('gfx').value=settings.gfx;$('gfx').onchange=()=>{settings.gfx=$('gfx').value;saveSettings();applyGfx()};
$('play').onclick=startMatch;$('again').onclick=startMatch;$('toMenu').onclick=showMenu;
$('resume').onclick=()=>pauseGame(false);$('quit').onclick=showMenu;
showStats();

/* =====================================================================
   MAIN LOOP
   ===================================================================== */
function step(dt){
 mtime+=dt;
 // the ship flies over; anyone still aboard at the end is pushed out
 ship.t+=dt;const [sx,sy,sz]=shipPos(ship.t);ship.mesh.position.set(sx,sy,sz);for(const pr of ship.mesh.userData.props)pr.rotation.z+=dt*12;
 if(ship.t>ship.dur*.94)for(const f of fighters)if(f.mode==='ship'&&f.alive)jumpOut(f);
 if(ship.t>ship.dur+4)ship.mesh.visible=false;
 updatePlayer(dt);
 for(const f of fighters)if(!f.isPlayer&&f.alive)botUpdate(f,dt);
 for(const f of fighters){
  if(!f.alive)continue;
  f.fireCd-=dt;f.swingT-=dt;
  const g=heldGun(f);f.bloom=Math.max(0,f.bloom-dt*(g?WEAP[g.type].maxB*1.6:1));
  updateReload(f,dt);updateUse(f,dt);
  if(f.mode!=='ship'&&(f.isPlayer||hypot(f.x-player.x,f.z-player.z)<260))animChar(f,dt);
  else if(f.mode!=='ship'){f.char.root.position.set(f.x,f.y,f.z)}
 }
 updateDrops(dt);updateChests(dt,mtime);updateFx(dt);
 if(millBlades)millBlades.rotation.z+=dt*.6;
 hurtFlash=Math.max(0,hurtFlash-dt*1.5);
 const fp=player.mode==='ship'?{x:sx,z:sz}:player;
 sun.position.set(fp.x+80,140,fp.z+40);sun.target.position.set(fp.x,0,fp.z);
 updateCamera(dt);
 updateHud(dt);
 drawMini();if(mapOpen)drawBigMap();
}
let last=performance.now(),menuT=0;
function frame(now){
 requestAnimationFrame(frame);
 const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
 try{
  if(matchOn&&!paused)step(dt);
  else if(!matchOn&&!resultsUp){menuT+=dt*.05;camera.position.set(Math.cos(menuT)*380,140,Math.sin(menuT)*380);camera.lookAt(0,0,0);if(camera.fov!==60){camera.fov=60;camera.updateProjectionMatrix()}if(millBlades)millBlades.rotation.z+=dt*.6}
  renderer.render(scene,camera);
  drawFx();
 }catch(e){console.error(e);$('err').textContent='Something went wrong: '+e.message}
}

/* ---------- start up ---------- */
buildWorld();buildShip();ship.mesh.visible=false;drawMapImage();applyGfx();
requestAnimationFrame(frame);
</script>
