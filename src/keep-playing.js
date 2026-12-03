// Fight Scramble "keep playing" kit, shared by every page. ALWAYS edit this file, then run (from the repo root):
//   perl src/keep-playing.pl && perl src/build.pl
// keep-playing.pl copies it inline into the <head> of every game and the home page (so a downloaded game still works).
// It gives each page window.FSArcade:
//   FSArcade.award(id)    earn a medal once (saved in localStorage 'fsMedals', shared by all games on the site); shows a toast
//   FSArcade.strip()      HTML for the "keep playing" box on end screens: other games to try + medal count + home link
//   FSArcade.bonus()      how many medals the player has from OTHER games (some games give rewards for these)
//   FSArcade.players() / player() / addPlayer(name) / renamePlayer(id,name) / removePlayer(id) / setActive(id): player profiles (see below)
// Pages also record which games were played ('fsPlayed') and the last one ('fsLast') for the home page.
(function(){
var HERE=(document.currentScript&&document.currentScript.getAttribute('data-game'))||'home';
var GAMES=[
 {id:'hellhall',name:'Hellhall',genre:'Zombie shooter',c:'#d8452a',d:'Survive ten waves of zombies in a sealed-off town.'},
 {id:'lookalikes',name:'Watchers',genre:'Night shift horror',c:'#7fd6b0',d:'Work the midnight shift and refuse the customers who only look human.'},
 {id:'prop-pilot',name:'Prop Pilot',genre:'Flight combat',c:'#e8a33d',d:'Defend your runway and unlock the F-16 and F-22.'},
 {id:'high-command',name:'High Command',genre:'Real-time strategy',c:'#5fa8e8',d:'Lead a nation to war and conquer the map.'},
 {id:'fourth-and-goal',name:'Fourth & Goal',genre:'Football',c:'#ffcc33',d:'Quarterback a team through a season and the playoffs.'}];
var MEDALS=[
 {id:'hh-wave5',g:'hellhall',n:'Still Standing',h:'Reach wave 5'},
 {id:'hh-clear',g:'hellhall',n:'Quarantine Lifted',h:'Clear all ten waves'},
 {id:'hh-shotgun',g:'hellhall',n:'Boomstick',h:'Clear all ten waves with the shotgun'},
 {id:'wl-home',g:'lookalikes',n:'Morning Bus',h:'Survive the night and ride the bus home'},
 {id:'wl-catch5',g:'lookalikes',n:'Sharp Eyes',h:'Catch 5 lookalikes at the register in one night'},
 {id:'wl-a',g:'lookalikes',n:'Employee of the Month',h:'Make it home with a store rating of A or better'},
 {id:'pp-wave1',g:'prop-pilot',n:'First Sortie',h:'Clear a wave'},
 {id:'pp-wave5',g:'prop-pilot',n:'Ace',h:'Clear 5 waves in one flight'},
 {id:'pp-jet',g:'prop-pilot',n:'Jet Age',h:'Buy a jet in the hangar'},
 {id:'hc-win',g:'high-command',n:'Conqueror',h:'Win a war'},
 {id:'hc-hard',g:'high-command',n:'Iron Will',h:'Win a war on Hard'},
 {id:'fg-win',g:'fourth-and-goal',n:'In the Win Column',h:'Win a game you play'},
 {id:'fg-playoff',g:'fourth-and-goal',n:'Playoff Football',h:'Win a playoff game you play'},
 {id:'fg-champ',g:'fourth-and-goal',n:'Grand Bowl Champions',h:'Win the Grand Bowl'}];
var REWARDS=[
 {g:'prop-pilot',need:1,t:'+500 hangar points for every medal you earn in another game'},
 {g:'hellhall',need:3,t:'Start every run with an extra magazine'},
 {g:'high-command',need:3,t:'Start every war with +250 funds'}];
// ---- player profiles: several people can share one browser ----
// Each player's saves (medals, Prop Pilot hangar, Fourth & Goal league, High Command habits, and anything a game adds later)
// are kept apart by putting the player's id in front of every localStorage key the page uses.
// Player 1 uses the plain keys, so everything saved before profiles existed belongs to Player 1.
// Device settings (graphics quality, sound, fps meter, phone/desktop mode) and the visit counter stay shared by everyone.
// The player is fixed when the page loads; switching player (on the home page) reloads the page.
var SHARED=/^(fsPlayers|fsActive|fsDay|fsMode|hhMute|hhGfx|hhMusic|hhQL|laFPS|laQL\d*|ppQL)$/;
var LS=null;try{LS=window.localStorage}catch(e){}
var SP=window.Storage&&Storage.prototype,rawGet=SP&&SP.getItem,rawSet=SP&&SP.setItem,rawDel=SP&&SP.removeItem;
function rget(k){try{return rawGet.call(LS,k)}catch(e){return null}}
function rset(k,v){try{rawSet.call(LS,k,v)}catch(e){}}
function players(){var p=null;try{p=JSON.parse(rget('fsPlayers')||'null')}catch(e){}
 p=Array.isArray(p)?p.filter(function(x){return x&&typeof x.id==='string'}):[];return p.length?p:[{id:'1',name:'Player 1'}]}
function active(){var a=rget('fsActive'),ps=players();for(var i=0;i<ps.length;i++)if(ps[i].id===a)return ps[i];return ps[0]}
var ME=active(),PFX=ME.id==='1'?'':'p'+ME.id+':';
function pkey(s,k){k=String(k);return s===LS&&PFX&&!SHARED.test(k)?PFX+k:k}
if(SP&&LS&&rawGet&&!SP.__fsPlayers){SP.__fsPlayers=1;
 SP.getItem=function(k){return rawGet.call(this,pkey(this,k))};
 SP.setItem=function(k,v){return rawSet.call(this,pkey(this,k),v)};
 SP.removeItem=function(k){return rawDel.call(this,pkey(this,k))};}
function cleanName(n){return String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,20)}
function savePlayers(ps){rset('fsPlayers',JSON.stringify(ps))}
function setActive(id){rset('fsActive',id)}
function addPlayer(name){name=cleanName(name);if(!name)return null;var ps=players(),id=Date.now().toString(36)+Math.random().toString(36).slice(2,5);
 ps.push({id:id,name:name});savePlayers(ps);setActive(id);return id}
function renamePlayer(id,name){name=cleanName(name);if(!name)return false;var ps=players();ps.forEach(function(p){if(p.id===id)p.name=name});savePlayers(ps);return true}
// removes the player and everything saved under their name on this browser (Player 1 can only be renamed)
function removePlayer(id){if(id==='1')return false;var ps=players().filter(function(p){return p.id!==id});savePlayers(ps);
 var pre='p'+id+':',gone=[];try{for(var i=0;i<LS.length;i++){var k=LS.key(i);if(k&&k.indexOf(pre)===0)gone.push(k)}}catch(e){}
 gone.forEach(function(k){try{rawDel.call(LS,k)}catch(e){}});if(rget('fsActive')===id)setActive(ps[0].id);return true}
function many(){return players().length>1}

function get(k,d){try{var v=JSON.parse(localStorage.getItem(k)||'null');return v&&typeof v==='object'?v:d}catch(e){return d}}
function put(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
// links work both on the site (/hellhall) and from files opened on a computer (hellhall.html)
var FILE=location.protocol==='file:';
function href(id){return id==='home'?(FILE?'index.html':'/'):(FILE?id+'.html':'/'+id)}
function game(id){for(var i=0;i<GAMES.length;i++)if(GAMES[i].id===id)return GAMES[i];return null}
function medals(){return get('fsMedals',{})}
function bonus(g){g=g||HERE;var m=medals(),n=0;MEDALS.forEach(function(x){if(m[x.id]&&x.g!==g)n++});return n}

var css='.fsa-strip{box-sizing:border-box;width:100%;max-width:600px;margin:16px auto 0;padding:14px 16px 12px;border-radius:14px;background:#11151c;border:1px solid #2a313c;color:#e8ebf0;text-align:left;font:14px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;cursor:default}'
+'.fsa-strip .fsa-h{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin:0 0 10px;font-weight:800;letter-spacing:.08em;font-size:12px;color:#9aa4b2;text-transform:uppercase}'
+'.fsa-strip .fsa-h a{color:#e8a33d;text-decoration:none;letter-spacing:0;text-transform:none;font-size:13px;font-weight:700}'
+'.fsa-strip .fsa-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}'
+'.fsa-strip a.fsa-c{display:block;padding:10px 12px;border-radius:10px;background:#171b22;border:1px solid #2a313c;border-left:4px solid var(--fc);color:#e8ebf0;text-decoration:none;transition:transform .12s,border-color .12s}'
+'.fsa-strip a.fsa-c:hover,.fsa-strip a.fsa-c:focus-visible{transform:translateY(-2px);border-color:var(--fc);outline:none}'
+'.fsa-strip .fsa-n{font-weight:800;font-size:15px;color:#fff}.fsa-strip .fsa-k{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--fc);font-weight:700}'
+'.fsa-strip .fsa-d{font-size:12.5px;color:#9aa4b2;margin-top:3px}.fsa-strip .fsa-new{font-size:10px;font-weight:800;color:#111;background:var(--fc);border-radius:4px;padding:0 4px;margin-left:6px;vertical-align:2px}'
+'.fsa-strip .fsa-m{margin-top:10px;font-size:12.5px;color:#9aa4b2}.fsa-strip .fsa-m em{font-style:normal;color:#ffd54a;font-weight:700}'
+'#fsa-toast{position:fixed;left:50%;top:18px;transform:translate(-50%,-140%);z-index:2147483000;background:#11151c;color:#e8ebf0;border:1px solid #ffd54a;border-radius:12px;padding:10px 16px;box-shadow:0 8px 30px rgba(0,0,0,.5);font:14px/1.35 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;transition:transform .35s;pointer-events:none;max-width:92vw;text-align:center}'
+'.fsa-cd{box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:14px;flex-wrap:wrap;margin:14px auto 0;padding:10px 14px;border-radius:12px;background:#11151c;border:1px solid #2a313c;color:#e8ebf0;font:700 16px/1.3 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;max-width:600px}'
+'.fsa-cd em{font-style:normal;color:#ffd54a;font-size:24px;display:inline-block;min-width:1.1em;text-align:center}'
+'.fsa-cd button{font:800 14px/1 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;letter-spacing:.06em;color:#fff;background:#c0392b;border:0;border-radius:999px;padding:10px 18px;cursor:pointer}.fsa-cd button:hover,.fsa-cd button:focus-visible{background:#e04a3a;outline:none}.fsa-cd small{color:#9aa4b2;font-weight:400;font-size:12px}'
+'#fsa-toast.on{transform:translate(-50%,0)}#fsa-toast div{font-weight:800;color:#ffd54a;font-size:15px}';
function addCss(){if(document.getElementById('fsa-css'))return;var s=document.createElement('style');s.id='fsa-css';s.textContent=css;(document.head||document.documentElement).appendChild(s)}
addCss();

var tq=[],tOn=false;
function toast(title,sub){tq.push([title,sub]);if(!tOn)nextToast()}
function nextToast(){var x=tq.shift();if(!x){tOn=false;return}tOn=true;
 var t=document.getElementById('fsa-toast');if(!t){if(!document.body){tq.unshift(x);tOn=false;return}t=document.createElement('div');t.id='fsa-toast';document.body.appendChild(t)}
 t.innerHTML='<div>'+esc(x[0])+'</div>'+esc(x[1]);void t.offsetWidth;t.className='on';
 setTimeout(function(){t.className='';setTimeout(nextToast,400)},3600)}

function award(id){var m=medals();if(m[id])return false;var x=null;MEDALS.forEach(function(q){if(q.id===id)x=q});if(!x)return false;
 m[id]=new Date().toISOString().slice(0,10);put('fsMedals',m);
 var have=0;for(var k in m)have++;
 toast('🏅 Medal'+(many()?' for '+ME.name:'')+': '+x.n,x.h+' · '+have+' of '+MEDALS.length+' medals. Medals unlock bonuses in the other games.');
 return true}

// up to 3 other games: ones never played first, then the ones played longest ago
function picks(){var p=get('fsPlayed',{});return GAMES.filter(function(g){return g.id!==HERE}).map(function(g){return{g:g,t:p[g.id]||0,r:Math.random()}})
 .sort(function(a,b){return a.t-b.t||a.r-b.r}).slice(0,3)}
function strip(){var m=medals(),have=0;for(var k in m)have++;
 var mine=MEDALS.filter(function(x){return x.g===HERE}),gotHere=mine.filter(function(x){return m[x.id]}).length;
 var next=mine.filter(function(x){return!m[x.id]})[0];
 var rw=REWARDS.filter(function(r){return r.g===HERE})[0];
 var line='Medals: <em>'+have+' / '+MEDALS.length+'</em>'+(mine.length?' · this game '+gotHere+' / '+mine.length:'')+(next?' · next: '+esc(next.h):'');
 if(rw)line+='<br>Bonus here from medals in other games: '+esc(rw.t)+(bonus()>=rw.need?' <em>(active)</em>':' (needs '+rw.need+')');
 else line+='<br>Medals from this game unlock bonuses in Prop Pilot, Hellhall and High Command.';
 return '<div class="fsa-strip" onclick="event.stopPropagation()" onmousedown="event.stopPropagation()"><div class="fsa-h">Keep playing at Fight Scramble'+(many()?' · '+esc(ME.name):'')+'<a href="'+href('home')+'">All games &amp; medals →</a></div><div class="fsa-g">'
 +picks().map(function(x){var g=x.g;return '<a class="fsa-c" style="--fc:'+g.c+'" href="'+href(g.id)+'"><div class="fsa-k">'+esc(g.genre)+'</div><div class="fsa-n">'+esc(g.name)+(x.t?'':'<i class="fsa-new">NEW</i>')+'</div><div class="fsa-d">'+esc(g.d)+'</div></a>'}).join('')
 +'</div><div class="fsa-m">'+line+'</div></div>'}

// countdown(host, label, secs, go, onStop, after): placed right after element `after` if given, else at the end of host.
// after an end screen, start the next run by itself unless the player presses STOP or Esc.
// It pauses while the tab is hidden, and stops by itself if the end screen is redrawn or the player starts a run some other way
// (games call FSArcade.cancelCountdown() when a run starts).
var cd=null;
function cancelCountdown(){if(!cd)return;clearInterval(cd.iv);if(cd.el.parentNode)cd.el.parentNode.removeChild(cd.el);cd=null}
function countdown(host,label,secs,go,onStop,after){cancelCountdown();if(!host)return;var el=document.createElement('div');el.className='fsa-cd';
 el.innerHTML='<span>'+esc(label)+' <em>'+secs+'</em></span><button type="button">STOP</button><small>or press Esc</small>';
 var me={el:el,left:secs,stop:function(){cancelCountdown();if(onStop)onStop()}};
 el.addEventListener('click',function(e){e.stopPropagation();if(e.target.closest('button'))me.stop()});el.addEventListener('mousedown',function(e){e.stopPropagation()});
 if(after&&after.parentNode)after.parentNode.insertBefore(el,after.nextSibling);else host.appendChild(el);cd=me;
 me.iv=setInterval(function(){if(cd!==me)return;if(!el.isConnected){cancelCountdown();return}if(document.hidden)return;me.left--;el.querySelector('em').textContent=me.left;if(me.left<=0){cancelCountdown();go()}},1000)}
window.addEventListener('keydown',function(e){if(cd&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();cd.stop()}},true);

if(HERE!=='home'){var p=get('fsPlayed',{});p[HERE]=Date.now();put('fsPlayed',p);try{localStorage.setItem('fsLast',HERE)}catch(e){}}
window.FSArcade={here:HERE,GAMES:GAMES,MEDALS:MEDALS,REWARDS:REWARDS,award:award,strip:strip,bonus:bonus,medals:medals,href:href,game:game,played:function(){return get('fsPlayed',{})},
 players:players,player:function(){return ME},many:many,setActive:setActive,addPlayer:addPlayer,renamePlayer:renamePlayer,removePlayer:removePlayer,toast:toast,countdown:countdown,cancelCountdown:cancelCountdown};
})();
