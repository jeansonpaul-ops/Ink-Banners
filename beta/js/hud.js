/* Ink & Banners — bandeau, barre des régiments, fiche.
   Scripts classiques chargés dans l’ordre par index.html : ils partagent leurs constantes globales. */
/* ---------- bandeau, barre des régiments, fiche ---------- */
let actKey='';
function hud(){
  const C=TER&&TER.castle;
  const ph=flow==='rt'?(ended?'Bataille terminée':!started?'Déploiement — place tes troupes':paused?'En pause — donne tes ordres':'Bataille en cours')+(C?` · donjon ${Math.round(C.cap/CAPT*100)} % · reste ${mmss(Math.max(0,600-btime))}`:''):phase==='run'?'Bataille en cours':phase==='plan'?(cfg.mode==='hot'?'Ordres du clan '+(planSide?'Vermillon':'Indigo'):cfg.mode==='online'&&net&&net.myReady?'En attente de l’adversaire':'Trace tes ordres'):phase==='end'?'Bataille terminée':'Préparation…';
  $('#turn').textContent=flow==='rt'?'Bataille '+mmss(btime):'Tour '+turn;$('#mTurn').textContent=$('#turn').textContent;$('#phase').textContent=ph;
  $('#bGo').textContent=$('#mGo').textContent=goLabel();$('#bGo').disabled=$('#mGo').disabled=flow==='rt'?ended:(phase!=='plan'||!!(cfg.mode==='online'&&net&&net.myReady));$('#bClr').disabled=!canOrder();
  const sum=s=>U.filter(u=>u.side===s&&!u.fled).reduce((a,u)=>a+u.hp*(u.rout?.3:1),0),tot=s=>U.filter(u=>u.side===s).reduce((a,u)=>a+u.max,0)||1;
  const sP=sum(mySide),sE=sum(1-mySide),st=sP+sE||1;$('#fP').style.width=(sP/st*100)+'%';$('#fE').style.width=(sE/st*100)+'%';
  const men=s=>U.filter(u=>u.side===s&&!u.dead&&!u.fled).reduce((a,u)=>a+u.n,0),FP=FACTIONS[facOf[mySide]]||FACTIONS.japon,FE=FACTIONS[facOf[1-mySide]]||FACTIONS.japon;
  $('#tgNmP').textContent=cfg.mode==='hot'?(mySide?'Clan Vermillon':'Clan Indigo'):FP.n;$('#tgNmE').textContent=FE.n;{const kP=facOf[mySide],kE=facOf[1-mySide],eP=$('#tgSlP'),eE=$('#tgSlE');if(eP.dataset.f!==kP){eP.innerHTML=facImg(kP);eP.dataset.f=kP}if(eE.dataset.f!==kE){eE.innerHTML=facImg(kE);eE.dataset.f=kE}}
  $('#tgMnP').textContent='Toi · '+men(mySide)+' h.';$('#tgMnE').textContent='Adversaire · '+men(1-mySide)+' h.';
  const ovOn=$('#ov').classList.contains('on');let note='';
  if(!ovOn&&flow==='rt'&&!started)note='Déploiement : donne tes premiers ordres, puis touche « Commencer la bataille ».';
  else if(!ovOn&&flow==='rt'&&paused&&!ended)note='Pause — trace tes ordres, puis « Reprendre ».';
  else if(!ovOn&&flow==='tbt'&&phase==='plan'&&turn===1&&!alive(mySide).some(u=>u.path.length||u.target))note='Trace les ordres de tes régiments, puis lance le tour.';
  if(net&&!net.host&&net.started&&performance.now()-net.lastSnap>6000&&phase!=='end')note='Connexion avec l’adversaire perdue… en attente.';
  if(qNoteT>T)note=qNote;
  const tn=!ovOn&&tutoNote();if(tn)note=tn;tipsCheck();
  const gest=!(cfg&&cfg.tuto)&&(!ovOn&&((flow==='rt'&&(!started||paused)&&!ended)||(flow==='tbt'&&phase==='plan'&&turn===1)))&&!sel;
  const nk=note+'|'+gest;if($('#note').dataset.k!==nk){$('#note').dataset.k=nk;$('#note').innerHTML=note?`<div>${note}</div>${gest?`<div class="gs"><span>${ICO.pen}Stylet : tracer un chemin</span><span>${ICO.tap}Toucher un ennemi : attaquer</span><span>${ICO.two}Deux doigts : zoom et rotation</span></div>`:''}`:''}
  $('#note').style.display=note?'':'none';
  renderBar();renderCard();
}

const STAR='<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z"/></svg>';
const PIC=n=>`<img class="pic" src="assets/pictos/i/${n}.webp" alt="" aria-hidden="true">`;
const ICO={close:'<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',info:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
 guard:PIC('tenir_position'),
 run:PIC('vitesse'),
 rally:PIC('moral'),
 insp:PIC('aura_general'),
 pen:'<svg viewBox="0 0 24 24"><path d="M4 20l4.2-1L19.5 7.7a2.1 2.1 0 0 0-3-3L5.2 15.8z"/><path d="M14.5 6.5l3 3"/></svg>',
 tap:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/></svg>',
 two:'<svg viewBox="0 0 24 24"><circle cx="8" cy="13" r="3"/><circle cx="16" cy="9" r="3"/><path d="M4 21l2.5-4.5M20 3l-2 3.5"/></svg>',
 order:PIC('deplacement')};
function formIcon(f){let d='';const dot=(x,y)=>d+=`<circle cx="${x}" cy="${y}" r="1.7"/>`;
  if(f==='ligne'){for(let r=0;r<2;r++)for(let c=0;c<7;c++)dot(3+c*4.3,5.5+r*5.5)}
  else if(f==='colonne'){for(let r=0;r<4;r++)for(let c=0;c<2;c++)dot(13.5+c*5,2.3+r*4)}
  else if(f==='carre'){for(let i=0;i<4;i++){dot(9+i*4.6,2.3);dot(9+i*4.6,14.5)}for(let i=1;i<3;i++){dot(9,2.3+i*4.07);dot(22.8,2.3+i*4.07)}}
  else[[3,4],[9,11.5],[14.5,3],[20,9],[27,4.5],[25.5,14],[6.5,15],[16,14.5]].forEach(p=>dot(p[0],p[1]));
  return`<svg class="fi" viewBox="0 0 32 17" aria-hidden="true">${d}</svg>`}
const sealCls=(g,side)=>'sl'+(isKanji(g)?'':' lat')+(side!==mySide?' e':'');
/* kit pictos (assets/pictos/manifest.json) : badge d'unité teinté selon le côté (0 = indigo, 1 = vermillon) */
const BADGE_OK=new Set(["chevaliers-kiba", "chevaliers-samu", "chevaliers-taisho", "chevaliers-teppo", "chevaliers-yari", "chevaliers-yumi", "gaulois-kiba", "gaulois-samu", "gaulois-taisho", "gaulois-teppo", "gaulois-yari", "gaulois-yumi", "japon-kiba", "japon-samu", "japon-taisho", "japon-teppo", "japon-yari", "japon-yumi", "mongols-kiba", "mongols-samu", "mongols-taisho", "mongols-yari", "mongols-yumi", "rome-kiba", "rome-samu", "rome-taisho", "rome-teppo", "rome-yari", "rome-yumi", "vikings-kiba", "vikings-samu", "vikings-taisho", "vikings-yari", "vikings-yumi"]);
const facImg=f=>`<img class="femb" src="assets/pictos/f/${FACTIONS[f]?f:'japon'}.webp" alt="">`;
function badgeF(f,t,side,x=''){const k=f+'-'+t,g=uGlyph(f,t);return BADGE_OK.has(k)?`<span class="sl bd${x}"><img src="assets/pictos/u/${k}-${side?'v':'i'}.webp" alt=""></span>`:`<span class="sl${isKanji(g)?'':' lat'}${side?' e':''}${x}">${g}</span>`}
const badgeU=(t,side,x)=>badgeF(facOf[side],t,side,x);
function stateWord(u){return u.dead?'Anéanti':u.fled?'En fuite':u.rout?'En déroute':u.en.length?'Au combat':u.fat>=55?'Épuisés':u.target&&!u.target.dead?'Attaque':u.path.length?'En marche':u.guard?'Tient la position':'Prêts'}
const bar=(c,v,k)=>`<i${k?` data-k="${k}"`:''} style="--c:${c};--v:${Math.max(0,Math.min(1,v)).toFixed(3)}"><b></b></i>`;
const setBar=(el,v)=>{if(el)el.style.setProperty('--v',Math.max(0,Math.min(1,v)).toFixed(3))};
/* mouvement : une seule courbe ; tout est coupé si « animations réduites » */
const RM=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const NUMT=[];function tweenNum(el,to){if(!el)return;const from=el.dataset.v===undefined?to:+el.dataset.v;el.dataset.v=to;if(from===to||RM()){el.textContent=to;return}for(let i=NUMT.length-1;i>=0;i--)if(NUMT[i].el===el)NUMT.splice(i,1);NUMT.push({el,from,to,t0:performance.now()})}
function stepNums(now){for(let i=NUMT.length-1;i>=0;i--){const a=NUMT[i],k=Math.min(1,(now-a.t0)/450),e=1-Math.pow(1-k,3);a.el.textContent=Math.round(a.from+(a.to-a.from)*e);if(k>=1)NUMT.splice(i,1)}}
function flash(el){if(!el||RM())return;el.classList.remove('hit');void el.offsetWidth;el.classList.add('hit')}
let barKey='';
function renderBar(){
  const list=U.filter(u=>u.side===mySide),ub=$('#ubar'),key=mySide+'|'+facOf[mySide]+'|'+list.map(u=>u.id+u.t).join(',');
  if(key!==barKey){barKey=key;
    ub.innerHTML=list.map(u=>{const Y=ST(u);return`<div class="uc" data-u="${u.id}" role="button" aria-pressed="false">${badgeU(u.t,u.side)}<span class="um"><b data-k="n"></b><em data-k="w"></em></span><span class="un">${Y.n}</span><span class="ubars"><span title="Hommes">${PIC('vie')}${bar(u.side?'var(--ver)':'var(--ind)',u.hp/u.max,'hp')}</span><span title="Moral">${PIC('moral')}${bar('var(--gold)',cl(u.mor,0,100)/100,'mo')}</span></span><span class="rk"></span></div>`}).join('')}
  for(const u of list){const el=ub.querySelector(`[data-u="${u.id}"]`);if(!el)continue;
    const Y=ST(u),gone=u.dead||u.fled,w=stateWord(u),on=sel===u||grp.includes(u),cls=gone?'dead':u.rout?'rout':u.en.length?'fight':u.fat>=55?'tired':'';
    for(const c of['dead','rout','fight','tired'])el.classList.toggle(c,c===cls);el.classList.toggle('sel',on);el.classList.toggle('shaky',!gone&&!u.rout&&u.mor<30&&started);el.setAttribute('aria-pressed',on);
    el.setAttribute('aria-label',`${Y.n}, ${gone?'':u.n+' hommes, '}${w}`);
    const nb=el.querySelector('[data-k="n"]'),n=gone?0:u.n;if(nb.dataset.v!==undefined&&n<+nb.dataset.v)flash(el);tweenNum(nb,n);nb.style.display=gone?'none':'';
    const we=el.querySelector('[data-k="w"]');if(we.textContent!==w)we.textContent=w;
    setBar(el.querySelector('[data-k="hp"]'),u.hp/u.max);setBar(el.querySelector('[data-k="mo"]'),cl(u.mor,0,100)/100);
    const rk=el.querySelector('.rk'),rh=u.rank?STAR.repeat(u.rank):'';if(rk.dataset.r!==String(u.rank||0)){rk.innerHTML=rh;rk.dataset.r=u.rank||0}}
  ub.classList.toggle('more',ub.scrollWidth>ub.clientWidth+4&&ub.scrollLeft+ub.clientWidth<ub.scrollWidth-4);$('#stage').style.setProperty('--ub',(ub.offsetHeight||0)+'px');
}
function renderCard(){
  const c=$('#card');
  grp=grp.filter(u=>!u.dead&&!u.fled);if(grp.length<2)grp=[];if(grpOn()&&!grp.includes(sel))sel=grp[0];
  if(!(sel&&!sel.dead&&!sel.fled)){$('#lead').style.display='none';actKey='';cardKey='';
    if(c.classList.contains('on')&&!c.classList.contains('out')){if(RM())c.classList.remove('on');else{c.classList.add('out');setTimeout(()=>{if(!sel){c.classList.remove('on','out')}else c.classList.remove('out')},170)}}return}
  c.classList.remove('out');
  if(grpOn()){groupCard(c);return}
  const Y=ST(sel),mine=sel.side===mySide,F=FACTIONS[facOf[sel.side]]||FACTIONS.japon,o=sel.rout?'en déroute':sel.target&&!sel.target.dead?'attaquer '+ST(sel.target).n:sel.path.length?'se déplacer':sel.guard?'tenir la position':'au repos';
  const g=inAura(sel),morW=sel.rout?'En déroute':sel.mor>=70?'Ferme':sel.mor>=45?'Ébranlé':sel.mor>=20?'Vacillant':'Au bord de la fuite',fatW=sel.fat<25?'Reposés':sel.fat<55?'Fatigués':'Épuisés',full=Y.cols*Y.rows;
  c.classList.toggle('enemy',!mine);c.classList.toggle('more',cardMore);
  const ck='u'+sel.id+'|'+cardMore+'|'+(sel.rank||0);
  if(ck!==cardKey){const swap=cardKey!==''&&c.classList.contains('on');cardKey=ck;
  $('#cInfo').innerHTML=`<div class="ch"><div class="ptw">${pimg(sel.t,sel.side)}${badgeU(sel.t,sel.side)}</div><div><h3>${Y.n}${sel.rank?`<span class="rk" aria-label="${sel.rank} étoiles">${STAR.repeat(sel.rank)}</span>`:''}</h3><div class="who">${mine?'Ton régiment':'Régiment ennemi'} · ${F.n}</div></div><button class="x i" data-o="more" aria-pressed="${cardMore}" aria-label="Détails du régiment">${ICO.info}</button><button class="x" data-o="close" aria-label="Fermer la fiche">${ICO.close}</button></div><p class="more">${Y.d}</p>
    <div class="stats"><span>${PIC('vie')}Hommes</span>${bar(sel.side?'var(--ver)':'var(--ind)',sel.hp/sel.max,'hp')}<b><span data-k="n"></span> / ${full}</b><span>${PIC('moral')}Moral</span>${bar('var(--gold)',cl(sel.mor,0,100)/100,'mo')}<b data-k="mw"></b><span>Fatigue</span>${bar('#8a7d66',sel.fat/100,'fa')}<b data-k="fw"></b></div>
    <div class="chips more" data-k="chips"></div>
    <div class="order" data-k="order"></div>`;
    if(swap&&!RM()){const ci=$('#cInfo');ci.classList.remove('swap');void ci.offsetWidth;ci.classList.add('swap')}}
  const ci=$('#cInfo'),q=k=>ci.querySelector(`[data-k="${k}"]`),nn=q('n');
  if(nn.dataset.v!==undefined&&sel.n<+nn.dataset.v)flash(c);tweenNum(nn,sel.n);
  setBar(q('hp'),sel.hp/sel.max);setBar(q('mo'),cl(sel.mor,0,100)/100);setBar(q('fa'),sel.fat/100);
  const txt=(k,v)=>{const e=q(k);if(e.innerHTML!==v)e.innerHTML=v};
  txt('mw',morW);txt('fw',fatW);
  txt('chips',`<span>${FORM[sel.form]}</span><span>${terrainName(sel.x,sel.y)}</span>${g?`<span class="au">${PIC('aura_general')}Aura du général</span>`:''}${Y.ammo?`<span>${PIC('tir')}Munitions ${sel.ammo} / ${Y.ammo}</span>`:''}`);
  txt('order',`${ICO.order}${mine?'Ordre : '+o:sel.rout?'En déroute':'Ordres inconnus'}`);
  let act='';
  if(mine&&canOrder()&&!sel.rout){
    act+=`<div class="arow">${Y.forms.length>1?`<div><div class="lbl">Formation</div><div class="grp">${Y.forms.map(f=>`<button data-f="${f}" class="${sel.form===f?'on':''}" aria-pressed="${sel.form===f}">${formIcon(f)}${FORM[f]}</button>`).join('')}</div></div>`:''}<div><div class="lbl">Allure</div><div class="grp"><button class="${sel.guard?'on':''}" data-o="guard" aria-pressed="${!!sel.guard}" aria-label="Tenir la position">${ICO.guard}Tenir</button><button class="${sel.run?'on':''}" data-o="run" aria-pressed="${!!sel.run}">${ICO.run}Courir</button></div></div></div>`;
    if(sel.t==='taisho'&&flow==='rt'){const ab=sel.ab;act+=`<div class="lbl">Capacités du général</div><div class="grp"><button class="row" data-o="rally" ${ab.rally>0?'disabled':''}>${ICO.rally}Ralliement${ab.rally>0?' · '+Math.ceil(ab.rally)+' s':''}</button><button class="row" data-o="insp" ${ab.insp>0?'disabled':''}>${ICO.insp}Inspiration${ab.insp>0?' · '+Math.ceil(ab.insp)+' s':''}</button></div>`}
    act+=`<div class="hint">${ICO.pen}<span>Trace un chemin au stylet en partant du régiment. Touche un ennemi pour l’attaquer.</span></div>`}
  const key=sel.id+'|'+act;if(key!==actKey){$('#cAct').innerHTML=act;actKey=key}
  c.classList.add('on');
}
function groupCard(c){
  const S=grp,tot=S.reduce((a,u)=>a+u.n,0),forms=['ligne','colonne','carre','disperse'].filter(f=>S.every(u=>ST(u).forms.includes(f)));
  c.classList.remove('enemy');c.classList.toggle('more',cardMore);
  const ck='g'+S.map(u=>u.id).join(',');
  if(ck!==cardKey){const swap=cardKey!==''&&c.classList.contains('on');cardKey=ck;$('#cInfo').innerHTML=`<div class="ch g"><div><h3>${S.length} régiments</h3><div class="who">Ton groupe · <span data-k="n"></span> hommes</div></div><button class="x" data-o="close" aria-label="Défaire le groupe">${ICO.close}</button></div><div class="gb">${S.map(u=>badgeU(u.t,u.side)).join('')}</div>`;
    if(swap&&!RM()){const ci=$('#cInfo');ci.classList.remove('swap');void ci.offsetWidth;ci.classList.add('swap')}}
  tweenNum($('#cInfo [data-k="n"]'),tot);
  let act='';
  if(canOrder())act=`<div class="arow">${forms.length>1?`<div><div class="lbl">Formation</div><div class="grp">${forms.map(f=>`<button data-f="${f}" class="${S.every(u=>u.form===f)?'on':''}" aria-pressed="${S.every(u=>u.form===f)}">${formIcon(f)}${FORM[f]}</button>`).join('')}</div></div>`:''}<div><div class="lbl">Allure</div><div class="grp"><button class="${S.every(u=>u.guard)?'on':''}" data-o="guard" aria-pressed="${S.every(u=>u.guard)}" aria-label="Tenir la position">${ICO.guard}Tenir</button><button class="${S.every(u=>u.run)?'on':''}" data-o="run" aria-pressed="${S.every(u=>u.run)}">${ICO.run}Courir</button></div></div></div><div class="hint">${ICO.pen}<span>Trace un chemin depuis l’un d’eux : tous le suivent en gardant leur écart. Touche un ennemi pour qu’ils l’attaquent tous.</span></div>`;
  const key='g'+S.map(u=>u.id).join(',')+'|'+act;if(key!==actKey){$('#cAct').innerHTML=act;actKey=key}
  c.classList.add('on');
}
function placeCard(){
  const c=$('#card'),L=$('#lead'),on=!!sel&&c.classList.contains('on')&&!drawing;$('#stage').classList.toggle('carded',on);
  if(!sel||!c.classList.contains('on')){L.style.display='none';return}
  /* fiche rangée au bord droit (ton armée se déploie à gauche, ou en bas en portrait) ; elle s'efface pendant le tracé */
  const ub=$('#ubar').offsetHeight||0;c.style.maxHeight=Math.max(160,ch-ub-24)+'px';
  const w=c.offsetWidth,h=c.offsetHeight,x=drawing?cw+24:cw-w-12,y=12;
  c.style.transform=`translate(${Math.round(x)}px,${y}px)`;c.classList.toggle('dim',!!drawing);
  pv.set(sel.x-800,walkY(sel.x,sel.y)+8,sel.y-500).project(camera);
  const vis=pv.z<1&&Math.abs(pv.x)<1.02&&Math.abs(pv.y)<1.02,sx=(pv.x+1)/2*cw,sy=(1-pv.y)/2*ch,inside=sx>x-4&&sx<x+w+4&&sy>y-4&&sy<y+h+4;
  if(vis&&!inside&&!drawing&&sx<x){L.style.display='block';const ey=cl(sy,y+20,y+h-20),l=$('#ldL'),k=$('#ldC'),dx=x-sx,dy=ey-sy,dd=Math.hypot(dx,dy)||1;
    l.setAttribute('x1',sx+dx/dd*12);l.setAttribute('y1',sy+dy/dd*12);l.setAttribute('x2',x);l.setAttribute('y2',ey);k.setAttribute('cx',sx);k.setAttribute('cy',sy)}
  else L.style.display='none';
}
let cardMore=(()=>{try{return localStorage.getItem('eb-card-more')==='1'}catch(_){return false}})();
$('#cInfo').addEventListener('pointerdown',e=>{const m=e.target.closest('[data-o="more"]');if(m){e.preventDefault();cardMore=!cardMore;try{localStorage.setItem('eb-card-more',cardMore?'1':'0')}catch(_){}hud();return}
  const b=e.target.closest('[data-o="close"]');if(!b)return;e.preventDefault();sel=null;grp=[];ovDirty=true;hud()});
$('#cAct').addEventListener('pointerdown',e=>{e.preventDefault();const b=e.target.closest('button');if(!b||!sel)return;const S=orderSet();
  if(b.dataset.f){for(const u of S)if(ST(u).forms.includes(b.dataset.f))u.form=b.dataset.f}
  else if(b.dataset.o==='guard'){const on=!S.every(u=>u.guard);for(const u of S){u.guard=on;if(on)u.target=null}}
  else if(b.dataset.o==='run'){const on=!S.every(u=>u.run);for(const u of S)u.run=on}
  else if(b.dataset.o)useAbility(sel,b.dataset.o);actKey='';hud()});
let lastCard={id:-1,t:0},grp=[],cardKey='';
const grpOn=()=>grp.length>1;
const orderSet=()=>grpOn()?grp:sel?[sel]:[];
$('#ubar').addEventListener('scroll',()=>{const ub=$('#ubar');ub.classList.toggle('more',ub.scrollLeft+ub.clientWidth<ub.scrollWidth-4)},{passive:true});
$('#ubar').addEventListener('pointerdown',e=>{const c=e.target.closest('[data-u]');if(!c)return;const u=U[+c.dataset.u];if(!u||u.dead||u.fled)return;const now=performance.now();if(lastCard.id===u.id&&now-lastCard.t<400){animTo({tx:u.x,ty:u.y,dist:Math.min(cam.dist,600)})}lastCard={id:u.id,t:now};sel=u;grp=[];
  /* lien barre ↔ carte : la caméra glisse vers le régiment s'il est hors champ, un cercle d'encre le désigne */
  pv.set(u.x-800,walkY(u.x,u.y),u.y-500).project(camera);if(!(pv.z<1&&Math.abs(pv.x)<.8&&Math.abs(pv.y)<.75))animTo({tx:u.x,ty:u.y});pingUnit(u);ovDirty=true;hud()});
let pingU=null,pingT=0;
function pingUnit(u){pingU=u;pingT=performance.now();const el=$('#ping');el.classList.remove('go');void el.offsetWidth;el.classList.add('go')}
function placePing(now){const el=$('#ping');if(!pingU||now-pingT>900){if(pingU){pingU=null;el.classList.remove('go')}return}
  pv.set(pingU.x-800,walkY(pingU.x,pingU.y),pingU.y-500).project(camera);el.style.transform=`translate(${Math.round((pv.x+1)/2*cw)}px,${Math.round((1-pv.y)/2*ch)}px)`}
function toggleFull(force){
  const on=force!==undefined?force:!document.body.classList.contains('imm');document.body.classList.toggle('imm',on);
  try{const d=document,el=d.documentElement;if(on){const f=el.requestFullscreen||el.webkitRequestFullscreen;if(f){const p=f.call(el);if(p&&p.catch)p.catch(()=>{})}}else if(d.fullscreenElement||d.webkitFullscreenElement){const x=d.exitFullscreen||d.webkitExitFullscreen;const p=x.call(d);if(p&&p.catch)p.catch(()=>{})}}catch(_){}
  setTimeout(fit,120);
}
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&document.body.classList.contains('imm'))toggleFull(false)});
document.addEventListener('webkitfullscreenchange',()=>{if(!document.webkitFullscreenElement&&document.body.classList.contains('imm'))toggleFull(false)});
$('#bGo').onclick=$('#mGo').onclick=goPressed;
$('#bClr').onclick=()=>{for(const u of alive(mySide)){u.path=[];u.target=null}ovDirty=true;hud()};
$('#bSpd').onclick=()=>{speed=speed===1?2:speed===2?3:speed===3?.5:1;$('#bSpd span').textContent=speed===.5?'×½':'×'+speed};
$('#bSnd').onclick=()=>{sound=!sound;$('#bSnd').innerHTML=sound?'<svg viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>':'<svg viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 6 6M22 9l-6 6"/></svg>';$('#bSnd').setAttribute('aria-label',sound?'Son':'Muet');$('#bSnd').setAttribute('aria-pressed',sound);rainSound(sound&&cfg.weather==='pluie')};
$('#bMenu').onclick=mainMenu;
$('#bFull').onclick=()=>toggleFull();$('#mExit').onclick=()=>toggleFull(false);
document.addEventListener('change',e=>{if(e.target&&e.target.id==='impF'&&e.target.files&&e.target.files[0])importSaves(e.target.files[0])});
addEventListener('keydown',e=>{if(e.code==='Space'&&!$('#ov').classList.contains('on')){e.preventDefault();goPressed()}});
