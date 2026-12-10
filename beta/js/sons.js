/* Ink & Banners — sons synthétisés.
   Scripts classiques chargés dans l’ordre par index.html : ils partagent leurs constantes globales. */
/* ---------- sons synthétisés ---------- */
let ac=null,noiseBuf=null,rainSnd=null;const lastS={};
function audio(){if(!sound)return null;try{if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();noiseBuf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=R()*2-1}if(ac.state==='suspended')ac.resume();return ac}catch(_){return null}}
function env(a,t,peak,dur){const gn=a.createGain();gn.gain.setValueAtTime(.0001,t);gn.gain.exponentialRampToValueAtTime(peak,t+.008);gn.gain.exponentialRampToValueAtTime(.0001,t+dur);gn.connect(a.destination);return gn}
function noise(a,t,dur,type,f,q,peak){const n=a.createBufferSource();n.buffer=noiseBuf;const fl=a.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;n.connect(fl).connect(env(a,t,peak,dur));n.start(t,R()*.5);n.stop(t+dur+.05)}
function osc(a,t,f1,f2,dur,type,peak){const o=a.createOscillator();o.type=type;o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+dur);o.connect(env(a,t,peak,dur));o.start(t);o.stop(t+dur+.05)}
function throttle(k,ms){const n=performance.now();if(lastS[k]&&n-lastS[k]<ms)return false;lastS[k]=n;return true}
const SFX={
  taiko(){const a=audio();if(!a)return;const t=a.currentTime;[0,.32,.64,.8].forEach((d,i)=>{osc(a,t+d,i===3?95:75,42,.55,'sine',.5);noise(a,t+d,.08,'lowpass',900,.7,.25)})},
  clash(){const a=audio();if(!a||!throttle('c',140))return;const t=a.currentTime;noise(a,t,.12,'bandpass',2600+R()*1500,4,.12);osc(a,t,1500+R()*900,900,.09,'square',.025)},
  volley(){const a=audio();if(!a||!throttle('v',350))return;noise(a,a.currentTime,.45,'highpass',2500,.8,.06)},
  bang(){const a=audio();if(!a||!throttle('b',120))return;const t=a.currentTime;for(let i=0;i<4;i++){noise(a,t+i*.05+R()*.04,.35,'lowpass',1400,.7,.35);noise(a,t+i*.05,.05,'highpass',3000,.7,.2)}},
  charge(){const a=audio();if(!a||!throttle('h',600))return;const t=a.currentTime;noise(a,t,1.1,'lowpass',220,.8,.45);osc(a,t,60,38,.6,'sine',.4)},
  fall(){const a=audio();if(!a||!throttle('f',90))return;noise(a,a.currentTime,.1,'lowpass',500,1,.08)},
  horn(){const a=audio();if(!a||!throttle('o',1500))return;const t=a.currentTime;osc(a,t,196,190,1.2,'sawtooth',.06);osc(a,t,294,290,1.2,'triangle',.05)},
  shout(){const a=audio();if(!a)return;const t=a.currentTime;for(let i=0;i<6;i++)osc(a,t+i*.03,180+R()*120,140+R()*60,.6,'sawtooth',.03);noise(a,t,.6,'bandpass',700,1.5,.12)},
  gate(){const a=audio();if(!a)return;const t=a.currentTime;noise(a,t,1.4,'lowpass',300,.7,.6);osc(a,t,80,30,1,'sine',.4)},
  gong(win){const a=audio();if(!a)return;const t=a.currentTime,b=win?110:82;osc(a,t,b,b*.98,3.5,'sine',.35);osc(a,t,b*2.76,b*2.7,2.4,'sine',.08);osc(a,t,b*5.4,b*5.3,1.2,'sine',.03)}};
function rainSound(on){try{if(rainSnd){rainSnd.stop();rainSnd=null}if(!on)return;const a=audio();if(!a)return;const n=a.createBufferSource();n.buffer=noiseBuf;n.loop=true;const f=a.createBiquadFilter();f.type='highpass';f.frequency.value=1800;const g=a.createGain();g.gain.value=.035;n.connect(f).connect(g).connect(a.destination);n.start();rainSnd=n}catch(_){}}
