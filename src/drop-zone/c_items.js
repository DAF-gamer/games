<script>
/* =====================================================================
   ITEMS
   ===================================================================== */
const RAR=[{n:'Common',c:'#b9b9b9'},{n:'Uncommon',c:'#5fd35f'},{n:'Rare',c:'#4aa8ff'},{n:'Epic',c:'#c364ff'},{n:'Legendary',c:'#ffb02e'}];
// dmg per bullet, rate = shots per second, spread in radians (hip fire), bloom added per shot
const WEAP={
 pistol: {name:'Pistol',       short:'PISTOL', dmg:24,pellets:1,rate:6.5,auto:false,mag:16,ammo:'light', spread:.02, bloom:.012,maxB:.05,reload:1.4,range:160,head:2,  adsFov:58},
 smg:    {name:'SMG',          short:'SMG',    dmg:15,pellets:1,rate:12, auto:true, mag:30,ammo:'light', spread:.035,bloom:.005,maxB:.05,reload:2.0,range:120,head:1.75,adsFov:58},
 ar:     {name:'Assault Rifle',short:'RIFLE',  dmg:30,pellets:1,rate:5.5,auto:true, mag:30,ammo:'medium',spread:.016,bloom:.008,maxB:.05,reload:2.3,range:260,head:2,  adsFov:50},
 shotgun:{name:'Pump Shotgun', short:'PUMP',   dmg:11,pellets:9,rate:1.0,auto:false,mag:5, ammo:'shells',spread:.075,bloom:0,   maxB:0,  reload:.55,range:50, head:1.6,adsFov:62,shell:true},
 sniper: {name:'Sniper Rifle', short:'SNIPER', dmg:105,pellets:1,rate:.55,auto:false,mag:1,ammo:'heavy', spread:.09, bloom:0,   maxB:0,  reload:2.6,range:700,head:2.5,adsFov:16,scope:true}
};
const HEALS={
 bandage:    {name:'Bandages',     short:'BANDAGE',time:3.2,hp:15, cap:75, stack:15,r:0},
 medkit:     {name:'Med Kit',      short:'MEDKIT', time:9,  hp:100,cap:100,stack:3, r:1},
 smallshield:{name:'Small Shield', short:'MINI',   time:2,  sh:25, cap:50, stack:6, r:1},
 shieldpot:  {name:'Shield Potion',short:'SHIELD', time:5,  sh:50, cap:100,stack:3, r:2}
};
const AMMO={light:{name:'Light ammo',c:'#9ad4ff',n:24},medium:{name:'Medium ammo',c:'#7fe08a',n:20},heavy:{name:'Heavy ammo',c:'#ff8a6a',n:6},shells:{name:'Shells',c:'#ffd56a',n:8}};
const wDmg=it=>WEAP[it.type].dmg*(1+.06*it.r);
const wReload=it=>WEAP[it.type].reload*(1-.05*it.r);
function itemName(it){return it.kind==='gun'?RAR[it.r].n+' '+WEAP[it.type].name:it.kind==='heal'?HEALS[it.type].name+(it.n>1?' x'+it.n:''):AMMO[it.type].name+' x'+it.n}
function itemColor(it){return it.kind==='gun'?RAR[it.r].c:it.kind==='heal'?RAR[HEALS[it.type].r].c:AMMO[it.type].c}
function rollRarity(w){let s=w.reduce((a,b)=>a+b,0),r=Math.random()*s;for(let i=0;i<w.length;i++){r-=w[i];if(r<0)return i}return 0}
function rollGun(better){
 const t=pick(['pistol','pistol','smg','smg','ar','ar','ar','shotgun','shotgun','sniper']);
 let r=rollRarity(better?[22,34,26,13,5]:[44,32,16,6,2]);
 if(t==='sniper')r=Math.max(r,2);
 return {kind:'gun',type:t,r,mag:WEAP[t].mag};
}
function rollHeal(){const t=pick(['bandage','bandage','bandage','medkit','smallshield','smallshield','shieldpot']);return {kind:'heal',type:t,n:t==='bandage'?5:t==='smallshield'?3:1}}
function ammoFor(type){const a=WEAP[type].ammo;return {kind:'ammo',type:a,n:AMMO[a].n}}

/* =====================================================================
   MESH HELPERS (shared geometry, cached materials)
   ===================================================================== */
const UB=new THREE.BoxGeometry(1,1,1),US=new THREE.SphereGeometry(1,14,10);
const matCache={};
function M(c,basic){const k=c+(basic?'b':'');return matCache[k]||(matCache[k]=basic?new THREE.MeshBasicMaterial({color:c}):new THREE.MeshLambertMaterial({color:c}))}
function bx(parent,sx,sy,sz,x,y,z,c,basic){const m=new THREE.Mesh(UB,M(c,basic));m.scale.set(sx,sy,sz);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m}
function sp(parent,r,x,y,z,c,sy){const m=new THREE.Mesh(US,M(c));m.scale.set(r,r*(sy||1),r);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m}

function gunModel(it){
 const g=new THREE.Group(),D=0x2c3036,D2=0x40464e,acc=new THREE.Color(RAR[it.r].c).getHex();
 switch(it.type){
  case 'pistol':bx(g,.08,.12,.32,0,0,-.05,D);bx(g,.07,.2,.09,0,-.13,.06,D2);bx(g,.085,.03,.2,0,.05,-.05,acc,1);break;
  case 'smg':bx(g,.09,.14,.5,0,0,-.1,D);bx(g,.06,.24,.08,0,-.17,-.12,D2);bx(g,.07,.16,.08,0,-.12,.08,D2);bx(g,.04,.04,.15,0,.02,-.42,D2);bx(g,.095,.03,.3,0,.06,-.1,acc,1);break;
  case 'ar':bx(g,.09,.14,.75,0,0,-.15,D);bx(g,.08,.17,.26,0,-.02,.32,D2);bx(g,.07,.24,.1,0,-.17,-.18,D2);bx(g,.035,.035,.25,0,.02,-.62,D2);bx(g,.06,.06,.18,0,.11,-.12,D2);bx(g,.095,.03,.5,0,.05,-.15,acc,1);break;
  case 'shotgun':bx(g,.1,.12,.85,0,0,-.2,0x5a3f2a);bx(g,.07,.07,.6,0,.03,-.4,D);bx(g,.11,.09,.26,0,-.08,-.32,D2);bx(g,.09,.16,.24,0,-.03,.28,0x5a3f2a);bx(g,.105,.03,.4,0,.06,-.05,acc,1);break;
  case 'sniper':bx(g,.09,.13,1.15,0,0,-.25,D);bx(g,.08,.16,.3,0,-.02,.42,D2);bx(g,.08,.08,.38,0,.13,-.1,0x15181c);bx(g,.035,.035,.35,0,.02,-.95,D2);bx(g,.095,.03,.6,0,.05,-.2,acc,1);break;
 }
 return g;
}
function pickaxeModel(){const g=new THREE.Group();bx(g,.06,.06,.9,0,0,-.2,0x7a5230);bx(g,.6,.09,.1,0,0,-.62,0x9aa4ad);bx(g,.62,.03,.11,0,.03,-.62,0x4fd4ff,1);return g}
function healModel(it){
 const g=new THREE.Group();
 if(it.type==='bandage'){bx(g,.36,.14,.24,0,.07,0,0xf2f2f2);bx(g,.37,.15,.06,0,.07,0,0xd8c7a8)}
 else if(it.type==='medkit'){bx(g,.5,.32,.18,0,.16,0,0xf4f4f4);bx(g,.16,.05,.19,0,.16,0,0xe03a3a,1);bx(g,.05,.16,.19,0,.16,0,0xe03a3a,1);bx(g,.18,.05,.05,0,.34,0,0x888888)}
 else if(it.type==='smallshield'){const m=sp(g,.12,0,.14,0,0x4fc3ff,1.3);m.material=M(0x4fc3ff,1);bx(g,.06,.06,.06,0,.32,0,0xdddddd)}
 else{const m=sp(g,.17,0,.2,0,0x2f8fff,1.3);m.material=M(0x2f8fff,1);bx(g,.08,.14,.08,0,.46,0,0xdddddd)}
 return g;
}
function ammoModel(it){const g=new THREE.Group(),c=new THREE.Color(AMMO[it.type].c).getHex();bx(g,.4,.22,.28,0,.11,0,0x3d4a3a);bx(g,.41,.06,.29,0,.17,0,c,1);return g}

/* =====================================================================
   LOOT ON THE GROUND
   ===================================================================== */
const drops=[];
const beamGeo=new THREE.CylinderGeometry(.05,.05,3,6,1,true);
function dropItem(it,x,y,z,vx,vz){
 const g=it.kind==='gun'?gunModel(it):it.kind==='heal'?healModel(it):ammoModel(it);
 const holder=new THREE.Group();holder.add(g);if(it.kind==='gun'){g.rotation.y=Math.PI/2;g.position.y=.25}
 if(it.kind!=='ammo'){const beam=new THREE.Mesh(beamGeo,new THREE.MeshBasicMaterial({color:itemColor(it),transparent:true,opacity:.35,depthWrite:false}));beam.position.y=1.5;holder.add(beam)}
 holder.position.set(x,y,z);scene.add(holder);
 const d={it,x,y,z,vx:vx||0,vy:vx||vz?4:0,vz:vz||0,mesh:holder,spin:g,t:Math.random()*6,settled:!(vx||vz),claim:null,dead:false};
 drops.push(d);return d;
}
function removeDrop(d){d.dead=true;scene.remove(d.mesh);const i=drops.indexOf(d);if(i>=0)drops.splice(i,1)}
function spill(items,x,y,z,face){items.forEach((it,k)=>{const a=(face??Math.random()*TAU)+(k-(items.length-1)/2)*.7;dropItem(it,x,y+.4,z,Math.sin(a)*-2.2,Math.cos(a)*-2.2)})}
function updateDrops(dt){
 for(const d of drops){
  d.t+=dt;d.spin.rotation.y+=dt*1.2;
  if(!d.settled){d.vy-=20*dt;d.x+=d.vx*dt;d.z+=d.vz*dt;d.y+=d.vy*dt;d.vx*=.97;d.vz*=.97;
   const g=groundAt(d.x,d.z,d.y+.3);if(d.y<=g){d.y=g;d.settled=true}d.mesh.position.set(d.x,d.y,d.z)}
  d.spin.position.y=(d.it.kind==='gun'?.25:0)+Math.sin(d.t*2)*.05+.05;
 }
}

/* ---------- chests ---------- */
const chests=[];
const chestMat=new THREE.MeshLambertMaterial({color:0xd9a536,emissive:0x664400});
function makeChest(s){
 const g=new THREE.Group();
 const base=new THREE.Mesh(UB,chestMat);base.scale.set(1,.55,.62);base.position.y=.28;base.castShadow=true;g.add(base);
 bx(g,1.04,.08,.66,0,.5,0,0x6b4a1e);
 const lid=new THREE.Group();lid.position.set(0,.55,.31);g.add(lid);
 const lm=new THREE.Mesh(UB,chestMat);lm.scale.set(1,.26,.62);lm.position.set(0,.13,-.31);lid.add(lm);bx(lid,.14,.16,.06,0,.06,-.63,0x6b4a1e);
 g.position.set(s.x,s.y,s.z);g.rotation.y=s.face||0;scene.add(g);
 const c={x:s.x,y:s.y,z:s.z,face:s.face||0,house:s.house,mesh:g,lid,opened:false,openT:0,claim:null};chests.push(c);return c;
}
function openChest(c){
 if(c.opened)return;c.opened=true;c.openT=0;
 const gun=rollGun(true),items=[gun,ammoFor(gun.type)];
 if(Math.random()<.6)items.push(rollHeal());
 if(Math.random()<.5){const g2_=rollGun(false);items.push(ammoFor(g2_.type))}
 // spill in front of the chest
 const fx_=-Math.sin(c.face),fz=-Math.cos(c.face);
 items.forEach((it,k)=>{const a=(k-(items.length-1)/2)*.55,vx=(fx_*Math.cos(a)-fz*Math.sin(a))*2.4,vz=(fz*Math.cos(a)+fx_*Math.sin(a))*2.4;dropItem(it,c.x,c.y+.6,c.z,vx,vz)});
 sfx.chest(c.x,c.y,c.z);
}
function updateChests(dt,time){
 for(const c of chests){
  if(c.opened){c.openT+=dt;c.lid.rotation.x=-Math.min(1.9,c.openT*6)}
 }
 chestMat.emissive.setRGB(.35+Math.sin(time*4)*.15,.24+Math.sin(time*4)*.1,0);
}
function spawnLoot(){
 for(const s of chestSpots)if(Math.random()<.85)makeChest(s);
 for(const s of floorSpots){
  if(Math.random()>.85)continue;
  const r=Math.random();
  if(r<.5){const g=rollGun(false);dropItem(g,s.x,s.y,s.z);dropItem(ammoFor(g.type),s.x+.7,s.y,s.z+.3)}
  else if(r<.75)dropItem(rollHeal(),s.x,s.y,s.z);
  else{dropItem({kind:'ammo',type:pick(['light','medium','heavy','shells','light','medium']),n:0},s.x,s.y,s.z);const d=drops[drops.length-1];d.it.n=AMMO[d.it.type].n}
 }
}

/* =====================================================================
   CHARACTERS (built from simple shapes)
   ===================================================================== */
const OUTFITS=[
 {name:'Blaze', shirt:0xff7a2f,pants:0x2b4c8c,hair:0x3a2414,skin:0xf1c27d,pack:0x333333,wing:0xff7a2f},
 {name:'Frost', shirt:0x7fd6ff,pants:0xe8f4ff,hair:0xf5f5f5,skin:0xe0ac69,pack:0x2a6fd6,wing:0x7fd6ff,hat:0x2a6fd6},
 {name:'Jungle',shirt:0x4f8a3a,pants:0x6b5a3a,hair:0x1a1a1a,skin:0x8d5524,pack:0x3d5c2a,wing:0x4f8a3a,hat:0x3d5c2a},
 {name:'Royal', shirt:0x8c4fe8,pants:0x222244,hair:0xf2d16b,skin:0xffdbac,pack:0xffb02e,wing:0x8c4fe8},
 {name:'Cherry',shirt:0xe8455a,pants:0x151515,hair:0xff9ec4,skin:0xc68642,pack:0x151515,wing:0xff9ec4},
 {name:'Shadow',shirt:0x2a2a30,pants:0x1a1a1f,hair:0x111111,skin:0xffdbac,pack:0x5a2a8a,wing:0x2a2a30,hat:0x101014}
];
function randomOutfit(){
 return {shirt:pick([0xd9463b,0x3f7fe0,0x3fb86a,0xe8b23f,0x8a5ae8,0x2fb8b0,0xe86fa8,0x666c75,0xf0f0f0,0x8a5a3c]),pants:pick([0x2b2f3a,0x3a4f7a,0x5a4a3a,0x222222,0x4a5a3a,0x7a7f88]),
  hair:pick([0x2a1a10,0x111111,0xc9a050,0x8a4a20,0xe0e0e0,0xd04a2a]),skin:pick([0xf1c27d,0xe0ac69,0xc68642,0x8d5524,0xffdbac]),pack:pick([0x333333,0x5a3a2a,0x2a4a5a]),
  wing:pick([0xff5a5a,0x5ab0ff,0xffd84a,0x7fe07f,0xc07fff,0xff9a3a]),hat:Math.random()<.35?pick([0x222222,0xb03a3a,0x3a5ab0,0x3a7a3a]):null};
}
function makeChar(o){
 const root=new THREE.Group(),tilt=new THREE.Group();tilt.position.y=.92;root.add(tilt);
 const P={root,tilt};
 for(const s of[-1,1]){const leg=new THREE.Group();leg.position.set(s*.13,0,0);tilt.add(leg);bx(leg,.21,.84,.24,0,-.42,0,o.pants);bx(leg,.23,.14,.34,0,-.86,-.04,0x222222);P[s<0?'legL':'legR']=leg}
 const up=new THREE.Group();tilt.add(up);P.up=up;
 bx(up,.54,.62,.3,0,.32,0,o.shirt);bx(up,.56,.08,.32,0,.04,0,0x2a2a2a);bx(up,.38,.44,.18,0,.36,.23,o.pack);
 const head=new THREE.Group();head.position.y=.84;up.add(head);P.head=head;
 sp(head,.22,0,0,0,o.skin,1.08);
 const hair=new THREE.Mesh(new THREE.SphereGeometry(.235,12,8,0,TAU,0,Math.PI*.55),M(o.hair));hair.position.y=.02;hair.rotation.x=.25;head.add(hair);
 bx(head,.06,.07,.03,-.08,.02,-.205,0x111111);bx(head,.06,.07,.03,.08,.02,-.205,0x111111);
 if(o.hat){bx(head,.46,.1,.46,0,.17,0,o.hat);bx(head,.36,.06,.2,0,.13,-.3,o.hat)}
 for(const s of[-1,1]){const arm=new THREE.Group();arm.position.set(s*.34,.58,0);up.add(arm);bx(arm,.15,.56,.16,0,-.26,0,o.shirt);sp(arm,.085,0,-.58,0,o.skin);P[s<0?'armL':'armR']=arm}
 const hold=new THREE.Group();hold.position.set(.16,.42,-.38);up.add(hold);P.hold=hold;
 // glider
 const gl=new THREE.Group();gl.position.y=2.75;root.add(gl);gl.visible=false;P.glider=gl;
 const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute([-2,0,.7, 2,0,.7, 0,.45,-1.3, -2,0,.7, 0,.45,-1.3, 2,0,.7],3));wg.computeVertexNormals();
 const wm=new THREE.Mesh(wg,new THREE.MeshLambertMaterial({color:o.wing,side:THREE.DoubleSide}));gl.add(wm);
 bx(gl,4,.06,.06,0,0,.7,0x333333);bx(gl,.05,1.6,.05,-.35,-.85,.2,0x333333);bx(gl,.05,1.6,.05,.35,-.85,.2,0x333333);
 root.traverse(m=>{if(m.isMesh)m.castShadow=true});
 return P;
}
function setHeld(f){
 const P=f.char;while(P.hold.children.length)P.hold.remove(P.hold.children[0]);
 const it=f.sel>=0?f.slots[f.sel]:null;
 if(!it)P.hold.add(pickaxeModel());else if(it.kind==='gun')P.hold.add(gunModel(it));else if(it.kind==='heal'){const m=healModel(it);m.position.set(0,-.1,0);P.hold.add(m)}
}
function animChar(f,dt){
 const P=f.char,sp_=hypot(f.vx,f.vz);
 P.root.position.set(f.x,f.y,f.z);P.root.rotation.y=f.yaw;
 P.glider.visible=f.mode==='glide';
 const it=f.sel>=0?f.slots[f.sel]:null,gun=it&&it.kind==='gun';
 if(f.mode==='fall'){
  P.tilt.rotation.x=lerp(P.tilt.rotation.x,-1.25,dt*5);
  P.legL.rotation.set(.2,0,-.35);P.legR.rotation.set(.2,0,.35);P.armL.rotation.set(0,0,-1.3);P.armR.rotation.set(0,0,1.3);P.up.rotation.x=0;P.hold.visible=false;return;
 }
 if(f.mode==='glide'){
  P.tilt.rotation.x=lerp(P.tilt.rotation.x,-.25,dt*5);
  P.legL.rotation.set(.25,0,0);P.legR.rotation.set(.25,0,0);P.armL.rotation.set(0,0,-2.75);P.armR.rotation.set(0,0,2.75);P.up.rotation.x=0;P.hold.visible=false;return;
 }
 P.hold.visible=true;P.tilt.rotation.x=lerp(P.tilt.rotation.x,0,dt*8);
 f.walkPh+=sp_*dt*1.7;
 const sw=f.onGround?Math.sin(f.walkPh)*Math.min(1,sp_/5)*.75:.35;
 P.legL.rotation.set(sw,0,0);P.legR.rotation.set(-sw,0,0);
 P.up.rotation.x=gun?clamp(f.pitch,-1,1)*.6:0;P.head.rotation.x=gun?clamp(f.pitch,-1,1)*.4:clamp(f.pitch,-1,1)*.5;
 if(gun||(it&&it.kind==='heal')){
  // arms forward, hands on the gun (positive x-rotation swings an arm forward)
  P.armR.rotation.set(1.42,0,-.2);P.armL.rotation.set(1.3,0,.62);
  P.hold.position.set(.2,.5,-.5);P.hold.rotation.set(0,0,0);
  if(f.reloadT>0){P.hold.rotation.x=-.45;P.armL.rotation.set(.55,0,.3)}
  if(it.kind==='gun'&&f.kick>0){P.hold.position.z=-.5+f.kick*.12;f.kick=Math.max(0,f.kick-dt*8)}
 }else{
  // pickaxe: swing when attacking, otherwise arms swing while walking
  const s=f.swingT>0?Math.sin((1-f.swingT/.45)*Math.PI):0;
  const a=.4+s*1.5;P.armR.rotation.set(a,0,0);P.armL.rotation.set(-sw*.8,0,0);
  P.hold.position.set(.34,.58-.6*Math.cos(a),-.6*Math.sin(a));P.hold.rotation.set(1.15-s*1.9,0,0);
 }
}

/* =====================================================================
   FIGHTERS (you and the bots share all of this)
   ===================================================================== */
const fighters=[];
const R_=.38,TALL=1.8,GRAV=22;
function groundAt(x,z,y){
 let g=H(x,z);
 nearObs(x,z,1,o=>{if(o.t===1)return;if(o.t===2){if(x>o.x0-R_*.6&&x<o.x1+R_*.6&&z>o.z0-R_*.6&&z<o.z1+R_*.6){const rh=roofH(o,clamp(x,o.x0,o.x1),clamp(z,o.z0,o.z1));if(rh<=y+.5&&rh>g)g=rh}return}if(x>o.x0-R_*.6&&x<o.x1+R_*.6&&z>o.z0-R_*.6&&z<o.z1+R_*.6&&o.y1<=y+.5&&o.y1>g)g=o.y1});
 return g;
}
function newFighter(isPlayer,name,outfit){
 const f={isPlayer,name,x:0,y:200,z:0,vx:0,vy:0,vz:0,yaw:0,pitch:0,hp:100,sh:0,alive:true,mode:'ship',onGround:false,
  slots:[null,null,null,null,null],sel:-1,ammo:{light:0,medium:0,heavy:0,shells:0},fireCd:0,bloom:0,ads:false,reloadT:0,useT:0,using:null,
  kills:0,dmg:0,walkPh:0,swingT:0,kick:0,lastAttacker:null,lastHitT:-99,fallT:0,peakY:0,place:0,killedBy:null,
  char:makeChar(outfit)};
 scene.add(f.char.root);f.char.root.visible=false;setHeld(f);fighters.push(f);return f;
}
// move a fighter and resolve collisions with the world
function moveBody(f,dt){
 const sp_=hypot(f.vx,f.vy,f.vz),steps=Math.max(1,Math.ceil(sp_*dt/.3)),h=dt/steps;
 for(let s=0;s<steps;s++){
  const px=f.x,pz=f.z;
  f.x+=f.vx*h;f.z+=f.vz*h;f.y+=f.vy*h;
  // walls
  nearObs(f.x,f.z,2,o=>{
   if(o.t===2){
    if(f.x<o.x0-R_||f.x>o.x1+R_||f.z<o.z0-R_||f.z>o.z1+R_)return;
    const rh=roofH(o,clamp(f.x,o.x0,o.x1),clamp(f.z,o.z0,o.z1));
    if(f.y>=rh-.45||f.y+TALL<rh-.32)return;                 // standing on it, or underneath it
    if(f.vy>0&&f.y<rh-1){f.y=rh-.32-TALL;f.vy=0}else if(rh-f.y<.9){f.y=rh;if(f.vy<0)f.vy=0}
    return}
   if(o.t){if(f.y>=o.y1-.3||f.y+TALL<=o.y0)return;const dx=f.x-o.x,dz=f.z-o.z,d=hypot(dx,dz),m=o.r+R_;if(d<m&&d>1e-6){f.x=o.x+dx/d*m;f.z=o.z+dz/d*m}return}
   if(f.y>=o.y1-.45||f.y+TALL<=o.y0)return;
   const nx=clamp(f.x,o.x0,o.x1),nz=clamp(f.z,o.z0,o.z1),dx=f.x-nx,dz=f.z-nz,d=hypot(dx,dz);
   if(d<R_){
    if(f.vy>0&&f.y+TALL>o.y0&&f.y+TALL<o.y0+.6&&d<1e-6){f.y=o.y0-TALL;f.vy=0;return}   // head bump
    if(d>1e-6){f.x=nx+dx/d*R_;f.z=nz+dz/d*R_}
    else{const l=f.x-o.x0,r=o.x1-f.x,b=f.z-o.z0,t=o.z1-f.z,m=Math.min(l,r,b,t);if(m===l)f.x=o.x0-R_;else if(m===r)f.x=o.x1+R_;else if(m===b)f.z=o.z0-R_;else f.z=o.z1+R_}
   }
  });
  // the sea and the map edge
  if((f.mode==='ground')&&H(f.x,f.z)<-1.1&&H(px,pz)>=H(f.x,f.z)){f.x=px;f.z=pz}
  f.x=clamp(f.x,-590,590);f.z=clamp(f.z,-590,590);
  const g=groundAt(f.x,f.z,f.y);
  if(f.y<=g){if(f.y<g-.5&&f.mode==='ground'){f.y=g}f.y=g;if(f.vy<0){f.landV=f.vy;f.vy=0}f.onGround=true}
  else f.onGround=f.y-g<.06&&f.vy<=0;
 }
}
</script>
