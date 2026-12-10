/* Ink & Banners — cartes (classique, aléatoire) et règles du terrain.
   Scripts classiques chargés dans l’ordre par index.html : ils partagent leurs constantes globales. */
/* ---------- cartes ---------- */
const HOUSES=[[-40,-30,.2],[22,-38,-.1],[-48,18,.05],[15,12,.3],[45,-5,-.25],[-5,48,.12]];
function classicMap(){return{name:'Le gué de la rivière',castle:null,hills:[{x:740,y:500,rx:165,ry:115,h:92}],forests:[{x:560,y:190,r:105},{x:640,y:835,r:88},{x:1265,y:835,r:92}],
  river:[[1010,-30],[990,120],[952,255],[975,380],[995,500],[965,615],[930,740],[958,870],[940,1030]],
  fords:[{x:952,y:255,r:52,n:'Gué'},{x:965,y:615,r:48,n:'Pont',bridge:true,a:Math.atan2(615-642,965-800)}],
  road:[[-30,600],[300,612],[560,645],[800,642],[965,615],[1150,585],[1350,525],[1630,505]],
  paddies:[{x:1110,y:55,w:210,h:150},{x:300,y:872,w:210,h:100}],hamlet:{x:1205,y:660,r:68}}}
function mkCastle(def){const w=270,h=400,cx=def?1315:285,cy=500,x0=cx-w/2,x1=cx+w/2,y0=cy-h/2,y1=cy+h/2;
  return{def,cx,cy,x0,x1,y0,y1,gx:def?x0:x1,gy:cy,gateHp:300,open:false,cap:0,towers:[[x0+12,y0+12],[x1-12,y0+12],[x0+12,y1-12],[x1-12,y1-12]].map(([x,y])=>({x,y,cd:R()*2}))}}
function genMap(seed,kind,castleDef){
  const r=rng(seed*7919+13),T={name:'',hills:[],forests:[],river:null,fords:[],road:null,paddies:[],hamlet:null,castle:castleDef===undefined||castleDef===null?null:mkCastle(castleDef)};
  const C=T.castle,inC=(x,y,pad)=>C&&x>C.x0-pad&&x<C.x1+pad&&y>C.y0-pad&&y<C.y1+pad;
  const free=(x,y,rad,road=true)=>{if(inC(x,y,rad+70))return false;if(T.river&&distLine(T.river,x,y)<rad+50)return false;if(road&&T.road&&distLine(T.road,x,y)<rad+12)return false;for(const h of T.hills)if(Math.hypot(x-h.x,y-h.y)<rad+Math.max(h.rx,h.ry))return false;for(const f of T.forests)if(Math.hypot(x-f.x,y-f.y)<rad+f.r+20)return false;for(const p of T.paddies)if(x>p.x-rad-20&&x<p.x+p.w+rad+20&&y>p.y-rad-20&&y<p.y+p.h+rad+20)return false;if(T.hamlet&&Math.hypot(x-T.hamlet.x,y-T.hamlet.y)<rad+T.hamlet.r+20)return false;return true};
  const hasRiver=kind==='riviere'||kind==='vallee'||(kind==='montagne'&&r()<.5)||(kind==='plaine'&&r()<.3);
  if(hasRiver){const x0=C?(C.def?640:760):700+r()*200,ph=r()*6,a=C?30:35+r()*45;T.river=[];for(let i=0;i<=8;i++)T.river.push([x0+(C?r()*80:0)*0+Math.sin(i*.8+ph)*a+(r()-.5)*24,-30+i*132.5])}
  const y0=180+r()*640,y1=C?C.cy:180+r()*640,ya=C&&C.def===0?C.cy:y0;T.road=[[-30,ya]];for(let i=1;i<=4;i++){const t=i/5;T.road.push([t*1600,ya+(y1-ya)*t+(r()-.5)*120])}T.road.push([1630,y1]);
  if(T.river){let best=1e9,bp=null,ba=0;for(let i=1;i<T.road.length;i++){const[a,b]=[T.road[i-1],T.road[i]];for(let k=0;k<=40;k++){const x=a[0]+(b[0]-a[0])*k/40,y=a[1]+(b[1]-a[1])*k/40,d=distLine(T.river,x,y);if(d<best){best=d;bp=[x,y];ba=Math.atan2(b[1]-a[1],b[0]-a[0])}}}
    T.fords.push({x:bp[0],y:bp[1],r:48,n:'Pont',bridge:true,a:ba});
    const nf=kind==='riviere'?2:1;for(let k=0;k<nf;k++)for(let tr=0;tr<30;tr++){const i=1+(r()*6|0),t=r(),p=T.river[i],q=T.river[i+1],x=p[0]+(q[0]-p[0])*t,y=p[1]+(q[1]-p[1])*t;if(y<90||y>WH-90)continue;if(T.fords.every(f=>Math.hypot(f.x-x,f.y-y)>230)){T.fords.push({x,y,r:52,n:'Gué'});break}}}
  const nh=kind==='montagne'?3:kind==='vallee'?2:kind==='plaine'?(r()<.5?1:0):1;
  for(let i=0;i<nh;i++)for(let tr=0;tr<60;tr++){const rx=105+r()*80,ry=80+r()*45,x=420+r()*760,y=150+r()*700;if(free(x,y,Math.max(rx,ry)*1.05)){T.hills.push({x,y,rx,ry,h:(kind==='montagne'?85:58)+r()*40});break}}
  if(r()<.55||!T.river){for(let tr=0;tr<40;tr++){const k=1+(r()*3|0),p=T.road[k],x=p[0]+(r()-.5)*120,y=p[1]-20;if(x>360&&x<1240&&free(x,y,70,false)){T.hamlet={x,y,r:68};break}}}
  const npd=kind==='riviere'||kind==='plaine'?1+(r()<.6?1:0):(r()<.4?1:0);
  for(let i=0;i<npd;i++)for(let tr=0;tr<50;tr++){const w=160+r()*60,h=100+r()*40,x=330+r()*(780-w),y=60+r()*(880-h);if(free(x+w/2,y+h/2,Math.max(w,h)/2)){T.paddies.push({x,y,w,h});break}}
  const nfo=kind==='plaine'?2+(r()*2|0):3+(r()*2|0);
  for(let i=0;i<nfo;i++)for(let tr=0;tr<60;tr++){const fr=65+r()*45,x=330+r()*940,y=80+r()*840;if(free(x,y,fr)){T.forests.push({x,y,r:fr});break}}
  T.name=KINDS[kind];return T;
}

/* ---------- terrain : règles et relief ---------- */
const inForest=(x,y)=>TER.forests.some(f=>Math.hypot(x-f.x,y-f.y)<f.r);
const onHill=(x,y)=>TER.hills.some(h=>((x-h.x)/h.rx)**2+((y-h.y)/h.ry)**2<1);
const inFord=(x,y)=>TER.fords.find(f=>Math.hypot(x-f.x,y-f.y)<f.r);
const riverD=(x,y)=>TER.river?distLine(TER.river,x,y):1e9;
const inRiver=(x,y)=>!inFord(x,y)&&riverD(x,y)<27;
const onRoad=(x,y)=>TER.road?distLine(TER.road,x,y)<15:false;
const inPaddy=(x,y)=>TER.paddies.some(p=>x>p.x&&x<p.x+p.w&&y>p.y&&y<p.y+p.h);
const inHamlet=(x,y)=>!!TER.hamlet&&Math.hypot(x-TER.hamlet.x,y-TER.hamlet.y)<TER.hamlet.r;
const inCastle=(x,y)=>{const C=TER.castle;return!!C&&x>C.x0&&x<C.x1&&y>C.y0&&y<C.y1};
const wallBand=(x,y)=>{const C=TER.castle;if(!C)return false;const ins=x>C.x0-14&&x<C.x1+14&&y>C.y0-14&&y<C.y1+14,core=x>C.x0+14&&x<C.x1-14&&y>C.y0+14&&y<C.y1-14;return ins&&!core};
const gateGap=(x,y)=>{const C=TER.castle;return!!C&&Math.abs(x-C.gx)<18&&Math.abs(y-C.gy)<38};
const wallBlocks=(a,b)=>{const C=TER.castle;if(!C||C.open)return false;if(inCastle(a.x,a.y)===inCastle(b.x,b.y))return false;const cl2=u=>wallBand(u.x,u.y)&&!gateGap(u.x,u.y);return!(cl2(a)||cl2(b))};
const wallOk=(u,x,y)=>!wallBand(x,y)||(gateGap(x,y)&&(TER.castle.open||u.side===TER.castle.def));
function speedMod(x,y){const w=cfg.weather==='pluie'?.9:cfg.weather==='neige'?.85:1;if(inRiver(x,y))return .4*w;const f=inFord(x,y);if(f)return(f.bridge?1.1:.8)*w;let m=1;if(inForest(x,y))m*=.6;if(inPaddy(x,y))m*=.7;if(inHamlet(x,y))m*=.85;if(m===1&&onRoad(x,y))m=1.15;return m*w}
const cover=(x,y)=>inForest(x,y)?.5:inHamlet(x,y)?.6:inRiver(x,y)?1.2:inCastle(x,y)?.7:1;
function terrainName(x,y){if(wallBand(x,y)&&!gateGap(x,y))return'sur les murailles';if(inCastle(x,y))return'dans le château';if(inRiver(x,y))return'dans la rivière';const f=inFord(x,y);if(f)return f.bridge?'sur le pont':'au gué';if(onHill(x,y))return'sur la colline';if(inForest(x,y))return'en forêt';if(inPaddy(x,y))return'dans la rizière';if(inHamlet(x,y))return'au hameau';if(onRoad(x,y))return'sur la route';return'en plaine'}
const rangeOf=u=>ST(u).rng+(onHill(u.x,u.y)||inCastle(u.x,u.y)?60:0);
const str=u=>.35+.65*u.hp/u.max;
function rectD(x,y,C){const dx=Math.max(C.x0-x,0,x-C.x1),dy=Math.max(C.y0-y,0,y-C.y1);return Math.hypot(dx,dy)}
function Hbase(x,y){let h=Math.sin(x*.006+1)*Math.cos(y*.007)*5+Math.sin(x*.013+y*.009)*2.5;for(const k of TER.hills){const e=((x-k.x)/k.rx)**2+((y-k.y)/k.ry)**2;if(e<9)h+=k.h*Math.exp(-e*1.1)}if(TER.castle){const d=rectD(x,y,TER.castle);if(d<70){const k=1-d/70;h+=26*k*k*(3-2*k)}}return h}
function fordK(x,y){let k=0;for(const f of TER.fords)if(!f.bridge)k=Math.max(k,cl(1-(Math.hypot(x-f.x,y-f.y)-f.r*.5)/(f.r*.7),0,1));return k}
function Hgt(x,y){let h=Hbase(x,y);const rd=riverD(x,y);if(rd<48){const k=1-rd/48,s=k*k*(3-2*k);h-=(17-9*fordK(x,y))*s}return h}
function walkY(x,y){const f=inFord(x,y);if(f&&f.bridge)return Hbase(f.x,f.y)+5.5;if(wallBand(x,y)&&!gateGap(x,y))return Hbase(x,y)+22;const rd=riverD(x,y);return rd<48?Math.max(Hgt(x,y),Hbase(x,y)-9):Hgt(x,y)}
