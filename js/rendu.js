/* Ink & Banners — boucle de rendu et démarrage.
   Scripts classiques chargés dans l’ordre par index.html : ils partagent leurs constantes globales. */
/* ---------- rendu ---------- */
function fit(){const st=$('#stage');cw=st.clientWidth;ch=st.clientHeight;if(!renderer||cw<10)return;renderer.setSize(cw,ch,false);camera.aspect=cw/ch;camera.updateProjectionMatrix()}
function computeVis(){const A=alive();for(const u of A){if(VIS===Infinity||viewSide===-1||u.side===viewSide){u.vis=true;continue}u.vis=A.some(o=>o.side===viewSide&&D(o,u)<VIS)}}
function drawSoldiers(){
  const cnt={};for(const k in M)cnt[k]=0;FCNT={};F3.cnt={};const figOn=Q==='hi';
  for(const u of U){
    const show=!u.dead&&!u.fled&&u.vis;u.ban.visible=show;u.bar.visible=show&&((flow==='rt'?started:btime>0)||u===sel);if(u.torch)u.torch.visible=show;if(!show)continue;
    const f3b=figKey(u.side,u.t),f3k=figOn&&F3.ready[f3b+'|'+u.side]?f3b+'|'+u.side+'|'+(camera.position.distanceTo(tp(u.x,u.y,walkY(u.x,u.y)))<FIG_NEAR?'hi':'lo'):null,f3m=f3k&&F3.mesh[f3k];
    const fk=!f3m&&figOn&&FIG.ready[figKey(u.side,u.t)+'|'+u.side]?figKey(u.side,u.t)+'|'+u.side+'|'+(camera.position.distanceTo(tp(u.x,u.y,walkY(u.x,u.y)))<FIG_NEAR?'hi':'lo'):null,fm=fk&&FIG.mesh[fk];
    const parts=PARTSs[u.side][u.t],mv=u.mv>2,fight=u.en.length>0,hs=horse(u),gait=ST(u).mount==='elephant'?6:hs?(u.mv>60?16:9):(u.run?13:9);
    for(let i=0;i<u.n;i++){
      const[lx,ly,yo]=formPos(u,i),[wx,wy]=toMap(u,lx,ly),ph=u.jit[i][3];let h=walkY(wx,wy);
      if(f3m){const vr=ph/6.283,scl=hs?.97+vr*.06:.92+vr*.15,tint=.9+((vr*7.13)%1)*.16;sV.set(scl,scl,scl);
        eA.set(0,-(u.f+yo)+u.jit[i][2]*(u.rout?4:1)+(fight?Math.sin(T*3+ph)*.08:0),0);qA.setFromEuler(eA);mA.compose(tp(wx,wy,h),qA,sV);
        const j=F3.cnt[f3k]=(F3.cnt[f3k]||0);if(j<f3m.instanceMatrix.count){f3m.setMatrixAt(j,mA);f3m.setColorAt(j,col.setScalar(tint));const fr=f3Frame(f3b,u,i,fight,mv,ph);f3m.geometry.attributes.aAnim.setXYZ(j,fr[0],fr[1],fr[2])}F3.cnt[f3k]=j+1;continue}
      const gt=gait*(.92+(ph%1)*.16);if(mv)h+=Math.abs(Math.sin(T*gt+ph))*(hs?1.6:.7);
      let yaw=-(u.f+yo)+u.jit[i][2]*(u.rout?4:1);if(fight)yaw+=Math.sin(T*7+ph)*.22;
      const vr=u.jit[i][3]/6.283,scl=hs?.97+vr*.06:.92+vr*.15,tint=.9+((vr*7.13)%1)*.16;sV.set(scl,scl,scl);
      const sw=mv?Math.sin(T*gt+ph):0,act=fight?Math.sin(T*8+ph):0;
      if(fm){eA.set(sw*(hs?.03:.07),yaw,fight?-act*.1:mv?-.05:0);qA.setFromEuler(eA);mA.compose(tp(wx,wy,h),qA,sV);if(fight)mA.multiply(mC.makeTranslation(Math.max(0,act)*1.2,0,0));const j=FCNT[fk]=(FCNT[fk]||0);if(j<fm.instanceMatrix.count){fm.setMatrixAt(j,mA);fm.setColorAt(j,col.setScalar(tint))}FCNT[fk]=j+1;continue}
      eA.set(0,yaw,0);qA.setFromEuler(eA);mA.compose(tp(wx,wy,h),qA,sV);
      for(const[k,kind,o,c]of parts){const m=M[k],j=cnt[k]++;if(j>=m.instanceMatrix.count)continue;
        if(kind==='s'||kind===undefined)mB.multiplyMatrices(mA,o);
        else if(kind==='leg'){mR.makeRotationZ(sw*.6*(o.ph?-1:1));mC.makeTranslation(o.x,o.y,o.z).multiply(mR);mB.multiplyMatrices(mA,mC)}
        else if(kind==='arm'){mR.makeRotationZ(o.a+(mv?sw*.4*(o.ph?1:-1):0)+(fight&&o.w?act*.7:0));mC.makeTranslation(o.x,o.y,o.z).multiply(mR);mB.multiplyMatrices(mA,mC)}
        else if(kind==='eleg'){mR.makeRotationZ(sw*.3*(o.ph?-1:1));mC.makeTranslation(o.x,o.y,o.z).multiply(mR);mB.multiplyMatrices(mA,mC)}
        else if(kind==='hleg'){mR.makeRotationZ(sw*.7*(o.ph?-1:1));mC.makeTranslation(o.x,o.y,o.z).multiply(mR);mB.multiplyMatrices(mA,mC)}
        else if(kind==='thrust'){mC.makeTranslation(fight?act*2.4+1:0,0,0).multiply(o);mB.multiplyMatrices(mA,mC)}
        else if(kind==='swing'){mR.makeRotationZ(o.base+(fight?act*1.3:0));mC.makeTranslation(o.x,o.y,o.z).multiply(mR);if(o.dx)mC.multiply(mR.makeTranslation(o.dx,0,0));if(o.s)mC.multiply(mR.makeScale(o.s,1,1));mB.multiplyMatrices(mA,mC)}
        else if(kind==='recoil'){mC.makeTranslation(u.fireT>0?-1.4:0,0,0).multiply(o);mB.multiplyMatrices(mA,mC)}
        m.setMatrixAt(j,mB);m.setColorAt(j,col.set(c?COL[c][u.side]:m.userData.def).multiplyScalar(tint))}
    }
    const Y=ST(u),bx=-(Y.rows-1)/2*Y.sp-14,[px,py]=toMap(u,bx,0);u.ban.position.copy(tp(px,py,walkY(px,py)));{const bs=cl(camera.position.distanceTo(u.ban.position)/620,1,2.4);u.ban.scale.setScalar(bs)}u.ban.rotation.y=-u.f;u.ban.rotation.z=u.rout?-.9:0;u.ban.userData.fl.rotation.y=Math.PI/2+Math.sin(T*3+u.id)*.18;
    if(u.torch){u.torch.position.copy(tp(u.x,u.y,walkY(u.x,u.y)));const k=1+Math.sin(T*17+u.id)*.06+Math.sin(T*7.3+u.id*3)*.05;u.torch.userData.s.scale.set(34*k,34*k,1)}
    u.bar.position.copy(tp(u.x,u.y,walkY(u.x,u.y)+(hs?34:26)));
    const key=Math.round(u.hp)+'|'+Math.round(u.mor/4)+'|'+u.rout;if(u.bar.userData.key!==key){u.bar.userData.key=key;const c=u.bar.userData.c,x=c.getContext('2d');x.clearRect(0,0,84,16);x.fillStyle='rgba(27,26,23,.72)';x.beginPath();x.roundRect?x.roundRect(0,0,84,16,4):x.rect(0,0,84,16);x.fill();x.fillStyle='rgba(237,227,204,.22)';x.fillRect(3,3,78,6);x.fillStyle=u.rout?'#ede3cc':u.side?'#d9463a':'#4a6cc0';x.fillRect(3,3,78*cl(u.hp/u.max,0,1),6);x.fillStyle='#d8a530';x.fillRect(3,11,78*cl(u.mor,0,100)/100,2);u.bar.material.map.needsUpdate=true}
  }
  for(const k in M){M[k].count=Math.min(cnt[k],M[k].instanceMatrix.count);M[k].instanceMatrix.needsUpdate=true;if(M[k].instanceColor)M[k].instanceColor.needsUpdate=true}
  for(const id in F3.dead)F3.dead[id].visible=figOn;
  for(const id in F3.mesh){const m=F3.mesh[id],n=Math.min(F3.cnt[id]||0,m.instanceMatrix.count);m.count=n;if(n){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;const a=m.geometry.attributes.aAnim;a.updateRange.offset=0;a.updateRange.count=n*3;a.needsUpdate=true}}
  for(const id in FIG.mesh){const m=FIG.mesh[id],n=Math.min(FCNT[id]||0,m.instanceMatrix.count);m.count=n;if(n){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}}
}
function drawCastleFx(){const C=TER&&TER.castle;if(!C)return;if(gateBar){gateBar.visible=!C.open;const v=Math.round(C.gateHp/10);if(gateBar.userData.v!==v){gateBar.userData.v=v;const x=gateBar.userData.c.getContext('2d');x.clearRect(0,0,64,10);x.fillStyle='rgba(27,26,23,.7)';x.fillRect(0,0,64,10);x.fillStyle='#9c7a50';x.fillRect(1,1,62*C.gateHp/300,8);gateBar.material.map.needsUpdate=true}}if(plazaFlag)plazaFlag.userData.fl.rotation.y=Math.PI/2+Math.sin(T*2.4)*.2}
function drawArrows(dt){
  let n=0;const fwd=new V3(1,0,0),dir=new V3(),cap=arrowMesh.instanceMatrix.count;
  for(const a of arrows){a.t+=dt*speed*(slowT>0?.3:1)*(paused&&flow==='rt'?0:1);if(a.t<0||a.t>a.dur||n>=cap)continue;const k=a.t/a.dur,x=a.x0+(a.x1-a.x0)*k,y=a.y0+(a.y1-a.y0)*k,h=a.h0+(a.h1-a.h0)*k+Math.sin(k*Math.PI)*a.top,dh=(a.h1-a.h0)+Math.cos(k*Math.PI)*Math.PI*a.top;
    dir.set(a.x1-a.x0,dh,a.y1-a.y0).normalize();qA.setFromUnitVectors(fwd,dir);mA.compose(tp(x,y,h),qA,one);arrowMesh.setMatrixAt(n++,mA)}
  arrows=arrows.filter(a=>a.t<a.dur);arrowMesh.count=n;arrowMesh.instanceMatrix.needsUpdate=true;
}
function drawFx(dt){
  for(const f of falls){f.t+=dt;setFall(f)}falls=falls.filter(f=>f.t<(f.d||.45)+.05);
  for(const p of pool){if(p.life<=0)continue;p.life-=dt;const s=p.s;if(p.life<=0){s.visible=false;if(p.kind==='i')stain(p.x,p.y,5+R()*7,.5);continue}
    p.x+=p.vx*dt;p.y+=p.vy*dt;p.h+=p.vh*dt;if(p.kind==='i')p.vh-=160*dt;if(p.kind==='d')p.size+=dt*14;if(p.kind==='s')p.size+=dt*10;if(p.kind==='w')p.size+=dt*20;if(p.kind==='c'){p.size+=dt*5;p.vh*=1-dt*.15}
    s.position.copy(tp(p.x,p.y,p.h));s.scale.set(p.size,p.size,1);s.material.opacity=p.op*p.life/p.max}
  for(const m of mists){m.position.x+=dt*6;if(m.position.x>1200)m.position.x=-1200}
  if(waterTex)waterTex.offset.y-=dt*.12;
  if(TER&&TER.hamlet&&cfg.weather!=='pluie'){chimT-=dt;if(chimT<0){chimT=.3+R()*.3;const h=HOUSES[(R()*HOUSES.length)|0],x=TER.hamlet.x+h[0]+(R()-.5)*8,y=TER.hamlet.y+h[1]+(R()-.5)*6;fx('c',x,y,Hgt(x,y)+25)}}
  if(birds){if(!birdOn){birds.count=0}else{let n=0;for(let f=0;f<2;f++){const a=T*(f?.075:-.06)+f*2.4,rr=f?520:420,cx=f?180:-160,cz=f?-80:90,hd=a+(f?Math.PI/2:-Math.PI/2),fy=-Math.sin(hd),fx_=Math.cos(hd);
    for(let i=0;i<5;i++){const row=Math.ceil(i/2),sd=i%2?1:-1,bx=cx+Math.cos(a)*rr-fx_*row*16+(i?sd*fy*row*13:0),bz=cz+Math.sin(a)*rr-fy*row*16-(i?sd*fx_*row*13:0);
      mA.compose(vA.set(bx,430+f*50+Math.sin(T*.7+i)*5,bz),qA.setFromEuler(eA.set(0,-Math.atan2(fy,fx_),Math.sin(T+i)*.15)),sV.set(.85,.85,.85));birds.setMatrixAt(n++,mA)}}
    birds.count=n;birds.instanceMatrix.needsUpdate=true}}
  if(rain.visible){const a=rain.geometry.attributes.position.array;for(let i=0;i<a.length;i+=6){a[i+1]-=dt*620;a[i+4]-=dt*620;a[i]+=dt*90;a[i+3]+=dt*90;if(a[i+4]<-40){const y=460+Math.random()*60,x=(Math.random()-.5)*1700;a[i]=x;a[i+1]=y;a[i+3]=x+3;a[i+4]=y-16}}rain.geometry.attributes.position.needsUpdate=true}
  if(snow.visible){const a=snow.geometry.attributes.position.array;for(let i=0;i<a.length;i+=3){a[i+1]-=dt*45;a[i]+=Math.sin(T+i)*dt*8;if(a[i+1]<-40){a[i+1]=480;a[i]=(Math.random()-.5)*1700}}snow.geometry.attributes.position.needsUpdate=true}
}
const pv=new V3(),sV=new V3(1,1,1);
function drawFloats(dt){for(const f of floats){f.life-=dt;f.h+=dt*10;pv.set(f.x-800,f.h,f.y-500).project(camera);f.el.style.transform=`translate(${(pv.x+1)/2*cw}px,${(1-pv.y)/2*ch-(f.oy||0)}px) translate(-50%,-100%)`;f.el.style.opacity=Math.min(1,f.life);if(f.life<=0)f.el.remove()}floats=floats.filter(f=>f.life>0)}
let last=performance.now(),hudT=0;
function frame(now){
  const rawDt=Math.min(1,(now-last)/1000),dt=Math.min(.05,rawDt);last=now;T+=dt;
  try{
    const host=!net||net.host,ovOn=$('#ov').classList.contains('on');
    if(flow==='rt'&&phase==='run'&&started&&!paused&&!ended&&!ovOn){const ts=slowT>0?.3:1;slowT-=dt;let sim=dt*speed*ts;while(sim>1e-6){const h=Math.min(sim,1/60);step(h);sim-=h;aiT-=h;if(aiT<=0){aiT=aiDt(1);ai(1)}if(checkEnd())break}}
    if(flow==='tbt'&&phase==='run'&&host&&!ovOn){const ts=slowT>0?.3:1;slowT-=dt;let sim=dt*speed*ts;while(sim>1e-6){const h=Math.min(sim,1/60);step(h);sim-=h;turnT+=h;if(checkEnd())break;if(turnT>=TURN){endTurn();break}}}
    hudT-=dt;if(hudT<0){hudT=.25;if(TER)hud()}
    if(phase==='run'&&!(flow==='rt'&&paused)){ovT-=dt;if(ovT<0){ovT=.12;ovDirty=true}}
    $('#prog').style.width=flow==='tbt'&&phase==='run'?(turnT/TURN*100)+'%':'0';
    if(net&&net.host&&net.started){net.snapT-=dt;if(net.snapT<=0){net.snapT=phase==='run'?.125:1;hostSnap()}}
    if(camGoal){const k=1-Math.exp(-dt*7);for(const key of['tx','ty','dist','yaw','pitch'])cam[key]+=(camGoal[key]-cam[key])*k;if(Math.abs(camGoal.dist-cam.dist)<1&&Math.abs(camGoal.yaw-cam.yaw)<.002&&Math.abs(camGoal.pitch-cam.pitch)<.002&&Math.abs(camGoal.tx-cam.tx)<1)camGoal=null}
    updCam();shake*=Math.exp(-dt*7);if(shake>.05){camera.position.x+=(R()-.5)*shake*10;camera.position.y+=(R()-.5)*shake*6}
    if(TER){computeVis();drawSoldiers();drawCastleFx();drawArrows(dt);drawFx(dt);if(ovDirty)paintOverlay()}
    if(TER&&U.some(u=>u.ordT!==undefined&&T-u.ordT<.6))ovDirty=true;
    U_T.value=T;renderFrame();drawFloats(dt);placeCard();stepNums(now);placePing(now);
    {const nd=$('#cCmp svg'),ya=(-cam.yaw).toFixed(3);if(nd.dataset.y!==ya){nd.dataset.y=ya;nd.style.transform=`rotate(${ya}rad)`}}
    if(Q==='hi'&&(flow==='rt'?started&&!paused&&!ended:phase==='run')&&!ovOn&&!window.EBnoAuto){fpsAcc+=rawDt;fpsN++;if(fpsAcc>4){if(fpsN/fpsAcc<24)setQ('lo','Graphismes passés en mode simple pour garder le jeu fluide (réglable dans Menu › Règles & paramètres).');fpsAcc=0;fpsN=0}}
  }catch(err){console.error(err)}
  requestAnimationFrame(frame);
}
window.EBdbg=(x,y)=>{pv.set(x-800,walkY(x,y),y-500).project(camera);return[(pv.x+1)/2*cw,(1-pv.y)/2*ch]};
window.EBstate=()=>({phase,paused,started,ended,btime,flow,units:U.map(u=>({t:u.t,side:u.side,x:Math.round(u.x),y:Math.round(u.y),hp:Math.round(u.hp),n:u.n,rout:u.rout,dead:u.dead,fled:u.fled,form:u.form,fat:Math.round(u.fat),ammo:u.ammo,mor:Math.round(u.mor)})),castle:TER&&TER.castle?{open:TER.castle.open,gate:Math.round(TER.castle.gateHp),cap:Math.round(TER.castle.cap)}:null,camp:CS?{turn:CS.turn,koku:CS.koku,owned:owned('joueur'),armies:CS.armies.filter(a=>a.owner==='joueur').map(a=>({id:a.id,prov:a.prov,n:a.units.length,moved:a.moved})),log:CS.log}:null});
window.EBcam=o=>Object.assign(cam,o);window.EBcl=v=>{U_CL.value=v};window.EBport=()=>PORTRAIT;window.EBf3=()=>({ready:F3.ready,mesh:Object.keys(F3.mesh).length,cnt:F3.cnt,man:!!F3.man});window.EBfig=()=>({ready:FIG.ready,geo:Object.keys(FIG.geo),mesh:Object.keys(FIG.mesh).length,fac:facOf.slice()});window.EBinfo=()=>({tri:renderer.info.render.triangles,calls:renderer.info.render.calls});window.EBfac=(a,b)=>{applyFactions(a,b);return Object.keys(PORTRAIT).length};window.EBq=q=>setQ(q);window.EBsim=(sec,both)=>{let t=0,a0=0;started=true;paused=false;while(t<sec&&!ended){step(1/30);t+=1/30;aiT-=1/30;a0-=1/30;if(aiT<=0){aiT=aiDt(1);ai(1)}if(both&&a0<=0){a0=aiDt(0);ai(0)}if(checkEnd())break}hud();return EBstate()};
addEventListener('resize',fit);
if('serviceWorker'in navigator&&!/claude/.test(location.hostname)&&(location.protocol==='https:'||location.hostname==='localhost'))navigator.serviceWorker.register(BETA?'beta/sw.js':'sw.js',{scope:BETA?'beta/':'./'}).catch(()=>{});
if(!window.THREE){$('#err').style.display='grid'}else
Promise.all([load('washi','assets/washi.jpg'),load('brush','assets/brush.webp'),document.fonts?document.fonts.ready:0]).then(()=>{
  try{
    SPLAT=[1,2,3,4,5,6].map(mkSplat);initScene();
    if(IMG.brush){const t=ovCtx;PAT.ind=pattern(t,tint(IMG.brush,'#1f3a6e'),.3);PAT.red=pattern(t,tint(IMG.brush,'#9b241a'),.3);PAT.ink=pattern(t,tint(IMG.brush,'#1b1a17'),.3);PAT.gold=pattern(t,tint(IMG.brush,'#c08a1c'),.3)}
    fit();startGame({mode:'ai',map:'classic'});phase='menu';hud();mainMenu();requestAnimationFrame(frame);
  }catch(err){console.error(err);$('#err').style.display='grid'}
});
