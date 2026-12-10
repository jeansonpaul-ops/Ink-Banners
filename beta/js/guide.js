/* Ink & Banners — guide du joueur : première bataille guidée, conseils de situation (une fois chacun),
   retours pendant le tracé (terrain, pronostic de combat) et moral qui flanche.
   Scripts classiques chargés dans l’ordre par index.html : ils partagent leurs constantes globales. */

/* ---------- conseils de situation : chacun ne s'affiche qu'une fois ---------- */
const TIPS=(()=>{try{return new Set(JSON.parse(localStorage.getItem('eb-tips')||'[]'))}catch(_){return new Set()}})();
function tip(key,txt){if(TIPS.has(key)||cfg.tuto)return;TIPS.add(key);try{localStorage.setItem('eb-tips',JSON.stringify([...TIPS]))}catch(_){}qNote=txt;qNoteT=T+8;ovDirty=true}
function tipsCheck(){
  if(flow!=='rt'||!started||ended)return;
  const mine=alive(mySide),foes=alive(1-mySide);
  if(mine.some(u=>u.t==='yari'&&u.form!=='carre'&&!u.en.length&&foes.some(e=>horse(e)&&!e.rout&&D(e,u)<280)))tip('carre','La cavalerie ennemie approche : choisis tes piquiers et passe-les en Carré pour briser sa charge.');
  if(mine.some(u=>ranged(u.t)&&u.ammo===0))tip('ammo','Un régiment de tireurs n’a plus de munitions : envoie-le au contact d’une cible faible ou garde-le en réserve.');
  if(mine.some(u=>!u.rout&&u.mor<30))tip('shaky','Un régiment vacille (sa carte clignote en ambre) : rapproche ton général ou retire-le du combat avant qu’il ne fuie.');
}

/* ---------- première bataille guidée ---------- */
const TUTO=[
  {t:'Trace un chemin au stylet en partant d’un de tes régiments (drapeau bleu).',ok:()=>alive(mySide).some(u=>u.path.length)},
  {t:'Touche un régiment ennemi (drapeau rouge) : le régiment choisi va l’attaquer. Le pronostic s’affiche sous ta plume.',ok:()=>alive(mySide).some(u=>u.target)},
  {t:'Touche « Commencer la bataille », en haut à droite.',ok:()=>started,hl:'#bGo'},
  {t:'La cavalerie ennemie va charger : choisis tes piquiers et passe-les en Carré.',ok:()=>alive(mySide).some(u=>u.t==='yari'&&u.form==='carre'),skip:()=>btime>90},
  {t:'Si un régiment fuit, touche ton général puis « Ralliement ». Sinon, mène la bataille jusqu’au bout.',ok:()=>{const g=generalOf(mySide);return!!g&&g.ab.rally>0},skip:()=>ended}];
let tutoI=0;
const tutoDone=()=>{try{return localStorage.getItem('eb-tuto-done')==='1'}catch(_){return false}};
const tutoCard=()=>`<button class="tuto-c" data-a="tuto"><span class="sl fe">${facImg('japon')}</span><span><b>Première bataille ? Suis le guide</b><small>Cinq étapes, contre une petite troupe mongole : tracer, attaquer, lancer la bataille, former le carré, rallier.</small></span></button>`;
function startTuto(){tutoI=0;closeOv();startGame({fac:['japon','mongols'],mode:'ai',map:'classic',seed:11,weather:'clair',time:'jour',tuto:true,level:0,ail:0,
  armies:[mkU(['taisho','yari','yari','yumi','kiba']),mkU(['taisho','samu','yari','kiba','kiba'])]})}
function tutoNote(){
  if(!cfg||!cfg.tuto)return null;
  while(tutoI<TUTO.length&&(TUTO[tutoI].ok()||(TUTO[tutoI].skip&&TUTO[tutoI].skip())))tutoI++;
  document.querySelectorAll('.tuto-hl').forEach(e=>e.classList.remove('tuto-hl'));
  if(ended)tutoI=TUTO.length;
  if(tutoI>=TUTO.length){try{localStorage.setItem('eb-tuto-done','1')}catch(_){}return ended?null:'Bataille guidée terminée. Le reste est à toi.'}
  const s=TUTO[tutoI];if(s.hl){const e=$(s.hl);if(e)e.classList.add('tuto-hl')}
  return`<b>Étape ${tutoI+1} / ${TUTO.length}</b> · ${s.t}`}

/* ---------- pronostic d'un combat ---------- */
function odds(u,e,from){
  const Yu=ST(u),Ye=ST(e),a={x:from.x,y:from.y},fm=flankMul(a,e),hillU=onHill(a.x,a.y)&&!onHill(e.x,e.y),hillE=onHill(e.x,e.y)&&!onHill(a.x,a.y);
  const why=[];
  let mu=fm*(1+u.rank*.1)*fatMel(u),me=(1+e.rank*.1)*fatMel(e);
  if(u.t==='yari'&&horse(e)){mu*=2;why.push([2,'piques contre cavaliers'])}
  if(e.t==='yari'&&horse(u)&&fm===1){me*=2;why.push([.5,'cavaliers contre piques'])}
  if(ranged(e.t)){mu*=1.3;why.push([1.3,'tireurs au contact'])}
  if(ranged(u.t)){me*=1.3;why.push([.77,'tes tireurs au contact'])}
  if(fm>=2)why.push([fm,'attaque de dos']);else if(fm>1)why.push([fm,'attaque de flanc']);
  if(hillU){mu*=1.25;why.push([1.25,'depuis la colline'])}
  if(hillE){me*=1.25;why.push([.8,'l’ennemi tient la colline'])}
  if(inRiver(e.x,e.y)){mu*=1.25;why.push([1.25,'ennemi dans la rivière'])}
  if(e.form==='disperse'){mu*=1.3}
  const chg=Yu.chg&&!(e.t==='yari'&&fm===1)&&e.form!=='carre'?Yu.chg*fm*.7*str(u):0;if(chg)why.push([1.2,'charge']);
  if(Yu.chg&&e.form==='carre')why.push([.6,'carré contre la charge']);
  const ku=Yu.mel*str(u)*mu,ke=Ye.mel*str(e)*me,tU=Math.max(.1,e.hp-chg)/ku,tE=u.hp/ke,r=tE/tU;
  const w=r>1.6?'Avantage net':r>1.15?'Avantage':r>.87?'Combat égal':r>.6?'Désavantage':'Mauvaise idée';
  why.sort((x,y)=>Math.abs(Math.log(y[0]))-Math.abs(Math.log(x[0])));
  return{w,r,why:why.length?why[0][1]:'',c:r>1.15?'#2f5a2a':r>.87?'#5a4632':'#8a2a24'}}

/* ---------- retours pendant le tracé : terrain traversé, pronostic si la plume est sur un ennemi ---------- */
function pathNotes(pts){
  const n=[],end=pts[pts.length-1];
  if(pts.some(q=>inRiver(q.x,q.y)))n.push('Traverse la rivière : lent, vulnérable');
  if(inForest(end.x,end.y))n.push('Forêt : lent, à couvert des tirs');
  else if(onHill(end.x,end.y))n.push('Colline : +25 % au combat');
  else if(inPaddy(end.x,end.y))n.push('Rizière : lent');
  return n}
function drawTip(sp){
  const el=$('#dtip');if(!drawing||!drawing.u||drawing.len<30){el.classList.remove('on');return}
  const P=drawing.pts,end=P[P.length-1],en=pick(end,1-mySide);let h='';
  if(en&&en.vis){const from=P.length>2?P[P.length-3]:{x:drawing.u.x,y:drawing.u.y},o=odds(drawing.u,en,from);h=`<b style="color:${o.c}">${o.w}</b>${o.why?' · '+o.why:''}`;if(P.some(q=>inRiver(q.x,q.y)))h+='<br>Traverse la rivière : lent, vulnérable'}
  else{const n=pathNotes(P);if(n.length)h=n.join('<br>')}
  if(!h){el.classList.remove('on');return}
  if(el.innerHTML!==h)el.innerHTML=h;el.style.transform=`translate(${Math.round(sp.x+18)}px,${Math.round(sp.y-44)}px)`;el.classList.add('on')}
function oddsFloat(u,en,from){if(!u||!en||net)return;const o=odds(u,en,from||u);float(u,o.w+(o.why?' · '+o.why:''),o.c)}
