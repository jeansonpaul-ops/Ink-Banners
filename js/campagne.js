/* Ink & Banners — campagnes : sauvegardes, carte, diplomatie, saisons.
   Scripts classiques chargés dans l’ordre par index.html : ils partagent leurs constantes globales. */
/* ---------- campagnes historiques ---------- */
const aN=n=>/^le /.test(n)?'au '+n.slice(3):/^les /.test(n)?'aux '+n.slice(4):'à '+n,deN=n=>/^le /.test(n)?'du '+n.slice(3):/^les /.test(n)?'des '+n.slice(4):/^[aeiouéèêâîôûh]/i.test(n)?'d’'+n:'de '+n;
const monOf=o=>{const c=CLANS[o]||{};if(c.k)return c.k;const n=(c.n||'?').replace(/^(le |la |les |l’|l')/i,'').replace(/^(clan |shogunat |armée de |empire )/i,'');return n.charAt(0).toUpperCase()};
const cap=t=>t?t.charAt(0).toUpperCase()+t.slice(1):t;
let CD=null,CSD=null,CLANS={},PROV={};
function loadCampDef(cid,sid){const C=CAMPS[cid]||CAMPS.kyoto,S=C.sides[sid]||Object.values(C.sides)[0];CD=C;CSD=S;CD.id=cid in CAMPS?cid:'kyoto';CSD.id=Object.keys(C.sides).find(k=>C.sides[k]===S);
  CLANS={joueur:{n:S.me,c:'#1f3a6e',fac:S.fac,k:(C.clans[S.own[0]]||{}).k}};for(const k in C.clans)if(!S.own.includes(k))CLANS[k]=C.clans[k];
  PROV={};for(const k in C.prov){const p=C.prov[k];PROV[k]=Object.assign({},p,{clan:S.own.includes(p.clan)?'joueur':p.clan,final:k===S.final})}}
const campKey=()=>CD.id==='kyoto'?'eb-camp2':'eb-camp3-'+CD.id+'-'+CSD.id;
const yearStr=t=>{const n=Math.floor(t/4);return CD.bc?(CD.y0-n)+' av. J.-C.':String(CD.y0+n)};
const COST={yari:300,yumi:350,kiba:550,teppo:500,samu:600},NEEDC={yari:1,yumi:1,kiba:2,teppo:2,samu:3},UPG=[0,1000,2200],GENC=600,MAXU=12;
const SEASONS=['Printemps','Été','Automne','Hiver'];
const GPROG=['taisho','yari','yari','yumi','yumi','kiba','teppo','yari','samu','kiba','samu','teppo','yari'];
let CS=null,csel=null,cmsg='',campB=null;
const mkU=list=>list.map(t=>({t,hp:1,xp:0}));
function garrisonList(l){return GPROG.slice(0,4+[1,2,3,5,7,9][l])}
function newCampaign(){
  const s={v:SAVE_V,cid:CD.id,sid:CSD.id,turn:0,koku:1500,prov:{},armies:[],rel:{},since:{},dipT:{},log:[CSD.log],nid:1,over:null};
  for(const k in PROV){const p=PROV[k];s.prov[k]={owner:p.clan,castle:p.lvl>=5?3:p.lvl>=3?2:1}}
  s.armies.push({id:s.nid++,owner:'joueur',prov:CSD.start,units:mkU(CSD.army),moved:false});
  for(const k in PROV){const p=PROV[k];if(p.clan==='joueur'){if(k!==CSD.start)s.armies.push({id:s.nid++,owner:'joueur',prov:k,units:mkU(['taisho','yari','yumi']),moved:false});continue}s.armies.push({id:s.nid++,owner:p.clan,prov:k,units:mkU(garrisonList(p.lvl)),moved:false});s.rel[p.clan]=CSD.war.includes(p.clan)?'guerre':CSD.allies.includes(p.clan)?'allie':'paix';s.since[p.clan]=0}
  return s;
}
/* sauvegardes : jamais d'écrasement silencieux. Une sauvegarde d'une ancienne carte est convertie
   (provinces ajoutées, retirées ou clans disparus) ; si la conversion échoue, l'original est mis de côté. */
const SAVE_V=3;let campNote='';
function migrateCamp(s){
  if(!s||typeof s!=='object'||!s.prov||!Array.isArray(s.armies))return null;
  if(s.v!==2&&s.v!==SAVE_V)return null;
  const notes=[];
  /* une campagne peut déclarer ses renommages : renamed:{ancienne_clé:'nouvelle_clé'} dans CAMPS */
  const ren=(CD&&CD.renamed)||{};for(const k in ren)if(s.prov[k]&&PROV[ren[k]]&&!s.prov[ren[k]]){s.prov[ren[k]]=s.prov[k];delete s.prov[k];for(const a of s.armies)if(a&&a.prov===k)a.prov=ren[k];notes.push('province renommée')}
  for(const k in s.prov)if(!PROV[k]){delete s.prov[k];notes.push('province retirée')}
  for(const k in PROV){if(!s.prov[k]){const p=PROV[k];s.prov[k]={owner:p.clan,castle:p.lvl>=5?3:p.lvl>=3?2:1};notes.push('province ajoutée')}
    const o=s.prov[k].owner;if(o!=='joueur'&&!CLANS[o])s.prov[k].owner=PROV[k].clan}
  s.armies=s.armies.filter(a=>a&&Array.isArray(a.units)&&(a.owner==='joueur'||CLANS[a.owner]));
  for(const a of s.armies)if(!PROV[a.prov]){const home=Object.keys(PROV).find(k=>s.prov[k].owner===a.owner);if(home)a.prov=home;else a.dead=1}
  s.armies=s.armies.filter(a=>!a.dead);
  for(const c in CLANS)if(c!=='joueur'){s.rel=s.rel||{};if(!s.rel[c])s.rel[c]='paix'}
  if(!Object.keys(PROV).some(k=>s.prov[k].owner==='joueur')&&!s.over)return null;
  if(notes.length)campNote='Sauvegarde mise à jour pour la nouvelle carte ('+[...new Set(notes)].join(', ')+').';
  s.v=SAVE_V;return s}
function loadCamp(){
  let raw=null;try{raw=localStorage.getItem(campKey())}catch(_){return null}
  if(!raw)return null;
  let s=null;try{s=migrateCamp(JSON.parse(raw))}catch(_){s=null}
  if(s)return s;
  try{localStorage.setItem(campKey()+'-ancienne-'+new Date().toISOString().slice(0,10),raw)}catch(_){}
  campNote='Ton ancienne sauvegarde ne correspond plus à cette campagne : elle est mise de côté (Règles › Sauvegardes › Exporter) et une nouvelle partie commence.';
  return null}
function saveCamp(){try{localStorage.setItem(campKey(),JSON.stringify(CS));localStorage.setItem('eb-last',JSON.stringify({cid:CD.id,sid:CSD.id}))}catch(_){}}
const hasSave=(cid,sid)=>{try{return!!localStorage.getItem(cid==='kyoto'?'eb-camp2':'eb-camp3-'+cid+'-'+sid)}catch(_){return false}};
const owned=c=>Object.keys(PROV).filter(k=>CS.prov[k].owner===c);
const armyAt=(k,c)=>CS.armies.find(a=>a.prov===k&&a.owner===c);
const armyStr=a=>a?a.units.reduce((s,u)=>s+u.hp*ST(u).hp*(1+u.xp*.1)*(ST(u).mel+(ST(u).arr||0)+(ST(u).chg||0)/3),0):0;
const clanStr=c=>CS.armies.filter(a=>a.owner===c).reduce((s,a)=>s+armyStr(a),0);
const income=k=>350+CS.prov[k].castle*150;
const seasonMul=t=>[1,1,1.5,.5][t%4];
function militia(k){const c=CS.prov[k].castle;return{id:-1,owner:'joueur',prov:k,units:mkU(['taisho',...Array(1+c).fill('yari'),...Array(c).fill('yumi')]),temp:true}}
function adjOwnedBy(k,c){return PROV[k].adj.some(a=>CS.prov[a].owner===c)}
function campLog(m){CS.log.unshift(m);CS.log=CS.log.slice(0,6)}
function endCampTurn(){
  const s=CS,season=s.turn%4,mine=owned('joueur');
  let inc=0;for(const k of mine)inc+=income(k);const up=s.armies.filter(a=>a.owner==='joueur').reduce((n,a)=>n+a.units.length,0)*20;
  const gain=Math.round(inc*seasonMul(s.turn))-up;s.koku+=gain;
  for(const a of s.armies){const home=s.prov[a.prov].owner===a.owner;for(const u of a.units)u.hp=Math.min(1,u.hp+(home?.15:.05));a.moved=false}
  const attacks=[];
  for(const c in CLANS){if(c==='joueur')continue;const provs=owned(c);if(!provs.length)continue;
    for(const k of provs){const a=armyAt(k,c);if(!a){s.armies.push({id:s.nid++,owner:c,prov:k,units:mkU(['taisho','yari','yumi']),moved:false});continue}if(s.turn%2===1&&a.units.length<garrisonList(Math.min(5,PROV[k].lvl+1)).length){const next=GPROG[a.units.length];if(next)a.units.push({t:next,hp:1,xp:0})}}
    s.since[c]=(s.since[c]||0)+1;
    const border=provs.filter(k=>adjOwnedBy(k,'joueur'));
    if(s.rel[c]==='paix'&&border.length&&s.turn>2&&R()<.1&&clanStr(c)>armyStr(armyAt(border[0],'joueur'))*1.2){s.rel[c]='guerre';s.since[c]=0;campLog(`${cap(CLANS[c].n)} te déclare la guerre !`)}
    if(s.rel[c]==='guerre'&&border.length&&R()<.35&&s.turn>1){const from=border[(R()*border.length)|0],ea=armyAt(from,c),targets=PROV[from].adj.filter(a=>s.prov[a].owner==='joueur'),to=targets[(R()*targets.length)|0];const def=armyAt(to,'joueur')||militia(to);if(ea&&armyStr(ea)>armyStr(def)*1.15)attacks.push({clan:c,from,to})}}
  campLog(`Fin de ${SEASONS[s.turn%4].toLowerCase()} ${yearStr(s.turn)} : ${gain>=0?'+':''}${gain} ${CD.cur}.`);s.turn++;
  s.pending=attacks.slice(0,2);saveCamp();
  csel=null;cmsg='';campMenu();
}
function campBattle(b){
  const p=PROV[b.prov],season=CS.turn%4,r=rng(CS.turn*97+b.prov.length*13+(b.type==='attack'?1:2));
  const weather=season===3?'neige':['clair','clair','pluie','brouillard'][r()*4|0],time=['jour','jour','crepuscule','nuit'][r()*4|0];
  const castle=CS.prov[b.prov].castle;campB=b;b.done=false;
  closeOv();startGame({mode:'campaign',fac:[CSD.fac,(CLANS[b.clan]||{fac:CSD.fac}).fac],map:'random',kind:p.k,seed:(r()*1e6)|0,weather,time,siege:castle>=2?{def:b.type==='attack'?1:0}:null,armies:[b.pa.units,b.ea.units],prov:b.prov});
}
function campResult(winner){
  const b=campB;if(!b||b.done)return'';b.done=true;const s=CS;
  for(const u of U)if(u.cu){if(u.dead)u.cu.hp=0;else{u.cu.hp=cl(u.hp/u.max,.05,1);if(u.side===winner)u.cu.xp=Math.min(3,(u.cu.xp||0)+1)}}
  for(const a of[b.pa,b.ea]){a.units=a.units.filter(u=>u.hp>0);if(a.units.length&&!a.units.some(u=>u.t==='taisho')&&!a.temp)a.units.unshift({t:'taisho',hp:.6,xp:0})}
  const clan=b.clan,pn=PROV[b.prov].n;let msg='';
  if(b.type==='attack'){
    if(winner===0){s.prov[b.prov].owner='joueur';s.armies=s.armies.filter(a=>a!==b.ea);b.pa.prov=b.prov;msg=`${pn} est conquise !`;
      if(!owned(clan).length){s.armies=s.armies.filter(a=>a.owner!==clan);msg+=` ${cap(CLANS[clan].n)} : anéanti.`}
      if(PROV[b.prov].final){s.over='win';msg+=' '+CSD.win}}
    else msg=`L’assaut sur ${pn} a échoué.`;
  }else{
    if(winner===0)msg=`${pn} a repoussé ${CLANS[clan].n}.`;
    else{s.prov[b.prov].owner=clan;s.armies=s.armies.filter(a=>!(a.owner==='joueur'&&a.prov===b.prov));s.armies.push({id:s.nid++,owner:clan,prov:b.prov,units:mkU(['taisho','yari','yumi']),moved:true});msg=`${pn} est tombée aux mains ${deN(CLANS[clan].n)}.`;if(!owned('joueur').length){s.over='lose';msg+=' Tu n’as plus de terres.'}}
  }
  s.armies=s.armies.filter(a=>a.units.length);campLog(msg);saveCamp();return`<p>${esc(msg)}</p>`;
}
function startAttack(army,k){
  const c=CS.prov[k].owner,ea=armyAt(k,c)||{id:-2,owner:c,prov:k,units:mkU(['taisho','yari']),temp:true};
  army.moved=true;campBattle({type:'attack',prov:k,clan:c,pa:army,ea});
}
function campAct(a,el){
  const s=CS;
  if(a==='endturn'){endCampTurn();return}
  if(a==='dip'){cmsg='dip';campMenu();return}
  if(a==='recruit'){const k=csel.id,t=el.dataset.t;let ar=armyAt(k,'joueur'),cost=COST[t]+(ar?0:GENC);if(s.koku<cost||s.prov[k].castle<NEEDC[t])return;if(ar&&ar.units.length>=MAXU+1){cmsg='Armée complète (12 régiments).';campMenu();return}
    if(!ar){ar={id:s.nid++,owner:'joueur',prov:k,units:mkU(['taisho']),moved:true};s.armies.push(ar)}ar.units.push({t,hp:1,xp:0});s.koku-=cost;cmsg=`${TY[t].n} recrutés.`;saveCamp();campMenu();return}
  if(a==='upgrade'){const k=csel.id,c=s.prov[k].castle;if(c>=3||s.koku<UPG[c])return;s.koku-=UPG[c];s.prov[k].castle++;cmsg='Château agrandi.';saveCamp();campMenu();return}
  if(a==='march'){const ar=s.armies.find(x=>x.id===+el.dataset.army),k=el.dataset.to;if(!ar||ar.moved)return;const c=s.prov[k].owner;
    if(c==='joueur'){const other=armyAt(k,'joueur');if(other){if(other.units.length+ar.units.length-1>MAXU+1){cmsg='Trop de régiments pour fusionner.';campMenu();return}other.units.push(...ar.units.filter(u=>u.t!=='taisho'));s.armies=s.armies.filter(x=>x!==ar);other.moved=true}else{ar.prov=k;ar.moved=true}saveCamp();csel={type:'prov',id:k};cmsg='';campMenu();return}
    if(s.rel[c]!=='guerre'){const was=s.rel[c];s.rel[c]='guerre';s.since[c]=0;campLog(`Tu déclares la guerre ${aN(CLANS[c].n)}.`);if(was==='allie')for(const o in s.rel)if(o!==c&&s.rel[o]==='allie'){s.rel[o]='paix';campLog(`Ta trahison refroidit ${CLANS[o].n}.`)}}
    saveCamp();startAttack(ar,k);return}
  if(a==='peace'||a==='ally'||a==='war'){const c=el.dataset.clan;if(s.dipT[c]===s.turn&&a!=='war'){cmsg='Une seule proposition par clan et par saison.';campMenu();return}s.dipT[c]=s.turn;
    if(a==='war'){s.rel[c]='guerre';s.since[c]=0;campLog(`Tu déclares la guerre ${aN(CLANS[c].n)}.`)}
    if(a==='peace'){const ok=clanStr('joueur')>clanStr(c)*1.2||R()<.3;if(ok){s.rel[c]='paix';s.since[c]=0}campLog(ok?`Paix signée avec ${CLANS[c].n}.`:`${cap(CLANS[c].n)} refuse la paix.`)}
    if(a==='ally'){const ok=(s.since[c]||0)>=3&&R()<.55;if(ok)s.rel[c]='allie';campLog(ok?`Alliance scellée avec ${CLANS[c].n}.`:`${cap(CLANS[c].n)} décline l’alliance.`)}
    saveCamp();campMenu();return}
  if(a==='defend'){const at=s.pending.shift(),pa=armyAt(at.to,'joueur')||militia(at.to),ea=armyAt(at.from,at.clan);saveCamp();if(!ea){campMenu();return}campBattle({type:'defense',prov:at.to,clan:at.clan,pa,ea});return}
  if(a==='newcamp'){if(el.dataset.arm){CS=newCampaign();saveCamp();csel=null;cmsg='';campMenu()}else{el.dataset.arm=1;el.textContent='Sûr ? Touche encore'}return}
}
function campChooser(){
  showOv(`<h1>Campagnes</h1><p>Chaque campagne suit une guerre de l’histoire. Choisis ton camp ; chaque camp garde sa propre sauvegarde.</p><div class="cchoose">${Object.entries(CAMPS).map(([cid,C])=>`<div class="cc"><div class="cchd"><b>${esc(C.title)}</b><small>${esc(C.era)}</small></div><p>${esc(C.blurb)}</p><div class="ccsides">${Object.entries(C.sides).map(([sid,S])=>{const F=FACTIONS[S.fac];return`<button data-a="campgo" data-cid="${cid}" data-sid="${sid}"><span class="sl fe">${facImg(S.fac)}</span><span><b>${esc(S.me)}</b><small>${hasSave(cid,sid)?'Reprendre la partie':'Nouvelle partie'}</small></span></button>`}).join('')}</div></div>`).join('')}</div><div class="row"><button data-a="main">Retour</button></div>`,'wide')}
function campMenu(){
  if(!CD){campChooser();return}
  if(facOf[0]!==CSD.fac||facOf[1]!==CSD.fac){if(inGame()&&cfg.mode!=='campaign'){ended=true;phase='end'}applyFactions(CSD.fac,CSD.fac)}
  if(!CS||CS.cid!==CD.id&&!(CD.id==='kyoto'&&!CS.cid)||CS.sid&&CS.sid!==CSD.id){CS=loadCamp()||newCampaign();saveCamp()}const s=CS,P=PROV;
  if(campNote){cmsg=campNote;campNote=''}
  if(s.over){showOv(`<div class="seal ${s.over==='win'?'sv':'sd'}">${s.over==='win'?'勝':'敗'}</div><h1>${s.over==='win'?esc(CSD.wt):'Défaite'}</h1><p>${s.over==='win'?esc(CSD.win)+' Après '+s.turn+' saisons de guerre.':'Toutes tes provinces sont perdues.'}</p><div class="row"><button data-a="campsel">Autres campagnes</button><button class="go" data-c="newcamp">Recommencer</button></div>`);return}
  if(s.pending&&s.pending.length){const at=s.pending[0];showOv(`<div class="seal sa">急</div><h1>${esc(cap(CLANS[at.clan].n))} attaque ${esc(P[at.to].n)}</h1><p>Une armée marche depuis ${esc(P[at.from].n)}. ${armyAt(at.to,'joueur')?'Ton armée sur place défendra la province.':'Aucune armée sur place : la garnison de la place forte se battra.'}</p><div class="row"><button class="go" data-c="defend">Défendre</button></div>`);return}
  const selArmy=csel&&csel.type==='army'?s.armies.find(a=>a.id===csel.id):null,targets=selArmy&&!selArmy.moved?P[selArmy.prov].adj:[];
  const lines=[];for(const k in P)for(const a of P[k].adj)if(k<a)lines.push(`<line x1="${P[k].x}" y1="${P[k].y}" x2="${P[a].x}" y2="${P[a].y}" stroke="#1b1a17" stroke-opacity=".3" stroke-width="2" stroke-dasharray="5 6"/>`);
  const nodes=Object.entries(P).map(([k,p])=>{const o=s.prov[k].owner,cc=CLANS[o].c,tg=targets.includes(k),selp=csel&&csel.type==='prov'&&csel.id===k;
    const rr=p.final?21:17,mon=monOf(o),lw=Math.max(56,p.n.length*10+18),lv=s.prov[k].castle;
    return`<g class="${tg?'tgt':''}" data-prov="${k}" style="cursor:pointer">${p.k==='montagne'?`<g transform="translate(${p.x-54} ${p.y+4}) scale(.55)" aria-hidden="true"><path d="M-40 30L0-30 40 30Z" fill="#3F7A5A" stroke="#1b1a17" stroke-width="3"/><path d="M-10 30L22-16 54 30Z" fill="#5E8C55" stroke="#1b1a17" stroke-width="3"/></g>`:''}${tg?`<circle class="ring" cx="${p.x}" cy="${p.y}" r="${rr+12}" fill="none" stroke="${o==='joueur'?'#1f3a6e':'#c2362b'}" stroke-width="4"/>`:''}<circle cx="${p.x}" cy="${p.y}" r="${rr+6}" fill="url(#eb-gl)" stroke="${selp?'#c2362b':'#1b1a17'}" stroke-width="${selp?4:2.5}"/><circle cx="${p.x}" cy="${p.y}" r="${rr}" fill="${cc}" stroke="#1b1a17" stroke-width="2"/><text x="${p.x}" y="${p.y+6}" text-anchor="middle" font-size="${isKanji(mon)?17:16}" font-weight="600" fill="#F6EBD3" font-family="Shippori Mincho B1">${mon}</text>${Array.from({length:lv},(_,i)=>`<circle cx="${p.x-(lv-1)*4+i*8}" cy="${p.y-rr-11}" r="3" fill="#F6EBD3" stroke="#1b1a17" stroke-width="1.5"/>`).join('')}<rect x="${p.x-lw/2}" y="${p.y+rr+9}" width="${lw}" height="24" fill="#F1E8D4" stroke="#1b1a17" stroke-width="1.5"/><text x="${p.x}" y="${p.y+rr+27}" text-anchor="middle" font-size="17" fill="#1b1a17" font-family="Yuji Syuku, Shippori Mincho B1">${esc(p.n)}</text></g>`}).join('');
  const armies=s.armies.filter(a=>a.owner==='joueur').map(a=>{const p=P[a.prov],sl=selArmy===a;return`<g data-army="${a.id}" style="cursor:pointer"><rect x="${p.x+14}" y="${p.y-46}" width="34" height="22" rx="4" fill="${a.moved?'#8a8f9c':'#1f3a6e'}" stroke="${sl?'#d8a530':'#ede3cc'}" stroke-width="${sl?4:2}"/><text x="${p.x+31}" y="${p.y-30}" text-anchor="middle" font-size="15" font-weight="700" fill="#ede3cc">${a.units.length}</text><line x1="${p.x+14}" y1="${p.y-46}" x2="${p.x+14}" y2="${p.y-14}" stroke="#1b1a17" stroke-width="2.5"/></g>`}).join('');
  const inc=owned('joueur').reduce((n,k)=>n+income(k),0),up=s.armies.filter(a=>a.owner==='joueur').reduce((n,a)=>n+a.units.length,0)*20;
  let panel='';
  if(cmsg==='dip'){panel=`<h3>Diplomatie</h3><div class="dip">${Object.keys(CLANS).filter(c=>c!=='joueur'&&owned(c).length).map(c=>{const r=s.rel[c];return`<div><span><b style="color:${CLANS[c].c}">●</b> ${esc(cap(CLANS[c].n))} — ${r==='guerre'?'guerre':r==='allie'?'alliance':'paix'}</span>${r==='guerre'?`<button data-c="peace" data-clan="${c}">Proposer la paix</button>`:''}${r==='paix'?`<button data-c="ally" data-clan="${c}">Alliance</button><button data-c="war" data-clan="${c}">Guerre</button>`:''}</div>`}).join('')}</div><button data-c="back">Retour</button>`}
  else if(selArmy){panel=`<h3>Armée (${selArmy.units.length} régiments)</h3><div class="ulist">${selArmy.units.map(u=>`<div>${pimg(u.t)}<span>${ST(u).n}${u.xp?' '+'★'.repeat(u.xp):''}</span><span><i style="width:${Math.round(u.hp*100)}%"></i></span></div>`).join('')}</div>
    <p>${selArmy.moved?'Cette armée a déjà agi cette saison.':'Touche une province entourée pour marcher dessus.'}</p>${targets.map(k=>{const o=s.prov[k].owner;return o==='joueur'?`<button data-c="march" data-army="${selArmy.id}" data-to="${k}">Rejoindre ${esc(P[k].n)}</button>`:`<button class="go" data-c="march" data-army="${selArmy.id}" data-to="${k}">Attaquer ${esc(P[k].n)}${s.rel[o]!=='guerre'?' (déclare la guerre)':''}</button>`}).join('')}`}
  else if(csel&&csel.type==='prov'){const k=csel.id,p=P[k],pr=s.prov[k],o=pr.owner,ga=armyAt(k,o);
    panel=`<h3>${esc(p.n)}</h3><p>${o==='joueur'?'Ton domaine':esc(cap(CLANS[o].n))+' · '+(s.rel[o]==='guerre'?'en guerre':s.rel[o]==='allie'?'allié':'en paix')}</p><p>Place forte niveau ${pr.castle} · revenu ${income(k)} ${CD.cur} · terrain ${KINDS[p.k]}</p>${o!=='joueur'?`<p>Garnison : ${ga?ga.units.length:0} régiments${pr.castle>=2?' derrière des murailles (siège)':''}.</p>`:''}${p.final?`<p><b>${esc(CSD.hint)}</b></p>`:''}
    ${o==='joueur'?`<h3 style="font-size:17px">Recruter</h3><div class="rec">${Object.keys(COST).map(t=>{const ar=armyAt(k,'joueur'),c=COST[t]+(ar?0:GENC),ok=pr.castle>=NEEDC[t]&&s.koku>=c;return`<button data-c="recruit" data-t="${t}" ${ok?'':'disabled'}>${pimg(t)}<span>${TY[t].n} · ${c}${pr.castle<NEEDC[t]?' (château '+NEEDC[t]+')':''}</span></button>`}).join('')}</div>${armyAt(k,'joueur')?'':'<small>Pas d’armée ici : le premier recrutement lève une armée avec son général (+600).</small>'}${pr.castle<3?`<button data-c="upgrade" ${s.koku>=UPG[pr.castle]?'':'disabled'}>Agrandir la place forte · ${UPG[pr.castle]} ${CD.cur}</button>`:''}`:''}`}
  else panel=`<h3>Tes ordres</h3><p>${esc(CSD.hint)}</p><p>Touche une de tes armées (drapeau bleu) pour la faire marcher, ou une province pour recruter et bâtir.</p>`;
  showOv(`<div class="cbar"><b>${esc(CD.title)}</b><span>${esc(CSD.me)}</span><span>${SEASONS[s.turn%4]} ${yearStr(s.turn)}</span><span><b>${s.koku}</b> ${CD.cur} (${inc*seasonMul(s.turn)-up>=0?'+':''}${Math.round(inc*seasonMul(s.turn)-up)} par saison)</span><span>${owned('joueur').length}/${Object.keys(P).length} provinces</span></div>
  <div class="camp"><svg viewBox="0 0 1000 640" role="img" aria-label="Carte de la campagne"><style>.land{fill:${s.turn%4===3?'#f4f2ee':'url(#eb-wa)'};stroke:#1b1a17;stroke-width:3}</style><rect width="1000" height="640" fill="url(#eb-sg)"/>
  ${CD.map}
  <g font-family="Yuji Syuku, Shippori Mincho B1" font-size="24" fill="#F6EBD3">${CD.labels.map(l=>`<text x="${l[0]}" y="${l[1]}">${l[2]}</text>`).join('')}</g>
  ${lines}${nodes}${armies}</svg>
  <div class="pinfo">${cmsg&&cmsg!=='dip'?`<p class="log"><b>${esc(cmsg)}</b></p>`:''}${panel}<h3 style="font-size:17px">Chroniques</h3>${s.log.slice(0,4).map(l=>`<p class="log">${esc(l)}</p>`).join('')}<button class="q restart" data-c="newcamp">Recommencer la campagne</button></div></div>
  <div class="row"><button data-a="main">Menu</button><button data-a="campsel">Campagnes</button><button data-c="dip">Diplomatie</button><button class="go" data-c="endturn" style="flex:2">Fin de la saison</button></div>`,true);
}
