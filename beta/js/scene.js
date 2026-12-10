/* Ink & Banners — textures 2D et scène 3D (monde, château, décors).
   Scripts classiques chargés dans l’ordre par index.html : ils partagent leurs constantes globales. */
/* ---------- textures 2D ---------- */
function load(n,src){return new Promise(r=>{const i=new Image();i.onload=()=>{IMG[n]=i;r()};i.onerror=()=>r();i.src=src})}
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function tint(img,col){const c=canvas(img.width,img.height),x=c.getContext('2d');x.fillStyle=col;x.fillRect(0,0,c.width,c.height);x.globalCompositeOperation='destination-in';x.drawImage(img,0,0);return c}
function pattern(ctx,src,scale){const p=ctx.createPattern(src,'repeat');try{p.setTransform(new DOMMatrix().scale(scale))}catch(_){}return p}
function smooth(x,p){x.beginPath();x.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length-1;i++){const mx=(p[i][0]+p[i+1][0])/2,my=(p[i][1]+p[i+1][1])/2;x.quadraticCurveTo(p[i][0],p[i][1],mx,my)}const l=p[p.length-1];x.lineTo(l[0],l[1])}
function label(b,t,x,y,sz=26){b.font=`600 ${sz}px "Shippori Mincho B1","Hiragino Mincho ProN",serif`;b.textAlign='center';b.lineWidth=6;b.strokeStyle='rgba(237,227,204,.85)';b.strokeText(t,x,y);b.fillStyle='rgba(48,36,22,.88)';b.fillText(t,x,y)}
function mkSplat(seed){const r=rng(seed),c=canvas(96,96),x=c.getContext('2d');x.translate(48,48);x.fillStyle='#1b1a17';x.strokeStyle='#1b1a17';
  for(let i=0;i<7;i++){x.beginPath();x.arc((r()-.5)*14,(r()-.5)*14,6+r()*9,0,7);x.fill()}
  for(let i=0;i<18;i++){const a=r()*6.3,d=16+r()*28,s=.8+r()*3;x.beginPath();x.arc(Math.cos(a)*d,Math.sin(a)*d,s,0,7);x.fill();if(r()<.4){x.lineWidth=s*.8;x.beginPath();x.moveTo(Math.cos(a)*10,Math.sin(a)*10);x.lineTo(Math.cos(a)*d,Math.sin(a)*d);x.stroke()}}return c}
function softDot(){const c=canvas(64,64),x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return c}
let SPLAT=[];
function paintGround(){
  const c=canvas(WW*GK,WH*GK),b=c.getContext('2d'),r=rng(11);b.scale(GK,GK);
  b.fillStyle=IMG.washi?pattern(b,IMG.washi,.9):'#ede3cc';b.fillRect(0,0,WW,WH);
  const brushInk=IMG.brush?pattern(b,tint(IMG.brush,'#1b1a17'),.35):'#1b1a17';
  for(const p of TER.paddies){b.fillStyle='rgba(110,145,140,.28)';b.fillRect(p.x,p.y,p.w,p.h);b.strokeStyle='rgba(60,50,30,.6)';b.lineWidth=3;for(let i=0;i<=3;i++){b.beginPath();b.moveTo(p.x+p.w*i/3,p.y);b.lineTo(p.x+p.w*i/3,p.y+p.h);b.stroke()}for(let j=0;j<=2;j++){b.beginPath();b.moveTo(p.x,p.y+p.h*j/2);b.lineTo(p.x+p.w,p.y+p.h*j/2);b.stroke()}
    b.strokeStyle='rgba(50,85,40,.7)';b.lineWidth=1.4;for(let y=p.y+10;y<p.y+p.h-6;y+=11)for(let x=p.x+8+(Math.round(y)%22<11?5:0);x<p.x+p.w-6;x+=11){b.beginPath();b.moveTo(x-2,y+3);b.lineTo(x,y-3);b.moveTo(x+2,y+3);b.lineTo(x,y-3);b.stroke()}}
  b.lineCap=b.lineJoin='round';if(TER.road){smooth(b,TER.road);b.strokeStyle='rgba(150,118,78,.3)';b.lineWidth=30;b.stroke();b.setLineDash([3,11]);b.strokeStyle='rgba(60,45,30,.5)';b.lineWidth=2;b.stroke();b.setLineDash([])}
  if(TER.river){smooth(b,TER.river);b.strokeStyle='rgba(27,26,23,.7)';b.lineWidth=92;b.stroke();b.strokeStyle='#8f8a74';b.lineWidth=86;b.stroke();b.strokeStyle='rgba(60,80,85,.6)';b.lineWidth=60;b.stroke()}
  for(const f of TER.forests){b.fillStyle='rgba(55,75,45,.22)';b.beginPath();b.arc(f.x,f.y,f.r+10,0,7);b.fill();b.fillStyle='rgba(40,55,35,.18)';for(let i=0;i<40;i++){const a=r()*6.3,d=Math.sqrt(r())*f.r;b.beginPath();b.arc(f.x+Math.cos(a)*d,f.y+Math.sin(a)*d,4+r()*7,0,7);b.fill()}}
  for(const H of TER.hills){const wob=(k,amp)=>{b.beginPath();for(let i=0;i<=72;i++){const a=i/72*6.2832,f=1+amp*(Math.sin(a*3+k*1.7)*.6+Math.sin(a*5+k)*.4),px=H.x+k*7+Math.cos(a)*H.rx*1.25*(1-k*.2)*f,py=H.y-k*6+Math.sin(a)*H.ry*1.25*(1-k*.2)*f;i?b.lineTo(px,py):b.moveTo(px,py)}b.closePath()};
    for(let k=0;k<5;k++){wob(k,.06);b.strokeStyle=`rgba(40,30,18,${.55-k*.07})`;b.lineWidth=2.6-k*.3;b.stroke();b.globalAlpha=.3;b.strokeStyle=brushInk;b.lineWidth=7-k;b.stroke();b.globalAlpha=1}}
  const Hm=TER.hamlet;if(Hm){b.fillStyle='rgba(150,120,80,.2)';b.beginPath();b.arc(Hm.x,Hm.y,Hm.r+10,0,7);b.fill()}
  const C=TER.castle;if(C){b.fillStyle='rgba(170,160,140,.45)';b.fillRect(C.x0,C.y0,C.x1-C.x0,C.y1-C.y0);b.strokeStyle='rgba(27,26,23,.5)';b.lineWidth=2;b.setLineDash([4,6]);b.beginPath();b.arc(C.cx,C.cy,90,0,7);b.stroke();b.setLineDash([]);label(b,'Château',C.cx,C.y0-40,28)}
  if(cfg.weather==='neige'){b.fillStyle='rgba(250,250,252,.62)';b.fillRect(0,0,WW,WH);if(TER.river){smooth(b,TER.river);b.strokeStyle='rgba(60,80,95,.55)';b.lineWidth=60;b.stroke()}}
  for(const p of TER.paddies)label(b,'Rizière',p.x+p.w/2,p.y+p.h+30>WH-34?p.y-14:p.y+p.h+30,22);
  for(const H of TER.hills)label(b,'Colline',H.x-30,Math.max(50,H.y-H.ry*1.25-16));
  if(Hm)label(b,'Hameau',Hm.x+30,Hm.y-Hm.r-16);
  for(const f of TER.fords)label(b,f.n,f.x+78,f.y+(f.bridge?62:8),22);
  if(TER.river){const p=TER.river[3];label(b,'Rivière',p[0]+72,p[1]+20,22)}
  for(const f of TER.forests)label(b,'Forêt',f.x,Math.min(WH-30,f.y+f.r+36));
  const vg=b.createRadialGradient(WW/2,WH/2,WH*.42,WW/2,WH/2,WW*.78);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(90,60,30,.3)');b.fillStyle=vg;b.fillRect(0,0,WW,WH);
  b.strokeStyle='#1b1a17';b.lineWidth=6;b.strokeRect(8,8,WW-16,WH-16);b.lineWidth=1.5;b.strokeRect(20,20,WW-40,WH-40);
  b.save();b.translate(WW-78,74);b.rotate(.05);b.fillStyle='rgba(194,54,43,.9)';b.fillRect(-30,-30,60,60);b.fillStyle='#f3e9d6';const sl=FACTIONS[facOf[0]].seal;b.font=`600 ${sl.length>2?17:38}px "Shippori Mincho B1","Hiragino Mincho ProN",serif`;b.textAlign='center';b.fillText(sl,0,sl.length>2?6:13);b.restore();
  return c;
}

/* ---------- scène 3D ---------- */
let birds,birdOn=true,chimT=0,renderer,scene,camera,hemi,sun,world=null,overlay,ovCan,ovCtx,ovTex,stains,stCtx,waterTex=null,M={},DEAD={},arrowMesh,pool=[],mists=[],rain,snow,dotTex,glowTex,gateDoor=null,gateBar=null,plazaFlag=null;
const V3=THREE.Vector3,mA=new THREE.Matrix4(),mB=new THREE.Matrix4(),mC=new THREE.Matrix4(),mR=new THREE.Matrix4(),qA=new THREE.Quaternion(),eA=new THREE.Euler(),vA=new V3(),one=new V3(1,1,1),col=new THREE.Color();
const tp=(x,y,h)=>vA.set(x-800,h,y-500);
const lam=(c,o={})=>new THREE.MeshLambertMaterial(Object.assign({color:c},o));
function off(x,y,z,rx=0,ry=0,rz=0,sc=1){const v=Array.isArray(sc)?new V3(...sc):new V3(sc,sc,sc);return new THREE.Matrix4().compose(new V3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),v)}
function IM(geo,mat,cap,shadow=true,parent=scene){const n=Math.max(1,cap),m=new THREE.InstancedMesh(geo,mat,n);m.castShadow=shadow;m.frustumCulled=false;for(let i=0;i<n;i++){m.setMatrixAt(i,mA.identity());m.setColorAt(i,col.set('#ffffff'))}m.count=0;parent.add(m);return m}
const COL={side:['#2a4a8a','#b8342a'],ashi:['#26324a','#4a2622'],sode:['#6d8fd0','#e2826f'],flag:['#3557a8','#d23c30'],armor:['#1a2c55','#6e1d16'],gold:['#d8a530','#d8a530'],dead:['#3b4252','#5a3430'],metal:['#a3a8ae','#a3a8ae'],crest:['#1d3a7a','#a32a20'],pelt:['#5a4632','#5a4632'],bronze:['#b08a3e','#b08a3e'],hood:['#24365e','#6a221c'],wood:['#5a3d24','#5a3d24'],hair:['#c9a85a','#8a5a2a'],skin:['#d9b38c','#d9b38c'],linen:['#e8e0cc','#e8e0cc'],dark:['#2a2622','#2a2622'],gold2:['#c9a040','#c9a040']};
let PARTS={},FLAGT=[];

/* rendu encre : contour au pinceau, papier, effet maquette */
let Q=(()=>{try{return localStorage.getItem('eb-q')||'hi'}catch(_){return'hi'}})(),post=null,qNote='',qNoteT=0,fpsAcc=0,fpsN=0;
const U_T={value:0};
function waveMat(m,kind,hw=0){m.onBeforeCompile=sh=>{sh.uniforms.uT=U_T;sh.vertexShader='uniform float uT;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  float ph=modelMatrix[3].x*0.05+modelMatrix[3].z*0.04;
  #ifdef USE_INSTANCING
  ph+=instanceMatrix[3].x*0.11+instanceMatrix[3].z*0.07;
  #endif
  ${kind==='small'?'float d=abs(transformed.z)/1.4;transformed.x+=sin(uT*7.0+ph+transformed.z*1.6)*0.45*d;':`float d=clamp((${hw.toFixed(1)}-transformed.x)/${(2*hw).toFixed(1)},0.0,1.0);transformed.z+=sin(uT*4.2+ph+transformed.x*0.55+transformed.y*0.12)*${(hw*0.3).toFixed(2)}*d;`}`)};m.customProgramCacheKey=()=>'wave'+kind+hw;return m}
const U_CL={value:.34};
const CLOUDGL=`float cH(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float cV(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(cH(i),cH(i+vec2(1.,0.)),f.x),mix(cH(i+vec2(0.,1.)),cH(i+1.),f.x),f.y);}
float cloudN(vec2 w){vec2 p=w*.0015+vec2(uT*.02,uT*.008);float n=cV(p)*.62+cV(p*2.3+7.1)*.38;return smoothstep(.44,.72,n);}`;
function cloudMat(m){const prev=m.onBeforeCompile;m.onBeforeCompile=sh=>{sh.uniforms.uT=U_T;sh.uniforms.uCl=U_CL;
  sh.vertexShader='varying vec2 vCW;\n'+sh.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
  vec4 cwp=vec4(transformed,1.);
  #ifdef USE_INSTANCING
  cwp=instanceMatrix*cwp;
  #endif
  vCW=(modelMatrix*cwp).xz;`);
  sh.fragmentShader='uniform float uT,uCl;varying vec2 vCW;\n'+CLOUDGL+'\n'+sh.fragmentShader.replace('#include <dithering_fragment>','gl_FragColor.rgb*=1.-uCl*cloudN(vCW);\n#include <dithering_fragment>')};
  m.customProgramCacheKey=()=>'cloud';return m}
function birdMat(m){m.onBeforeCompile=sh=>{sh.uniforms.uT=U_T;sh.vertexShader='uniform float uT;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  float bph=0.;
  #ifdef USE_INSTANCING
  bph=instanceMatrix[3].x*.37+instanceMatrix[3].z*.21;
  #endif
  transformed.y+=sin(uT*10.+bph)*abs(transformed.z)*.6;`)};m.customProgramCacheKey=()=>'bird';return m}
function woodTex(){const c=canvas(512,512),x=c.getContext('2d');x.fillStyle='#634632';x.fillRect(0,0,512,512);const r=rng(7);
  for(let i=0;i<220;i++){const y0=r()*512,a=.04+r()*.12,dark=r()<.6;x.strokeStyle=dark?`rgba(40,24,14,${a})`:`rgba(150,108,70,${a})`;x.lineWidth=.6+r()*2.2;x.beginPath();x.moveTo(0,y0);for(let X=0;X<=512;X+=16)x.lineTo(X,y0+Math.sin(X*.012+i)*3+Math.sin(X*.05+i*2)*1.2);x.stroke()}
  for(let k=0;k<5;k++){const kx=r()*512,ky=r()*512;const g=x.createRadialGradient(kx,ky,0,kx,ky,14+r()*10);g.addColorStop(0,'rgba(35,20,10,.5)');g.addColorStop(1,'rgba(35,20,10,0)');x.fillStyle=g;x.beginPath();x.ellipse(kx,ky,26,9,0,0,7);x.fill()}
  x.fillStyle='rgba(25,14,8,.55)';for(const y of[0,128,256,384])x.fillRect(0,y,512,2);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(7,7);t.anisotropy=8;return t}
const PVS='varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}';
const INKFS=`#include <packing>
uniform sampler2D tC,tD,tP;uniform vec2 px;uniform float cn,cf,k,asp;varying vec2 vU;
float vz(vec2 u){return -perspectiveDepthToViewZ(texture2D(tD,u).x,cn,cf);}
void main(){vec4 c=texture2D(tC,vU);float n=texture2D(tP,vU*vec2(asp,1.)*1.7).r;
  vec2 o=px*k*(.8+.9*n);float z=vz(vU);
  float lap=abs(vz(vU-vec2(o.x,0.))+vz(vU+vec2(o.x,0.))+vz(vU-vec2(0.,o.y))+vz(vU+vec2(0.,o.y))-4.*z)/z;
  float e=smoothstep(.007,.02,lap)*smoothstep(.2,.6,n+.3)*(1.-smoothstep(3800.,5000.,z))*(1.-.5*smoothstep(700.,1600.,z));
  vec3 col=mix(c.rgb,vec3(.106,.102,.09),e*.82);col*=.95+.09*n;gl_FragColor=vec4(col,1.);}`;
const TILTFS=`uniform sampler2D tC;uniform vec2 px;uniform float amt,k;varying vec2 vU;
void main(){float b=smoothstep(.22,.52,abs(vU.y-.5))*amt;if(b<.02){gl_FragColor=texture2D(tC,vU);return;}
  vec3 s=vec3(0.);float r=b*3.4*k;for(int i=0;i<12;i++){float f=float(i);float a=f*2.39996;float d=sqrt((f+.5)/12.)*r;s+=texture2D(tC,vU+vec2(cos(a),sin(a))*d*px).rgb;}
  gl_FragColor=vec4(s/12.,1.);}`;
function makePost(){
  const v=renderer.getDrawingBufferSize(new THREE.Vector2()),W=v.x,H=v.y;if(W<4||H<4)return null;
  const A=new THREE.WebGLRenderTarget(W,H,{samples:0});A.depthTexture=new THREE.DepthTexture(W,H);A.depthTexture.type=THREE.UnsignedIntType;
  const B=new THREE.WebGLRenderTarget(W,H);
  let paper=null;if(IMG.washi){paper=new THREE.Texture(IMG.washi);paper.wrapS=paper.wrapT=THREE.RepeatWrapping;paper.needsUpdate=true}
  const px=new THREE.Vector2(1/W,1/H),k=Math.max(1,dpr*.9);
  const ink=new THREE.ShaderMaterial({uniforms:{tC:{value:A.texture},tD:{value:A.depthTexture},tP:{value:paper},px:{value:px},cn:{value:camera.near},cf:{value:camera.far},k:{value:k},asp:{value:W/H}},vertexShader:PVS,fragmentShader:INKFS,depthTest:false,depthWrite:false});
  const tilt=new THREE.ShaderMaterial({uniforms:{tC:{value:B.texture},px:{value:px},amt:{value:1},k:{value:k}},vertexShader:PVS,fragmentShader:TILTFS,depthTest:false,depthWrite:false});
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),ink),sc=new THREE.Scene(),oc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);quad.frustumCulled=false;sc.add(quad);
  return{A,B,ink,tilt,quad,sc,oc,W,H,dispose(){A.depthTexture.dispose();A.dispose();B.dispose();ink.dispose();tilt.dispose();paper&&paper.dispose()}};
}
function renderFrame(){
  if(Q==='hi'){const v=renderer.getDrawingBufferSize(new THREE.Vector2());if(!post||post.W!==v.x||post.H!==v.y){if(post)post.dispose();post=makePost()}}
  if(Q!=='hi'||!post){renderer.setRenderTarget(null);renderer.render(scene,camera);return}
  renderer.setRenderTarget(post.A);renderer.render(scene,camera);
  post.quad.material=post.ink;renderer.setRenderTarget(post.B);renderer.render(post.sc,post.oc);
  post.tilt.uniforms.amt.value=cl((1.32-cam.pitch)/.5,0,1)*(.7+.3*cl((1400-cam.dist)/900,0,1));
  post.quad.material=post.tilt;renderer.setRenderTarget(null);renderer.render(post.sc,post.oc);
}
function setQ(q,msg){Q=q;try{localStorage.setItem('eb-q',q)}catch(_){}if(q!=='hi'&&post){post.dispose();post=null}if(msg){qNote=msg;qNoteT=T+6}}
function initScene(){
  renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true});renderer.setPixelRatio(dpr);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  scene=new THREE.Scene();scene.background=new THREE.Color('#e6dcc6');scene.fog=new THREE.Fog('#e6dcc6',1700,4200);
  camera=new THREE.PerspectiveCamera(40,1,5,9000);
  hemi=new THREE.HemisphereLight('#fff4e0','#6b5a44',.5);scene.add(hemi);
  sun=new THREE.DirectionalLight('#ffe9c8',.9);sun.position.set(-950,620,380);sun.castShadow=true;const sc=sun.shadow.camera;sc.left=-1000;sc.right=1000;sc.top=1000;sc.bottom=-1000;sc.near=100;sc.far=3400;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0008;sun.shadow.normalBias=1.2;scene.add(sun);scene.add(sun.target);
  const table=new THREE.Mesh(new THREE.PlaneGeometry(9000,9000).rotateX(-Math.PI/2),cloudMat(lam('#ffffff',{map:woodTex()})));table.position.y=-48;table.receiveShadow=true;scene.add(table);
  ovCan=canvas(Math.round(WW*OK),Math.round(WH*OK));ovCtx=ovCan.getContext('2d');stains=canvas(ovCan.width,ovCan.height);stCtx=stains.getContext('2d');stCtx.scale(OK,OK);
  ovTex=new THREE.CanvasTexture(ovCan);ovTex.anisotropy=4;
  dotTex=new THREE.CanvasTexture(softDot());
  const gc=canvas(64,64),gx=gc.getContext('2d'),gg=gx.createRadialGradient(32,32,0,32,32,32);gg.addColorStop(0,'rgba(255,190,90,1)');gg.addColorStop(.4,'rgba(255,140,40,.45)');gg.addColorStop(1,'rgba(255,120,20,0)');gx.fillStyle=gg;gx.fillRect(0,0,64,64);glowTex=new THREE.CanvasTexture(gc);
  for(let i=0;i<320;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:dotTex,transparent:true,depthWrite:false,opacity:0}));s.visible=false;scene.add(s);pool.push({s,life:0})}
  for(let i=0;i<6;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:dotTex,color:'#fbf7ee',transparent:true,depthWrite:false,opacity:.22}));s.scale.set(700,260,1);s.position.set(-800+R()*1600,70+R()*40,-450+i*170);scene.add(s);mists.push(s)}
  const NR=1800,rp=new Float32Array(NR*6);for(let i=0;i<NR;i++){const x=(R()-.5)*1700,y=R()*500,z=(R()-.5)*1100;rp.set([x,y,z,x+3,y-16,z+1],i*6)}
  const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.BufferAttribute(rp,3));rain=new THREE.LineSegments(rg,new THREE.LineBasicMaterial({color:'#c8d2dc',transparent:true,opacity:.45}));rain.frustumCulled=false;rain.visible=false;scene.add(rain);
  const NS=2200,sp=new Float32Array(NS*3);for(let i=0;i<NS;i++)sp.set([(R()-.5)*1700,R()*500,(R()-.5)*1100],i*3);const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));snow=new THREE.Points(sg,new THREE.PointsMaterial({color:'#ffffff',size:3.2,map:dotTex,transparent:true,depthWrite:false}));snow.frustumCulled=false;snow.visible=false;scene.add(snow);
  arrowMesh=IM(new THREE.BoxGeometry(10,.26,.26),lam('#1b1a17'),900);
  const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.Float32BufferAttribute([-2,0,0, 5,0,0, -1,.6,-11, 5,0,0, -2,0,0, -1,.6,11],3));bg.computeVertexNormals();
  birds=IM(bg,birdMat(lam('#3a342e',{side:THREE.DoubleSide})),10);
  buildUnitsMeshes();applyFactions('japon','japon');
}
function applyFactions(f0,f1){facOf=[FACTIONS[f0]?f0:'japon',FACTIONS[f1]?f1:'japon'];
  for(const side of[0,1]){const F=FACTIONS[facOf[side]],o={};for(const k in BASE_TY)o[k]=Object.assign(JSON.parse(JSON.stringify(BASE_TY[k])),F.mod[k]||{},F.units[k]||{});TYs[side]=o;PARTSs[side]=buildParts(facOf[side])}
  for(const k in TY){for(const f of Object.keys(TY[k]))delete TY[k][f];Object.assign(TY[k],TYs[0][k])}
  FLAGT=[flagTex(COL.flag[0],FACTIONS[facOf[0]].flag),flagTex(COL.flag[1],FACTIONS[facOf[1]].flag)];FLAGG=[flagTex('#d8a530',FACTIONS[facOf[0]].flag),flagTex('#d8a530',FACTIONS[facOf[1]].flag)];
  try{makePortraits()}catch(err){console.error(err)}
  figPrepare();f3Prepare();
}
