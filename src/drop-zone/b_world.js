<script>
'use strict';
/* =====================================================================
   DROP ZONE - an original battle royale. Single file, three.js r149.
   Sections: setup · world · items · characters · fighters · player ·
             bots · weapons · effects · HUD · game flow · main loop
   ===================================================================== */
const VERSION='First build, Dec 15 2026';
const $=id=>document.getElementById(id);
$('ver').textContent=VERSION;
const TAU=Math.PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const rnd=(a,b)=>a+Math.random()*(b-a);
const pick=a=>a[Math.random()*a.length|0];
const smooth=(e0,e1,x)=>{const t=clamp((x-e0)/(e1-e0),0,1);return t*t*(3-2*t)};
const hypot=Math.hypot;
function angDiff(a,b){let d=(b-a)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return d}
function mulberry(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

/* ---------- settings ---------- */
const settings=Object.assign({sens:1,gfx:'high',outfit:0},JSON.parse(localStorage.getItem('dzSettings')||'{}'));
function saveSettings(){localStorage.setItem('dzSettings',JSON.stringify(settings))}
const stats=Object.assign({wins:0,matches:0,bestKills:0},JSON.parse(localStorage.getItem('dzStats')||'{}'));

if(!window.THREE){$('err').textContent="Couldn't load the 3D graphics. Check your internet connection and reload the page.";$('play').disabled=true;throw new Error('three.js missing')}

/* =====================================================================
   RENDERER / SCENE
   ===================================================================== */
const renderer=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true,powerPreference:'high-performance'});
const scene=new THREE.Scene();
const SKY=0x8fd0ff;
scene.background=new THREE.Color(SKY);
scene.fog=new THREE.Fog(SKY,160,700);
const camera=new THREE.PerspectiveCamera(70,1,0.1,2000);
camera.rotation.order='YXZ';
const hemi=new THREE.HemisphereLight(0xdcecff,0x4d6b3a,0.7);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff0d0,0.88);sun.position.set(80,140,40);scene.add(sun);scene.add(sun.target);
sun.shadow.camera.left=-70;sun.shadow.camera.right=70;sun.shadow.camera.top=70;sun.shadow.camera.bottom=-70;
sun.shadow.camera.near=10;sun.shadow.camera.far=400;sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.06;
function applyGfx(){
 const hi=settings.gfx==='high';
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,hi?1.5:1));
 renderer.shadowMap.enabled=hi;sun.castShadow=hi;
 if(hi){sun.shadow.mapSize.set(2048,2048)}
 scene.fog.far=hi?700:430;camera.far=hi?2000:900;camera.updateProjectionMatrix();
 resize();
}
const fx=$('fx'),g2=fx.getContext('2d');
let VW=innerWidth,VH=innerHeight;
function resize(){
 VW=innerWidth;VH=innerHeight;renderer.setSize(VW,VH,false);
 camera.aspect=VW/VH;camera.updateProjectionMatrix();
 const d=Math.min(2,window.devicePixelRatio||1);fx.width=VW*d;fx.height=VH*d;g2.setTransform(d,0,0,d,0,0);
}
addEventListener('resize',resize);

/* =====================================================================
   TERRAIN - one fixed island (same map every match)
   ===================================================================== */
const GN=300,GS=4,GO=600;            // height grid: 300x300 cells of 4 m, from -600..600
const hgrid=new Float32Array((GN+1)*(GN+1));
const POIS=[
 {name:'Maple Market',x:-150,z:-130,r:72,kind:'market'},
 {name:'Rusty Yard',x:215,z:-205,r:66,kind:'yard'},
 {name:'Pine Peaks',x:-250,z:190,r:70,kind:'cabins'},
 {name:'Sunny Shores',x:290,z:235,r:58,kind:'beach'},
 {name:'Old Mill',x:45,z:235,r:62,kind:'farm'},
 {name:'Fort Pebble',x:-300,z:-290,r:52,kind:'fort'},
 {name:'Central Square',x:40,z:-20,r:56,kind:'square'}
];
function islandR(x,z){const a=Math.atan2(z,x);return 455+24*Math.sin(3*a+.5)+14*Math.cos(5*a-1)}
function rawH(x,z){
 let h=5+5*Math.sin(x*.009+1.3)*Math.cos(z*.011-.7)+3*Math.sin(x*.023+z*.017+2)+1.6*Math.cos(x*.051-z*.047)+.7*Math.sin(x*.13+z*.11);
 h+=15*Math.exp(-((x+340)**2+(z-300)**2)/(115*115));     // the big hill behind Pine Peaks
 h+=9*Math.exp(-((x-120)**2+(z+330)**2)/(90*90));
 const f=1-smooth(.8,1,hypot(x,z)/islandR(x,z));
 return -9+(h+9)*f;
}
for(const p of POIS)p.h=Math.max(2.2,rawH(p.x,p.z));
function shapedH(x,z){
 let h=rawH(x,z);
 for(const p of POIS){const d=hypot(x-p.x,z-p.z);if(d<p.r*1.3){const t=1-smooth(p.r*.85,p.r*1.3,d);h+=(p.h-h)*t}}
 return h;
}
for(let j=0;j<=GN;j++)for(let i=0;i<=GN;i++)hgrid[j*(GN+1)+i]=shapedH(i*GS-GO,j*GS-GO);
// ground height, matching the drawn triangles exactly
function H(x,z){
 const gx=(x+GO)/GS,gz=(z+GO)/GS;
 if(gx<0||gz<0||gx>=GN||gz>=GN)return -9;
 const i=gx|0,j=gz|0,fx_=gx-i,fz=gz-j,k=j*(GN+1)+i;
 const h00=hgrid[k],h10=hgrid[k+1],h01=hgrid[k+GN+1],h11=hgrid[k+GN+2];
 return fx_+fz<=1?h00+(h10-h00)*fx_+(h01-h00)*fz:h11+(h01-h11)*(1-fx_)+(h10-h11)*(1-fz);
}
function poiAt(x,z){for(const p of POIS)if(hypot(x-p.x,z-p.z)<p.r)return p;return null}
const LAND=0.4;   // ground below this is sea you can't walk into

function buildTerrain(){
 const n=GN+1,pos=new Float32Array(n*n*3),col=new Float32Array(n*n*3),idx=new Uint32Array(GN*GN*6);
 const c=new THREE.Color(),sand=new THREE.Color(0xdccb94),wet=new THREE.Color(0xc9b47a),g1=new THREE.Color(0x5a9a46),g2c=new THREE.Color(0x467f37),
  dark=new THREE.Color(0x3f8434),rock=new THREE.Color(0x8b9184),dirt=new THREE.Color(0xa38b62),fort=new THREE.Color(0xb7ab8a);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=j*n+i,x=i*GS-GO,z=j*GS-GO,h=hgrid[k];
  pos[k*3]=x;pos[k*3+1]=h;pos[k*3+2]=z;
  const sl=Math.abs((hgrid[Math.min(k+1,n*n-1)]-h))+Math.abs(hgrid[Math.min(k+n,n*n-1)]-h);
  const nz=Math.sin(x*.07)*Math.cos(z*.06)*.5+.5;
  if(h<-.5)c.copy(wet);else if(h<1.4)c.copy(sand);else{c.copy(g1).lerp(g2c,nz);if(h>13)c.lerp(dark,clamp((h-13)/6,0,1));if(sl>2.2)c.lerp(rock,clamp((sl-2.2)/2,0,.8))}
  const p=poiAt(x,z);
  if(p&&h>1.4){const t=1-smooth(p.r*.55,p.r,hypot(x-p.x,z-p.z));if(p.kind==='yard')c.lerp(dirt,t*.9);else if(p.kind==='fort')c.lerp(fort,t*.8);else if(p.kind!=='beach')c.lerp(dirt,t*.35)}
  col[k*3]=c.r;col[k*3+1]=c.g;col[k*3+2]=c.b;
 }
 let q=0;
 for(let j=0;j<GN;j++)for(let i=0;i<GN;i++){const a=j*n+i,b=a+1,d=a+n,e=d+1;idx[q++]=a;idx[q++]=d;idx[q++]=b;idx[q++]=b;idx[q++]=d;idx[q++]=e}
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('color',new THREE.BufferAttribute(col,3));
 geo.setIndex(new THREE.BufferAttribute(idx,1));geo.computeVertexNormals();
 const m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({vertexColors:true}));m.receiveShadow=true;scene.add(m);
 const water=new THREE.Mesh(new THREE.PlaneGeometry(4000,4000),new THREE.MeshLambertMaterial({color:0x2f93d6,transparent:true,opacity:.86}));
 water.rotation.x=-Math.PI/2;water.position.y=0;scene.add(water);
}

/* =====================================================================
   COLLISION - boxes and upright cylinders in a 16 m grid
   ===================================================================== */
const CELL=16,CN=Math.ceil(2*GO/CELL),cells=[];for(let i=0;i<CN*CN;i++)cells.push([]);
const obstacles=[];let qid=0;
function addObs(o){ // box: {t:0,x0,x1,y0,y1,z0,z1}  cylinder: {t:1,x,z,r,y0,y1}  sloped roof: {t:2,x0..z1,y0 eaves,y1 ridge,ax,c,half}
 o.qid=0;obstacles.push(o);
 const cy=o.t===1,x0=cy?o.x-o.r:o.x0,x1=cy?o.x+o.r:o.x1,z0=cy?o.z-o.r:o.z0,z1=cy?o.z+o.r:o.z1;
 const i0=clamp(Math.floor((x0+GO)/CELL),0,CN-1),i1=clamp(Math.floor((x1+GO)/CELL),0,CN-1),j0=clamp(Math.floor((z0+GO)/CELL),0,CN-1),j1=clamp(Math.floor((z1+GO)/CELL),0,CN-1);
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)cells[j*CN+i].push(o);
 return o;
}
function nearObs(x,z,r,fn){
 qid++;
 const i0=clamp(Math.floor((x-r+GO)/CELL),0,CN-1),i1=clamp(Math.floor((x+r+GO)/CELL),0,CN-1),j0=clamp(Math.floor((z-r+GO)/CELL),0,CN-1),j1=clamp(Math.floor((z+r+GO)/CELL),0,CN-1);
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const c=cells[j*CN+i];for(let k=0;k<c.length;k++){const o=c[k];if(o.qid!==qid){o.qid=qid;fn(o)}}}
}
function rayBox(o,ox,oy,oz,dx,dy,dz){
 let tmin=-1e9,tmax=1e9,t1,t2;
 if(dx!==0){t1=(o.x0-ox)/dx;t2=(o.x1-ox)/dx;if(t1>t2){const s=t1;t1=t2;t2=s}tmin=Math.max(tmin,t1);tmax=Math.min(tmax,t2)}else if(ox<o.x0||ox>o.x1)return -1;
 if(dy!==0){t1=(o.y0-oy)/dy;t2=(o.y1-oy)/dy;if(t1>t2){const s=t1;t1=t2;t2=s}tmin=Math.max(tmin,t1);tmax=Math.min(tmax,t2)}else if(oy<o.y0||oy>o.y1)return -1;
 if(dz!==0){t1=(o.z0-oz)/dz;t2=(o.z1-oz)/dz;if(t1>t2){const s=t1;t1=t2;t2=s}tmin=Math.max(tmin,t1);tmax=Math.min(tmax,t2)}else if(oz<o.z0||oz>o.z1)return -1;
 if(tmax<tmin||tmin<0)return -1;return tmin;
}
function roofH(o,x,z){const a=o.ax==='z'?z:x;return o.y1-(o.y1-o.y0)*Math.min(1,Math.abs(a-o.c)/o.half)}
// a ray against a sloped roof: where it crosses the roof surface inside the roof's footprint
function rayRoof(o,ox,oy,oz,dx,dy,dz){
 let t0=0,t1=1e9,a,b;
 if(dx!==0){a=(o.x0-ox)/dx;b=(o.x1-ox)/dx;if(a>b){const s=a;a=b;b=s}t0=Math.max(t0,a);t1=Math.min(t1,b)}else if(ox<o.x0||ox>o.x1)return -1;
 if(dz!==0){a=(o.z0-oz)/dz;b=(o.z1-oz)/dz;if(a>b){const s=a;a=b;b=s}t0=Math.max(t0,a);t1=Math.min(t1,b)}else if(oz<o.z0||oz>o.z1)return -1;
 if(dy!==0){a=(o.y0-.3-oy)/dy;b=(o.y1+.3-oy)/dy;if(a>b){const s=a;a=b;b=s}t0=Math.max(t0,a);t1=Math.min(t1,b)}else if(oy<o.y0-.3||oy>o.y1+.3)return -1;
 if(t1<t0)return -1;
 const f=t=>oy+dy*t-roofH(o,ox+dx*t,oz+dz*t),N=14;let pa=t0,fa=f(t0);
 if(fa>0&&dy>=0&&oy+dy*t0>o.y1)return -1;
 for(let k=1;k<=N;k++){const tb=t0+(t1-t0)*k/N,fb=f(tb);
  if(fa===0)return pa;
  if((fa>0)!==(fb>0)){let lo_=pa,hi=tb;for(let i=0;i<7;i++){const m=(lo_+hi)/2;if((f(m)>0)===(fa>0))lo_=m;else hi=m}return hi}
  pa=tb;fa=fb}
 return -1;
}
function rayCyl(o,ox,oy,oz,dx,dy,dz){
 const fx_=ox-o.x,fz=oz-o.z,a=dx*dx+dz*dz;if(a<1e-9)return -1;
 const b=2*(fx_*dx+fz*dz),c=fx_*fx_+fz*fz-o.r*o.r,disc=b*b-4*a*c;if(disc<0)return -1;
 const t=(-b-Math.sqrt(disc))/(2*a);if(t<0)return -1;
 const y=oy+dy*t;return y>=o.y0&&y<=o.y1?t:-1;
}
// first obstacle along a ray (2D grid walk). returns distance or Infinity
function rayObs(ox,oy,oz,dx,dy,dz,maxT){
 qid++;let best=Infinity;
 let x=ox+GO,z=oz+GO,ix=Math.floor(x/CELL),iz=Math.floor(z/CELL);
 const sx=dx>0?1:-1,sz=dz>0?1:-1;
 let tMx=dx!==0?((ix+(dx>0?1:0))*CELL-x)/dx:Infinity,tMz=dz!==0?((iz+(dz>0?1:0))*CELL-z)/dz:Infinity;
 const tDx=dx!==0?CELL/Math.abs(dx):Infinity,tDz=dz!==0?CELL/Math.abs(dz):Infinity;
 let t=0;
 for(let guard=0;guard<400;guard++){
  if(ix>=0&&iz>=0&&ix<CN&&iz<CN){const c=cells[iz*CN+ix];
   for(let k=0;k<c.length;k++){const o=c[k];if(o.qid===qid)continue;o.qid=qid;const h=o.t===1?rayCyl(o,ox,oy,oz,dx,dy,dz):o.t===2?rayRoof(o,ox,oy,oz,dx,dy,dz):rayBox(o,ox,oy,oz,dx,dy,dz);if(h>=0&&h<best)best=h}}
  if(tMx<tMz){t=tMx;tMx+=tDx;ix+=sx}else{t=tMz;tMz+=tDz;iz+=sz}
  if(t>maxT||t>best)break;
 }
 return best<=maxT?best:Infinity;
}
function rayGround(ox,oy,oz,dx,dy,dz,maxT){
 const st=maxT>200?2:1.2;let t=0,prev=0;
 if(oy<H(ox,oz))return 0;
 while(t<maxT){
  prev=t;t=Math.min(maxT,t+st);
  const y=oy+dy*t;
  if(y>45&&dy>=0)return Infinity;
  if(y<H(ox+dx*t,oz+dz*t)){let a=prev,b=t;for(let i=0;i<6;i++){const m=(a+b)/2;if(oy+dy*m<H(ox+dx*m,oz+dz*m))b=m;else a=m}return b}
  if(t>=maxT)break;
 }
 return Infinity;
}
function rayWorld(ox,oy,oz,dx,dy,dz,maxT){return Math.min(rayObs(ox,oy,oz,dx,dy,dz,maxT),rayGround(ox,oy,oz,dx,dy,dz,maxT))}
function clearLine(ax,ay,az,bx,by,bz){
 const dx=bx-ax,dy=by-ay,dz=bz-az,d=hypot(dx,dy,dz);if(d<.01)return true;
 return rayWorld(ax,ay,az,dx/d,dy/d,dz/d,d-.3)===Infinity;
}

/* =====================================================================
   STATIC GEOMETRY BATCH - thousands of boxes in a few draw calls
   ===================================================================== */
class Batch{
 constructor(){this.p=[];this.n=[];this.c=[];this.i=[];this.v=0}
 box(cx,cy,cz,sx,sy,sz,color){
  const hx=sx/2,hy=sy/2,hz=sz/2,col=new THREE.Color(color),F=Batch.F;
  for(let f=0;f<6;f++){const [nx,ny,nz,cs]=F[f],sh=ny>0?1:ny<0?.6:nx!==0?.9:.82;
   for(let k=0;k<4;k++){const q=cs[k];this.p.push(cx+q[0]*hx,cy+q[1]*hy,cz+q[2]*hz);this.n.push(nx,ny,nz);this.c.push(col.r*sh,col.g*sh,col.b*sh)}
   const v=this.v;this.i.push(v,v+1,v+2,v,v+2,v+3);this.v+=4}
 }
 // a flat face from 3 or 4 corner points; 'out' is roughly which way it should face
 face(pts,color,out){
  const [a,b,c]=pts,ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
  if(nx*out[0]+ny*out[1]+nz*out[2]<0){pts=pts.slice().reverse();nx=-nx;ny=-ny;nz=-nz}
  const col=new THREE.Color(color),sh=ny>.3?1:ny<-.3?.6:.86,v=this.v;
  for(const q of pts){this.p.push(q[0],q[1],q[2]);this.n.push(nx,ny,nz);this.c.push(col.r*sh,col.g*sh,col.b*sh)}
  this.i.push(v,v+1,v+2);if(pts.length===4)this.i.push(v,v+2,v+3);this.v+=pts.length;
 }
 mesh(mat){
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));g.setIndex(this.i);g.computeBoundingSphere();
  const m=new THREE.Mesh(g,mat||new THREE.MeshLambertMaterial({vertexColors:true}));m.castShadow=!mat;m.receiveShadow=true;return m;
 }
}
Batch.F=[
 [1,0,0,[[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]]],[-1,0,0,[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]]],
 [0,1,0,[[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]]],[0,-1,0,[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]],
 [0,0,1,[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]],[0,0,-1,[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]]]];

/* =====================================================================
   WORLD BUILDING - towns, houses, props, nature
   ===================================================================== */
const houses=[],chestSpots=[],floorSpots=[];
let batch,glassB,ceilB;
// a solid block: drawn and collidable
function solid(cx,cy,cz,sx,sy,sz,color){batch.box(cx,cy,cz,sx,sy,sz,color);return addObs({t:0,x0:cx-sx/2,x1:cx+sx/2,y0:cy-sy/2,y1:cy+sy/2,z0:cz-sz/2,z1:cz+sz/2})}
function deco(cx,cy,cz,sx,sy,sz,color){batch.box(cx,cy,cz,sx,sy,sz,color)}
function footMin(cx,cz,w,d){let m=99;for(let x=-w/2;x<=w/2;x+=2)for(let z=-d/2;z<=d/2;z+=2)m=Math.min(m,H(cx+x,cz+z));return m}
function footMax(cx,cz,w,d){let m=-9;for(let x=-w/2;x<=w/2;x+=2)for(let z=-d/2;z<=d/2;z+=2)m=Math.max(m,H(cx+x,cz+z));return m}

// ---------------------------------------------------------------------
// BUILDINGS. Real openings for doors and windows (you can see and shoot
// through windows), pitched or flat roofs you can land on, trim, porches,
// chimneys and furniture. Styles: home, cabin, beach, store, barn,
// warehouse, fort. Local layout: door wall at -z, back wall at +z.
// ---------------------------------------------------------------------
const STYLE={
 home:     {hgt:3.2,roofType:'gable',pitch:.55,doorW:1.3,doorH:2.25,winW:1.1,winY0:.95,winY1:2.15,porch:.5,chimney:true,furnish:'home'},
 cabin:    {hgt:3.0,roofType:'gable',pitch:.85,doorW:1.2,doorH:2.2,winW:.9,winY0:1,winY1:2.05,porch:1,chimney:false,logs:true,furnish:'cabin'},
 beach:    {hgt:3.0,roofType:'gable',pitch:.35,doorW:1.3,doorH:2.2,winW:1.3,winY0:.9,winY1:2.1,porch:1,chimney:false,furnish:'beach'},
 store:    {hgt:4.2,roofType:'flat',doorW:2,doorH:2.6,winW:3,winY0:.55,winY1:2.9,porch:0,chimney:false,furnish:'store'},
 barn:     {hgt:5.4,roofType:'gable',pitch:.8,doorW:3.6,doorH:3.6,winW:1,winY0:2.6,winY1:3.5,porch:0,chimney:false,furnish:'barn',double:true},
 warehouse:{hgt:6,roofType:'flat',doorW:4.4,doorH:3.9,winW:2,winY0:4,winY1:5,porch:0,chimney:false,ribs:true,furnish:'warehouse'},
 fort:     {hgt:3.4,roofType:'flat',doorW:1.4,doorH:2.3,winW:.7,winY0:1.3,winY1:2.1,porch:0,chimney:false,furnish:'fort'}
};
function house(cx,cz,w,d,rot,o){
 o=Object.assign({wall:0xe8dcc0,trim:0xf4f1ea,roof:0x9c4a3a,floor:0x9b7a55,found:0x8f8a82,door:0x6b4a2c},STYLE[(o&&o.style)||'home'],o||{});
 const R=(lx,lz)=>{switch(rot&3){case 0:return[cx+lx,cz+lz];case 1:return[cx+lz,cz-lx];case 2:return[cx-lx,cz-lz];default:return[cx-lz,cz+lx]}};
 const RV=(x,y,z)=>{switch(rot&3){case 0:return[x,y,z];case 1:return[z,y,-x];case 2:return[-x,y,-z];default:return[-z,y,x]}};
 const S=(sx,sz)=>rot&1?[sz,sx]:[sx,sz];
 const W=w,D=d,T=.3,Hh=o.hgt;
 const base=footMax(cx,cz,rot&1?d:w,rot&1?w:d)+.15,lo=footMin(cx,cz,rot&1?d:w,rot&1?w:d);
 const P=(lx,ly,lz)=>{const [x,z]=R(lx,lz);return[x,base+ly,z]};
 const put=(lx,ly,lz,sx,sy,sz,color,block=true)=>{const [x,z]=R(lx,lz),[a,b]=S(sx,sz);return block?solid(x,base+ly,z,a,sy,b,color):deco(x,base+ly,z,a,sy,b,color)};
 const ceil=(lx,ly,lz,sx,sy,sz,color,block)=>{const [x,z]=R(lx,lz),[a,b]=S(sx,sz);ceilB.box(x,base+ly,z,a,sy,b,color);if(block)addObs({t:0,x0:x-a/2,x1:x+a/2,y0:base+ly-sy/2,y1:base+ly+sy/2,z0:z-b/2,z1:z+b/2})};
 const glass=(lx,ly,lz,sx,sy,sz)=>{const [x,z]=R(lx,lz),[a,b]=S(sx,sz);glassB.box(x,base+ly,z,a,sy,b,0xcfeeff)};
 const face=(pts,color,out)=>batch.face(pts.map(q=>P(q[0],q[1],q[2])),color,RV(out[0],out[1],out[2]));
 const dark=c=>new THREE.Color(c).multiplyScalar(.72).getHex();
 // foundation (its top is the floor) and a wooden floor on top
 const depth=base-lo+1;
 put(0,-depth/2,0,W,depth,D,o.found);
 put(0,.012,0,W-2*T,.02,D-2*T,o.floor,false);

 // ---- walls with openings ----
 const sides={
  front:{L:W,at:u=>[u,-D/2+T/2],h:1,out:-1},back:{L:W,at:u=>[u,D/2-T/2],h:1,out:1},
  left:{L:D-2*T,at:u=>[-W/2+T/2,u],h:0,out:-1},right:{L:D-2*T,at:u=>[W/2-T/2,u],h:0,out:1}};
 // a piece of wall between u0..u1 (along the wall) and y0..y1; th = thickness, off = shift outward
 const seg=(sd,u0,u1,y0,y1,color,block,th,off)=>{
  if(u1-u0<.01||y1-y0<.01)return;const s=sides[sd];let [lx,lz]=s.at((u0+u1)/2);th=th||T;off=off||0;
  if(s.h)lz+=s.out*off;else lx+=s.out*off;
  put(lx,(y0+y1)/2,lz,s.h?u1-u0:th,y1-y0,s.h?th:u1-u0,color,block);
 };
 const wallPiece=(sd,u0,u1,y0,y1)=>{
  seg(sd,u0,u1,y0,y1,o.wall,true);
  if(o.logs)for(let y=y0+.16;y<y1-.05;y+=.32)seg(sd,u0,u1,y,y+.06,dark(o.wall),false,.05,T/2+.02);        // log lines
  if(o.ribs)for(let u=u0+.45;u<u1-.1;u+=.9)seg(sd,u,u+.12,y0,y1,dark(o.wall),false,.06,T/2+.03);          // metal ribs
 };
 const opening=(sd,op)=>{
  const a=op.u-op.w/2,b=op.u+op.w/2,fw=.09,tc=o.trim;
  seg(sd,a-fw,b+fw,op.y1,op.y1+fw,tc,false,T+.08);                               // frame: top and sides
  seg(sd,a-fw,a,op.y0,op.y1,tc,false,T+.08);seg(sd,b,b+fw,op.y0,op.y1,tc,false,T+.08);
  if(op.kind==='win'){
   seg(sd,a-.12,b+.12,op.y0-.07,op.y0,tc,false,T+.22);                           // sill
   seg(sd,op.u-.025,op.u+.025,op.y0,op.y1,tc,false,.06);                         // cross bars
   seg(sd,a,b,(op.y0+op.y1)/2-.025,(op.y0+op.y1)/2+.025,tc,false,.06);
   const s=sides[sd];let [lx,lz]=s.at(op.u);glass(lx,(op.y0+op.y1)/2,lz,s.h?op.w:.03,op.y1-op.y0,s.h?.03:op.w);
  }
 };
 const buildWall=(sd,ops)=>{
  const s=sides[sd];ops.sort((p,q)=>p.u-q.u);let cur=-s.L/2;
  for(const op of ops){const a=op.u-op.w/2,b=op.u+op.w/2;wallPiece(sd,cur,a,0,Hh);if(op.y0>0)wallPiece(sd,a,b,0,op.y0);wallPiece(sd,a,b,op.y1,Hh);opening(sd,op);cur=b}
  wallPiece(sd,cur,s.L/2,0,Hh);
 };
 const wins=(L,avoid)=>{const ops=[],n=Math.max(1,Math.floor(L/(o.winW+2.3)));
  for(let k=0;k<n;k++){const u=-L/2+(k+.5)*L/n;if(avoid&&Math.abs(u)<avoid)continue;if(Math.abs(u)+o.winW/2>L/2-.4)continue;ops.push({kind:'win',u,w:o.winW,y0:o.winY0,y1:o.winY1})}return ops};
 const door={kind:'door',u:0,w:o.doorW,y0:0,y1:o.doorH};
 let frontOps=[door];
 if(o.style==='store')frontOps.push({kind:'win',u:-(W/4+.5),w:Math.min(o.winW,W/2-2.4),y0:o.winY0,y1:o.winY1},{kind:'win',u:W/4+.5,w:Math.min(o.winW,W/2-2.4),y0:o.winY0,y1:o.winY1});
 else if(W>=8)frontOps.push({kind:'win',u:-(W/4+.35),w:o.winW,y0:o.winY0,y1:o.winY1},{kind:'win',u:W/4+.35,w:o.winW,y0:o.winY0,y1:o.winY1});
 buildWall('front',frontOps);
 buildWall('back',o.style==='store'?[]:wins(W,0));buildWall('left',wins(D-2*T,0));buildWall('right',wins(D-2*T,0));
 // corner boards and a dark base band (not on log cabins / metal sheds / stone)
 if(!o.logs&&!o.ribs&&o.style!=='fort'){for(const sx of[-1,1])for(const sz of[-1,1])put(sx*(W/2-.04),Hh/2,sz*(D/2-.04),.2,Hh,.2,o.trim,false)}
 if(o.logs)for(const sx of[-1,1])for(const sz of[-1,1])for(let y=.16;y<Hh;y+=.32)put(sx*(W/2+.05),y,sz*(D/2+.05),.34,.26,.34,dark(o.wall),false);   // log ends at the corners
 // the door itself, swung open
 if(o.double){for(const s of[-1,1])put(s*(o.doorW/2+.03),o.doorH/2,-D/2-o.doorW/4,.08,o.doorH-.05,o.doorW/2-.05,o.wall,false),
   put(s*(o.doorW/2+.07),o.doorH/2,-D/2-o.doorW/4,.03,.12,o.doorW/2-.1,o.trim,false)}
 else if(o.style==='warehouse'){put(0,o.doorH+.22,-D/2-.22,o.doorW+.3,.42,.42,0x4d555d,false);
  for(const s of[-1,1])put(s*(o.doorW/2+.1),o.doorH/2,-D/2-.06,.14,o.doorH,.14,0xe0b020,false);
  put(0,.03,-D/2-.6,o.doorW,.02,.5,0xe0b020,false)}
 else if(o.style==='store'){for(const s of[-1,1])glass(s*(o.doorW/2+.35),o.doorH/2,-D/2+.35,.03,o.doorH-.1,.65)}
 else put(-o.doorW/2+.06,o.doorH/2,-D/2+T+o.doorW/2-.02,.05,o.doorH-.05,o.doorW-.1,o.door,false);
 if(o.style==='store'){
  put(0,o.doorH+.8,-D/2-.12,W*.55,.7,.1,o.sign||0xc23b3b,false);                 // sign board
  for(let k=0;k<5;k++)put(-W*.22+k*W*.11,o.doorH+.8,-D/2-.18,W*.07,.38,.03,0xffffff,false);
  const aw=o.doorH+.35;batch.face([P(-W/2+.4,aw,-D/2),P(W/2-.4,aw,-D/2),P(W/2-.4,aw-.5,-D/2-1.3),P(-W/2+.4,aw-.5,-D/2-1.3)].map(q=>q),o.sign||0xc23b3b,RV(0,1,-1));
  batch.face([P(-W/2+.4,aw-.02,-D/2),P(W/2-.4,aw-.02,-D/2),P(W/2-.4,aw-.52,-D/2-1.3),P(-W/2+.4,aw-.52,-D/2-1.3)],0xe8e8e8,RV(0,-1,0));
 }

 // ---- roof ----
 let ridge=Hh;
 if(o.roofType==='gable'){
  const ov=.45,th=.16,rise=D/2*o.pitch,yE=Hh-ov*o.pitch;ridge=Hh+rise;
  const xL=-W/2-ov,xR=W/2+ov;
  for(const sg of[-1,1]){
   const zE=sg*(D/2+ov);
   face([[xL,yE+th,zE],[xR,yE+th,zE],[xR,ridge+th,0],[xL,ridge+th,0]],o.roof,[0,1,sg]);
   face([[xL,yE,zE],[xR,yE,zE],[xR,ridge,0],[xL,ridge,0]],dark(o.roof),[0,-1,0]);
   face([[xL,yE,zE],[xR,yE,zE],[xR,yE+th,zE],[xL,yE+th,zE]],o.trim,[0,0,sg]);
   for(const sx of[-1,1]){const x=sx*(W/2+ov);face([[x,yE,zE],[x,yE+th,zE],[x,ridge+th,0],[x,ridge,0]],o.trim,[sx,0,0])}
  }
  for(const sx of[-1,1]){                                                        // gable ends of the walls
   face([[sx*W/2,Hh,-D/2],[sx*W/2,Hh,D/2],[sx*W/2,ridge,0]],o.wall,[sx,0,0]);
   face([[sx*(W/2-T),Hh,-D/2],[sx*(W/2-T),Hh,D/2],[sx*(W/2-T),ridge,0]],o.wall,[-sx,0,0]);
   const vh=Math.min(rise*.45,o.double?1.6:.7);put(sx*(W/2+.04),Hh+rise*.32,0,.06,vh,o.double?1.6:.6,o.double?o.trim:0x3a3f45,false);   // vent / hay loft door
  }
  put(0,ridge+th+.04,0,W+2*ov,.1,.3,dark(o.roof),false);                          // ridge cap
  ceil(0,Hh+.05,0,W-2*T,.1,D-2*T,o.ceil||0xc9c4ba,true);                                // ceiling
  for(let k=-W/2+1.5;k<W/2-1;k+=1.6)ceil(k,Hh-.02,0,.12,.06,D-2*T,o.logs?0x6a4a30:0xa39d92);
  // collision: a sloped surface you can stand on
  const c1=R(xL,-(D/2+ov)),c2=R(xR,D/2+ov);
  addObs({t:2,x0:Math.min(c1[0],c2[0]),x1:Math.max(c1[0],c2[0]),z0:Math.min(c1[1],c2[1]),z1:Math.max(c1[1],c2[1]),y0:base+yE+th,y1:base+ridge+th,
   ax:rot&1?'x':'z',c:rot&1?cx:cz,half:D/2+ov});
  if(o.chimney){put(W/2-1.3,(Hh+.1+ridge+1.1)/2,D/4,.75,ridge+1-Hh,.75,0x8a6a5a);put(W/2-1.3,ridge+.95,D/4,.9,.14,.9,0x5d4a40,false)}
 }else{
  put(0,Hh+.15,0,W+.3,.3,D+.3,o.roof);                                            // flat roof with a low wall round the edge
  ceil(0,Hh-.015,0,W-2*T,.03,D-2*T,o.ceil||(o.style==='warehouse'?0x9aa1a8:0xc9c4ba));
  if(o.style!=='fort')for(let x=-W/2+3;x<W/2-1;x+=4)for(let z=-D/2+3;z<D/2-1;z+=4)ceil(x,Hh-.06,z,1.4,.06,.3,0xffffff);   // ceiling lights
  for(const sz of[-1,1])put(0,Hh+.5,sz*(D/2),W+.3,.45,.2,o.trim);
  for(const sx of[-1,1])put(sx*(W/2),Hh+.5,0,.2,.45,D-.1,o.trim);
  if(o.style==='warehouse')for(let k=-1;k<=1;k++)put(k*W/4,Hh+.35,0,1.6,.12,2.4,0xbfe6ff,false);   // skylights
  if(o.style==='fort')for(let k=-W/2+.4;k<W/2;k+=1.2)put(k,Hh+.85,-D/2,.6,.4,.22,o.trim,false);
 }

 // ---- porch (only on flat ground) or steps ----
 const [fx,fz]=R(0,-D/2-1.9),drop=base-H(fx,fz);
 if(o.porch&&rnd2(0,1)<o.porch&&drop<.42&&drop>-.5){
  const pw=Math.min(W-1,4.2),pd=1.9;
  put(0,-depth/2,-D/2-pd/2,pw,depth,pd,o.floor);
  put(0,o.doorH+.45,-D/2-pd/2-.05,pw+.4,.12,pd+.3,o.roof,false);
  for(const sx of[-1,1])put(sx*(pw/2-.1),(o.doorH+.45)/2,-D/2-pd+.1,.14,o.doorH+.45,.14,o.trim);
 }else{
  const [sx_,sz_]=R(0,-D/2-.9),diff=base-H(sx_,sz_);
  if(diff>.3){const n=Math.ceil(diff/.4);for(let s=0;s<n;s++){const top=-diff*(s+1)/(n+1),low=-diff-1.5;put(0,(top+low)/2,-D/2-.35-s*.7,o.doorW+1,top-low,.7,0xa89f94)}}
 }

 // ---- record it for bots / loot ----
 const [ox,oz]=R(0,-D/2-2.4),[ix,iz]=R(0,-D/2+1.3),[ax,az]=R(-W/2,-D/2),[bx_,bz]=R(W/2,D/2);
 const hs={x0:Math.min(ax,bx_)+T,x1:Math.max(ax,bx_)-T,z0:Math.min(az,bz)+T,z1:Math.max(az,bz)-T,base,top:base+ridge,doors:[{ox,oz,ix,iz}]};
 houses.push(hs);
 const [chx,chz]=R(rnd2(-.7,.7),D/2-1);const [hx,hz]=R(0,0);
 chestSpots.push({x:chx,y:base,z:chz,house:hs,face:Math.atan2(hx-chx,hz-chz)+Math.PI});
 furnish(o.furnish,W,D,T,put,o);
 const fl=()=>{const [x,z]=R(rnd2(-1,.4),rnd2(-D/2+1.8,D/2-2.4));floorSpots.push({x,y:base,z,house:hs})};
 fl();if(W*D>90)fl();
 return hs;
}
// furniture along the side walls; the middle (door -> chest) stays clear
function furnish(kind,W,D,T,put,o){const Hh=o.hgt;
 const iL=-W/2+T,iR=W/2-T,iB=D/2-T,iF=-D/2+T,wood=0x8a6038,R=rnd2;
 if(kind==='home'||kind==='beach'||kind==='cabin'){
  // bed in the back-left corner
  if(D>=6.5&&W>=7){const bl=2.1,bw=1.5;put(iL+bw/2+.05,.26,iB-bl/2-.05,bw,.52,bl,wood);put(iL+bw/2+.05,.56,iB-bl/2+.15,bw-.08,.1,bl-.5,pick([0x4a78c8,0xc84a5a,0x5aa86a,0xe8c84a]),false);put(iL+bw/2+.05,.6,iB-.35,bw-.3,.14,.4,0xf4f4f4,false);put(iL+bw/2+.05,.75,iB-.06,bw,1.5,.08,wood,false)}
  // kitchen counter and fridge along the right wall, at the back
  if(kind!=='cabin'){put(iR-.32,.45,iB-1.9,.62,.9,2.2,0xe8e4dc);put(iR-.32,.92,iB-1.9,.66,.05,2.24,0x6a6f75,false);put(iR-.38,.95,iB-.42,.74,1.9,.7,0xf2f2f2)}
  else{put(iR-.4,.65,0,.8,1.3,1.8,0x8a8580);put(iR-.38,.35,0,.35,.4,1,0x2a1a10,false);put(iR-.4,1.6,0,.6,.6,1.2,0x7a7570,false)}   // stone fireplace
  // couch near the front left
  put(iL+.42,.22,iF+1.5,.8,.44,1.9,pick([0x7a5a8a,0x5a7a8a,0x8a6a4a,0x6a8a5a]));put(iL+.12,.6,iF+1.5,.2,.55,1.9,0x5a4a5a,false);
  // table and two chairs, front right
  const tx=W/4+.4,tz=iF+1.7;if(tx+.6<iR-.7){put(tx,.38,tz,1.1,.76,.8,wood);put(tx,.78,tz,1.2,.05,.9,0x9a7048,false);for(const s of[-1,1])put(tx+s*.85,.25,tz,.42,.5,.42,wood,false)}
  put(-.2,.015,0,Math.min(2.6,W-4),.01,Math.min(2,D-3),pick([0xb05050,0x4a6aa0,0xc8a050]),false);   // rug
  if(iB-2.4>iF+2.6){put(iL+.2,.95,iF+3.1,.36,1.9,.9,wood);for(const y of[.5,.95,1.4])for(let z=-.35;z<.35;z+=.13)put(iL+.28,y+.15,iF+3.1+z,.22,R(.22,.3),.1,pick([0xa03030,0x3050a0,0x30803a,0xd0a030]),false)}
  if(kind!=='cabin')put(.9,Hh*.5+.6,iB-.03,1,.7,.04,pick([0x5a8ac8,0xc87a5a,0x7ac85a]),false),put(.9,Hh*.5+.6,iB-.01,1.12,.82,.02,0x3a2a1a,false);
 }else if(kind==='store'){
  const goods=[0xe85a4a,0x4ab3e8,0xf2c84b,0x5ac87a,0xe88ac8,0xf2f2f2,0xff9a3a,0x8a5ae8];
  for(let x=iL+1.4;x<iR-1;x+=2.8){if(Math.abs(x)<1.5)continue;const L=D-4.5;
   put(x,.95,.6,.5,1.9,L,0x9aa3ad);put(x,.06,.6,.86,.12,L,0x6a737d,false);                     // shelf unit
   for(const sd of[-1,1])for(const y of[.12,.6,1.08,1.56]){put(x+sd*.33,y,.6,.18,.04,L,0xdfe3e8,false);
    for(let z=.6-L/2+.2;z<.6+L/2-.15;z+=R(.18,.34)){if(R(0,1)<.12)continue;const h=R(.16,.36);put(x+sd*.33,y+.02+h/2,z,.14,h,R(.1,.2),pick(goods),false)}}}
  put(iR-1.2,.5,iF+1.3,1.8,1,.7,0x8a6038);put(iR-1.2,1.05,iF+1.3,.4,.12,.3,0x333333,false);put(iR-1.2,1.3,iF+1.15,.36,.3,.04,0x2a2a2a,false);   // checkout + till

 }else if(kind==='barn'){
  for(const [x,z] of[[iL+1,iB-1],[iL+1,iB-2.9],[iR-1,iB-1],[iL+1,0]]){put(x,.6,z,1.3,1.2,1.7,0xe3c35a)}
  for(let z=iF+2;z<iB-3;z+=2.6)put(iR-1.4,.55,z,.12,1.1,2.2,0x8a6038);
 }else if(kind==='warehouse'){
  for(const x of[iL+.7,iR-.7])for(let z=iF+2;z<iB-.6;z+=2.6){put(x,1.6,z,1.2,.1,2.4,0x3a5ab0,false);put(x,2.9,z,1.2,.1,2.4,0x3a5ab0,false);for(const dz of[-1.15,1.15])put(x,1.8,z+dz,1.2,3.6,.1,0xe8783a);
   if(R(0,1)<.7)put(x,.5,z,1,1,1.6,0xb98a4e)}
  for(let k=0;k<3;k++)put(R(-W/4,W/4),.12,R(iF+3,iB-3),1.2,.24,1,0x9a7a4a,false);
 }else if(kind==='fort'){
  put(iL+.5,.45,0,.9,.9,1.6,0x6a5a4a);put(iR-.6,.5,iB-.7,1,1,1,0xb98a4e);put(iR-.6,1.5,iB-.7,.8,1,.8,0xb98a4e);
 }
}
let rnd2;   // seeded random used while building the map
function container(x,z,rot,color,stack){
 const g=H(x,z),L=6,Wd=2.4,Ht=2.6,[sx,sz]=rot?[Wd,L]:[L,Wd];
 solid(x,g+Ht/2-.2+(stack?Ht:0),z,sx,Ht,sz,color);
 for(let k=-2;k<=2;k++){const [a,b]=rot?[0,k*1.1]:[k*1.1,0];deco(x+a,g+Ht/2-.2+(stack?Ht:0),z+b,rot?Wd+.06:.12,Ht-.3,rot?.12:Wd+.06,new THREE.Color(color).multiplyScalar(.8).getHex())}
}
function crate(x,z,s){const g=H(x,z);solid(x,g+s/2-.1,z,s,s,s,0xb98a4e);deco(x,g+s/2-.1,z,s+.04,.12,s+.04,0x7d5a2e)}
function fence(x0,z0,x1,z1){
 const d=hypot(x1-x0,z1-z0),n=Math.ceil(d/3);
 for(let k=0;k<n;k++){const t=(k+.5)/n,x=lerp(x0,x1,t),z=lerp(z0,z1,t),g=H(x,z),horiz=Math.abs(x1-x0)>Math.abs(z1-z0);
  solid(x,g+.55,z,horiz?d/n:.15,1.1,horiz?.15:d/n,0xc9a46a);deco(x,g+.85,z,horiz?d/n:.22,.12,horiz?.22:d/n,0xa8834a)}
}
const roundTrees=[],pineTrees=[],rocks=[],bushes=[];
function treeAt(x,z,pine,s){const g=H(x,z);(pine?pineTrees:roundTrees).push({x,z,g,s});addObs({t:1,x,z,r:.45*s,y0:g-1,y1:g+4.5*s})}
function rockAt(x,z,s){const g=H(x,z);rocks.push({x,z,g,s,ry:rnd2(0,TAU)});addObs({t:1,x,z,r:s*.85,y0:g-1,y1:g+s*1.05})}

function buildPOI(p){
 const R=rnd2,pal=[0xe8dcc0,0xd9e6ef,0xf1d7b8,0xcfe3c4,0xe6c8c8,0xf0e2a8];
 const roofs=[0x9c4a3a,0x3f5f8a,0x5a6b45,0x7a3f6a,0x444a55];
 const ring=(n,rad,fn)=>{for(let k=0;k<n;k++){const a=k/n*TAU+R(-.15,.15),r=rad*R(.85,1.1);fn(p.x+Math.cos(a)*r,p.z+Math.sin(a)*r,a)}};
 const faceCenter=a=>{const deg=((Math.atan2(-Math.sin(a),-Math.cos(a))/(Math.PI/2))%4+4)%4;return Math.round(deg)&3};
 // rotation that makes a house's door face the centre of town
 const doorTo=(x,z)=>{const dx=p.x-x,dz=p.z-z;return Math.abs(dx)>Math.abs(dz)?(dx>0?1:3):(dz>0?2:0)};
 if(p.kind==='market'){
  ring(7,p.r*.62,(x,z)=>house(x,z,R(9,13),R(8,10),doorTo(x,z),{wall:pick(pal),roof:pick(roofs)}));
  house(p.x,p.z+4,16,11,0,{style:'store',wall:0xe9e4da,roof:0x6a6f75,trim:0xc23b3b,sign:0xc23b3b,found:0x9a9590});   // the store
  for(let k=0;k<5;k++)crate(p.x+R(-20,20),p.z+R(-24,-12),R(1,1.4));
 }else if(p.kind==='square'){
  ring(8,p.r*.6,(x,z)=>house(x,z,R(8,11),R(8,10),doorTo(x,z),{wall:pick(pal),roof:pick(roofs)}));
  const g=H(p.x,p.z);solid(p.x,g+.4,p.z,7,.8,7,0xbfc4c9);solid(p.x,g+1.4,p.z,1.2,2,1.2,0x9aa3ad);deco(p.x,g+.82,p.z,5.6,.06,5.6,0x3fa0e0);
  for(let k=0;k<6;k++){const a=k/6*TAU;deco(p.x+Math.cos(a)*14,H(p.x+Math.cos(a)*14,p.z+Math.sin(a)*14)+.45,p.z+Math.sin(a)*14,1.8,.15,.5,0x8a5a3c)}
 }else if(p.kind==='cabins'){
  ring(7,p.r*.55,(x,z)=>house(x,z,R(7.5,9),R(6.5,8),doorTo(x,z),{style:'cabin',wall:0x8a5a3c,trim:0x5e3b22,roof:0x3f4a3a,floor:0x6b4a2c,found:0x6e6a64}));
  for(let k=0;k<70;k++){const a=R(0,TAU),r=R(8,p.r*1.3),x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r;if(!insideHouseRect(x,z,3)&&H(x,z)>1.5)treeAt(x,z,true,R(1.1,1.7))}
 }else if(p.kind==='beach'){
  ring(6,p.r*.55,(x,z)=>house(x,z,R(7.5,9),R(7,8),doorTo(x,z),{style:'beach',wall:pick([0xfff1c9,0xc9f0ff,0xffd6e0,0xd6ffd9]),roof:pick([0x2aa6a6,0xff8c42,0xf2c84b,0x4a8ad6]),trim:0xffffff,floor:0xc8a878,found:0xe0d2b0}));
  for(let k=0;k<8;k++){const x=p.x+R(-p.r,p.r),z=p.z+R(-p.r,p.r);const g=H(x,z);if(g>.6&&!insideHouseRect(x,z,2)){deco(x,g+1.3,z,.12,2.6,.12,0xeeeeee);deco(x,g+2.6,z,2.6,.15,2.6,pick([0xff5a5a,0x4ab3ff,0xffd84a]))}}
 }else if(p.kind==='farm'){
  house(p.x-18,p.z+6,16,12,doorTo(p.x-18,p.z+6),{style:'barn',wall:0xb33a2e,trim:0xf2f2f2,roof:0x5a4a40,floor:0x7a5a3a});   // barn
  house(p.x+16,p.z-10,10,9,doorTo(p.x+16,p.z-10),{wall:0xf1e6c8,roof:0x3f5f8a});
  house(p.x+20,p.z+16,8,8,doorTo(p.x+20,p.z+16),{wall:0xe8dcc0,roof:0x5a6b45});
  // the old mill tower
  const mx=p.x-2,mz=p.z-26,g=H(mx,mz);
  const tower=new THREE.Mesh(new THREE.CylinderGeometry(2.2,3,14,10),new THREE.MeshLambertMaterial({color:0xd8cdb4}));tower.position.set(mx,g+7,mz);tower.castShadow=true;scene.add(tower);
  const cap=new THREE.Mesh(new THREE.ConeGeometry(2.8,3,10),new THREE.MeshLambertMaterial({color:0x7a3f2a}));cap.position.set(mx,g+15.5,mz);scene.add(cap);
  millBlades=new THREE.Group();for(let k=0;k<4;k++){const b=new THREE.Mesh(new THREE.BoxGeometry(1.2,8,.15),new THREE.MeshLambertMaterial({color:0xf2ecdc}));b.position.y=4;const arm=new THREE.Group();arm.add(b);arm.rotation.z=k*Math.PI/2;millBlades.add(arm)}
  millBlades.position.set(mx,g+12,mz-3.2);scene.add(millBlades);
  addObs({t:1,x:mx,z:mz,r:2.8,y0:g-1,y1:g+16});
  fence(p.x-40,p.z-40,p.x+40,p.z-40);fence(p.x+40,p.z-40,p.x+40,p.z-8);fence(p.x+40,p.z+8,p.x+40,p.z+40);
  for(let k=0;k<10;k++){const x=p.x+R(-30,30),z=p.z+R(18,36);if(!insideHouseRect(x,z,2.5)){const g2_=H(x,z);const hb=new THREE.Mesh(new THREE.CylinderGeometry(.9,.9,1.4,10),hayMat);hb.rotation.z=Math.PI/2;hb.position.set(x,g2_+.9,z);hb.castShadow=true;scene.add(hb);addObs({t:1,x,z,r:1,y0:g2_-1,y1:g2_+1.8})}}
 }else if(p.kind==='yard'){
  house(p.x+8,p.z+18,22,14,doorTo(p.x+8,p.z+18),{style:'warehouse',wall:0x8d99a6,trim:0x5d6670,roof:0x6d757d,floor:0x7d8288,found:0x6d747a});   // warehouse
  const cols=[0xc0392b,0x2e86c1,0x27ae60,0xe67e22,0x8e44ad,0x16a085];
  for(let k=0;k<20;k++){const x=p.x+R(-48,48),z=p.z+R(-48,6);if(insideHouseRect(x,z,5))continue;let ok=true;
   for(const c of yardCs)if(Math.abs(c.x-x)<8&&Math.abs(c.z-z)<6)ok=false;if(!ok)continue;
   const rot=R(0,1)<.5?1:0;yardCs.push({x,z});container(x,z,rot,pick(cols),false);if(R(0,1)<.25)container(x,z,rot,pick(cols),true);
   if(R(0,1)<.45)chestSpots.push({x:x+(rot?2.2:0),y:H(x+(rot?2.2:0),z+(rot?0:2.2)),z:z+(rot?0:2.2),face:0})}
  for(let k=0;k<6;k++)crate(p.x+R(-40,40),p.z+R(-40,10),R(1.1,1.6));
 }else if(p.kind==='fort'){
  const S=44,Ht=5,T=1.2,g=p.h+.1,gate=5,col=0x9a9488,top=0x7d776b;
  for(const s of[-1,1]){
   solid(p.x,g+Ht/2-1,p.z+s*S/2,S,Ht+2,T,col);                                            // north/south walls
   solid(p.x+s*S/2,g+Ht/2-1,p.z-S/4-gate/4,T,Ht+2,S/2-gate/2,col);solid(p.x+s*S/2,g+Ht/2-1,p.z+S/4+gate/4,T,Ht+2,S/2-gate/2,col);   // east/west with gates
   for(const t of[-1,1])solid(p.x+s*S/2,g+Ht/2+.5,p.z+t*S/2,4.5,Ht+3,4.5,top);              // towers
  }
  for(let k=-S/2;k<=S/2;k+=2.2)for(const s of[-1,1])deco(p.x+k,g+Ht+.35,p.z+s*S/2,1,.7,T+.1,top);
  house(p.x-9,p.z+8,9,8,doorTo(p.x-9,p.z+8),{style:'fort',wall:0xa8a091,trim:0x8a8273,roof:0x7d776b});house(p.x+10,p.z-8,9,8,doorTo(p.x+10,p.z-8),{style:'fort',wall:0xa8a091,trim:0x8a8273,roof:0x7d776b});
  for(let k=0;k<4;k++)crate(p.x+R(-15,15),p.z+R(-15,15),R(1,1.5));
  chestSpots.push({x:p.x,y:g,z:p.z,face:0});
  // the fort counts as a building with two gates, so bots can plan routes in and out
  houses.push({x0:p.x-S/2+T/2,x1:p.x+S/2-T/2,z0:p.z-S/2+T/2,z1:p.z+S/2-T/2,base:g,top:g+Ht,fort:true,
   doors:[{ox:p.x+S/2+3,oz:p.z,ix:p.x+S/2-3,iz:p.z},{ox:p.x-S/2-3,oz:p.z,ix:p.x-S/2+3,iz:p.z}]});
 }
}
const yardCs=[];let millBlades=null;const hayMat=new THREE.MeshLambertMaterial({color:0xe3c35a});
function insideHouseRect(x,z,m){for(const h of houses)if(x>h.x0-m&&x<h.x1+m&&z>h.z0-m&&z<h.z1+m)return h;return null}
function houseAt(x,z){for(const h of houses)if(x>h.x0&&x<h.x1&&z>h.z0&&z<h.z1)return h;return null}   // innermost (forts are listed last)
function housesAt(x,z){const r=[];for(const h of houses)if(x>h.x0&&x<h.x1&&z>h.z0&&z<h.z1)r.push(h);return r}             // innermost first
function nearAnyObs(x,z,r){let hit=false;nearObs(x,z,r+1,o=>{if(hit)return;if(o.t===1){if(hypot(o.x-x,o.z-z)<o.r+r)hit=true}else if(x>o.x0-r&&x<o.x1+r&&z>o.z0-r&&z<o.z1+r)hit=true});return hit}

function buildNature(){
 const R=rnd2;
 for(let k=0;k<900&&roundTrees.length+pineTrees.length<620;k++){
  const x=R(-470,470),z=R(-470,470),g=H(x,z);if(g<1.8)continue;
  const p=poiAt(x,z);if(p&&hypot(x-p.x,z-p.z)<p.r*.95)continue;
  if(nearAnyObs(x,z,2.5))continue;
  const forest=Math.sin(x*.012+1)*Math.cos(z*.014)>.1||g>12;
  if(!forest&&R(0,1)<.55)continue;
  treeAt(x,z,g>10||R(0,1)<.4,R(.9,1.6));
 }
 for(let k=0;k<260;k++){const x=R(-470,470),z=R(-470,470),g=H(x,z);if(g<.8||insideHouseRect(x,z,3)||nearAnyObs(x,z,2))continue;rockAt(x,z,R(.7,2.4))}
 for(let k=0;k<500;k++){const x=R(-470,470),z=R(-470,470),g=H(x,z);if(g<1.5||insideHouseRect(x,z,2)||nearAnyObs(x,z,1.2))continue;bushes.push({x,z,g,s:R(.7,1.3)})}
 // a few chests out in the wild
 for(let k=0;k<26;k++){const x=R(-420,420),z=R(-420,420),g=H(x,z);if(g<2||poiAt(x,z)||nearAnyObs(x,z,2))continue;chestSpots.push({x,y:g,z,face:R(0,TAU)})}
 for(let k=0;k<45;k++){const x=R(-420,420),z=R(-420,420),g=H(x,z);if(g<2||poiAt(x,z)||nearAnyObs(x,z,1.5))continue;floorSpots.push({x,y:g,z})}
 // draw them with instancing (one draw call per kind)
 const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),s3=new THREE.Vector3(),p3=new THREE.Vector3(),c=new THREE.Color(),up=new THREE.Vector3(0,1,0);
 const inst=(geo,mat,list,place,color)=>{const im=new THREE.InstancedMesh(geo,mat,list.length);list.forEach((o,i)=>{place(o);m4.compose(p3,q,s3);im.setMatrixAt(i,m4);if(color){color(o,c);im.setColorAt(i,c)}});im.castShadow=true;im.receiveShadow=true;scene.add(im);return im};
 const trunkG=new THREE.CylinderGeometry(.32,.45,4.4,6),trunkM=new THREE.MeshLambertMaterial({color:0x7a5230});
 const all=roundTrees.concat(pineTrees);
 inst(trunkG,trunkM,all,o=>{q.identity();s3.set(o.s,o.s,o.s);p3.set(o.x,o.g+2.2*o.s-.2,o.z)});
 inst(new THREE.ConeGeometry(2.6,6.5,7),new THREE.MeshLambertMaterial({color:0xffffff}),pineTrees,o=>{q.setFromAxisAngle(up,o.x);s3.set(o.s,o.s,o.s);p3.set(o.x,o.g+(4.4+2.4)*o.s,o.z)},(o,c)=>c.setHSL(.33+Math.sin(o.x)*.03,.5,.27+Math.cos(o.z)*.04));
 inst(new THREE.IcosahedronGeometry(2.9,0),new THREE.MeshLambertMaterial({color:0xffffff}),roundTrees,o=>{q.setFromAxisAngle(up,o.z);s3.set(o.s,o.s*.9,o.s);p3.set(o.x,o.g+5.4*o.s,o.z)},(o,c)=>c.setHSL(.27+Math.sin(o.z)*.04,.55,.36+Math.cos(o.x)*.05));
 inst(new THREE.DodecahedronGeometry(1,0),new THREE.MeshLambertMaterial({color:0xffffff}),rocks,o=>{q.setFromAxisAngle(up,o.ry);s3.set(o.s*1.1,o.s*.85,o.s);p3.set(o.x,o.g+o.s*.3,o.z)},(o,c)=>c.setHSL(.1,.05,.5+Math.sin(o.x*3)*.06));
 inst(new THREE.IcosahedronGeometry(1,0),new THREE.MeshLambertMaterial({color:0xffffff}),bushes,o=>{q.setFromAxisAngle(up,o.x);s3.set(o.s*1.2,o.s*.9,o.s*1.2);p3.set(o.x,o.g+o.s*.5,o.z)},(o,c)=>c.setHSL(.3,.5,.3+Math.sin(o.z)*.04));
 // clouds
 const cm=new THREE.MeshLambertMaterial({color:0xffffff,transparent:true,opacity:.92}),cg=new THREE.IcosahedronGeometry(1,1);
 for(let k=0;k<30;k++){const grp=new THREE.Group();const n=3+(R(0,4)|0);for(let i=0;i<n;i++){const m=new THREE.Mesh(cg,cm);m.scale.set(R(10,18),R(5,8),R(8,14));m.position.set(i*12-n*6,R(-2,2),R(-5,5));grp.add(m)}
  grp.position.set(R(-600,600),R(190,240),R(-600,600));scene.add(grp)}
}

function buildWorld(){
 rnd2=(()=>{const r=mulberry(20261215);return(a,b)=>a+r()*(b-a)})();
 buildTerrain();
 batch=new Batch();glassB=new Batch();ceilB=new Batch();
 for(const p of POIS)buildPOI(p);
 // lone houses around the island
 for(let k=0,n=0;k<200&&n<12;k++){const x=rnd2(-400,400),z=rnd2(-400,400);if(H(x,z)<2.5||poiAt(x,z)||nearAnyObs(x,z,10))continue;
  const ok=POIS.every(p=>hypot(x-p.x,z-p.z)>p.r+25);if(!ok)continue;house(x,z,rnd2(8,10),rnd2(7,9),(rnd2(0,4)|0),{wall:pick([0xe8dcc0,0xd9e6ef,0xf1d7b8]),roof:pick([0x7a5a4a,0x444a55,0x3f5f8a])});n++}
 scene.add(batch.mesh());
 scene.add(ceilB.mesh(new THREE.MeshLambertMaterial({vertexColors:true,emissive:0x77736a})));
 scene.add(glassB.mesh(new THREE.MeshLambertMaterial({vertexColors:true,transparent:true,opacity:.3,depthWrite:false})));
 buildNature();
}
</script>
