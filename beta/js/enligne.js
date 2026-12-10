/* Ink & Banners — jeu en ligne.
   Scripts classiques chargés dans l’ordre par index.html : ils partagent leurs constantes globales. */
/* ---------- jeu en ligne (salon de la plateforme) ---------- */
/* Le salon passe par Firebase Realtime Database (projet d'Ink & Banners) ; dans une page Claude, par le salon de la
   plateforme. Les deux offrent la même interface : join(nom) → {on(type,cb), emit(type,données), leave()}.
   Chaque joueur écrit sa dernière valeur par type de message sous rooms/<salon>/<type>/<joueur> : les messages
   (hello, setup, orders, snap) sont tous des « derniers états », jamais une file. Règles : firebase/database.rules.json. */
/* projet Firebase « Game » (stockscan-bcdaa), où Paul range ses jeux ; base Realtime Database en Belgique (europe-west1) */
const FB_CFG={apiKey:'AIzaSyAICuqpIAeYPwn-dtGHgYXWkR-X4Yuwq-k',authDomain:'stockscan-bcdaa.firebaseapp.com',
  databaseURL:'https://stockscan-bcdaa-default-rtdb.europe-west1.firebasedatabase.app',projectId:'stockscan-bcdaa',appId:'1:31134153412:web:33d6e94bad3cf19ea52791'};
const FB_SDK='https://www.gstatic.com/firebasejs/10.12.2/';
const onlineReady=()=>!!FB_CFG||!!(window.claude&&window.claude.use);
let roomNS=null,roomTried=false,fbDb=null;
const loadJs=u=>new Promise((ok,ko)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>ko(new Error('script'));document.head.appendChild(s)});
async function fbRooms(){
  if(!fbDb){if(!window.firebase||!firebase.database){await loadJs(FB_SDK+'firebase-app-compat.js');await loadJs(FB_SDK+'firebase-database-compat.js')}
    fbDb=(firebase.apps.length?firebase.app():firebase.initializeApp(FB_CFG)).database()}
  const me=Math.random().toString(36).slice(2,12).padEnd(10,'0');
  return{async join(name){
    const ref=fbDb.ref('rooms/'+name),hs=[],mine=new Set();let n=0;
    const off=(await fbDb.ref('.info/serverTimeOffset').once('value')).val()||0,t0=Date.now()+off-20000;
    return{
      on(k,cb){const r=ref.child(k),f=s=>{if(s.key===me)return;const v=s.val();if(!v||typeof v.j!=='string'||(+v.t||0)<t0)return;let d;try{d=JSON.parse(v.j)}catch(_){return}cb({data:d,sameTab:false})};
        r.on('child_added',f);r.on('child_changed',f);hs.push([r,f])},
      emit(k,d){const r=ref.child(k).child(me);if(!mine.has(k)){mine.add(k);r.onDisconnect().remove()}return r.set({j:JSON.stringify(d),n:++n,t:firebase.database.ServerValue.TIMESTAMP})},
      leave(){for(const[r,f]of hs){r.off('child_added',f);r.off('child_changed',f)}for(const k of mine)ref.child(k).child(me).remove().catch(()=>{})}}}}}
async function getRoom(){if(roomNS||roomTried)return roomNS;roomTried=true;
  try{if(window.claude&&window.claude.use)roomNS=await window.claude.use('room');else if(FB_CFG)roomNS=await fbRooms()}catch(_){roomNS=null;roomTried=false}return roomNS}
function netReset(){if(net&&net.r){try{net.r.leave()}catch(_){}}if(net&&net.timer)clearInterval(net.timer);net=null}
async function onlineOpen(host,code){
  if(!navigator.onLine){onlineMenu('Pas de connexion internet : le jeu en ligne en a besoin.');return}
  const room=await getRoom();if(!room){onlineMenu(onlineReady()?'Impossible de joindre le serveur de jeu. Vérifie la connexion et réessaie.':'Le jeu en ligne n’est pas encore ouvert dans cette version.');return}
  netReset();let r;try{r=await room.join((BETA?'ebb-':'eb-')+code)}catch(e){onlineMenu('Impossible de rejoindre le salon ('+esc(e&&e.code||'erreur')+').');return}
  net={host,r,code,myReady:false,orders:{},lastSnap:performance.now(),lastEv:0,started:false,snapT:0};
  if(host){
    r.on('hello',m=>{if(m.sameTab||!net)return;if(m.data&&m.data.ok)net.guestOk=true;else{if(!net.started){net.started=true;startGame({fac:[pending.fac0,pending.fac1],map:pending.map,kind:pending.kind,seed:pending.seed,weather:rollWeather(pending.weather),time:pending.time,mode:'online'});closeOv()}r.emit('setup',{c:netCfg()}).catch(()=>{})}});
    r.on('orders',m=>{if(m.sameTab||!net||!m.data)return;const d=m.data;if(d.turn===turn){net.orders[turn]=d.o;tryHostLaunch()}});
    net.timer=setInterval(()=>{if(net&&net.started&&!net.guestOk)r.emit('setup',{c:netCfg()}).catch(()=>{})},2000);
    showOv(`<h1>Partie créée</h1><p>Donne ce code à ton adversaire :</p><div class="code">${esc(code)}</div><p>Il ouvre la même page, choisit « En ligne » puis « Rejoindre », et tape le code. La bataille commence dès qu’il arrive.</p><div class="row"><button data-a="main">Annuler</button></div>`);
  }else{
    r.on('setup',m=>{if(m.sameTab||!net||!m.data||!m.data.c)return;if(!net.started){const c=m.data.c;net.started=true;startGame({fac:Array.isArray(c.fac)?[FACTIONS[c.fac[0]]?c.fac[0]:'japon',FACTIONS[c.fac[1]]?c.fac[1]:'japon']:['japon','japon'],map:c.map==='random'?'random':'classic',kind:KINDS[c.kind]?c.kind:'plaine',seed:(+c.seed||1)|0,weather:WEA[c.weather]?c.weather:'clair',time:HRS[c.time]?c.time:'jour',mode:'online'});closeOv()}r.emit('hello',{ok:1}).catch(()=>{})});
    r.on('snap',m=>{if(m.sameTab||!net||!m.data)return;applySnap(m.data)});
    net.timer=setInterval(()=>{if(!net)return;if(!net.started)r.emit('hello',{}).catch(()=>{});else if(net.myReady&&phase==='plan')sendOrders();if(net.started&&performance.now()-net.lastSnap>6000&&phase!=='end'){$('#note').textContent='Connexion avec l’adversaire perdue… en attente.';$('#note').style.display=''}},1500);
    r.emit('hello',{}).catch(()=>{});
    showOv(`<h1>Connexion…</h1><p>En attente de la partie <b>${esc(code)}</b>.</p><div class="row"><button data-a="main">Annuler</button></div>`);
  }
}
const netCfg=()=>({fac:cfg.fac,map:cfg.map,kind:cfg.kind,seed:cfg.seed,weather:cfg.weather,time:cfg.time});
function sendOrders(){if(!net)return;const o=alive(1).filter(u=>!u.rout).map(u=>{let p=u.path;if(p.length>18){const k=p.length/18;p=Array.from({length:18},(_,i)=>p[Math.min(p.length-1,Math.round((i+1)*k)-1)])}return[u.id,p.map(q=>[q.x|0,q.y|0,q.w|0]),u.target?u.target.id:-1,u.form,u.guard?1:0,u.run?1:0]});net.r.emit('orders',{turn,o}).catch(()=>{})}
function tryHostLaunch(){if(!net||!net.host||phase!=='plan'||!net.myReady||!net.orders[turn])return;
  for(const[id,p,t,f,g,rn]of net.orders[turn]){const u=U[id];if(!u||u.side!==1||u.dead||u.fled||u.rout)continue;u.path=(Array.isArray(p)?p:[]).slice(0,40).map(q=>({x:cl(+q[0]||0,34,WW-34),y:cl(+q[1]||0,34,WH-34),w:cl(+q[2]||8,3,24)}));const tg=U[t];u.target=tg&&tg.side===0?tg:null;if(ST(u).forms.includes(f))u.form=f;u.guard=!!g;u.run=!!rn}
  launchRun()}
function hostSnap(){if(!net||!net.host||!net.started)return;const d={turn,ph:phase,tt:+turnT.toFixed(2),u:U.map(u=>[u.x|0,u.y|0,Math.round(u.f*100),Math.round(u.hp*10),u.n,Math.round(u.mor),(u.dead?1:0)|(u.fled?2:0)|(u.rout?4:0)|(u.en.length?8:0),u.mv|0,Math.round(u.fat),u.ammo,Object.keys(FORM).indexOf(u.form)]),ev:evq.slice(-12),k:kills,w:phase==='end'?(active(0).length?0:1):-1};net.r.emit('snap',d).catch(()=>{})}
function applySnap(d){
  net.lastSnap=performance.now();if(!Array.isArray(d.u)||d.u.length!==U.length)return;
  d.u.forEach((a,i)=>{const u=U[i];if(!Array.isArray(a))return;u.x=+a[0]||0;u.y=+a[1]||0;u.f=(+a[2]||0)/100;u.hp=(+a[3]||0)/10;u.mor=+a[5]||0;const fl=+a[6]||0;u.mv=+a[7]||0;u.fat=+a[8]||0;u.ammo=+a[9]||0;const fk=Object.keys(FORM)[+a[10]];if(fk)u.form=fk;
    if(+a[4]<u.n)loseSoldiers(u,Math.max(0,+a[4]));
    const wasDead=u.dead||u.fled;u.dead=!!(fl&1);u.fled=!!(fl&2);u.rout=!!(fl&4);u.en=fl&8?[0]:[];if(!wasDead&&(u.dead||u.fled)){u.ban.visible=u.bar.visible=false;if(u.torch)u.torch.visible=false;if(sel===u)sel=null}
    if(u.side===1&&u.path.length)while(u.path.length&&Math.hypot(u.path[0].x-u.x,u.path[0].y-u.y)<14)u.path.shift()});
  if(Array.isArray(d.k))kills=d.k.map(Number);
  for(const e of(Array.isArray(d.ev)?d.ev:[])){if(!e||!(e.s>net.lastEv))continue;net.lastEv=e.s;const u=U[e.u];
    if(e.k==='fl'&&u)float(u,String(e.txt).slice(0,40),String(e.c).slice(0,9));if(e.k==='ban')bigBanner(String(e.txt).slice(0,60),String(e.c).slice(0,9));
    if(e.k==='vol'&&u&&U[e.t])volley(u,U[e.t]);if(e.k==='gun'&&u)teppoFx(u,U[e.t]);if(e.k==='chg')chargeFx(+e.x,+e.y)}
  if(d.ph==='run'&&phase==='plan'){phase='run';SFX.taiko();sel=null;ovDirty=true}
  if(d.ph==='run')turnT=+d.tt||0;
  if(d.ph==='plan'&&(phase==='run'||d.turn!==turn)){phase='plan';turn=d.turn;net.myReady=false;ovDirty=true}
  if(d.ph==='end'&&phase!=='end'){finish(d.w)}
  hud();
}
