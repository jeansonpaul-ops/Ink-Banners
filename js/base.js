/* Ink & Banners — outils communs, constantes de la carte et du rythme, état global.
   Scripts classiques chargés dans l’ordre par index.html : ils partagent leurs constantes globales. */
const $=s=>document.querySelector(s);
/* rythme des batailles : TEMPO ralentit les pertes, les tirs et l'usure du combat ; MOVE ralentit les déplacements
   (effet d'une carte plus grande sans toucher aux cartes). 1 et 1 = rythme d'avant le 9 déc. 2026. */
const BUILD='v25 · 10/12/2026';  /* mis à jour par tools/release.py */
const TEMPO=.35,MOVE=.75;
const WW=1600,WH=1000,TURN=6,dpr=Math.min(2,devicePixelRatio||1),GK=1.28,OK=.96;
const FORM={ligne:'Ligne',colonne:'Colonne',carre:'Carré',disperse:'Dispersé'};
const AURA=220,CAPT=40;
const WEA={clair:'Clair',pluie:'Pluie',brouillard:'Brouillard',neige:'Neige'},HRS={jour:'Jour',crepuscule:'Crépuscule',nuit:'Nuit'},KINDS={plaine:'Plaine',vallee:'Vallée',montagne:'Montagne',riviere:'Rivière'};
const rollWeather=w=>w==='alea'?['clair','clair','pluie','brouillard','neige'][Math.random()*5|0]:w;
const BASE_ARMY=['taisho','yari','samu','yari','yumi','teppo','kiba','kiba'];
const BASE_TY=JSON.parse(JSON.stringify(TY));
let facOf=['japon','japon'],TYs=[{},{}],PARTSs=[{},{}],FLAGG=[];
const ST=u=>TYs[u.side===1?1:0][u.t];
const sceneStyle=()=>FACTIONS[facOf[0]].era;
const isKanji=g=>/[　-鿿]/.test(g||'');

const cv=$('#cv');
let TER=null,U=[],arrows=[],floats=[],falls=[],phase='load',turn=1,turnT=0,speed=1,sel=null,drawing=null,penSeen=false,lastTap={id:-1,t:0},kills=[0,0],T=0,shake=0,slowT=0,sound=true,ovDirty=true,ovT=0;
let cfg={},flow='rt',paused=true,started=false,btime=0,aiT=0,mySide=0,viewSide=0,planSide=0,VIS=Infinity,net=null,ended=false;
let cw=0,ch=0,IMG={},PAT={};
const cam={tx:800,ty:560,dist:1250,yaw:0,pitch:.86};
const D=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),cl=(v,a,b)=>Math.max(a,Math.min(b,v)),R=Math.random;
const alive=side=>U.filter(u=>!u.dead&&!u.fled&&(side===undefined||u.side===side));
const active=side=>U.filter(u=>!u.dead&&!u.fled&&!u.rout&&u.side===side);
const horse=u=>!!ST(u).mount,ranged=t=>t==='yumi'||t==='teppo';
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function distSeg(px,py,ax,ay,bx,by){const vx=bx-ax,vy=by-ay,l=vx*vx+vy*vy||1,t=cl(((px-ax)*vx+(py-ay)*vy)/l,0,1);return Math.hypot(px-ax-vx*t,py-ay-vy*t)}
function distLine(p,x,y){let m=1e9;for(let i=1;i<p.length;i++)m=Math.min(m,distSeg(x,y,p[i-1][0],p[i-1][1],p[i][0],p[i][1]));return m}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mmss=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0');
