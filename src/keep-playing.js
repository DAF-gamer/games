// Fight Scramble "keep playing" kit, shared by every page. ALWAYS edit this file, then run (from the repo root):
//   perl src/keep-playing.pl && perl src/build.pl
// keep-playing.pl copies it inline into the <head> of every game and the home page (so a downloaded game still works).
// It gives each page window.FSArcade:
//   FSArcade.strip()      HTML for the "keep playing" box on end screens: other games to try + home link
//   FSArcade.id()         this browser's random player ID (made on first use; '' if the browser cannot save). Never show it: it works like a password
//   FSArcade.likeBtn(id)  HTML for a thumbs-up button for a game; clicks on any element with data-like="<game id>" are handled here
// Pages also record which games were played ('fsPlayed') and the last one ('fsLast') for the home page.
(function(){
var HERE=(document.currentScript&&document.currentScript.getAttribute('data-game'))||'home';
// Is this a phone or tablet? Checked here in the browser on every visit; nothing is saved or sent. Games marked pc:1 are for
// computers only, so phones and tablets are not shown them (home page and "keep playing" boxes). ?touch in the address pretends to be a phone.
var PHONE=/[?&]touch/.test(location.search)||matchMedia('(pointer:coarse)').matches;
function shown(id){var g=game(id);return!(PHONE&&g&&g.pc)}
// u = date of the game's last update. CHANGE IT WHEN A GAME GETS AN UPDATE: everyone can then like that game once more.
var GAMES=[
 {id:'hellhall',name:'Hellhall',u:'2026-12-31',genre:'Zombie shooter',c:'#d8452a',d:'Survive ten waves of zombies in a sealed-off town.'},
 {id:'lookalikes',pc:1,name:'Watchers',u:'2026-12-31',genre:'Night shift horror',c:'#7fd6b0',d:'Work the midnight shift and refuse the customers who only look human.'},
 {id:'prop-pilot',pc:1,name:'Prop Pilot',u:'2026-12-30',genre:'Flight combat',c:'#e8a33d',d:'Defend your runway and unlock the F-16 and F-22.'},
 {id:'high-command',name:'High Command',u:'2026-12-30',genre:'Real-time strategy',c:'#5fa8e8',d:'Lead a nation to war and conquer the map.'},
 {id:'fourth-and-goal',name:'Fourth & Goal',u:'2026-12-30',genre:'Football',c:'#ffcc33',d:'Quarterback a team through a season and the playoffs.'},
 {id:'sled-rush',name:'Sled Rush',u:'2026-12-30',genre:'Sledding',c:'#7ec8f0',d:'Race down a snowy mountain, through tunnels into ever harder valleys.'},
 {id:'getaway-city',name:'Getaway City',u:'2026-12-31',genre:'Police chase',c:'#ff4a3d',d:'Steal a car and outrun the cops through downtown Minneapolis.'}];
function get(k,d){try{var v=JSON.parse(localStorage.getItem(k)||'null');return v&&typeof v==='object'?v:d}catch(e){return d}}
function put(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
// links work both on the site (/hellhall) and from files opened on a computer (hellhall.html)
var FILE=location.protocol==='file:';
function href(id){return id==='home'?(FILE?'index.html':'/'):(FILE?id+'.html':'/'+id)}
function game(id){for(var i=0;i<GAMES.length;i++)if(GAMES[i].id===id)return GAMES[i];return null}

var css='.fsa-strip{box-sizing:border-box;width:100%;max-width:600px;margin:16px auto 0;padding:14px 16px 12px;border-radius:14px;background:#11151c;border:1px solid #2a313c;color:#e8ebf0;text-align:left;font:14px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;cursor:default}'
+'.fsa-strip .fsa-h{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin:0 0 10px;font-weight:800;letter-spacing:.08em;font-size:12px;color:#9aa4b2;text-transform:uppercase}'
+'.fsa-strip .fsa-h a{color:#e8a33d;text-decoration:none;letter-spacing:0;text-transform:none;font-size:13px;font-weight:700}'
+'.fsa-strip .fsa-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}'
+'.fsa-strip a.fsa-c{display:block;padding:10px 12px;border-radius:10px;background:#171b22;border:1px solid #2a313c;border-left:4px solid var(--fc);color:#e8ebf0;text-decoration:none;transition:transform .12s,border-color .12s}'
+'.fsa-strip a.fsa-c:hover,.fsa-strip a.fsa-c:focus-visible{transform:translateY(-2px);border-color:var(--fc);outline:none}'
+'.fsa-strip .fsa-n{font-weight:800;font-size:15px;color:#fff}.fsa-strip .fsa-k{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--fc);font-weight:700}'
+'.fsa-strip .fsa-d{font-size:12.5px;color:#9aa4b2;margin-top:3px}.fsa-strip .fsa-new{font-size:10px;font-weight:800;color:#111;background:var(--fc);border-radius:4px;padding:0 4px;margin-left:6px;vertical-align:2px}'
+'.fsa-like{display:inline-flex;align-items:center;gap:6px;font:800 14px/1 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;color:#e8ebf0;background:#171b22;border:2px solid #3a4250;border-radius:999px;padding:8px 14px;cursor:pointer;transition:transform .12s,border-color .12s,background .12s}'
+'.fsa-like:hover,.fsa-like:focus-visible{border-color:#ffd54a;outline:none;transform:translateY(-1px)}.fsa-like i{display:inline-block;width:20px;height:20px;flex:none;transition:transform .2s}.fsa-like svg{display:block;width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:2;stroke-linejoin:round}.fsa-like.on i{color:#ffd54a}.fsa-like.on svg{fill:currentColor}'
+'.fsa-like b{font:inherit!important;color:#ffd54a!important;margin:0 0 0 2px!important;padding:0 0 0 9px!important;border-left:1px solid #fff5!important;letter-spacing:0!important;text-shadow:none!important}.fsa-like b:empty{display:none!important}.fsa-like.on{background:#3a3214;border-color:#ffd54a;cursor:default}.fsa-like.on i{transform:rotate(-12deg) scale(1.15)}'
+'.fsa-like.pop i{animation:fsapop .5s}@keyframes fsapop{40%{transform:rotate(-20deg) scale(1.7)}}'
+'.fsa-strip .fsa-lk{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:0 0 12px;padding:0 0 12px;border-bottom:1px solid #2a313c;font-weight:700}'
+'.fsa-cd{box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:14px;flex-wrap:wrap;margin:14px auto 0;padding:10px 14px;border-radius:12px;background:#11151c;border:1px solid #2a313c;color:#e8ebf0;font:700 16px/1.3 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;max-width:600px}'
+'.fsa-turn{position:fixed;inset:0;z-index:2147483647;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:30px;box-sizing:border-box;background:#0d1015;color:#fff;text-align:center;font:16px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;cursor:pointer;-webkit-user-select:none;user-select:none}'
+'.fsa-turn i{display:block;width:44px;height:78px;border:4px solid #e8a33d;border-radius:10px;margin:22px;animation:fsaturn 2.4s ease-in-out infinite}.fsa-turn b{font-size:24px;font-weight:800}.fsa-turn span{color:#9aa4b2}@keyframes fsaturn{0%,20%{transform:rotate(0)}60%,100%{transform:rotate(-90deg)}}'
+'.fsa-cd em{font-style:normal;color:#ffd54a;font-size:24px;display:inline-block;min-width:1.1em;text-align:center}'
+'.fsa-cd button{font:800 14px/1 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;letter-spacing:.06em;color:#fff;background:#c0392b;border:0;border-radius:999px;padding:10px 18px;cursor:pointer}.fsa-cd button:hover,.fsa-cd button:focus-visible{background:#e04a3a;outline:none}.fsa-cd small{color:#9aa4b2;font-weight:400;font-size:12px}';
function addCss(){if(document.getElementById('fsa-css'))return;var s=document.createElement('style');s.id='fsa-css';s.textContent=css;(document.head||document.documentElement).appendChild(s)}
addCss();

// Likes: a thumbs-up for each game, once per browser until the game's next update. No server needed, only the public counters at
// abacus.jasoncameron.dev, and only on fightscramble.com (testing on a computer adds nothing):
//   fsId     a random ID made in this browser at the first like. It holds no personal information and is never shown.
//   claim    like-<ID>-<game>-<update> is hit first. If it answers 1, this ID had not liked this version yet, so likes-<game> gets +1.
//   fsLiked  the u date that was liked, per game.   fsLikeTry  a like that is not confirmed yet: {u, n: claims sent, t: total sent, f: failed}.
//   likers   counts the IDs that have liked something.
var LIVE=/(^|\.)fightscramble\.com$/.test(location.hostname),AB='https://abacus.jasoncameron.dev/',LKEY='fightscramble-arcade/likes-',cnum={},pend={},busy={},noSave=false;
function lname(id){var g=game(id);return g?g.name:'this game'}
// 1 = liked this version, -1 = liked an older version (can like again), 0 = never liked
function likeState(id){var v=get('fsLiked',{})[id],g=game(id);return!v?0:v===(g?g.u:'')?1:-1}
function newId(){var a=new Uint8Array(12),o='';crypto.getRandomValues(a);for(var i=0;i<12;i++)o+='ABCDEFGHJKMNPQRSTVWXYZ0123456789'.charAt(a[i]&31);return o}
function myId(){var v='';try{v=localStorage.getItem('fsId')||'';if(!/^[A-Z0-9]{12}$/.test(v)){localStorage.setItem('fsId',newId());v=localStorage.getItem('fsId')||''}}catch(e){v=''}return v}
function setKey(k,id,v){var o=get(k,{});if(v==null)delete o[id];else o[id]=v;put(k,o)}
function failed(id){var t=get('fsLikeTry',{})[id],g=game(id);return!!(t&&t.f&&g&&t.u===g.u)}
function word(id){return failed(id)?'Try again':noSave?'Can\'t save likes':['Like the update','Like','Liked'][likeState(id)+1]}
function setCount(id,v){cnum[id]=v;var bs=document.querySelectorAll('[data-like="'+id+'"] b');for(var i=0;i<bs.length;i++)bs[i].textContent=v||''}
function fetchCount(id){if(cnum[id]!=null||pend[id]||!window.fetch)return;pend[id]=1;
 fetch(AB+'get/'+LKEY+id).then(function(r){return r.json()}).then(function(j){pend[id]=0;if(cnum[id]==null)setCount(id,j&&j.value||0)}).catch(function(){pend[id]=0})}
function paint(b){var id=b.getAttribute('data-like'),on=likeState(id)===1,t=b.querySelector('span');
 b.classList.toggle('on',on);b.title=on?'You liked '+lname(id)+'. You can like it again after its next update.':'Like '+lname(id);
 if(t)t.textContent=word(id);var n=b.querySelector('b');if(n&&cnum[id]!=null)n.textContent=cnum[id]||'';fetchCount(id)}
function paintAll(){var bs=document.querySelectorAll('[data-like]');for(var i=0;i<bs.length;i++)paint(bs[i])}
function hit(key){var c=window.AbortController?new AbortController():null,t=setTimeout(function(){if(c)c.abort()},8000);
 return fetch(AB+'hit/fightscramble-arcade/'+key,{keepalive:true,signal:c?c.signal:undefined}).then(function(r){return r.json()}).then(function(j){clearTimeout(t);if(!j||!(j.value>0))throw 0;return j.value},function(e){clearTimeout(t);throw e})}
function repaint(id,pop){var bs=document.querySelectorAll('[data-like="'+id+'"]');for(var i=0;i<bs.length;i++){paint(bs[i]);if(pop)bs[i].classList.add('pop')}}
// sends a like: claim it for this ID, then add 1 to the total. Safe to repeat: a like whose answer got lost is not counted twice.
function send(id){var g=game(id),t=get('fsLikeTry',{})[id],me=myId();if(!g||!t||!me||busy[id])return;busy[id]=1;t.f=0;
 var step=t.t?Promise.resolve(true):(t.n++,setKey('fsLikeTry',id,t),hit('like-'+me+'-'+id+'-'+g.u).then(function(v){return v<=t.n}));
 step.then(function(first){if(!first)return null;t.t=1;setKey('fsLikeTry',id,t);return hit('likes-'+id)})
 .then(function(total){busy[id]=0;setKey('fsLikeTry',id,null);if(total)setCount(id,total);else{cnum[id]=null;fetchCount(id)}repaint(id);
  try{if(total&&!localStorage.getItem('fsLiker')){localStorage.setItem('fsLiker','1');hit('likers').catch(function(){})}}catch(e){}})
 .catch(function(){busy[id]=0;t.f=1;setKey('fsLikeTry',id,t);setKey('fsLiked',id,null);cnum[id]=null;repaint(id)})}
function like(id){var g=game(id);if(!g||busy[id]||likeState(id)===1)return false;
 if(!myId()){noSave=true;paintAll();return false}
 setKey('fsLiked',id,g.u);if(cnum[id]!=null)setCount(id,cnum[id]+1);
 if(LIVE&&window.fetch){var t=get('fsLikeTry',{})[id];if(!t||t.u!==g.u)t={u:g.u,n:0,t:0};t.f=0;setKey('fsLikeTry',id,t);send(id)}
 repaint(id,true);return true}
// a like cut off by leaving the page before the claim was answered is finished on the next page
function resume(){if(!LIVE||!window.fetch)return;var o=get('fsLikeTry',{});for(var id in o){var g=game(id),t=o[id];if(!g||t.u!==g.u||(t.t&&!t.f))setKey('fsLikeTry',id,null);else if(!t.f)send(id)}}
var THUMB='<i><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="10" width="4.5" height="11" rx="1"/><path d="M9 11 12.4 3.6C12.8 2.6 15.4 2.9 15.4 5.2 15.4 6.5 15 7.8 14.6 9H19.6C21.2 9 22.2 10.4 21.8 11.9L19.9 19C19.6 20.2 18.6 21 17.4 21H11.5C10.1 21 9 19.9 9 18.5Z"/></svg></i>';
function likeBtn(id){id=id||HERE;fetchCount(id);var on=likeState(id)===1;
 return '<button type="button" class="fsa-like'+(on?' on':'')+'" data-like="'+esc(id)+'" aria-pressed="'+on+'">'+THUMB+'<span>'+word(id)+'</span><b>'+(cnum[id]||'')+'</b></button>'}
// one listener for every like button on the page, even ones added later (end screens). Runs before the game's own click handlers.
function onLike(e){var b=e.target&&e.target.closest&&e.target.closest('[data-like]');if(!b)return;e.preventDefault();e.stopPropagation();if(e.type==='click')like(b.getAttribute('data-like'))}
window.addEventListener('click',onLike,true);window.addEventListener('mousedown',onLike,true);window.addEventListener('pointerdown',function(e){if(e.target&&e.target.closest&&e.target.closest('[data-like]'))e.stopPropagation()},true);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){paintAll();resume()});else{paintAll();resume()}

// up to 3 other games: ones never played first, then the ones played longest ago
function picks(){var p=get('fsPlayed',{});return GAMES.filter(function(g){return g.id!==HERE&&shown(g.id)}).map(function(g){return{g:g,t:p[g.id]||0,r:Math.random()}})
 .sort(function(a,b){return a.t-b.t||a.r-b.r}).slice(0,3)}
function strip(){var me=game(HERE);
 return '<div class="fsa-strip" onclick="event.stopPropagation()" onmousedown="event.stopPropagation()">'+(me?'<div class="fsa-lk"><span>Enjoying '+esc(me.name)+'?</span>'+likeBtn(HERE)+'</div>':'')+'<div class="fsa-h">Keep playing at Fight Scramble<a href="'+href('home')+'">All games →</a></div><div class="fsa-g">'
 +picks().map(function(x){var g=x.g;return '<a class="fsa-c" style="--fc:'+g.c+'" href="'+href(g.id)+'"><div class="fsa-k">'+esc(g.genre)+'</div><div class="fsa-n">'+esc(g.name)+(x.t?'':'<i class="fsa-new">NEW</i>')+'</div><div class="fsa-d">'+esc(g.d)+'</div></a>'}).join('')
 +'</div></div>'}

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

// Every game is played sideways on phones and tablets. Held upright, a "turn your phone sideways" screen covers the game, and the
// game is frozen behind it: no animation frames, sounds suspended, and a blur event so held keys let go. Turning it carries on.
// Tapping the screen goes full screen and turns the picture by itself where the browser allows it (Android; not iPhones).
// Add ?touch to a game's address to try it on a computer with a tall, narrow window.
if(HERE!=='home'&&PHONE)(function(){
 var up=matchMedia('(orientation:portrait)'),box=null,on=false,held=[],nid=-1,ctxs=[],slept=[],raf=window.requestAnimationFrame.bind(window),caf=window.cancelAnimationFrame.bind(window),el=document.documentElement;
 function hold(fn){held.push({id:--nid,fn:fn});return nid}
 window.requestAnimationFrame=function(fn){return on?hold(fn):raf(fn)};
 window.cancelAnimationFrame=function(id){if(id<0)held=held.filter(function(h){return h.id!==id});else caf(id)};
 ['AudioContext','webkitAudioContext'].forEach(function(k){var A=window[k];if(!A)return;var W=function(o){var c=o?new A(o):new A();ctxs.push(c);return c};W.prototype=A.prototype;window[k]=W});
 var full=el.requestFullscreen||el.webkitRequestFullscreen;
 function lock(){try{var o=screen.orientation;if(o&&o.lock)o.lock('landscape').catch(function(){})}catch(e){}}
 function tap(e){e.preventDefault();e.stopPropagation();if(e.type!=='click'||!full)return;try{var q=full.call(el,{navigationUI:'hide'});if(q&&q.then)q.then(lock).catch(function(){})}catch(_){}}
 function make(){box=document.createElement('div');box.className='fsa-turn';box.setAttribute('role','alert');
  box.innerHTML='<i></i><b>Turn your phone sideways</b><span>'+esc(lname(HERE))+' is played sideways.'+(full?' You can also tap here.':'')+'</span>';
  ['click','mousedown','pointerdown','touchstart'].forEach(function(t){box.addEventListener(t,t==='click'?tap:function(e){e.stopPropagation()})});document.body.appendChild(box)}
 function check(){if(!document.body)return;if(up.matches===on)return;on=up.matches;if(!box)make();box.style.display=on?'flex':'none';
  if(on){window.dispatchEvent(new Event('blur'));slept=ctxs.filter(function(c){return c.state==='running'});slept.forEach(function(c){c.suspend()})}
  else{slept.forEach(function(c){if(c.state==='suspended')c.resume()});slept=[];var h=held;held=[];h.forEach(function(x){raf(x.fn)})}}
 if(up.addEventListener)up.addEventListener('change',check);else up.addListener(check);
 window.addEventListener('resize',check);document.addEventListener('fullscreenchange',function(){if(document.fullscreenElement)lock()});
 if(document.body)check();else document.addEventListener('DOMContentLoaded',check);
})();

if(HERE!=='home'){var p=get('fsPlayed',{});p[HERE]=Date.now();put('fsPlayed',p);try{localStorage.setItem('fsLast',HERE)}catch(e){}}
window.FSArcade={here:HERE,id:myId,phone:PHONE,shown:shown,GAMES:GAMES,strip:strip,likeBtn:likeBtn,href:href,game:game,played:function(){return get('fsPlayed',{})},countdown:countdown,cancelCountdown:cancelCountdown};
})();
