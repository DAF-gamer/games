<script>
/* =====================================================================
   THE DROP SHIP
   ===================================================================== */
const ship={ax:0,az:0,bx:0,bz:0,y:155,t:0,dur:28,mesh:null,open:2.2};
function buildShip(){
 const g=new THREE.Group(),body=new THREE.Mesh(US,new THREE.MeshLambertMaterial({color:0x2a7fd6}));body.scale.set(5,5,17);g.add(body);
 const stripe=new THREE.Mesh(US,new THREE.MeshLambertMaterial({color:0xffb02e}));stripe.scale.set(5.1,1.2,17.1);g.add(stripe);
 bx(g,3.4,2.4,9,0,-6,1,0xe8e8e8);bx(g,3.6,.4,9.4,0,-4.9,1,0x2a7fd6);for(let k=-3;k<=3;k++)bx(g,3.5,.9,1,0,-5.9,1+k*1.25,0x223344);
 for(const s of[-1,1]){bx(g,.4,5,4,s*4,2,14,0xffb02e);bx(g,8,.4,4,0,2+s*0,14,0xffb02e)}
 const props=[];for(const s of[-1,1]){const arm=bx(g,4,.4,.4,s*6,-2,-2,0x555555);const pr=new THREE.Group();pr.position.set(s*8.2,-2,-2.4);bx(pr,.3,5,.3,0,0,0,0x222222);bx(pr,5,.3,.3,0,0,0,0x222222);g.add(pr);props.push(pr)}
 g.userData.props=props;scene.add(g);ship.mesh=g;
}
function shipPos(t){const k=clamp(t/ship.dur,0,1);return[lerp(ship.ax,ship.bx,k),ship.y,lerp(ship.az,ship.bz,k)]}
function startShip(){
 const a=Math.random()*TAU,off=rnd(-140,140),dx=Math.cos(a),dz=Math.sin(a),px=-dz,pz=dx;
 ship.ax=-dx*640+px*off;ship.az=-dz*640+pz*off;ship.bx=dx*640+px*off;ship.bz=dz*640+pz*off;ship.t=0;
 ship.dur=hypot(ship.bx-ship.ax,ship.bz-ship.az)/46;
 ship.mesh.rotation.y=Math.atan2(-(ship.bx-ship.ax),-(ship.bz-ship.az));ship.mesh.visible=true;
}
function jumpOut(f){
 const [x,y,z]=shipPos(ship.t);f.mode='fall';f.x=x+rnd(-2,2);f.z=z+rnd(-2,2);f.y=y-8;f.vy=-2;f.fallT=0;
 f.vx=(ship.bx-ship.ax)/ship.dur*.35;f.vz=(ship.bz-ship.az)/ship.dur*.35;f.char.root.visible=true;
 if(f.isPlayer){sfx.whoosh();hideBig()}
}
function openGlider(f){if(f.mode!=='fall')return;f.mode='glide';if(f.isPlayer)sfx.whoosh()}

/* =====================================================================
   YOUR CONTROLS
   ===================================================================== */
const keys={},pressed={};let lmb=false,rmb=false,lmbHit=false,locked=false,wheel=0;
addEventListener('keydown',e=>{
 const k=e.code;if(!keys[k])pressed[k]=true;keys[k]=true;
 if(['Space','Tab'].includes(k)||k.startsWith('Arrow'))e.preventDefault();
 if(k==='KeyM'&&matchOn&&!paused){mapOpen=!mapOpen;$('mapScr').classList.toggle('hide',!mapOpen)}
});
addEventListener('keyup',e=>{keys[e.code]=false});
const gl=$('gl');
gl.addEventListener('mousedown',e=>{audioOn();if(!matchOn)return;if(!locked){lockMouse();return}if(e.button===0){lmb=true;lmbHit=true}if(e.button===2)rmb=true});
addEventListener('mouseup',e=>{if(e.button===0)lmb=false;if(e.button===2)rmb=false});
gl.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('wheel',e=>{if(locked)wheel+=Math.sign(e.deltaY)},{passive:true});
addEventListener('mousemove',e=>{
 if(!locked||!player)return;
 const k=.0022*settings.sens*(player.ads?camera.fov/72:1);
 player.yaw-=e.movementX*k;player.pitch=clamp(player.pitch-e.movementY*k,-1.45,1.45);
});
function lockMouse(){try{const r=gl.requestPointerLock();if(r&&r.catch)r.catch(()=>{})}catch(e){}}
document.addEventListener('pointerlockchange',()=>{
 locked=document.pointerLockElement===gl;
 if(!locked&&matchOn&&!mapOpen&&!resultsUp)pauseGame(true);
});
function consumePressed(k){const v=pressed[k];pressed[k]=false;return v}

let openHold=null,interactTarget=null;
function camForward(){return[-Math.sin(player.yaw)*Math.cos(player.pitch),Math.sin(player.pitch),-Math.cos(player.yaw)*Math.cos(player.pitch)]}
function updatePlayer(dt){
 const p=player;if(!p.alive)return;
 // inventory keys work in the air too
 for(let i=0;i<5;i++)if(consumePressed('Digit'+(i+1))){selectSlot(p,i)}
 if(consumePressed('KeyQ'))selectSlot(p,-1);
 if(wheel){const order=[-1,0,1,2,3,4];let k=order.indexOf(p.sel);k=(k+(wheel>0?1:-1)+6)%6;selectSlot(p,order[k]);wheel=0}
 if(consumePressed('KeyR'))startReload(p);
 if(consumePressed('KeyG'))dropSel(p);

 const fwX=-Math.sin(p.yaw),fwZ=-Math.cos(p.yaw),rtX=Math.cos(p.yaw),rtZ=-Math.sin(p.yaw);
 let ix=(keys.KeyD?1:0)-(keys.KeyA?1:0),iz=(keys.KeyW?1:0)-(keys.KeyS?1:0);
 let wx=fwX*iz+rtX*ix,wz=fwZ*iz+rtZ*ix;const wl=hypot(wx,wz);if(wl>0){wx/=wl;wz/=wl}

 if(p.mode==='ship'){if(ship.t>ship.open&&consumePressed('Space'))jumpOut(p);return}
 if(p.mode==='fall'){
  p.fallT+=dt;
  const tv=p.pitch<-.6?-60:-42;p.vy+=(tv-p.vy)*Math.min(1,dt*1.5);
  p.vx+=(wx*17-p.vx)*Math.min(1,dt*2);p.vz+=(wz*17-p.vz)*Math.min(1,dt*2);
  if((consumePressed('Space')&&p.fallT>.5)||p.y-groundAt(p.x,p.z,p.y)<34)openGlider(p);
  moveBody(p,dt);if(p.onGround){p.mode='ground';sfx.land()}
  wind(clamp(-p.vy/60,0,1)*.35);return;
 }
 if(p.mode==='glide'){
  const tv=p.pitch<-.5?-12:-8;p.vy+=(tv-p.vy)*Math.min(1,dt*2);
  const sp_=iz>0?21:13;p.vx+=((wl?wx:fwX*.35)*sp_-p.vx)*Math.min(1,dt*1.5);p.vz+=((wl?wz:fwZ*.35)*sp_-p.vz)*Math.min(1,dt*1.5);
  moveBody(p,dt);if(p.onGround){p.mode='ground';sfx.land()}
  wind(.12);return;
 }
 wind(0);
 // ---- on the ground ----
 const it=p.sel>=0?p.slots[p.sel]:null,gun=it&&it.kind==='gun';
 p.ads=rmb&&gun;
 const sprint=keys.ShiftLeft||keys.ShiftRight;
 let speed=p.ads?3.8:p.using?3:sprint&&iz>0&&!lmb?8.6:6.2;
 const acc=p.onGround?14:3.5;
 p.vx+=(wx*speed-p.vx)*Math.min(1,dt*acc);p.vz+=(wz*speed-p.vz)*Math.min(1,dt*acc);
 if(consumePressed('Space')&&p.onGround){p.vy=7.6;p.onGround=false;sfx.jump()}
 p.vy-=GRAV*dt;
 const wasAir=!p.onGround;if(wasAir)p.peakY=Math.max(p.peakY,p.y);else p.peakY=p.y;
 p.landV=0;moveBody(p,dt);
 if(p.landV<-16){damage(p,(-p.landV-16)*3.2,null,'fall',false,p.x,p.y+1,p.z)}
 // things you can pick up / open
 interactTarget=null;let bd=2.3;
 for(const d of drops){if(!d.settled||d.dead)continue;const dd=hypot(d.x-p.x,d.z-p.z);if(Math.abs(d.y-p.y)>1.6)continue;
  if(d.it.kind==='ammo'&&dd<1.7){tryPickup(p,d);continue}
  const fwd=((d.x-p.x)*fwX+(d.z-p.z)*fwZ)/(dd||1),score=dd-fwd*.6;if(score<bd){bd=score;interactTarget=d}}
 for(const c of chests){if(c.opened)continue;const dd=hypot(c.x-p.x,c.z-p.z);if(dd<2.6&&Math.abs(c.y-p.y)<1.6&&dd-1<bd){bd=dd-1;interactTarget=c}}
 if(interactTarget&&interactTarget.lid!==undefined){
  if(keys.KeyE){if(openHold!==interactTarget){openHold=interactTarget;openHold.hold=0}openHold.hold+=dt;if(openHold.hold>=.45){openChest(openHold);openHold=null}}else openHold=null;
 }else{openHold=null;if(interactTarget&&consumePressed('KeyE'))tryPickup(p,interactTarget)}
 pressed.KeyE=false;
 // shooting / using
 const cf=camForward();
 if(gun&&lmb&&(WEAP[it.type].auto||lmbHit)&&!p.using){
  const cx=camera.position.x,cy=camera.position.y,cz=camera.position.z,skip=Math.max(0,camDist-.3);
  const r=traceShot(p,cx+cf[0]*skip,cy+cf[1]*skip,cz+cf[2]*skip,cf[0],cf[1],cf[2],WEAP[it.type].range+skip);
  const tx=cx+cf[0]*(r.t+skip),ty=cy+cf[1]*(r.t+skip),tz=cz+cf[2]*(r.t+skip);
  const scoped=WEAP[it.type].scope&&p.ads;
  const mx=scoped?cx:p.x+rtX*.32,my=scoped?cy:p.y+1.45,mz=scoped?cz:p.z+rtZ*.32;
  let dx=tx-mx,dy=ty-my,dz=tz-mz,dl=hypot(dx,dy,dz);
  if(dl<1.5){dx=cf[0];dy=cf[1];dz=cf[2]}else{dx/=dl;dy/=dl;dz/=dl}
  if(fire(p,mx,my,mz,dx,dy,dz)){const W=WEAP[it.type];p.pitch=Math.min(1.45,p.pitch+(W.scope?.03:it.type==='shotgun'?.035:.006+Math.random()*.006));p.yaw+=rnd(-.003,.003)}
 }else if(it&&it.kind==='heal'&&lmb&&(lmbHit||!p.using)){if(lmbHit||healNeeded(p,it.type))startUse(p)}
 else if(!it&&lmb)swing(p);
 lmbHit=false;
}

/* ---------- camera ---------- */
let camDist=3.4,adsK=0,shipYaw=0;
function updateCamera(dt){
 const p=player;
 if(p.mode==='ship'||!p.alive&&!p.char.root.visible&&p.mode==='ship'){
  const [x,y,z]=shipPos(ship.t),d=55,yaw=p.yaw,pit=clamp(p.pitch,-1.2,.6);
  camera.position.set(x+Math.sin(yaw)*Math.cos(pit)*d,y-Math.sin(pit)*d+6,z+Math.cos(yaw)*Math.cos(pit)*d);
  camera.rotation.set(pit,yaw,0);camera.fov=75;camera.updateProjectionMatrix();return;
 }
 const it=heldGun(p),scope=it&&WEAP[it.type].scope;
 adsK+=((p.ads?1:0)-adsK)*Math.min(1,dt*14);
 let back,right,up,fov;
 if(p.mode==='fall'||p.mode==='glide'){back=7.5;right=0;up=1.4;fov=80}
 else if(scope&&adsK>.6){back=0;right=0;up=.02;fov=WEAP.sniper.adsFov}
 else{back=lerp(3.3,2,adsK);right=lerp(.95,.9,adsK);up=lerp(.32,.3,adsK);fov=lerp(74,it?WEAP[it.type].adsFov:74,adsK)}
 p.char.root.visible=!(scope&&adsK>.6)&&p.alive;
 const px=p.x,py=p.y+1.62,pz=p.z,cp=Math.cos(p.pitch),dx=-Math.sin(p.yaw)*cp,dy=Math.sin(p.pitch),dz=-Math.cos(p.yaw)*cp,rx=Math.cos(p.yaw),rz=-Math.sin(p.yaw);
 const sx=px+rx*right,sy=py+up,sz=pz+rz*right;
 let tx=sx-dx*back,ty=sy-dy*back,tz=sz-dz*back;
 // keep the camera out of walls and the ground
 const vx=tx-sx,vy=ty-sy,vz=tz-sz,vl=hypot(vx,vy,vz);
 if(vl>.05){const t=rayWorld(sx,sy,sz,vx/vl,vy/vl,vz/vl,vl+.3);if(t<vl+.3){const k=Math.max(.1,t-.3)/vl;tx=sx+vx*k;ty=sy+vy*k;tz=sz+vz*k}}
 ty=Math.max(ty,H(tx,tz)+.35);
 camera.position.set(tx,ty,tz);camera.rotation.set(p.pitch,p.yaw,0);
 camDist=hypot(tx-px,ty-py,tz-pz);
 if(Math.abs(camera.fov-fov)>.05){camera.fov=fov;camera.updateProjectionMatrix()}
}

/* =====================================================================
   BOTS
   ===================================================================== */
const TAGS=['NoobSlayer','TacoCat','ZeroChill','PixelPete','Captain404','LagMaster','SirShootsALot','QuickScope','Ghosty','DinoDan','Sweaty_Steve','RNGesus','CampKing','PewPewPaul','xX_Sniper_Xx',
 'NachoAverageGamer','BananaBlaster','SneakyPete','ToastyBoi','MegaMilo','Clutch_Kid','BushCamper','LootGoblin','SpeedyGonzo','PancakeLord','Wobbles','FrostByte','SirLagsAlot','Bot_Jake','Bot_Mia',
 'NotABot','HeadshotHank','ChillPill','SaltyChips','TurboTurtle','JellyJam','MoonWalker','PotatoAim','NinjaNoodle','CaptainCrunchy'];
function newBot(name){
 const b=newFighter(false,name,randomOutfit());
 const skill=rnd(.25,.85);
 let lx,lz;
 if(Math.random()<.75){const p=pick(POIS),a=rnd(0,TAU),r=rnd(0,p.r*.8);lx=p.x+Math.cos(a)*r;lz=p.z+Math.sin(a)*r}
 else{const s=pick(chestSpots.concat(floorSpots));lx=s.x+rnd(-8,8);lz=s.z+rnd(-8,8)}
 // jump when the ship is closest to where we want to land
 const ux=ship.bx-ship.ax,uz=ship.bz-ship.az,L=hypot(ux,uz),k=clamp(((lx-ship.ax)*ux+(lz-ship.az)*uz)/(L*L),0,1);
 b.ai={state:'idle',skill,landX:lx,landZ:lz,jumpAt:clamp(k*ship.dur+rnd(-2,1),ship.open+.2,ship.dur*.93),deployH:rnd(38,75),
  think:rnd(0,.3),target:null,seenT:-99,react:0,strafe:1,strafeT:0,jumpT:rnd(1,3),goal:null,path:[],stuckT:0,lx:0,lz:0,detourT:0,detourA:0,
  huntAt:rnd(140,260),huntPause:0,stuckN:0,skip:new Set(),planSig:'',semiT:0,switchT:0,openT:0,lastX:0,lastZ:0,shotErr:0};
 return b;
}
function gunScore(it){return it.r*10+{pistol:2,smg:5,ar:7,shotgun:6,sniper:6}[it.type]}
function botWants(b,d){
 const it=d.it;
 if(it.kind==='ammo')return b.slots.some(s=>s&&s.kind==='gun'&&WEAP[s.type].ammo===it.type)||b.ammo[it.type]<30;
 if(it.kind==='heal')return b.slots.some(s=>s&&s.kind==='heal'&&s.type===it.type&&s.n<HEALS[s.type].stack)||freeSlot(b)>=0;
 const guns=b.slots.filter(s=>s&&s.kind==='gun');
 const same=guns.find(s=>s.type===it.type);if(same)return gunScore(it)>gunScore(same);
 if(freeSlot(b)>=0)return true;
 const worst=guns.reduce((a,s)=>!a||gunScore(s)<gunScore(a)?s:a,null);return worst&&gunScore(it)>gunScore(worst)+3;
}
function botPickup(b,d){
 const it=d.it;
 if(it.kind==='gun'){const same=b.slots.findIndex(s=>s&&s.kind==='gun'&&s.type===it.type);
  if(same>=0){selectSlot(b,same);return tryPickup(b,d)}
  if(freeSlot(b)<0){let wi=-1;b.slots.forEach((s,i)=>{if(s&&(wi<0||(s.kind==='gun'?gunScore(s):-1)<(b.slots[wi].kind==='gun'?gunScore(b.slots[wi]):-1)))wi=i});selectSlot(b,wi)}}
 if(it.kind==='heal'&&freeSlot(b)<0&&!b.slots.some(s=>s&&s.kind==='heal'&&s.type===it.type))return false;
 return tryPickup(b,d);
}
// route from a bot to (gx,gz) through doors and gates: leave buildings it's in, enter the ones the goal is in
function planPath(b,gx,gz){
 const S=housesAt(b.x,b.z),G=housesAt(gx,gz),path=[];let cx=b.x,cz=b.z;
 const best=(h,ax,az,bx_,bz,out)=>{let bd=1e9,bd_=null;for(const d of h.doors){const c=out?hypot(d.ix-ax,d.iz-az)+hypot(bx_-d.ox,bz-d.oz):hypot(d.ox-ax,d.oz-az)+hypot(bx_-d.ix,bz-d.iz);if(c<bd){bd=c;bd_=d}}return bd_};
 for(const h of S)if(!G.includes(h)){const d=best(h,cx,cz,gx,gz,true);path.push({x:d.ix,z:d.iz},{x:d.ox,z:d.oz});cx=d.ox;cz=d.oz}
 const ins=G.filter(h=>!S.includes(h)).reverse();
 for(const h of ins){const d=best(h,cx,cz,gx,gz,false);path.push({x:d.ox,z:d.oz},{x:d.ix,z:d.iz});cx=d.ix;cz=d.iz}
 path.push({x:gx,z:gz});return path;
}
const placeSig=(x,z)=>housesAt(x,z).length+':'+(houseAt(x,z)?houses.indexOf(houseAt(x,z)):-1);
function setGoal(b,type,x,z,obj){const ai=b.ai;ai.goal={type,x,z,obj,t:mtime,limit:14+hypot(x-b.x,z-b.z)/4};ai.path=planPath(b,x,z);ai.planSig=placeSig(b.x,b.z)}
function bestGunFor(b,d){
 const pref=d<9?['shotgun','smg','pistol','ar','sniper']:d<30?['smg','ar','shotgun','pistol','sniper']:d<90?['ar','sniper','pistol','smg','shotgun']:['sniper','ar','pistol','smg','shotgun'];
 let best=-1,bs=-1;
 b.slots.forEach((s,i)=>{if(!s||s.kind!=='gun')return;if(s.mag<=0&&b.ammo[WEAP[s.type].ammo]<=0)return;const sc=(5-pref.indexOf(s.type))*10+s.r;if(sc>bs){bs=sc;best=i}});
 return best;
}
function botThink(b){
 const ai=b.ai;
 if(ai.target&&!ai.target.alive)ai.target=null;
 // ---- look for enemies ----
 const gunNow=heldGun(b),range=gunNow&&gunNow.type==='sniper'?190:115;
 const cand=[];
 for(const o of fighters){
  if(o===b||!o.alive||(o.mode!=='ground'&&o.mode!=='glide'))continue;
  const dx=o.x-b.x,dz=o.z-b.z,d=hypot(dx,dz);if(d>range)continue;
  const facing=angDiff(b.yaw,Math.atan2(-dx,-dz));
  const aware=o===ai.target||d<20||(b.lastAttacker===o&&mtime-b.lastHitT<4)||Math.abs(facing)<1.15;
  if(aware)cand.push([d,o]);
 }
 cand.sort((a,c)=>a[0]-c[0]);
 let seen=null;
 for(let i=0;i<Math.min(3,cand.length)&&!seen;i++){const o=cand[i][1];if(clearLine(b.x,b.y+1.6,b.z,o.x,o.y+1.3,o.z))seen=o}
 const armed=bestGunFor(b,50)>=0;
 if(seen&&ai.ignore&&ai.ignore.who===seen&&mtime<ai.ignore.until&&!(b.lastAttacker===seen&&mtime-b.lastHitT<3))seen=null;
 if(seen&&!armed){const d=hypot(seen.x-b.x,seen.z-b.z);if(d>9&&!(b.lastAttacker===seen&&mtime-b.lastHitT<3&&d<25))seen=null}
 if(seen){if(seen!==ai.target){ai.target=seen;ai.react=rnd(.3,.75)*(1.45-ai.skill);ai.fightStart=mtime;ai.fightDmg=b.dmg+b.hp+b.sh}ai.seenT=mtime;ai.lastSeenX=seen.x;ai.lastSeenZ=seen.z}
 else if(ai.target&&mtime-ai.seenT>5)ai.target=null;
 // a fight going nowhere for 25 s: give up on it for a while
 if(ai.target&&mtime-ai.fightStart>25){const now=b.dmg+b.hp+b.sh;if(Math.abs(now-ai.fightDmg)<1){ai.ignore={who:ai.target,until:mtime+25};ai.target=null}else{ai.fightStart=mtime;ai.fightDmg=now}}
 if(ai.target&&!armed&&hypot(ai.target.x-b.x,ai.target.z-b.z)>14&&mtime-b.lastHitT>3)ai.target=null;
 if(ai.target){
  ai.state='fight';
  const d=hypot(ai.target.x-b.x,ai.target.z-b.z),gi=bestGunFor(b,d);
  if(gi>=0&&gi!==b.sel&&mtime>ai.switchT&&!b.using){selectSlot(b,gi);ai.switchT=mtime+1.2}
  if(gi<0&&b.sel>=0&&!b.using)selectSlot(b,-1);
  return;
 }
 // ---- heal up when safe ----
 const heals=b.slots.map((s,i)=>s&&s.kind==='heal'&&healNeeded(b,s.type)?i:-1).filter(i=>i>=0);
 if(heals.length&&b.hp+b.sh<170&&mtime-b.lastHitT>2.5){
  ai.state='heal';
  if(!b.using){const order=['shieldpot','medkit','smallshield','bandage'];heals.sort((x,y)=>order.indexOf(b.slots[x].type)-order.indexOf(b.slots[y].type));selectSlot(b,heals[0]);startUse(b)}
  return;
 }
 if(ai.state==='heal'&&b.using)return;
 // reload while nothing is happening
 for(const s of b.slots)if(s&&s.kind==='gun'&&s.mag<WEAP[s.type].mag&&b.ammo[WEAP[s.type].ammo]>0){if(b.slots[b.sel]!==s)selectSlot(b,b.slots.indexOf(s));startReload(b);break}
 // ---- loot ----
 const guns=b.slots.filter(s=>s&&s.kind==='gun').length;
 if(ai.goal&&(ai.goal.type==='chest'&&ai.goal.obj.opened||ai.goal.type==='drop'&&ai.goal.obj.dead))ai.goal=null;
 // can't reach it in time: forget it and don't try that one again
 if(ai.goal&&(ai.goal.type==='chest'||ai.goal.type==='drop')&&mtime-ai.goal.t>ai.goal.limit){ai.skip.add(ai.goal.obj);if(ai.goal.obj.claim===b)ai.goal.obj.claim=null;ai.goal=null}
 // walked into or out of a house since planning: plan the route again (doors)
 if(ai.goal&&placeSig(b.x,b.z)!==ai.planSig){ai.path=planPath(b,ai.goal.x,ai.goal.z);ai.planSig=placeSig(b.x,b.z)}
 if(!ai.goal||ai.goal.type==='roam'||ai.goal.type==='hunt'){
  let best=null,bd=guns===0?140:guns<2?70:35;
  if(guns<3||b.slots.filter(s=>s&&s.kind==='heal').length<2||!armed){
   for(const c of chests){if(c.opened||(c.claim&&c.claim!==b&&c.claim.alive)||ai.skip.has(c))continue;const d=hypot(c.x-b.x,c.z-b.z)+Math.abs(c.y-b.y)*3;if(d<bd){bd=d;best=['chest',c]}}
   for(const d of drops){if(!d.settled||(d.claim&&d.claim!==b&&d.claim.alive)||ai.skip.has(d)||(d.y>H(d.x,d.z)+2.2&&!houseAt(d.x,d.z)))continue;const dd=hypot(d.x-b.x,d.z-b.z)+Math.abs(d.y-b.y)*3;if(dd<bd*.85&&botWants(b,d)){bd=dd;best=['drop',d]}}
  }
  if(best){best[1].claim=b;setGoal(b,best[0],best[1].x,best[1].z,best[1])}
 }
 if(ai.goal&&(ai.goal.type==='chest'||ai.goal.type==='drop')){ai.state='loot';return}
 // ---- hunt or wander ----
 const alive=aliveCount();
 if((mtime>ai.huntAt||alive<=6)&&!(mtime<ai.huntPause&&ai.goal)){
  let tgt=null,td=1e9;for(const o of fighters){if(o===b||!o.alive||o.mode!=='ground')continue;const d=hypot(o.x-b.x,o.z-b.z);if(d<td){td=d;tgt=o}}
  if(tgt&&(!ai.goal||ai.goal.type!=='hunt'||hypot(ai.goal.x-tgt.x,ai.goal.z-tgt.z)>3||placeSig(ai.goal.x,ai.goal.z)!==placeSig(tgt.x,tgt.z))){setGoal(b,'hunt',tgt.x,tgt.z,tgt)}
  ai.state='move';return;
 }
 if(!ai.goal||hypot(ai.goal.x-b.x,ai.goal.z-b.z)<4){
  let x,z;for(let k=0;k<20;k++){const p=pick(POIS);x=p.x+rnd(-p.r,p.r);z=p.z+rnd(-p.r,p.r);if(Math.random()<.4){x=b.x+rnd(-120,120);z=b.z+rnd(-120,120)}if(H(x,z)>1&&!nearAnyObs(x,z,1))break}
  setGoal(b,'roam',x,z,null);
 }
 ai.state='move';
}
// steer toward a point, going around walls and trees
function steer(b,tx,tz,dt){
 const ai=b.ai;let dx=tx-b.x,dz=tz-b.z;const d=hypot(dx,dz);if(d<.01)return[0,0];dx/=d;dz/=d;
 if(ai.detourT>0){ai.detourT-=dt;const c=Math.cos(ai.detourA),s=Math.sin(ai.detourA);return[dx*c-dz*s,dx*s+dz*c]}
 const probe=Math.min(2.4,d);
 if(rayObs(b.x,b.y+.6,b.z,dx,0,dz,probe)<probe){
  for(const a of[.7,-.7,1.3,-1.3,2,-2]){const c=Math.cos(a),s=Math.sin(a),ex=dx*c-dz*s,ez=dx*s+dz*c;if(rayObs(b.x,b.y+.6,b.z,ex,0,ez,2.4)===Infinity){ai.detourT=.35;ai.detourA=a;return[ex,ez]}}
 }
 if(H(b.x+dx*3,b.z+dz*3)<-.9){const l=hypot(b.x,b.z)||1;return[-b.x/l,-b.z/l]}
 return[dx,dz];
}
function botUpdate(b,dt){
 const ai=b.ai;
 if(b.mode==='ship'){if(ship.t>=ai.jumpAt)jumpOut(b);return}
 if(b.mode==='fall'||b.mode==='glide'){
  const dx=ai.landX-b.x,dz=ai.landZ-b.z,d=hypot(dx,dz)||1,top=b.mode==='fall'?17:19;
  b.vx+=(dx/d*Math.min(top,d)-b.vx)*Math.min(1,dt*2);b.vz+=(dz/d*Math.min(top,d)-b.vz)*Math.min(1,dt*2);
  b.yaw=Math.atan2(-b.vx,-b.vz);
  if(b.mode==='fall'){b.vy+=(-46-b.vy)*Math.min(1,dt*1.5);if(b.y-groundAt(b.x,b.z,b.y)<ai.deployH)openGlider(b)}
  else b.vy+=(-9-b.vy)*Math.min(1,dt*2);
  moveBody(b,dt);if(b.onGround){b.mode='ground'}
  return;
 }
 ai.think-=dt;if(ai.think<=0){ai.think=rnd(.18,.32);botThink(b)}
 let wx=0,wz=0,speed=6.2,wantYaw=null,jump=false;
 b.ads=false;
 if(ai.state==='fight'&&ai.target){
  const t=ai.target,dx=t.x-b.x,dz=t.z-b.z,d=hypot(dx,dz)||1,it=heldGun(b);
  const visible=mtime-ai.seenT<.5;
  const want=it?{shotgun:5,smg:11,pistol:16,ar:26,sniper:70}[it.type]:1.6;
  wantYaw=Math.atan2(-dx,-dz);
  ai.strafeT-=dt;if(ai.strafeT<=0){ai.strafe=Math.random()<.5?-1:1;ai.strafeT=rnd(.5,1.6)}
  let fx_=0,fz=0;
  if(!visible){const [sx,sz]=steer(b,ai.lastSeenX??t.x,ai.lastSeenZ??t.z,dt);fx_=sx;fz=sz;speed=6.5}
  else{
   const toward=d>want+5?1:d<want-4?-1:0;
   let ax=dx/d,az=dz/d;
   if(toward>0){let px=t.x,pz=t.z;
    if(placeSig(t.x,t.z)!==placeSig(b.x,b.z)){const hp=planPath(b,t.x,t.z);px=hp[0].x;pz=hp[0].z}
    [ax,az]=steer(b,px,pz,dt)}
   fx_=ax*toward+(-dz/d)*ai.strafe*(toward>0?.5:.9);fz=az*toward+(dx/d)*ai.strafe*(toward>0?.5:.9);
   const l=hypot(fx_,fz)||1;fx_/=l;fz/=l;speed=it?5.4:7.5;
   if(rayObs(b.x,b.y+.6,b.z,fx_,0,fz,1.6)<1.6){ai.strafe*=-1;fx_=-fx_*.3;fz=-fz*.3}
   ai.jumpT-=dt;if(ai.jumpT<=0&&d<35){jump=true;ai.jumpT=rnd(1.2,3.5)}
  }
  wx=fx_;wz=fz;
  if(it&&d>24&&it.type!=='shotgun')b.ads=true;
  // shoot
  if(visible){
   if(ai.react>0)ai.react-=dt;
   else if(!it){if(d<2.3)swing(b)}
   else if(Math.abs(angDiff(b.yaw,wantYaw))<.18){
    ai.semiT-=dt;
    const W=WEAP[it.type];
    if(W.auto||ai.semiT<=0){
     const head=Math.random()<ai.skill*.22,ty=t.y+(head?1.7:1.15),ox=b.x,oy=b.y+1.45,oz=b.z;
     let ddx=t.x-ox,ddy=ty-oy,ddz=t.z-oz;const dl=hypot(ddx,ddy,ddz);ddx/=dl;ddy/=dl;ddz/=dl;
     const err=(.012+.055*(1-ai.skill))*(1+hypot(t.vx,t.vz)/9)*(b.ads?.8:1.15);
     const [ex,ey,ez]=spreadDir(ddx,ddy,ddz,err);
     if(fire(b,ox,oy,oz,ex,ey,ez))ai.semiT=1/W.rate+rnd(.06,.3)*(1.2-ai.skill);
    }
   }
  }
 }else if(ai.state==='heal'){
  ai.strafeT-=dt;if(ai.strafeT<=0){ai.strafe=-ai.strafe;ai.strafeT=rnd(.6,1.4)}
  wx=Math.cos(b.yaw)*ai.strafe*.4;wz=-Math.sin(b.yaw)*ai.strafe*.4;speed=3;
 }else if(ai.goal){
  // walk the path (door waypoints first)
  while(ai.path.length>1&&hypot(ai.path[0].x-b.x,ai.path[0].z-b.z)<1.3)ai.path.shift();
  const wp=ai.path[0]||ai.goal,dd=hypot(ai.goal.x-b.x,ai.goal.z-b.z);
  const [sx,sz]=steer(b,wp.x,wp.z,dt);wx=sx;wz=sz;speed=dd>30?8.2:6.2;
  if(ai.path.length<=1){
   if(ai.goal.type==='chest'&&dd<2.2){wx=wz=0;ai.openT+=dt;if(ai.openT>.5){openChest(ai.goal.obj);ai.openT=0;ai.goal=null;ai.think=.6}}
   else if(ai.goal.type==='drop'&&dd<1.7){if(!ai.goal.obj.dead)botPickup(b,ai.goal.obj);ai.goal=null;ai.think=.1}
   else if(dd<2.5&&ai.goal.type!=='hunt'){ai.goal=null}
  }
  // stuck? take a detour and hop
  ai.stuckT+=dt;
  if(ai.stuckT>.9){if(hypot(b.x-ai.lx,b.z-ai.lz)<.7){ai.detourT=rnd(.6,1.3);ai.detourA=(Math.random()<.5?1:-1)*rnd(1,2);jump=true;if(++ai.stuckN>5){ai.stuckN=0;if(ai.goal.type==='chest'||ai.goal.type==='drop')ai.skip.add(ai.goal.obj);ai.goal=null;ai.huntPause=mtime+rnd(5,9);for(let k=0;k<12;k++){const a=rnd(0,TAU),r=rnd(15,35),x=b.x+Math.cos(a)*r,z=b.z+Math.sin(a)*r;if(H(x,z)>.8&&!nearAnyObs(x,z,1.5)){setGoal(b,'roam',x,z,null);break}}}}else ai.stuckN=0;ai.stuckT=0;ai.lx=b.x;ai.lz=b.z}
 }
 // grab ammo lying right next to us
 for(const d of drops)if(d.settled&&d.it.kind==='ammo'&&Math.abs(d.x-b.x)<1.6&&Math.abs(d.z-b.z)<1.6&&Math.abs(d.y-b.y)<1.5&&botWants(b,d)){tryPickup(b,d);break}
 const wl=hypot(wx,wz);if(wl>1){wx/=wl;wz/=wl}
 if(wantYaw===null&&wl>.1)wantYaw=Math.atan2(-wx,-wz);
 if(wantYaw!==null){const turn=(4+ai.skill*6)*dt;b.yaw+=clamp(angDiff(b.yaw,wantYaw),-turn,turn)}
 if(ai.target){const t=ai.target;b.pitch=Math.atan2(t.y+1.1-(b.y+1.45),hypot(t.x-b.x,t.z-b.z))}else b.pitch*=.9;
 const acc=b.onGround?12:3;
 b.vx+=(wx*speed-b.vx)*Math.min(1,dt*acc);b.vz+=(wz*speed-b.vz)*Math.min(1,dt*acc);
 if(jump&&b.onGround){b.vy=7.6;b.onGround=false}
 b.vy-=GRAV*dt;b.landV=0;moveBody(b,dt);
 if(b.landV<-16)damage(b,(-b.landV-16)*3.2,null,'fall',false,b.x,b.y+1,b.z);
}
</script>
