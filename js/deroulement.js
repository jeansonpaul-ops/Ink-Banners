/* Ink & Banners — déroulement de la bataille, fin et chronique.
   Scripts classiques chargés dans l’ordre par index.html : ils partagent leurs constantes globales. */
/* ---------- déroulement ---------- */
function goLabel(){if(flow==='rt')return!started?'Commencer la bataille':paused?'Reprendre':'Pause';if(phase!=='plan')return'Lancer le tour';if(cfg.mode==='hot')return planSide===0?'Ordres donnés →':'Lancer le tour';if(cfg.mode==='online')return net&&net.myReady?'En attente…':'Prêt';return'Lancer le tour'}
function launchRun(){phase='run';turnT=0;sel=null;drawing=null;ovDirty=true;SFX.taiko();if(cfg.mode==='hot')viewSide=-1;hud()}
function goPressed(){
  if(flow==='rt'){if(ended)return;if(!started){started=true;paused=false;SFX.taiko();ai(1);bigBanner('La bataille commence',mySide?'#c2362b':'#1f3a6e');if(!RM())animTo({dist:cam.dist*.9,pitch:cl(cam.pitch-.06,.5,1.45)})}else paused=!paused;hud();return}
  if(phase!=='plan')return;
  if(cfg.mode==='hot'){if(planSide===0){planSide=1;mySide=1;sel=null;passDevice(1)}else launchRun();return}
  if(cfg.mode==='online'){if(!net||net.myReady)return;net.myReady=true;if(net.host)tryHostLaunch();else sendOrders();hud();return}
}
function endTurn(){phase='plan';turn++;ovDirty=true;if(net)net.myReady=false;if(cfg.mode==='hot'){planSide=0;mySide=0;viewSide=0;passDevice(0)}hud();checkEnd()}
function checkEnd(){
  if(ended)return true;const C=TER.castle;
  if(C&&C.cap>=CAPT){finish(1-C.def,'Le donjon est pris !');return true}
  if(C&&flow==='rt'&&btime>=600){finish(C.def,'Le temps est écoulé : le château tient.');return true}
  for(const s of[0,1]){const a=active(s);if(a.length===1&&a[0].t==='taisho'&&active(1-s).length>=2)rout(a[0])}
  const p=active(0).length,e=active(1).length;if(p&&e)return false;
  finish(p>0?0:1);return true;
}
function finish(winner,why){
  ended=true;phase='end';paused=true;const win=winner===mySide||cfg.mode==='hot';SFX.gong(winner===mySide);hud();
  let extra='';if(cfg.mode==='campaign')extra=campResult(winner);
  const who=cfg.mode==='hot'?(winner===0?'Le clan Indigo l’emporte':'Le clan Vermillon l’emporte'):win?'Victoire':'Défaite';
  /* page de chronique : sceau, une phrase de chroniqueur, registre des deux armées */
  const nm=sd=>cfg.mode==='hot'?(sd?'Clan Vermillon':'Clan Indigo'):sd===mySide?'Ton armée':'L’ennemi',fac=sd=>(FACTIONS[facOf[sd]]||FACTIONS.japon).n;
  const full=u=>ST(u).cols*ST(u).rows,men=sd=>U.filter(u=>u.side===sd),eng=sd=>men(sd).reduce((t,u)=>t+full(u),0),left=sd=>men(sd).reduce((t,u)=>t+(u.dead?0:u.n),0);
  const me=cfg.mode==='hot'?0:mySide,fo=1-me,lostMe=eng(me)-left(me),lostFo=eng(fo)-left(fo),dur=flow==='rt'?'Après '+(btime>=60?Math.floor(btime/60)+' min '+String(Math.floor(btime%60)).padStart(2,'0')+' s':Math.floor(btime)+' s')+' de combat':'Après '+turn+' tours';
  const wn=cfg.mode==='hot'?(winner?'le clan Vermillon':'le clan Indigo'):winner===mySide?'ton armée':'l’ennemi',sides=cfg.mode==='hot'?['chez les Indigo','chez les Vermillon']:['de ton côté','chez l’ennemi'];
  const chron=`${dur}, ${wn} tient le terrain. ${lostMe} hommes sont tombés ${sides[0]}, ${lostFo} ${sides[1]}.`;
  const led=sd=>`<section><h2>${facImg(facOf[sd])}${nm(sd)} <small>${fac(sd)}</small></h2><p class="tot"><b>${eng(sd)}</b> engagés · <b>${eng(sd)-left(sd)}</b> tombés</p><ul>${men(sd).map(u=>{const st=u.dead?'Anéanti':u.fled?'En fuite':u.rout?'En déroute':'Tient';return`<li class="${u.dead||u.fled?'lost':''}">${badgeU(u.t,u.side)}<span class="ln">${ST(u).n}</span><span class="lc"><b>${u.dead?0:u.n}</b>/${full(u)}</span><em class="${u.rout&&!u.dead&&!u.fled?'r':''}">${st}</em></li>`}).join('')}</ul></section>`;
  const finHtml=`<div class="seal stamp ${win?'sv':'sd'}">${win?'勝':'敗'}</div><h1>${who}</h1>${why?`<p class="why">${why}</p>`:''}<p class="chr">${chron}</p><div class="led">${led(me)}${led(fo)}</div>${extra}<div class="row">${cfg.mode==='campaign'?'<button class="go" data-a="camp">Retour à la campagne</button>':cfg.mode==='online'?'<button class="go" data-a="main">Menu</button>':'<button class="go" data-a="again">Rejouer</button><button data-a="main">Menu</button>'}</div>`;
  /* un temps de silence sur le champ de bataille, la caméra recule, puis la chronique monte */
  if(RM()||$('#ov').classList.contains('on'))showOv(finHtml,'fin');else{const tk=ovTok;sel=null;grp=[];animTo({dist:Math.min(2600,cam.dist*1.2),pitch:cl(cam.pitch+.12,.4,1.45)});setTimeout(()=>{if(tk===ovTok&&ended)showOv(finHtml,'fin')},1100)}
}
