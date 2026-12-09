/* Ink & Banners — intelligence artificielle de bataille, en trois niveaux.
   Recrue : réagit toutes les 4 s, fonce sur le plus proche, ne forme ni carré ni tirailleurs, n'utilise pas son général.
   Capitaine : le comportement d'origine (2,5 s).
   Maréchal : 1,5 s ; choisit un plan (tenir ou assaut), garde sa cavalerie jusqu'à l'accrochage puis prend à revers,
   concentre ses tirs, attaque à plusieurs et replie en ordre les régiments qui vacillent.
   Scripts classiques chargés dans l’ordre par index.html : ils partagent leurs constantes globales. */
const AI_DT=[4,2.5,1.5],AI_N=['Recrue','Capitaine','Maréchal'];
/* cfg.ail : niveau (0, 1 ou 2) ou un niveau par côté [l0, l1] pour le banc d'équilibrage */
const aiLv=side=>{const l=cfg.ail;return Array.isArray(l)?l[side]:l==null?1:l};
const aiDt=side=>AI_DT[aiLv(side)]||2.5;

function ai(side=1){
  const P=alive(1-side),E=alive(side).filter(u=>!u.rout);if(!P.length||!E.length)return;
  const L=aiLv(side),near=(u,l)=>l.reduce((b,e)=>D(u,e)<D(u,b)?e:b,l[0]),cp=p=>({x:cl(p.x,40,WW-40),y:cl(p.y,40,WH-40)}),home=side?1:-1,C=TER.castle;
  const body=E.filter(u=>u.t!=='taisho');const cx=body.reduce((a,u)=>a+u.x,0)/(body.length||1),cy=body.reduce((a,u)=>a+u.y,0)/(body.length||1);
  if(C&&C.def!==side&&!C.open&&!E.some(u=>!horse(u)&&!ranged(u.t))){for(const u of E)rout(u);bigBanner('L’ennemi sonne la retraite',side?'#c2362b':'#1f3a6e');return}
  const g=generalOf(side);if(g&&L>0){const routing=alive(side).filter(u=>u.rout&&D(u,g)<320).length,fighting=E.filter(u=>u.en.length&&D(u,g)<300).length;if(routing>=1)useAbility(g,'rally');else if(fighting>=2)useAbility(g,'insp')}
  /* plan du maréchal, choisi une fois : tenir si ses tireurs dominent, sinon assaut ; tenir ne dure que 75 s */
  const plan=L===2&&!C?(cfg.aiPlan=cfg.aiPlan||[],cfg.aiPlan[side]=cfg.aiPlan[side]||aiPlan(E,P)):null,hold=plan==='tenir'&&btime<75;
  const clash=P.filter(p=>p.en.length&&!p.rout);
  for(const u of E){
    const n=near(u,P),d=D(u,n);
    if(L>0){
      if(u.t==='yari'){const cav=P.find(p=>horse(p)&&D(p,u)<230&&!p.rout);u.form=cav&&!u.en.length?'carre':'ligne'}
      if(ranged(u.t))u.form=P.some(p=>p.t==='teppo'||p.t==='yumi')&&d>200?'disperse':'ligne'}
    if(C&&C.def===side){u.guard=true;const inside=P.filter(p=>inCastle(p.x,p.y)||(wallBand(p.x,p.y)&&!gateGap(p.x,p.y)));
      if(inside.length&&!ranged(u.t)){u.target=near(u,inside);u.path=[]}else if(C.open&&!ranged(u.t)&&u.t!=='taisho'){u.path=[{x:C.gx+(C.def?40:-40),y:C.gy+(R()-.5)*40,w:8}];u.target=null}else{u.target=null}
      if(u.t==='taisho'){u.path=Math.hypot(u.x-C.cx,u.y-C.cy)>60?[{x:C.cx,y:C.cy,w:8}]:[];u.target=null}continue}
    if(C&&C.def!==side){const outside={x:C.gx+(C.def?-60:60),y:C.gy};
      if(ranged(u.t)){u.target=n;u.path=[];continue}
      if(u.t==='taisho'){u.path=[cp({x:cx+home*120,y:cy})];u.target=null;continue}
      if(!C.open){if(horse(u)){u.path=[cp({x:outside.x+(C.def?-330:330),y:C.gy+(u.id%2?180:-180)})];u.target=null}else{const dg=Math.hypot(u.x-C.gx,u.y-C.gy);u.path=dg<130?[{x:C.gx+(C.def?-6:6),y:C.gy+((u.id%3)-1)*22}]:[outside,{x:C.gx,y:C.gy}];u.target=null}continue}
      const def=P.filter(p=>inCastle(p.x,p.y));u.target=def.length?near(u,def):null;u.path=u.target?[]:[{x:C.cx,y:C.cy,w:8}];continue}
    u.path=[];u.target=null;
    if(L===2&&aiMarshal(u,{P,n,d,g,home,cp,near,cx,cy,hold,clash}))continue;
    if(u.t==='yari'||u.t==='samu')u.target=n;
    else if(ranged(u.t)){if(u.ammo<=0)u.target=n;else if(d<190&&L>0){const k=160/d;u.path=[cp({x:u.x+(u.x-n.x)*k,y:u.y+(u.y-n.y)*k})]}else u.target=n}
    else if(u.t==='taisho'){u.path=d<170?[cp({x:u.x+home*140,y:u.y})]:[cp({x:cx+home*130,y:cy})]}
    else if(L===0)u.target=n;
    else{const ar=P.filter(p=>ranged(p.t)),prey=ar.length?near(u,ar):P.reduce((b,e)=>e.hp<b.hp?e:b,P[0]);aiFlank(u,prey,cp)}
  }
}
/* cavalerie : contourne par le côté le plus proche puis charge de dos */
function aiFlank(u,prey,cp){const px=-Math.sin(prey.f),py=Math.cos(prey.f),sd=((u.x-prey.x)*px+(u.y-prey.y)*py)>0?1:-1;
  if(D(u,prey)>260)u.path=[cp({x:prey.x+px*sd*230,y:prey.y+py*sd*230}),cp({x:prey.x-Math.cos(prey.f)*110,y:prey.y-Math.sin(prey.f)*110})];u.target=prey}
function aiPlan(E,P){const rr=l=>l.filter(u=>ranged(u.t)).reduce((n,u)=>n+u.hp,0)/Math.max(1,l.reduce((n,u)=>n+u.hp,0));return rr(E)>rr(P)+.06?'tenir':'assaut'}
/* renvoie true si le maréchal a donné un ordre particulier à ce régiment */
function aiMarshal(u,o){
  const{P,n,d,g,home,cp,near,cx,cy,hold,clash}=o;
  if(u.t!=='taisho'){
    /* repli en ordre : vers le général, le temps que le moral remonte */
    if(u.fb&&u.mor>75)u.fb=false;
    if(!u.fb&&u.mor<35&&u.en.length&&!ST(u).fearless&&u.hp>u.max*.15)u.fb=true;
    if(u.fb){const to=g&&g!==u?{x:g.x+home*70,y:g.y+((u.id%3)-1)*60}:{x:u.x+home*240,y:u.y};u.path=[cp(to)];return true}}
  if(u.t==='taisho'){const far=d<220;u.path=[cp(far?{x:u.x+home*160,y:u.y}:{x:cx+home*170,y:cy})];return true}
  if(ranged(u.t)&&u.ammo>0){
    if(d<190){const k=160/d;u.path=[cp({x:u.x+(u.x-n.x)*k,y:u.y+(u.y-n.y)*k})];return true}
    /* tir concentré : la cible à portée la plus entamée, de préférence déjà au contact des nôtres */
    const rg=rangeOf(u)*.95,inR=P.filter(p=>D(u,p)<rg);
    if(inR.length){u.target=inR.reduce((b,p)=>{const s=p.hp/p.max-(p.en.length?.25:0),sb=b.hp/b.max-(b.en.length?.25:0);return s<sb?p:b},inR[0]);return true}
    if(hold)return true;u.target=n;return true}
  if(horse(u)){
    /* marteau et enclume : attendre que l'infanterie accroche, puis prendre à revers l'ennemi engagé */
    if(!clash.length&&d>200){const fl=u.id%2?1:-1;u.path=[cp({x:cx+home*40,y:cy+fl*260})];return true}
    const prey=clash.length?clash.reduce((b,p)=>{const s=(p.t==='yari'?2:0)+D(u,p)/300,sb=(b.t==='yari'?2:0)+D(u,b)/300;return s<sb?p:b},clash[0]):near(u,P.filter(p=>ranged(p.t)).concat([n]));
    aiFlank(u,prey,cp);return true}
  /* infanterie : tenir la ligne tant que le plan le veut, sinon attaquer à plusieurs */
  if(hold&&d>220)return true;
  const help=clash.filter(p=>D(u,p)<300);
  u.target=help.length?near(u,help):n;
  return true}
