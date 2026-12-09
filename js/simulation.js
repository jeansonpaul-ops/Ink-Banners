/* Ink & Banners — effets, moral, fatigue, général et simulation du combat.
   Scripts classiques chargés dans l’ordre par index.html : ils partagent leurs constantes globales. */
/* ---------- effets ---------- */
let evq=[],evSeq=0;
function emitEv(e){if(net&&net.host){e.s=++evSeq;evq.push(e);if(evq.length>24)evq.shift()}}
function fx(kind,x,y,h){const p=pool.find(q=>q.life<=0);if(!p)return;const s=p.s;s.visible=true;p.kind=kind;p.x=x;p.y=y;p.h=h;
  if(kind==='d'){p.vx=(R()-.5)*30;p.vy=(R()-.5)*30;p.vh=6+R()*8;p.size=10+R()*8;p.max=p.life=1+R()*.6;s.material.color.set(cfg.weather==='neige'?'#f4f6f8':'#bca684');p.op=.45}
  else if(kind==='s'){p.vx=(R()-.5)*8;p.vy=(R()-.5)*8;p.vh=8+R()*6;p.size=8+R()*6;p.max=p.life=2+R();s.material.color.set('#d9d6cf');p.op=.6}
  else if(kind==='c'){p.vx=5+R()*3;p.vy=(R()-.5)*3;p.vh=11+R()*4;p.size=5+R()*3;p.max=p.life=3.2+R();s.material.color.set(cfg.time==='nuit'?'#8e93a3':'#dcd7cc');p.op=.34}
  else if(kind==='i'){const a=R()*6.3,v=40+R()*90;p.vx=Math.cos(a)*v;p.vy=Math.sin(a)*v;p.vh=30+R()*40;p.size=2.4;p.max=p.life=.5+R()*.3;s.material.color.set('#111111');p.op=1}
  else{p.vx=p.vy=0;p.vh=0;p.size=4;p.max=p.life=.8;s.material.color.set('#ffffff');p.op=.7}}
function dust(x,y,n){for(let i=0;i<n;i++)fx('d',x+(R()-.5)*24,y+(R()-.5)*24,walkY(x,y)+3)}
function inkBurst(x,y,n){for(let i=0;i<n;i++)fx('i',x,y,walkY(x,y)+6)}
function stain(x,y,size,alpha){if(!SPLAT.length)return;stCtx.save();stCtx.translate(x,y);stCtx.rotate(R()*6.3);stCtx.globalAlpha=alpha;stCtx.drawImage(SPLAT[(R()*SPLAT.length)|0],-size/2,-size/2,size,size);stCtx.restore();ovDirty=true}
function float(u,txt,c){emitEv({k:'fl',u:u.id,txt,c});if(!u.vis&&u.side!==viewSide&&viewSide!==-1)return;const el=document.createElement('div');el.className='fl';el.textContent=txt;el.style.color=c==='#d8a530'?'#8a6416':c;$('#fls').appendChild(el);const near=floats.filter(f=>Math.abs(f.x-u.x)<90&&Math.abs(f.y-u.y)<90&&f.life>.4).length;floats.push({el,x:u.x,y:u.y,h:walkY(u.x,u.y)+40,life:1.8,oy:near*32})}
function bigBanner(txt,c){emitEv({k:'ban',txt,c});const b=$('#ban');b.textContent=txt;b.style.color=c;b.style.opacity=1;clearTimeout(b._t);b._t=setTimeout(()=>b.style.opacity=0,1600)}
function addDead(u,wx,wy,yaw){if(Q==='hi'){const fk=figKey(u.side,u.t),fd=F3.dead[fk+'|'+u.side];if(fd&&F3.ready[fk+'|'+u.side]&&fd.count<fd.instanceMatrix.count){const c=F3.man[fk].clips.fall,f={f3:fd,key:fk,idx:fd.count++,x:wx,y:wy,h:walkY(wx,wy),yaw:yaw+(R()-.5)*.6,t:0,d:Math.min(1.3,c[2]),s:.94+R()*.1};falls.push(f);setFall(f);return}}const k=ST(u).mount==='elephant'?'ele':horse(u)?'horse':'body',m=DEAD[k];if(m.count>=m.instanceMatrix.count)return;const idx=m.count++;m.setColorAt(idx,col.set(k==='body'?COL.dead[u.side]:'#ffffff'));if(m.instanceColor)m.instanceColor.needsUpdate=true;falls.push({m,k,idx,x:wx,y:wy,h:walkY(wx,wy),yaw:yaw+(R()-.5)*.8,t:0});setFall(falls[falls.length-1])}
function setFall(f){if(f.f3){const c=F3.man[f.key].clips.fall,p=Math.min(1,f.t/f.d)*(c[1]-1),a=Math.floor(p),m=f.f3,g=m.geometry.attributes.aAnim;eA.set(0,f.yaw,0);qA.setFromEuler(eA);sV.setScalar(f.s);mA.compose(tp(f.x,f.y,f.h),qA,sV);m.setMatrixAt(f.idx,mA);g.setXYZ(f.idx,c[0]+a,c[0]+Math.min(a+1,c[1]-1),p-a);g.needsUpdate=true;m.instanceMatrix.needsUpdate=true;return}const k=Math.min(1,f.t/.45),e=k*k;eA.set(0,f.yaw,0);qA.setFromEuler(eA);mA.compose(tp(f.x,f.y,f.h),qA,one);if(f.k==='body')mR.makeRotationZ(Math.PI/2*(1-e));else mR.makeRotationX(Math.PI/2*e);mB.multiplyMatrices(mA,mR);f.m.setMatrixAt(f.idx,mB);f.m.instanceMatrix.needsUpdate=true}
function loseSoldiers(u,n){while(u.n>n){u.n--;const[lx,ly]=formPos(u,u.n),[wx,wy]=toMap(u,lx,ly);addDead(u,wx,wy,-u.f);stain(wx,wy,14+R()*12,.45);SFX.fall()}}
function volley(u,tg,from){if(!from)u.shotT=T;const d=D(from||u,tg),n=from?6:Math.ceil(u.n/2);for(let i=0;i<n;i++){let wx,wy,h0;if(from){wx=from.x;wy=from.y;h0=Hbase(from.x,from.y)+45}else{[wx,wy]=toMap(u,...formPos(u,(R()*u.n)|0));h0=walkY(wx,wy)+8}const x1=tg.x+(R()-.5)*60,y1=tg.y+(R()-.5)*36;arrows.push({x0:wx,y0:wy,h0,x1,y1,h1:walkY(x1,y1)+1,t:-R()*.25,dur:d/430*(.9+R()*.2),top:40+d*.18})}SFX.volley()}
function gunSmoke(u){u.fireT=.25;u.shotT=T;for(let i=0;i<Math.min(10,u.n);i++){const[lx,ly]=formPos(u,(R()*u.n)|0),[wx,wy]=toMap(u,lx+12,ly);fx('s',wx,wy,walkY(wx,wy)+8)}SFX.bang()}
function teppoFx(u,tg){if(ST(u).smoke)gunSmoke(u);else if(tg&&tg!==u)volley(u,tg)}
function chargeFx(x,y){dust(x,y,10);inkBurst(x,y,12);SFX.charge()}

/* ---------- moral, fatigue, général ---------- */
function generalOf(side){return U.find(u=>u.t==='taisho'&&u.side===side&&!u.dead&&!u.fled)}
function inAura(u){const g=generalOf(u.side);return g&&g!==u&&D(g,u)<AURA*(g.ab.inspT>0?1.4:1)?g:null}
function rout(u){if(u.rout)return;u.rout=true;u.mor=0;u.path=[];u.target=null;u.guard=false;float(u,'Déroute','#7a5a1a');if(u.side===mySide&&flow==='rt')tip('rout','Un régiment fuit : touche ton général puis « Ralliement » pour ramener les fuyards proches.');SFX.horn();for(const f of alive(u.side))if(f!==u&&D(f,u)<AURA)f.mor-=12;if(sel===u&&u.side===mySide){} }
function morale(u,dt){
  if(u.dmg>0)u.mor-=u.dmg/u.max*100*1.5*(ST(u).fearless?.3:1);
  for(const e of u.en)if(ST(e).fear&&!ST(u).fearless)u.mor-=4*dt*TEMPO;
  for(const e of u.en){if(e.rout)continue;const fm=flankMul(e,u);if(fm>=2)u.mor-=9*dt*TEMPO;else if(fm>1)u.mor-=4*dt*TEMPO}
  if(u.fat>85)u.mor-=.6*dt;
  const g=inAura(u),boost=g&&g.ab.inspT>0?2:1;
  if(u.rout){const near=alive(1-u.side).some(e=>D(e,u)<260);if(!near){u.mor+=(g?9:4)*boost*dt;if(u.mor>=40){u.rout=false;u.mor=40;float(u,'Ralliement','#2a6a3a')}}else u.mor=0}
  else{if(!u.en.length)u.mor+=(g?7:2.5)*boost*dt;else if(g)u.mor+=1.5*boost*dt;u.mor=Math.min(100+u.rank*5,u.mor);if(u.mor<=0)rout(u)}
}
function useAbility(g,k){
  if(!g||g.t!=='taisho'||g.dead||g.fled||g.ab[k]>0)return false;
  if(k==='rally'){g.ab.rally=60;let n=0;for(const f of alive(g.side))if(f!==g&&D(f,g)<320){if(f.rout){f.rout=false;f.mor=45;n++;float(f,'Ralliement','#2a6a3a')}else f.mor=Math.min(100+f.rank*5,f.mor+25)}float(g,'Cri de ralliement','#d8a530');SFX.shout();emitEv({k:'fl',u:g.id,txt:'Cri de ralliement',c:'#d8a530'})}
  if(k==='insp'){g.ab.insp=50;g.ab.inspT=20;float(g,'Inspiration','#d8a530');SFX.horn()}
  return true;
}
const fatMul=u=>u.fat>85?.7:u.fat>60?.85:1,fatMel=u=>u.fat>85?.75:u.fat>60?.9:1;

/* ---------- simulation ---------- */
function turnTo(u,a,dt){const df=Math.atan2(Math.sin(a-u.f),Math.cos(a-u.f)),m=(horse(u)?4:2.4)*dt;u.f+=cl(df,-m,m)}
function flankMul(att,def){if(def.form==='carre')return 1;const d=D(att,def)||1,nx=(att.x-def.x)/d,ny=(att.y-def.y)/d,fd=Math.cos(def.f)*nx+Math.sin(def.f)*ny;const base=fd<-.35?2:fd<.35?1.5:1;return base>1&&def.form==='colonne'?base+.3:base}
function step(dt){
  const A=alive(),C=TER.castle;btime+=dt;
  for(const u of A){u.en=[];u.dmg=0}
  for(let i=0;i<A.length;i++)for(let j=i+1;j<A.length;j++){const a=A[i],b=A[j];if(a.side!==b.side&&D(a,b)<a.r+b.r+8&&!wallBlocks(a,b)){a.en.push(b);b.en.push(a)}}
  if(flow==='rt')for(const u of A){if(u.rout||u.guard||u.path.length||(u.target&&!u.target.dead&&!u.target.fled)||u.en.length)continue;if(ranged(u.t)&&u.ammo>0)continue;let best=null,bd=150;for(const e of A)if(e.side!==u.side&&!e.rout){const d=D(u,e);if(d<bd&&(e.vis||u.side!==mySide)){bd=d;best=e}}if(best)u.target=best}
  for(const u of A){
    const Y=ST(u);let gl=null,sp=0;u.climb=false;
    if(u.rout){const foes=alive(1-u.side);let ax=(u.side?1:-1)*1.2,ay=0;for(const e of foes){const d=D(u,e);if(d<300){ax+=(u.x-e.x)/d*(300-d)/150;ay+=(u.y-e.y)/d*(300-d)/150}}const l=Math.hypot(ax,ay)||1;gl={x:u.x+ax/l*60,y:u.y+ay/l*60};if(C&&inCastle(u.x,u.y)&&u.side===C.def)gl={x:C.gx+(C.def?-80:80),y:C.gy}}
    else{if(u.path.length){gl=u.path[0];if(Math.hypot(gl.x-u.x,gl.y-u.y)<8){u.path.shift();gl=u.path[0]||null}}
      if(!gl&&u.target&&!u.target.dead&&!u.target.fled&&!u.en.length){const d=D(u,u.target);if(!(ranged(u.t)&&u.ammo>0)||d>rangeOf(u)*.9)gl=u.target}}
    if(gl&&(u.rout||!(u.en.length&&!u.path.length))){
      let v=Y.spd*MOVE*speedMod(u.x,u.y)*(u.rout?1.25:1)*(u.en.length?.3:1)*fatMul(u)*(u.run&&!u.rout?1.4:1)*(u.form==='colonne'?1.15:u.form==='carre'?.5:1);
      if(C&&!wallOk(u,u.x,u.y)){v*=.12;u.climb=!gateGap(u.x,u.y)}
      const vx=gl.x-u.x,vy=gl.y-u.y,d=Math.hypot(vx,vy),st=Math.min(d,v*dt);
      if(d>.01){const nx=u.x+vx/d*st,ny=u.y+vy/d*st;if(C&&horse(u)&&!wallOk(u,nx,ny)){}else{u.x=nx;u.y=ny;sp=st/dt}turnTo(u,Math.atan2(vy,vx),dt)}
    }else if(u.en.length){const e=u.en[0];turnTo(u,Math.atan2(e.y-u.y,e.x-u.x),dt)}
    else if(u.shoot&&!u.shoot.dead)turnTo(u,Math.atan2(u.shoot.y-u.y,u.shoot.x-u.x),dt);
    u.mv=sp;
    const wmul=cfg.weather==='neige'?1.5:1;u.fat=cl(u.fat+(u.en.length?3*TEMPO:sp>2?(u.run||u.rout?5:1.2)*(horse(u)&&sp>50?1.4:1):-4)*wmul*dt,0,100);
    if(u.rout&&(u.x<30||u.x>WW-30)){u.fled=true;u.ban.visible=u.bar.visible=false;if(u.torch)u.torch.visible=false;float(u,ST(u).n+' a fui','#7a5a1a');kills[u.side?0:1]++;if(u.t==='taisho')generalDown(u.side);continue}
    u.x=cl(u.x,34,WW-34);u.y=cl(u.y,34,WH-34);
    if(horse(u)&&sp>55&&R()<dt*16)dust(u.x-Math.cos(u.f)*30,u.y-Math.sin(u.f)*30,1);
    if(inRiver(u.x,u.y)&&sp>5&&R()<dt*8)fx('w',u.x+(R()-.5)*50,u.y+(R()-.5)*30,Hbase(u.x,u.y)-5.5);
  }
  const B=alive();
  for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){const a=B[i],b=B[j],d=D(a,b),m=a.r+b.r+(a.side===b.side?0:2);if(d<m&&d>.01){const k=(m-d)/2,nx=(b.x-a.x)/d,ny=(b.y-a.y)/d;const ah=C&&horse(a)&&!wallOk(a,a.x-nx*k,a.y-ny*k),bh=C&&horse(b)&&!wallOk(b,b.x+nx*k,b.y+ny*k);if(!ah){a.x-=nx*k;a.y-=ny*k}if(!bh){b.x+=nx*k;b.y+=ny*k}}}
  for(const u of B){
    const Y=ST(u);u.shoot=null;u.fireT-=dt;for(const k of['rally','insp'])u.ab[k]=Math.max(0,u.ab[k]-dt);u.ab.inspT=Math.max(0,u.ab.inspT-dt);
    if(u.rout){u.cd-=dt;u.prevEn=new Set(u.en.map(e=>e.id));continue}
    const ga=inAura(u),insp=ga&&ga.ab.inspT>0?1.2:1;
    if(u.en.length){
      const share=1/u.en.length;
      for(const e of u.en){
        const fm=flankMul(u,e),m=fm*(u.t==='yari'&&horse(e)?2:1)*(ranged(e.t)?1.3:1)*(onHill(u.x,u.y)&&!onHill(e.x,e.y)?1.25:1)*(inRiver(e.x,e.y)?1.25:1)*(e.rout?1.5:1)*(e.climb?1.25:1)*(e.form==='disperse'?1.3:1)*(u.form==='carre'?.85:1)*fatMel(u)*insp*(1+u.rank*.1);
        e.dmg+=Y.mel*str(u)*m*share*dt*TEMPO;
        if(Y.chg&&u.cd<=0&&u.mv>Y.spd*.55&&!u.prevEn.has(e.id)){
          let bst=Y.chg*fm*str(u)*.7;const mx=(u.x+e.x)/2,my=(u.y+e.y)/2;
          if((e.t==='yari'&&fm===1)||e.form==='carre'){bst*=.25;u.dmg+=14;u.mor-=10;float(u,'Charge brisée','#c2362b')}
          else{const txt=fm>=2?'Charge de dos !':fm>1?'Charge de flanc !':'Charge !',c=u.side?'#c2362b':'#1f3a6e';float(e,txt,c);e.mor-=fm>=2?35:fm>1?22:12;if(fm>=2){slowT=.9;bigBanner(txt,c)}shake=Math.max(shake,fm>1?1:.6)}
          e.dmg+=bst;u.cd=4;u.fat=Math.min(100,u.fat+8);chargeFx(mx,my);emitEv({k:'chg',x:mx|0,y:my|0});
        }
      }
      u.fx-=dt;if(u.fx<=0){u.fx=.16+R()*.18;const e=u.en[0],mx=(u.x+e.x)/2+(R()-.5)*30,my=(u.y+e.y)/2+(R()-.5)*30;dust(mx,my,1);if(R()<.6)inkBurst(mx,my,3);SFX.clash()}
    }else if(ranged(u.t)&&u.ammo>0){
      const Rg=rangeOf(u);let tg=u.target&&!u.target.dead&&!u.target.fled&&D(u,u.target)<=Rg?u.target:null;
      if(!tg){let best=1e9;for(const e of B)if(e.side!==u.side){const d=D(u,e);if(d<=Rg&&d<best){best=d;tg=e}}}
      u.shoot=tg;const tm=tg?cover(tg.x,tg.y)*(ST(tg).armor||1)*(tg.rout?1.5:1)*(tg.form==='disperse'?.6:1)*(tg.climb?1.25:1)*(1+u.rank*.1):0;
      if(tg&&u.t==='yumi'){tg.dmg+=Y.arr*str(u)*(u.mv>5?(Y.moveShoot?.85:.4):1)*(cfg.weather==='pluie'?.8:1)*tm*dt*TEMPO;u.vol-=dt;if(u.vol<=0){u.vol=(.9+R()*.4)/TEMPO;u.ammo--;volley(u,tg);emitEv({k:'vol',u:u.id,t:tg.id})}}
      if(u.t==='teppo'){u.rel-=dt;if(tg&&u.rel<=0&&u.mv<5){u.rel=Y.reload/TEMPO;u.ammo--;if(Y.rain&&((cfg.weather==='pluie'&&R()<.65)||(cfg.weather==='neige'&&R()<.3)))float(u,'Mèches mouillées','#555');else{tg.dmg+=Y.gun*str(u)*(Y.pierce?tm/(ST(tg).armor||1):tm);tg.mor-=Y.smoke?10:6;teppoFx(u,tg);emitEv({k:'gun',u:u.id,t:tg.id})}}}
      if(u.ammo===0)float(u,'Plus de munitions','#555');
    }
    u.cd-=dt;u.prevEn=new Set(u.en.map(e=>e.id));
  }
  if(C)siegeStep(dt,B);
  for(const u of B){
    if(u.dmg>0)u.hp-=u.dmg;morale(u,dt);
    const Y=ST(u);loseSoldiers(u,Math.max(0,Math.ceil(u.hp/u.max*Y.cols*Y.rows)));
    if(u.hp<=0){u.dead=true;u.hp=0;u.ban.visible=u.bar.visible=false;if(u.torch)u.torch.visible=false;float(u,'Perdu : '+ST(u).n,u.side?'#c2362b':'#1f3a6e');kills[u.side?0:1]++;for(const o of U)if(o.target===u)o.target=null;if(sel===u)sel=null;if(u.t==='taisho')generalDown(u.side)}
  }
}
function siegeStep(dt,B){
  const C=TER.castle,att=1-C.def;
  if(!C.open){for(const u of B)if(u.side===att&&!u.rout&&!ranged(u.t)&&Math.hypot(u.x-C.gx,u.y-C.gy)<u.r+55){C.gateHp-=ST(u).mel*str(u)*dt*2*TEMPO;if(R()<dt*3)dust(C.gx+(C.def?-20:20),C.gy+(R()-.5)*50,1)}
    if(C.gateHp<=0){C.open=true;C.gateHp=0;if(gateDoor)gateDoor.visible=false;bigBanner('La porte cède !',att?'#c2362b':'#1f3a6e');SFX.gate();dust(C.gx,C.gy,14);emitEv({k:'gate'})}}
  const inP=s=>B.some(u=>u.side===s&&!u.rout&&Math.hypot(u.x-C.cx,u.y-C.cy)<100);
  const a=inP(att),d=inP(C.def);if(a&&!d)C.cap+=dt;else if(d)C.cap=Math.max(0,C.cap-dt*2);
  for(const t of C.towers){t.cd-=dt;if(t.cd>0)continue;t.cd=3/TEMPO;if(B.some(u=>u.side===att&&!u.rout&&Math.hypot(u.x-t.x,u.y-t.y)<60))continue;let tg=null,bd=330;for(const u of B)if(u.side===att&&!u.rout){const dd=Math.hypot(u.x-t.x,u.y-t.y);if(dd<bd){bd=dd;tg=u}}if(tg){tg.dmg+=5*cover(tg.x,tg.y)*(ST(tg).armor||1)*(tg.form==='disperse'?.6:1);tg.mor-=3;volley(null,tg,t)}}
}
function generalDown(side){for(const f of alive(side))f.mor-=30;bigBanner(side===mySide?'Ton général est tombé !':'Le général ennemi est tombé !',side?'#c2362b':'#1f3a6e')}
