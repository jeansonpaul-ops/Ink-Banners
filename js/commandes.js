/* Ink & Banners — caméra et saisie (stylet = ordres, doigts = caméra), calque des ordres.
   Scripts classiques chargés dans l’ordre par index.html : ils partagent leurs constantes globales. */
/* ---------- caméra ---------- */
let camGoal=null;
function updCam(){cam.dist=cl(cam.dist,140,2600);cam.pitch=cl(cam.pitch,.32,1.5);cam.tx=cl(cam.tx,0,WW);cam.ty=cl(cam.ty,0,WH);const cp=Math.cos(cam.pitch),h=Hgt(cam.tx,cam.ty)*.6;camera.position.set(cam.tx-800+cam.dist*cp*Math.sin(cam.yaw),h+cam.dist*Math.sin(cam.pitch),cam.ty-500+cam.dist*cp*Math.cos(cam.yaw));camera.lookAt(cam.tx-800,h,cam.ty-500)}
function fitDist(){const a=cw/ch||1.5,t=Math.tan(20*Math.PI/180);return a<1?Math.max(850/t,560/(t*a))*.9:Math.max(560/t,850/(t*a))*.95}
/* vue d'ensemble : paysage, ton armée à gauche ; portrait, carte tournée d'un quart, ton armée en bas */
function homeView(side){const port=(cw/ch||1.5)<1;return port?{tx:side?900:700,ty:500,yaw:side?Math.PI/2:-Math.PI/2,pitch:.98,dist:fitDist()}:{tx:800,ty:side?440:560,yaw:side?Math.PI:0,pitch:.86,dist:fitDist()}}
const animTo=o=>{camGoal=Object.assign({},cam,o)};
$('#cIn').onclick=()=>animTo({dist:cam.dist/1.4});$('#cOut').onclick=()=>animTo({dist:cam.dist*1.4});
$('#cL').onclick=()=>animTo({yaw:cam.yaw-Math.PI/4});$('#cR').onclick=()=>animTo({yaw:cam.yaw+Math.PI/4});
$('#cTop').onclick=()=>{const top=cam.pitch<1.3;animTo({pitch:top?1.48:.86});$('#cTop span').textContent=top?'Incliner':'Dessus'};
$('#cFit').onclick=()=>animTo(homeView(mySide));
$('#cCmp').onclick=()=>{const o=!$('.camw').classList.contains('open');$('.camw').classList.toggle('open',o);$('#cCmp').setAttribute('aria-expanded',o)};
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();
function toWorld(sx,sy,flat){ndc.set(sx/cw*2-1,-(sy/ch)*2+1);ray.setFromCamera(ndc,camera);const o=ray.ray.origin,d=ray.ray.direction;let h=flat!==undefined?flat:0,p=null;for(let k=0;k<(flat!==undefined?1:5);k++){if(Math.abs(d.y)<1e-4)break;const t=(h-o.y)/d.y;if(t<0)break;p={x:o.x+d.x*t+800,y:o.z+d.z*t+500};if(flat!==undefined)break;h=Hgt(cl(p.x,0,WW),cl(p.y,0,WH))}return p||{x:-9999,y:-9999}}
cv.addEventListener('wheel',e=>{e.preventDefault();cam.dist*=Math.exp(e.deltaY*.0015);camGoal=null},{passive:false});
cv.addEventListener('contextmenu',e=>e.preventDefault());

/* ---------- saisie : stylet = ordres, doigts = caméra ---------- */
const touches=new Map();let gest=null,mdrag=null;
const local=e=>{const r=cv.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}};
const pick=(p,side,orders)=>{let b=null,bd=1e9;for(const u of alive(side)){if(orders&&u.rout)continue;if(!u.vis)continue;const d=D(u,p);if(d<u.r+24&&d<bd){bd=d;b=u}}return b};
function gestStart(){const p=[...touches.values()];camGoal=null;if(p.length===1)gest={mode:'pan',x:p[0].x,y:p[0].y,t0:performance.now(),moved:0,sx:p[0].x,sy:p[0].y};else if(p.length>=2){const a=p[0],b=p[1];gest={mode:'two',d:Math.hypot(a.x-b.x,a.y-b.y)||1,ang:Math.atan2(b.y-a.y,b.x-a.x),cy:(a.y+b.y)/2,moved:99}}}
function panBy(x0,y0,x1,y1){const h=Hgt(cam.tx,cam.ty)*.6,a=toWorld(x0,y0,h),b=toWorld(x1,y1,h);if(a.x<-9000||b.x<-9000)return;cam.tx+=a.x-b.x;cam.ty+=a.y-b.y}
function inPoly(q,P){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a.y>q.y)!==(b.y>q.y)&&q.x<(b.x-a.x)*(q.y-a.y)/(b.y-a.y)+a.x)c=!c}return c}
const canOrder=()=>!ended&&(flow==='rt'?phase==='run':phase==='plan'&&!(cfg.mode==='online'&&net&&net.myReady));
function tapAt(p){
  if(!canOrder()){sel=pick(p)||null;hud();ovDirty=true;return}
  const own=pick(p,mySide,true),en=pick(p,1-mySide);
  if(own){const now=performance.now();if(lastTap.id===own.id&&now-lastTap.t<380){own.path=[];own.target=null;float(own,'Ordre annulé','#1b1a17')}lastTap={id:own.id,t:now};if(!(grpOn()&&grp.includes(own)))grp=[];sel=own}
  else if(en&&sel&&sel.side===mySide&&!sel.dead&&!sel.rout){for(const u of orderSet()){if(u.rout)continue;u.target=en;u.path=[];u.guard=false;u.ordT=T}if(grpOn())float(sel,grp.length+' régiments à l’attaque',mySide?'#c2362b':'#1f3a6e');else oddsFloat(sel,en)}
  else{sel=en||pick(p)||null;grp=[]}hud();ovDirty=true;
}
cv.addEventListener('pointerdown',e=>{
  if(e.pointerType==='pen')penSeen=true;const sp=local(e);
  if(e.pointerType==='touch'){touches.set(e.pointerId,sp);if(penSeen||touches.size>=2){if(drawing&&drawing.touch){drawing=null;ovDirty=true}gestStart();return}}
  if(e.pointerType==='mouse'&&(e.button===2||e.button===1||e.shiftKey)){mdrag={x:sp.x,y:sp.y,rot:e.button===2};camGoal=null;try{cv.setPointerCapture(e.pointerId)}catch(_){}return}
  e.preventDefault();const p=toWorld(sp.x,sp.y);
  if(!canOrder()){tapAt(p);return}
  const on=pick(p,mySide,true),u=on||(sel&&sel.side===mySide&&!sel.dead&&!sel.rout?sel:null);
  try{cv.setPointerCapture(e.pointerId)}catch(_){}
  const w=e.pointerType==='pen'?4+(e.pressure||.5)*16:10;
  /* trait libre (pas parti d'un régiment) : chemin du régiment choisi, ou lasso s'il se referme autour de régiments */
  drawing={u,id:e.pointerId,touch:e.pointerType==='touch',pts:on?[{x:on.x,y:on.y,w}]:[{x:p.x,y:p.y,w}],len:0,startOn:!!on,p0:p};ovDirty=true;
});
cv.addEventListener('pointermove',e=>{
  const sp=local(e);
  if(mdrag){if(mdrag.rot){cam.yaw-=(sp.x-mdrag.x)*.006;cam.pitch+=(sp.y-mdrag.y)*.004}else panBy(mdrag.x,mdrag.y,sp.x,sp.y);mdrag.x=sp.x;mdrag.y=sp.y;return}
  if(e.pointerType==='touch'&&touches.has(e.pointerId)){touches.set(e.pointerId,sp);
    if(gest){const p=[...touches.values()];
      if(gest.mode==='pan'&&p.length===1){panBy(gest.x,gest.y,p[0].x,p[0].y);gest.moved+=Math.abs(p[0].x-gest.x)+Math.abs(p[0].y-gest.y);gest.x=p[0].x;gest.y=p[0].y}
      else if(gest.mode==='two'&&p.length>=2){const a=p[0],b=p[1],d=Math.hypot(a.x-b.x,a.y-b.y)||1,ang=Math.atan2(b.y-a.y,b.x-a.x),cy=(a.y+b.y)/2;cam.dist*=gest.d/d;let da=ang-gest.ang;if(da>Math.PI)da-=6.2832;if(da<-Math.PI)da+=6.2832;cam.yaw-=da;cam.pitch+=(cy-gest.cy)*.005;gest.d=d;gest.ang=ang;gest.cy=cy}
    }return}
  if(!drawing||e.pointerId!==drawing.id)return;
  const evs=e.getCoalescedEvents?e.getCoalescedEvents():[];
  for(const ev of(evs.length?evs:[e])){const q=local(ev),p=toWorld(q.x,q.y),l=drawing.pts[drawing.pts.length-1],d=Math.hypot(p.x-l.x,p.y-l.y);
    if(d>=8&&d<400){const w=ev.pointerType==='pen'?4+(ev.pressure||.5)*16:10;drawing.pts.push({x:cl(p.x,34,WW-34),y:cl(p.y,34,WH-34),w:l.w*.6+w*.4});drawing.len+=d;ovDirty=true}}
  drawTip(local(e));
});
function endPointer(e){
  if(mdrag){mdrag=null;return}
  if(e.pointerType==='touch'&&touches.has(e.pointerId)){touches.delete(e.pointerId);
    if(gest){if(gest.mode==='pan'&&gest.moved<10&&performance.now()-gest.t0<350&&touches.size===0)tapAt(toWorld(gest.sx,gest.sy));if(touches.size)gestStart();else gest=null;return}}
  if(!drawing||e.pointerId!==drawing.id)return;const dr=drawing,u=dr.u;drawing=null;ovDirty=true;$('#dtip').classList.remove('on');
  if(dr.len<25){tapAt(dr.p0);return}
  const P=dr.pts,a=P[0],end=P[P.length-1];
  if(!dr.startOn&&dr.len>160&&Math.hypot(end.x-a.x,end.y-a.y)<Math.max(70,dr.len*.14)){
    const inside=alive(mySide).filter(o=>!o.rout&&o.vis&&inPoly(o,P));
    if(inside.length){grp=inside.length>1?inside:[];sel=inside[0];float(sel,inside.length>1?inside.length+' régiments choisis':ST(sel).n,'#1b1a17');hud();return}}
  if(!u){tapAt(dr.p0);return}
  const tg=pick(end,1-mySide),S=grpOn()&&grp.includes(u)?grp:[u],lead=dr.startOn?u:S.length>1?{x:S.reduce((t,o)=>t+o.x,0)/S.length,y:S.reduce((t,o)=>t+o.y,0)/S.length}:null;
  for(const o of S){if(o.rout)continue;const dx=lead?o.x-lead.x:0,dy=lead?o.y-lead.y:0;
    let pts=(dr.startOn?P.slice(1):P).map(q=>({x:cl(q.x+dx,34,WW-34),y:cl(q.y+dy,34,WH-34),w:q.w}));
    o.path=pts;o.target=tg||null;if(tg)o.path.pop();o.guard=false;o.ordT=T}
  if(tg&&S.length===1)oddsFloat(u,tg,P.length>2?P[P.length-3]:u);sel=u;hud();
}
cv.addEventListener('pointerup',endPointer);cv.addEventListener('pointercancel',endPointer);

/* ---------- calque des ordres ---------- */
function brushPath(g,pts,c,pat){
  if(pts.length<2)return;g.lineCap=g.lineJoin='round';
  g.globalAlpha=.16;g.strokeStyle=c;g.lineWidth=pts.reduce((a,p)=>a+p.w,0)/pts.length*2.2;g.beginPath();g.moveTo(pts[0].x,pts[0].y);for(const p of pts)g.lineTo(p.x,p.y);g.stroke();
  g.globalAlpha=.95;g.strokeStyle=pat||c;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];g.lineWidth=(a.w+b.w)/2;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke()}g.globalAlpha=1;
}
function endMarker(u){let left=ST(u).spd*TURN,prev={x:u.x,y:u.y};for(const p of u.path){const m=speedMod(prev.x,prev.y),d=Math.hypot(p.x-prev.x,p.y-prev.y)/m;if(d>=left){const k=left/d;return{x:prev.x+(p.x-prev.x)*k,y:prev.y+(p.y-prev.y)*k}}left-=d;prev=p}return null}
function paintOverlay(){
  const g=ovCtx;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,ovCan.width,ovCan.height);g.drawImage(stains,0,0);g.setTransform(OK,0,0,OK,0,0);
  const C=TER.castle;if(C&&C.cap>0){g.strokeStyle=C.def?'#1f3a6e':'#c2362b';g.lineWidth=10;g.beginPath();g.arc(C.cx,C.cy,100,-Math.PI/2,-Math.PI/2+C.cap/CAPT*Math.PI*2);g.stroke()}
  for(const u of alive())if(u.vis){if(u.en.length){g.fillStyle='rgba(194,54,43,.16)';g.beginPath();g.arc(u.x,u.y,u.r+10,0,7);g.fill()}if(u.t==='taisho'&&u.side===mySide){g.strokeStyle=u.ab.inspT>0?'rgba(216,165,48,.7)':'rgba(216,165,48,.35)';g.lineWidth=3;g.setLineDash([10,10]);g.beginPath();g.arc(u.x,u.y,AURA*(u.ab.inspT>0?1.4:1),0,7);g.stroke();g.setLineDash([])}if(u.rout){g.strokeStyle='rgba(122,90,26,.6)';g.lineWidth=3;g.beginPath();g.arc(u.x,u.y,u.r+12,0,7);g.stroke()}if(u.guard&&u.side===mySide){g.strokeStyle='rgba(27,26,23,.5)';g.lineWidth=2;g.setLineDash([3,5]);g.beginPath();g.arc(u.x,u.y,u.r+6,0,7);g.stroke();g.setLineDash([])}}
  for(const o of grpOn()?grp:sel?[sel]:[])if(!o.dead&&!o.fled){g.strokeStyle=PAT.gold||'#d8a530';g.lineWidth=6;g.beginPath();g.arc(o.x,o.y,o.r+16,0,7);g.stroke()}
  if(!(cfg.mode==='hot'&&phase==='run'))for(const u of alive(mySide)){
    if(u.rout)continue;const w0=u.path[0]?u.path[0].w:10,pts=[{x:u.x,y:u.y,w:w0},...u.path];if(u.target&&!u.target.dead&&!u.target.fled)pts.push({x:u.target.x,y:u.target.y,w:pts[pts.length-1].w});
    if(pts.length<2)continue;const atk=!!u.target,mc=mySide?'#7a1f18':'#1f3a6e';brushPath(g,pts,atk?'#7a1f18':mc,atk?PAT.red:mySide?PAT.red:PAT.ind);
    const age=u.ordT!==undefined?T-u.ordT:9;if(age<.55){const k=1-age/.55;g.save();g.globalAlpha=.55*k;g.strokeStyle='#fff6dc';g.lineCap=g.lineJoin='round';g.lineWidth=2+3*k;g.beginPath();g.moveTo(pts[0].x,pts[0].y);for(const q of pts)g.lineTo(q.x,q.y);g.stroke();g.restore()}

    if(!atk){const a=pts[pts.length-2],b=pts[pts.length-1],an=Math.atan2(b.y-a.y,b.x-a.x),k=10+b.w*.6;g.fillStyle=mc;g.beginPath();g.moveTo(b.x+Math.cos(an)*k,b.y+Math.sin(an)*k);g.lineTo(b.x+Math.cos(an+2.5)*k*1.2,b.y+Math.sin(an+2.5)*k*1.2);g.lineTo(b.x+Math.cos(an-2.5)*k*1.2,b.y+Math.sin(an-2.5)*k*1.2);g.fill()}
    else{g.strokeStyle=PAT.red||'#c2362b';g.lineWidth=7;g.beginPath();g.arc(u.target.x,u.target.y,u.target.r+16,0,7);g.stroke()}
    /* goutte de cire : scelle l'ordre au bout du chemin (frappée à l'arrivée, puis posée) */
    if(!atk){const a2=pts[pts.length-2],b=pts[pts.length-1],an=Math.atan2(b.y-a2.y,b.x-a2.x),d0=18+(b.w||10)*.6,cx=b.x+Math.cos(an)*d0,cy=b.y+Math.sin(an)*d0,e=Math.min(1,age/.3),r=8*(1+.9*Math.pow(1-e,2));g.save();g.globalAlpha=Math.min(1,.25+e);const gr=g.createRadialGradient(cx-2.5,cy-2.5,1,cx,cy,r);gr.addColorStop(0,'#94364f');gr.addColorStop(.7,'#5a1d2f');gr.addColorStop(1,'#2e0c1a');g.fillStyle=gr;g.beginPath();g.arc(cx,cy,r,0,7);g.fill();g.strokeStyle='rgba(201,162,94,.8)';g.lineWidth=1.5;g.beginPath();g.arc(cx,cy,r*.55,0,7);g.stroke();g.restore()}
    if(flow==='tbt'&&phase==='plan'){const m=endMarker(u);if(m){g.strokeStyle='#1b1a17';g.lineWidth=3;g.fillStyle='#ede3cc';g.beginPath();g.arc(m.x,m.y,8,0,7);g.fill();g.stroke()}}
  }
  if(drawing)brushPath(g,drawing.pts,'#1b1a17',PAT.ink);
  ovTex.needsUpdate=true;ovDirty=false;
}
