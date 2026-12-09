/* Ink & Banners — intelligence artificielle de bataille.
   Scripts classiques chargés dans l’ordre par index.html : ils partagent leurs constantes globales. */
/* ---------- IA ---------- */
function ai(side=1){
  const P=alive(1-side),E=alive(side).filter(u=>!u.rout);if(!P.length||!E.length)return;
  const near=(u,l)=>l.reduce((b,e)=>D(u,e)<D(u,b)?e:b,l[0]),cp=p=>({x:cl(p.x,40,WW-40),y:cl(p.y,40,WH-40)}),home=side?1:-1,C=TER.castle;
  const body=E.filter(u=>u.t!=='taisho');const cx=body.reduce((a,u)=>a+u.x,0)/(body.length||1),cy=body.reduce((a,u)=>a+u.y,0)/(body.length||1);
  if(C&&C.def!==side&&!C.open&&!E.some(u=>!horse(u)&&!ranged(u.t))){for(const u of E)rout(u);bigBanner('L’ennemi sonne la retraite',side?'#c2362b':'#1f3a6e');return}
  const g=generalOf(side);if(g){const routing=alive(side).filter(u=>u.rout&&D(u,g)<320).length,fighting=E.filter(u=>u.en.length&&D(u,g)<300).length;if(routing>=1)useAbility(g,'rally');else if(fighting>=2)useAbility(g,'insp')}
  for(const u of E){
    const n=near(u,P),d=D(u,n);
    if(u.t==='yari'){const cav=P.find(p=>horse(p)&&D(p,u)<230&&!p.rout);u.form=cav&&!u.en.length?'carre':'ligne'}
    if(ranged(u.t))u.form=P.some(p=>p.t==='teppo'||p.t==='yumi')&&d>200?'disperse':'ligne';
    if(C&&C.def===side){u.guard=true;const inside=P.filter(p=>inCastle(p.x,p.y)||(wallBand(p.x,p.y)&&!gateGap(p.x,p.y)));
      if(inside.length&&!ranged(u.t)){u.target=near(u,inside);u.path=[]}else if(C.open&&!ranged(u.t)&&u.t!=='taisho'){u.path=[{x:C.gx+(C.def?40:-40),y:C.gy+(R()-.5)*40,w:8}];u.target=null}else{u.target=null}
      if(u.t==='taisho'){u.path=Math.hypot(u.x-C.cx,u.y-C.cy)>60?[{x:C.cx,y:C.cy,w:8}]:[];u.target=null}continue}
    if(C&&C.def!==side){const outside={x:C.gx+(C.def?-60:60),y:C.gy};
      if(ranged(u.t)){u.target=n;u.path=[];continue}
      if(u.t==='taisho'){u.path=[cp({x:cx+home*120,y:cy})];u.target=null;continue}
      if(!C.open){if(horse(u)){u.path=[cp({x:outside.x+(C.def?-330:330),y:C.gy+(u.id%2?180:-180)})];u.target=null}else{const dg=Math.hypot(u.x-C.gx,u.y-C.gy);u.path=dg<130?[{x:C.gx+(C.def?-6:6),y:C.gy+((u.id%3)-1)*22}]:[outside,{x:C.gx,y:C.gy}];u.target=null}continue}
      const def=P.filter(p=>inCastle(p.x,p.y));u.target=def.length?near(u,def):null;u.path=u.target?[]:[{x:C.cx,y:C.cy,w:8}];continue}
    u.path=[];u.target=null;
    if(u.t==='yari'||u.t==='samu')u.target=n;
    else if(ranged(u.t)){if(u.ammo<=0)u.target=n;else if(d<190){const k=160/d;u.path=[cp({x:u.x+(u.x-n.x)*k,y:u.y+(u.y-n.y)*k})]}else u.target=n}
    else if(u.t==='taisho'){u.path=d<170?[cp({x:u.x+home*140,y:u.y})]:[cp({x:cx+home*130,y:cy})]}
    else{const ar=P.filter(p=>ranged(p.t)),prey=ar.length?near(u,ar):P.reduce((b,e)=>e.hp<b.hp?e:b,P[0]),px=-Math.sin(prey.f),py=Math.cos(prey.f),sd=((u.x-prey.x)*px+(u.y-prey.y)*py)>0?1:-1;
      if(D(u,prey)>260)u.path=[cp({x:prey.x+px*sd*230,y:prey.y+py*sd*230}),cp({x:prey.x-Math.cos(prey.f)*110,y:prey.y-Math.sin(prey.f)*110})];u.target=prey}
  }
}
