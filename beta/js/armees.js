/* Ink & Banners — météo, heure, armées et déploiement.
   Scripts classiques chargés dans l’ordre par index.html : ils partagent leurs constantes globales. */
/* ---------- météo et heure ---------- */
const ATM={jour:{bg:'#e6dcc6',hs:'#fff4e0',hg:'#6b5a44',hi:.5,sc:'#ffe9c8',si:.9,sp:[-950,620,380]},
  crepuscule:{bg:'#d3a47c',hs:'#ffd2a8',hg:'#4f3b2c',hi:.42,sc:'#ff9a52',si:.9,sp:[-1250,320,160]},
  nuit:{bg:'#2c3550',hs:'#9fb0dc',hg:'#2a2a3a',hi:.5,sc:'#b4c4ff',si:.42,sp:[700,900,-300]}};
function setAtmo(){
  const a=ATM[cfg.time],w=cfg.weather,dim=w==='pluie'?.78:w==='brouillard'?.9:w==='neige'?.9:1;
  const bg=new THREE.Color(a.bg);if(w==='pluie')bg.lerp(new THREE.Color('#7d8590'),.35);if(w==='neige')bg.lerp(new THREE.Color('#dfe4ea'),.5);if(w==='brouillard')bg.lerp(new THREE.Color(cfg.time==='nuit'?'#56607a':'#eeeae2'),.5);
  scene.background=bg;scene.fog.color.copy(bg);scene.fog.near=w==='brouillard'?280:w==='pluie'||w==='neige'?900:1700;scene.fog.far=w==='brouillard'?1500:w==='pluie'||w==='neige'?3000:4200;
  hemi.color.set(a.hs);hemi.groundColor.set(a.hg);hemi.intensity=a.hi*(w==='brouillard'?1.25:w==='neige'?1.15:1);sun.color.set(a.sc);sun.intensity=a.si*dim*(w==='brouillard'?.55:1);sun.position.set(...a.sp);
  rain.visible=w==='pluie';snow.visible=w==='neige';U_CL.value=w==='clair'?(cfg.time==='nuit'?.06:cfg.time==='crepuscule'?.2:.34):0;birdOn=cfg.time!=='nuit'&&w!=='pluie'&&w!=='neige';for(const m of mists){m.material.opacity=w==='brouillard'?.5:cfg.time==='nuit'?.08:.22;m.material.color.set(cfg.time==='nuit'?'#8090b0':'#fbf7ee')}
  VIS=w==='brouillard'?(cfg.time==='nuit'?250:320):cfg.time==='nuit'?380:cfg.time==='crepuscule'?760:Infinity;if((w==='pluie'||w==='neige')&&VIS<Infinity)VIS*=.85;else if(w==='pluie'||w==='neige')VIS=900;
  $('#stage').style.background=bg.getStyle();rainSound(w==='pluie');
}

/* ---------- armées et déploiement ---------- */
function clearUnits(){for(const u of U){scene.remove(u.ban);scene.remove(u.bar);if(u.torch)scene.remove(u.torch)}for(const k in DEAD)DEAD[k].count=0;for(const k in F3.dead)F3.dead[k].count=0;falls=[]}
function deploySpots(list,side){
  const C=TER.castle,defend=C&&C.def===side,sg=side?-1:1,out=[];
  if(defend){const fx=C.def?C.x0+100:C.x1-100,ix=C.cx,inf=[],rgd=[],oth=[];list.forEach((t,i)=>(t==='yari'||t==='samu'?inf:ranged(t)?rgd:oth).push(i));
    inf.forEach((i,k)=>out[i]=[fx,C.cy+(k-(inf.length-1)/2)*90]);rgd.forEach((i,k)=>out[i]=[fx+(C.def?40:-40),C.y0+50+k*((C.y1-C.y0-100)/Math.max(1,rgd.length-1||1))]);oth.forEach((i,k)=>out[i]=[ix+(C.def?40:-40),C.cy+(k-(oth.length-1)/2)*80]);return out}
  const x0=side?1360:240,inf=[],rgd=[],cav=[],gen=[];list.forEach((t,i)=>(t==='yari'||t==='samu'?inf:ranged(t)?rgd:t==='kiba'?cav:gen).push(i));
  const lineY=(n,gap)=>Array.from({length:n},(_,k)=>500+(k-(n-1)/2)*gap);
  const f1=inf.slice(0,6),f2=inf.slice(6);lineY(f1.length,140).forEach((y,k)=>out[f1[k]]=[x0,y]);lineY(f2.length,140).forEach((y,k)=>out[f2[k]]=[x0-sg*190,y]);
  lineY(rgd.length,Math.min(170,700/Math.max(1,rgd.length))).forEach((y,k)=>out[rgd[k]]=[x0-sg*95,y]);
  cav.forEach((i,k)=>{const side2=k%2,row=(k/2)|0;out[i]=[x0-sg*(40+row*60),side2?850-row*80:150+row*80]});
  gen.forEach((i,k)=>out[i]=[x0-sg*(175+k*30),500]);
  return out;
}
function addUnit(side,t,x,y,cu){
  const Y=TYs[side][t],rank=cu?cu.xp||0:0,jit=[];for(let i=0;i<Y.cols*Y.rows;i++)jit.push([(R()-.5)*1.8,(R()-.5)*1.8,(R()-.5)*.3,R()*6.3]);
  const gen=t==='taisho',ban=new THREE.Group(),pole=new THREE.Mesh(new THREE.CylinderGeometry(.6,.6,gen?44:34,5),lam('#1b1a17')),fl=new THREE.Mesh(new THREE.PlaneGeometry(gen?11:9,gen?28:22,8,6),waveMat(lam('#ffffff',{map:gen?FLAGG[side]:FLAGT[side],side:THREE.DoubleSide}),'ban',gen?5.5:4.5));pole.position.y=gen?22:17;fl.position.set(0,gen?28:22,gen?6:5);fl.rotation.y=Math.PI/2;pole.castShadow=fl.castShadow=true;ban.add(pole,fl);ban.userData.fl=fl;scene.add(ban);
  const bc=canvas(84,16),bt=new THREE.CanvasTexture(bc);bt.generateMipmaps=false;bt.minFilter=THREE.LinearFilter;const bar=new THREE.Sprite(new THREE.SpriteMaterial({map:bt,depthWrite:false,depthTest:false,sizeAttenuation:false}));bar.renderOrder=5;bar.scale.set(.042,.008,1);bar.userData={c:bc,key:''};scene.add(bar);
  let torch=null;if(cfg.time==='nuit'){torch=new THREE.Group();const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));s.scale.set(34,34,1);s.position.y=16;const gp=new THREE.Mesh(new THREE.PlaneGeometry(170,170).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:glowTex,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:.55}));gp.position.y=2;torch.add(s,gp);torch.userData.s=s;scene.add(torch)}
  const lvlMul=side===1&&!cfg.armies?1+(cfg.level||0)*.07:1,max=Y.hp*(1+rank*.08)*lvlMul,hp=max*(cu?cl(cu.hp,.05,1):1);
  const n=Math.max(1,Math.ceil(hp/max*Y.cols*Y.rows));
  U.push({id:U.length,side,t,x,y,f:side?Math.PI:0,hp,max,rank,r:Y.r,path:[],target:null,en:[],prevEn:new Set(),dmg:0,mv:0,cd:0,vol:0,rel:R()*1.5,fx:0,fireT:0,dead:false,fled:false,rout:false,mor:100+rank*5,fat:0,ammo:Y.ammo||0,form:'ligne',guard:false,run:false,climb:false,ab:{rally:0,insp:0,inspT:0},n,jit,ban,bar,torch,vis:true,cu});
}
function startGame(c){
  cfg=Object.assign({mode:'ai',fac:['japon','japon'],map:'classic',kind:'plaine',seed:1,weather:'clair',time:'jour',level:0,siege:null,armies:null,prov:null},c);
  if(cfg.siege)cfg.map='random';
  const fc=Array.isArray(cfg.fac)?cfg.fac:['japon','japon'];applyFactions(fc[0],fc[1]);cfg.fac=facOf.slice();
  flow=cfg.mode==='hot'||cfg.mode==='online'?'tbt':'rt';
  TER=cfg.map==='classic'?classicMap():genMap(cfg.seed,cfg.kind,cfg.siege?cfg.siege.def:null);
  clearUnits();U=[];buildWorld();setAtmo();
  arrows=[];floats.forEach(f=>f.el.remove());floats=[];turn=1;turnT=0;btime=0;aiT=1;sel=null;kills=[0,0];drawing=null;ended=false;stCtx.clearRect(0,0,WW,WH);ovDirty=true;
  for(const side of[0,1]){
    let list,cus=null;
    if(cfg.armies){cus=cfg.armies[side];list=cus.map(u=>u.t)}
    else{list=BASE_ARMY.slice();if(side===1){if(cfg.level>=2)list.push('yari');if(cfg.level>=4)list.push('samu');if(cfg.level>=5)list.push('teppo')}}
    const spots=deploySpots(list,side);list.forEach((t,i)=>addUnit(side,t,spots[i][0],spots[i][1],cus?cus[i]:null));
  }
  mySide=net&&!net.host?1:0;planSide=0;viewSide=mySide;phase=flow==='rt'?'run':'plan';paused=true;started=false;
  Object.assign(cam,homeView(mySide));
  if(net)net.myReady=false;hud();
}
function formPos(u,i){
  const Y=ST(u),N=Y.cols*Y.rows,sp=Y.sp,j=u.jit[i];let lx,ly,yo=0;
  if(u.form==='colonne'){const c=3,rows=Math.ceil(N/c),row=rows-1-((i/c)|0),cc=i%c;lx=(rows-1)/2*sp-row*sp;ly=(cc-1)*sp}
  else if(u.form==='carre'){const per=Math.ceil(N/4),s=(i/per)|0,k=i%per,L=per*sp,t=-L/2+k*sp+sp/2;if(s===0){lx=L/2;ly=t}else if(s===1){lx=-t;ly=L/2;yo=Math.PI/2}else if(s===2){lx=-L/2;ly=-t;yo=Math.PI}else{lx=t;ly=-L/2;yo=-Math.PI/2}}
  else{const row=Y.rows-1-((i/Y.cols)|0),c=i%Y.cols,k=u.form==='disperse'?1.8:1;lx=((Y.rows-1)/2*sp-row*sp)*k;ly=(c-(Y.cols-1)/2)*sp*k}
  lx+=j[0];ly+=j[1];if(u.rout){lx=lx*1.6+j[1]*3;ly=ly*1.5+j[0]*3}
  return[lx,ly,yo];
}
const toMap=(u,lx,ly)=>{const c=Math.cos(u.f),s=Math.sin(u.f);return[u.x+lx*c-ly*s,u.y+lx*s+ly*c]};
