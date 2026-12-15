<script>
/* =====================================================================
   SOUND (synthesized, no files)
   ===================================================================== */
let AC=null,master=null,noiseBuf=null,muted=false;
function audioOn(){
 if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=.6;master.connect(AC.destination);
  noiseBuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch(e){}}
 if(AC&&AC.state==='suspended')AC.resume();
}
const _v=new THREE.Vector3(),_r=new THREE.Vector3();
function spatial(x,y,z){ // volume and left/right pan for a sound at x,y,z
 if(x===undefined)return[1,0];
 const dx=x-camera.position.x,dy=y-camera.position.y,dz=z-camera.position.z,d=hypot(dx,dy,dz);
 _r.set(1,0,0).applyQuaternion(camera.quaternion);
 return[1/(1+d/22),d>.5?clamp((dx*_r.x+dz*_r.z)/d,-1,1)*.7:0];
}
function out(vol,pan){const g=AC.createGain();g.gain.value=vol;if(AC.createStereoPanner){const p=AC.createStereoPanner();p.pan.value=pan;g.connect(p);p.connect(master)}else g.connect(master);return g}
function noise(dur,type,freq,q,vol,pan,delay){
 const t=AC.currentTime+(delay||0),s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();
 s.buffer=noiseBuf;f.type=type;f.frequency.value=freq;f.Q.value=q||1;
 g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0005,t+dur);
 s.connect(f);f.connect(g);g.connect(out(1,pan));s.start(t,Math.random()*.5);s.stop(t+dur+.05);
}
function tone(f0,f1,dur,type,vol,pan,delay){
 const t=AC.currentTime+(delay||0),o=AC.createOscillator(),g=AC.createGain();
 o.type=type||'sine';o.frequency.setValueAtTime(f0,t);if(f1)o.frequency.exponentialRampToValueAtTime(f1,t+dur);
 g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0005,t+dur);o.connect(g);g.connect(out(1,pan));o.start(t);o.stop(t+dur+.05);
}
const sfx={
 gun(type,x,y,z){if(!AC||muted)return;const [v,p]=spatial(x,y,z);if(v<.03)return;
  if(type==='pistol'){noise(.13,'bandpass',1900,.8,.5*v,p);tone(420,90,.08,'square',.06*v,p)}
  else if(type==='smg'){noise(.08,'bandpass',2600,.9,.38*v,p);tone(300,90,.05,'square',.04*v,p)}
  else if(type==='ar'){noise(.16,'lowpass',2300,.7,.6*v,p);tone(160,50,.12,'sine',.25*v,p)}
  else if(type==='shotgun'){noise(.34,'lowpass',1300,.6,.95*v,p);tone(110,40,.25,'sine',.4*v,p);noise(.08,'highpass',3000,1,.15*v,p,.32);noise(.06,'highpass',2500,1,.15*v,p,.45)}
  else if(type==='sniper'){noise(.5,'lowpass',1700,.6,1*v,p);tone(900,120,.06,'square',.2*v,p);tone(90,35,.4,'sine',.4*v,p)}},
 swing(){if(!AC||muted)return;noise(.15,'bandpass',900,2,.2,0)},
 thunk(x,y,z){if(!AC||muted)return;const [v,p]=spatial(x,y,z);noise(.1,'lowpass',500,1,.5*v,p)},
 hit(head){if(!AC||muted)return;tone(head?1500:1100,head?1800:900,.07,'triangle',.18,0);if(head)tone(2200,2600,.1,'sine',.12,0,.03)},
 shieldHit(){if(!AC||muted)return;tone(1700,1300,.06,'sine',.14,0)},
 shieldBreak(){if(!AC||muted)return;noise(.35,'highpass',2400,1,.35,0);tone(1800,500,.3,'triangle',.15,0)},
 hurt(){if(!AC||muted)return;tone(220,120,.18,'sawtooth',.12,0);noise(.12,'lowpass',800,1,.25,0)},
 chest(x,y,z){if(!AC||muted)return;const [v,p]=spatial(x,y,z);[660,880,1100,1320].forEach((f,i)=>tone(f,0,.25,'triangle',.12*v,p,i*.06))},
 pickup(){if(!AC||muted)return;tone(700,1100,.08,'sine',.15,0)},
 reload(){if(!AC||muted)return;noise(.05,'bandpass',3000,3,.2,0);noise(.05,'bandpass',2200,3,.2,0,.18)},
 healDone(){if(!AC||muted)return;tone(520,0,.12,'sine',.15,0);tone(780,0,.18,'sine',.15,0,.1)},
 elim(){if(!AC||muted)return;tone(880,0,.12,'square',.08,0);tone(1320,0,.2,'square',.08,0,.1)},
 land(){if(!AC||muted)return;noise(.2,'lowpass',400,1,.5,0)},
 whoosh(){if(!AC||muted)return;noise(.6,'bandpass',600,.6,.25,0)},
 jump(){if(!AC||muted)return;noise(.08,'lowpass',600,1,.12,0)},
 empty(){if(!AC||muted)return;tone(1400,0,.03,'square',.05,0)}
};
let windGain=null;
function wind(level){ // rushing air while skydiving
 if(!AC)return;
 if(!windGain){const s=AC.createBufferSource(),f=AC.createBiquadFilter();s.buffer=noiseBuf;s.loop=true;f.type='lowpass';f.frequency.value=700;windGain=AC.createGain();windGain.gain.value=0;s.connect(f);f.connect(windGain);windGain.connect(master);s.start()}
 windGain.gain.setTargetAtTime(muted?0:level,AC.currentTime,.15);
}

/* =====================================================================
   EFFECTS: tracers, impact bits, damage numbers
   ===================================================================== */
const tracers=[],bits=[],dmgNums=[],hurtMarks=[];let hitMark=0,hitHead=false;
const tracerMat=new THREE.LineBasicMaterial({color:0xfff2a8,transparent:true,opacity:.9});
for(let i=0;i<50;i++){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,0,0,1],3));const l=new THREE.Line(g,tracerMat.clone());l.visible=false;l.frustumCulled=false;scene.add(l);tracers.push({l,t:0})}
let tracerI=0;
function tracer(ax,ay,az,bx_,by,bz,col){
 const tr=tracers[tracerI++%tracers.length],p=tr.l.geometry.attributes.position;
 p.setXYZ(0,ax,ay,az);p.setXYZ(1,bx_,by,bz);p.needsUpdate=true;tr.l.material.color.set(col||0xfff2a8);tr.l.material.opacity=.9;tr.l.visible=true;tr.t=.07;
}
const bitGeo=new THREE.BoxGeometry(.08,.08,.08);
function burst(x,y,z,col,n,spd){for(let i=0;i<n;i++){let b=bits.find(b=>!b.m.visible);if(!b){if(bits.length>160)continue;b={m:new THREE.Mesh(bitGeo,new THREE.MeshBasicMaterial({color:col}))};scene.add(b.m);bits.push(b)}
 b.m.material.color.set(col);b.m.visible=true;b.m.position.set(x,y,z);b.vx=rnd(-1,1)*spd;b.vy=rnd(.2,1.2)*spd;b.vz=rnd(-1,1)*spd;b.t=rnd(.25,.5)}}
function updateFx(dt){
 for(const t of tracers)if(t.l.visible){t.t-=dt;t.l.material.opacity=Math.max(0,t.t/.07)*.9;if(t.t<=0)t.l.visible=false}
 for(const b of bits)if(b.m.visible){b.t-=dt;b.vy-=14*dt;b.m.position.x+=b.vx*dt;b.m.position.y+=b.vy*dt;b.m.position.z+=b.vz*dt;if(b.t<=0)b.m.visible=false}
 for(let i=dmgNums.length-1;i>=0;i--){const d=dmgNums[i];d.t-=dt;d.y+=dt*1.2;if(d.t<=0)dmgNums.splice(i,1)}
 for(let i=hurtMarks.length-1;i>=0;i--){hurtMarks[i].t-=dt;if(hurtMarks[i].t<=0)hurtMarks.splice(i,1)}
 hitMark-=dt;
}

/* =====================================================================
   SHOOTING
   ===================================================================== */
const HITBOX=[[1.72,.24,1],[1.25,.36,0],[.85,.3,0],[.42,.27,0]];   // [height, radius, isHead]
// what a bullet hits first: a fighter (and where) or the world
function traceShot(shooter,ox,oy,oz,dx,dy,dz,range){
 const tw=rayWorld(ox,oy,oz,dx,dy,dz,range);
 let best=Math.min(tw,range),who=null,head=false;
 for(const f of fighters){
  if(f===shooter||!f.alive||f.mode==='ship')continue;
  const cx=f.x-ox,cy=f.y+1.1-oy,cz=f.z-oz,tc=cx*dx+cy*dy+cz*dz;
  if(tc<0||tc-1.2>best)continue;
  const px=cx-dx*tc,py=cy-dy*tc,pz=cz-dz*tc;if(px*px+py*py+pz*pz>1.6)continue;
  for(const [hy,r,isH] of HITBOX){
   const sx=f.x-ox,sy=f.y+hy-oy,sz=f.z-oz,t=sx*dx+sy*dy+sz*dz;const qx=sx-dx*t,qy=sy-dy*t,qz=sz-dz*t,d2=qx*qx+qy*qy+qz*qz;
   if(d2<r*r){const th=t-Math.sqrt(r*r-d2);if(th>0&&th<best){best=th;who=f;head=!!isH}}
  }
 }
 return{t:best,who,head,world:!who&&tw<=range};
}
const _b1=new THREE.Vector3(),_b2=new THREE.Vector3(),_d=new THREE.Vector3();
function spreadDir(dx,dy,dz,amt){
 if(amt<=0)return[dx,dy,dz];
 _d.set(dx,dy,dz);_b1.set(0,1,0);if(Math.abs(dy)>.95)_b1.set(1,0,0);_b2.crossVectors(_d,_b1).normalize();_b1.crossVectors(_b2,_d).normalize();
 const r=amt*Math.sqrt(Math.random()),a=Math.random()*TAU,c=Math.cos(a)*r,s=Math.sin(a)*r;
 _d.addScaledVector(_b1,c).addScaledVector(_b2,s).normalize();return[_d.x,_d.y,_d.z];
}
function heldGun(f){const it=f.sel>=0?f.slots[f.sel]:null;return it&&it.kind==='gun'?it:null}
function currentSpread(f){
 const it=heldGun(f);if(!it)return 0;const W=WEAP[it.type];
 let s=W.scope?(f.ads?.0015:W.spread):W.spread*(f.ads?(it.type==='shotgun'?.8:.45):1);
 if(hypot(f.vx,f.vz)>1.5)s*=W.scope&&f.ads?4:1.45;
 if(!f.onGround)s*=2.2;
 return s+f.bloom;
}
// fire the held gun from (ox,oy,oz) toward the aim direction. returns true if a shot went off
function fire(f,ox,oy,oz,dx,dy,dz){
 const it=heldGun(f);if(!it||f.fireCd>0||f.using)return false;const W=WEAP[it.type];
 if(f.reloadT>0){if(W.shell&&it.mag>0)f.reloadT=0;else return false}
 if(it.mag<=0){if(f.isPlayer)sfx.empty();startReload(f);f.fireCd=.25;return false}
 it.mag--;f.fireCd=1/W.rate;f.kick=1;
 const sp_=currentSpread(f);f.bloom=Math.min(W.maxB,f.bloom+W.bloom);
 let any=false;
 for(let p=0;p<W.pellets;p++){
  const [ex,ey,ez]=spreadDir(dx,dy,dz,sp_);
  const r=traceShot(f,ox,oy,oz,ex,ey,ez,W.range),hx=ox+ex*r.t,hy=oy+ey*r.t,hz=oz+ez*r.t;
  if(p<3||f.isPlayer&&p<5)tracer(ox+ex*.6,oy+ey*.6,oz+ez*.6,hx,hy,hz,f.isPlayer?0xfff2a8:0xffc27a);
  if(r.who){
   let dmg=wDmg(it)*(r.head?W.head:1);
   if(it.type==='shotgun')dmg*=1-.55*smooth(8,W.range,r.t);
   else if(it.type!=='sniper')dmg*=1-.3*smooth(60,W.range,r.t);
   damage(r.who,dmg,f,W.name,r.head,hx,hy,hz);any=true;
  }else if(r.world){burst(hx,hy,hz,0xcfc6b0,3,2.5)}
 }
 sfx.gun(it.type,f.isPlayer?undefined:ox,oy,oz);
 if(it.mag===0&&(f.ammo[W.ammo]>0))f.autoReload=.35;
 return true;
}
function swing(f){
 if(f.swingT>0||f.using)return;f.swingT=.45;
 const fx_=-Math.sin(f.yaw),fz=-Math.cos(f.yaw);
 let best=null,bd=2.6;
 for(const o of fighters){if(o===f||!o.alive||o.mode!=='ground')continue;const dx=o.x-f.x,dz=o.z-f.z,d=hypot(dx,dz);if(d<bd&&Math.abs(o.y-f.y)<1.6&&(dx*fx_+dz*fz)/(d||1)>.6){best=o;bd=d}}
 if(best){damage(best,20,f,'Pickaxe',false,best.x,best.y+1.2,best.z);if(f.isPlayer)sfx.thunk(best.x,best.y,best.z)}
 else if(f.isPlayer){sfx.swing();const t=rayWorld(f.x,f.y+1.2,f.z,fx_,0,fz,2.4);if(t<2.4){sfx.thunk();burst(f.x+fx_*t,f.y+1.2,f.z+fz*t,0x9a8a70,4,2)}}
}

/* =====================================================================
   DAMAGE AND ELIMINATIONS
   ===================================================================== */
let player=null,matchOn=false,mtime=0;
function aliveCount(){let n=0;for(const f of fighters)if(f.alive)n++;return n}
function damage(t,amt,by,wname,head,hx,hy,hz){
 if(!t.alive)return;amt=Math.round(amt);if(amt<=0)return;
 const hadSh=t.sh>0,toSh=wname==='fall'?0:Math.min(t.sh,amt);/* falling skips the shield */t.sh-=toSh;t.hp-=amt-toSh;
 if(by){by.dmg+=amt;t.lastAttacker=by;t.lastHitT=mtime}
 if(by===player){
  dmgNums.push({x:hx,y:hy,z:hz,v:amt,c:head?'#ffd84a':toSh>0&&t.sh>0?'#7fd0ff':toSh>0?'#7fd0ff':'#ffffff',t:.9,big:head});
  hitMark=.2;hitHead=head;if(hadSh&&t.sh<=0)sfx.shieldBreak();else if(toSh>0)sfx.shieldHit();else sfx.hit(head);
 }
 if(t===player){
  if(by&&by!==player){hurtMarks.push({x:by.x,z:by.z,t:1.2})}
  sfx.hurt();hurtFlash=.35;
 }
 burst(hx,hy,hz,toSh>0?0x7fd0ff:0xffffff,head?7:4,3);
 if(t.hp<=0)eliminate(t,by,wname);
}
function eliminate(t,by,wname){
 t.alive=false;t.hp=0;t.sh=0;t.place=aliveCount()+1;t.killedBy=by?{name:by.name,w:wname}:null;
 if(by&&by!==t)by.kills++;
 // everything they carried spills on the ground
 const items=t.slots.filter(Boolean);t.slots=[null,null,null,null,null];
 for(const k in t.ammo)if(t.ammo[k]>0){items.push({kind:'ammo',type:k,n:Math.min(t.ammo[k],90)});t.ammo[k]=0}
 if(t.mode==='ground'||t.mode==='glide'||t.mode==='fall'){const g=groundAt(t.x,t.z,t.y+1);spill(items,t.x,Math.max(g,t.y),t.z)}
 burst(t.x,t.y+1,t.z,0x9fe3ff,26,5);burst(t.x,t.y+1,t.z,0xffffff,14,3);
 t.char.root.visible=false;
 feedAdd(t,by,wname);
 if(by===player)sfx.elim();
 if(t===player){setTimeout(()=>endMatch(false),1800)}
 else if(player.alive&&aliveCount()===1)setTimeout(()=>endMatch(true),1200);
}

/* =====================================================================
   INVENTORY (shared by you and the bots)
   ===================================================================== */
function selectSlot(f,i){
 if(i===f.sel)return;
 f.sel=i;f.reloadT=0;f.using=null;f.fireCd=Math.max(f.fireCd,.22);f.bloom=0;f.ads=false;setHeld(f);
}
function freeSlot(f){return f.slots.indexOf(null)}
function tryPickup(f,d){
 const it=d.it;
 if(it.kind==='ammo'){f.ammo[it.type]=Math.min(999,f.ammo[it.type]+it.n);removeDrop(d);if(f.isPlayer){sfx.pickup();toast('+'+it.n+' '+AMMO[it.type].name)}return true}
 if(it.kind==='heal'){
  for(let i=0;i<5;i++){const s=f.slots[i];if(s&&s.kind==='heal'&&s.type===it.type&&s.n<HEALS[it.type].stack){const mv=Math.min(it.n,HEALS[it.type].stack-s.n);s.n+=mv;it.n-=mv}}
  if(it.n<=0){removeDrop(d);if(f.isPlayer)sfx.pickup();return true}
 }
 let i=freeSlot(f);
 if(i<0){
  if(f.sel<0){if(f.isPlayer)toast('Inventory full: select the slot you want to swap');return false}
  i=f.sel;const old=f.slots[i];f.slots[i]=null;dropItem(old,f.x,f.y+.3,f.z,-Math.sin(f.yaw)*1.5,-Math.cos(f.yaw)*1.5);
 }
 f.slots[i]=it;removeDrop(d);
 if(f.isPlayer){sfx.pickup();if(f.sel<0||i===f.sel){f.sel=-2;selectSlot(f,i)}}
 else setHeld(f);
 return true;
}
function dropSel(f){
 if(f.sel<0||!f.slots[f.sel])return;const it=f.slots[f.sel];f.slots[f.sel]=null;
 dropItem(it,f.x,f.y+.4,f.z,-Math.sin(f.yaw)*2,-Math.cos(f.yaw)*2);f.reloadT=0;f.using=null;setHeld(f);
}
function startReload(f){
 const it=heldGun(f);if(!it||f.reloadT>0)return;const W=WEAP[it.type];
 if(it.mag>=W.mag||f.ammo[W.ammo]<=0)return;
 f.reloadT=W.shell?W.reload:wReload(it);f.ads=W.scope?false:f.ads;if(f.isPlayer)sfx.reload();
}
function updateReload(f,dt){
 if(f.autoReload>0){f.autoReload-=dt;if(f.autoReload<=0)startReload(f)}
 if(f.reloadT<=0)return;const it=heldGun(f);if(!it){f.reloadT=0;return}
 f.reloadT-=dt;if(f.reloadT>0)return;
 const W=WEAP[it.type],a=W.ammo;
 if(W.shell){if(f.ammo[a]>0&&it.mag<W.mag){it.mag++;f.ammo[a]--;if(it.mag<W.mag&&f.ammo[a]>0)f.reloadT=W.reload}}
 else{const n=Math.min(W.mag-it.mag,f.ammo[a]);it.mag+=n;f.ammo[a]-=n}
 f.reloadT=Math.max(0,f.reloadT);
}
function healNeeded(f,type){const H_=HEALS[type];return H_.hp?f.hp<H_.cap:f.sh<H_.cap}
function startUse(f){
 const it=f.sel>=0?f.slots[f.sel]:null;if(!it||it.kind!=='heal'||f.using)return false;
 if(!healNeeded(f,it.type)){if(f.isPlayer)toast(HEALS[it.type].hp?(it.type==='bandage'?"Bandages only heal up to 75":"You're already at full health"):(it.type==='smallshield'?'Small shields only go up to 50':'Your shield is full'));return false}
 f.using=it;f.useT=HEALS[it.type].time;return true;
}
function updateUse(f,dt){
 if(!f.using)return;
 const it=f.slots[f.sel];if(it!==f.using){f.using=null;return}
 f.useT-=dt;if(f.useT>0)return;
 const H_=HEALS[it.type];
 if(H_.hp)f.hp=Math.min(Math.max(f.hp,H_.cap===100?100:Math.min(H_.cap,f.hp+H_.hp)),100);
 else f.sh=Math.min(H_.cap,f.sh+H_.sh);
 it.n--;f.using=null;if(f.isPlayer)sfx.healDone();
 if(it.n<=0){f.slots[f.sel]=null;setHeld(f)}
}
</script>
