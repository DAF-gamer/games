// Fight Scramble "keep playing" kit, shared by every page. ALWAYS edit this file, then run (from the repo root):
//   perl src/keep-playing.pl && perl src/build.pl
// keep-playing.pl copies it inline into the <head> of every game and the home page (so a downloaded game still works).
// It gives each page window.FSArcade:
//   FSArcade.strip()      HTML for the "keep playing" box on end screens: other games to try + home link
//   FSArcade.likeBtn(id)  HTML for a thumbs-up button for a game; clicks on any element with data-like="<game id>" are handled here
// Pages also record which games were played ('fsPlayed') and the last one ('fsLast') for the home page.
(function(){
var HERE=(document.currentScript&&document.currentScript.getAttribute('data-game'))||'home';
var GAMES=[
 {id:'hellhall',name:'Hellhall',genre:'Zombie shooter',c:'#d8452a',d:'Survive ten waves of zombies in a sealed-off town.'},
 {id:'lookalikes',name:'Watchers',genre:'Night shift horror',c:'#7fd6b0',d:'Work the midnight shift and refuse the customers who only look human.'},
 {id:'prop-pilot',name:'Prop Pilot',genre:'Flight combat',c:'#e8a33d',d:'Defend your runway and unlock the F-16 and F-22.'},
 {id:'high-command',name:'High Command',genre:'Real-time strategy',c:'#5fa8e8',d:'Lead a nation to war and conquer the map.'},
 {id:'fourth-and-goal',name:'Fourth & Goal',genre:'Football',c:'#ffcc33',d:'Quarterback a team through a season and the playoffs.'},
 {id:'sled-rush',name:'Sled Rush',genre:'Sledding',c:'#7ec8f0',d:'Race down a snowy mountain, through tunnels into ever harder valleys.'}];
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
+'.fsa-like b{font:inherit!important;color:#ffd54a!important;margin:0 0 0 2px!important;padding:0 0 0 9px!important;border-left:1px solid #fff5!important;letter-spacing:0!important;text-shadow:none!important}.fsa-like b:empty{display:none!important}.fsa-like.on{background:#3a3214;border-color:#ffd54a}.fsa-like.wait{cursor:default;opacity:.75}.fsa-like span{font-variant-numeric:tabular-nums}.fsa-like.on i{transform:rotate(-12deg) scale(1.15)}'
+'.fsa-like.pop i{animation:fsapop .5s}@keyframes fsapop{40%{transform:rotate(-20deg) scale(1.7)}}'
+'.fsa-strip .fsa-lk{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:0 0 12px;padding:0 0 12px;border-bottom:1px solid #2a313c;font-weight:700}'
+'.fsa-cd{box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:14px;flex-wrap:wrap;margin:14px auto 0;padding:10px 14px;border-radius:12px;background:#11151c;border:1px solid #2a313c;color:#e8ebf0;font:700 16px/1.3 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;max-width:600px}'
+'.fsa-cd em{font-style:normal;color:#ffd54a;font-size:24px;display:inline-block;min-width:1.1em;text-align:center}'
+'.fsa-cd button{font:800 14px/1 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif;letter-spacing:.06em;color:#fff;background:#c0392b;border:0;border-radius:999px;padding:10px 18px;cursor:pointer}.fsa-cd button:hover,.fsa-cd button:focus-visible{background:#e04a3a;outline:none}.fsa-cd small{color:#9aa4b2;font-weight:400;font-size:12px}';
function addCss(){if(document.getElementById('fsa-css'))return;var s=document.createElement('style');s.id='fsa-css';s.textContent=css;(document.head||document.documentElement).appendChild(s)}
addCss();

// Likes: a thumbs-up for each game. After a like, that game's button counts down COOL seconds before it works again, even after a
// refresh ('fsLikes' keeps the time of the last like per game on this device). The total for everyone is a public
// counter at abacus.jasoncameron.dev (key likes-<game>), only added to on fightscramble.com so testing on a computer adds no fake likes.
var LIVE=/(^|\.)fightscramble\.com$/.test(location.hostname),AB='https://abacus.jasoncameron.dev/',LKEY='fightscramble-arcade/likes-',cnum={},pend={},COOL=5,coolT=0;
function lname(id){var g=game(id);return g?g.name:'this game'}
function liked(id){return!!get('fsLikes',{})[id]}
function wait(id){var d=Date.now()-get('fsLikes',{})[id];return d>=0&&d<COOL*1000?Math.ceil(COOL-d/1000):0}
function word(id){var w=wait(id);return w?'Wait '+w+'s':liked(id)?'Like again':'Like'}
function setCount(id,v){cnum[id]=v;var bs=document.querySelectorAll('[data-like="'+id+'"] b');for(var i=0;i<bs.length;i++)bs[i].textContent=v||''}
function fetchCount(id){if(cnum[id]!=null||pend[id]||!window.fetch)return;pend[id]=1;
 fetch(AB+'get/'+LKEY+id).then(function(r){return r.json()}).then(function(j){pend[id]=0;if(cnum[id]==null)setCount(id,j&&j.value||0)}).catch(function(){pend[id]=0})}
function paint(b){var id=b.getAttribute('data-like'),on=liked(id),t=b.querySelector('span');
 b.classList.toggle('on',on);b.classList.toggle('wait',!!wait(id));b.setAttribute('aria-disabled',wait(id)?'true':'false');b.title=(on?'You liked ':'Like ')+lname(id);
 if(t)t.textContent=word(id);var n=b.querySelector('b');if(n&&cnum[id]!=null)n.textContent=cnum[id]||'';fetchCount(id)}
function paintAll(){var bs=document.querySelectorAll('[data-like]');for(var i=0;i<bs.length;i++)paint(bs[i])}
// keep the countdown moving while any button on the page is waiting
function tickLikes(){clearTimeout(coolT);paintAll();var l=get('fsLikes',{});for(var k in l)if(wait(k)){coolT=setTimeout(tickLikes,200);return}}
function like(id){if(wait(id))return false;var l=get('fsLikes',{});l[id]=Date.now();put('fsLikes',l);
 var before=cnum[id];if(before!=null)setCount(id,before+1);
 if(LIVE&&window.fetch)fetch(AB+'hit/'+LKEY+id,{keepalive:true}).then(function(r){return r.json()}).then(function(j){if(j&&j.value)setCount(id,j.value)}).catch(function(){});
 var bs=document.querySelectorAll('[data-like="'+id+'"]');for(var i=0;i<bs.length;i++){bs[i].classList.remove('pop');void bs[i].offsetWidth;bs[i].classList.add('pop')}
 tickLikes();return true}
var THUMB='<i><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="10" width="4.5" height="11" rx="1"/><path d="M9 11 12.4 3.6C12.8 2.6 15.4 2.9 15.4 5.2 15.4 6.5 15 7.8 14.6 9H19.6C21.2 9 22.2 10.4 21.8 11.9L19.9 19C19.6 20.2 18.6 21 17.4 21H11.5C10.1 21 9 19.9 9 18.5Z"/></svg></i>';
function likeBtn(id){id=id||HERE;fetchCount(id);var on=liked(id);
 return '<button type="button" class="fsa-like'+(on?' on':'')+(wait(id)?' wait':'')+'" aria-live="off" data-like="'+esc(id)+'" aria-disabled="'+!!wait(id)+'">'+THUMB+'<span>'+word(id)+'</span><b>'+(cnum[id]||'')+'</b></button>'}
// one listener for every like button on the page, even ones added later (end screens). Runs before the game's own click handlers.
function onLike(e){var b=e.target&&e.target.closest&&e.target.closest('[data-like]');if(!b)return;e.preventDefault();e.stopPropagation();if(e.type==='click')like(b.getAttribute('data-like'))}
window.addEventListener('click',onLike,true);window.addEventListener('mousedown',onLike,true);window.addEventListener('pointerdown',function(e){if(e.target&&e.target.closest&&e.target.closest('[data-like]'))e.stopPropagation()},true);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',tickLikes);else tickLikes();

// up to 3 other games: ones never played first, then the ones played longest ago
function picks(){var p=get('fsPlayed',{});return GAMES.filter(function(g){return g.id!==HERE}).map(function(g){return{g:g,t:p[g.id]||0,r:Math.random()}})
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

if(HERE!=='home'){var p=get('fsPlayed',{});p[HERE]=Date.now();put('fsPlayed',p);try{localStorage.setItem('fsLast',HERE)}catch(e){}}
window.FSArcade={here:HERE,GAMES:GAMES,strip:strip,likeBtn:likeBtn,href:href,game:game,played:function(){return get('fsPlayed',{})},countdown:countdown,cancelCountdown:cancelCountdown};
})();
