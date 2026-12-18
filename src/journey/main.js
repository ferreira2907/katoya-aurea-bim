import '@fontsource-variable/inter';
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource/instrument-serif/400-italic.css';
import '../styles/main.css';
import './style.css';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import {CHAPTERS,clamp,range,smooth,mix,chapterAt,sceneTransition} from './timeline.js';
import {setupScene,city,plans,material,block} from './environment.js';
import {plan,map,form} from '../ui/site.js';
import {ExploreScene} from './explore.js';
import {updateAureaProgress} from './construction-state.js';
import {buildMasterSuite} from './master-suite.js';
import {addNeighborhood} from './neighborhood.js';
import {MASTER_PATH} from './master-data.js';
import {ROOMS,PLATE,CORE,BALCONY} from '../data/layout.js';

const $=s=>document.querySelector(s),canvas=$('#experience'),journey=$('#journey'),chapterSelect=$('#journey-chapter');
const reduceQuery=matchMedia('(prefers-reduced-motion: reduce)');let reduced=reduceQuery.matches,mode='architecture';
let renderer,env,ready=false,running=true,frame=0,last=0,target=0,current=0,previous=-1,journeyLength=1,dirty=true;
let exploration,construction;
const constructionProgress=p=>p<.26?0:range(p,.26,.46);
let playing=false,playStart=0,playFrom=.26;
const playButton=$('#timelapse-play');
function stopFilm(){playing=false;playButton.textContent='Ver timelapse';playButton.setAttribute('aria-pressed','false');}
function startFilm(){
 if(playing){stopFilm();return;}
 exploration?.leave();
 if(reduced){reduced=false;setMotion();}
 mode='architecture';document.querySelectorAll('[data-mode]').forEach(e=>e.setAttribute('aria-pressed',String(e.dataset.mode===mode)));
 playFrom=target>=.26&&target<.455?target:.26;playing=true;playStart=performance.now();
 playButton.textContent='Pausar timelapse';playButton.setAttribute('aria-pressed','true');
 scrollTo({top:playFrom*journeyLength,behavior:'instant'});dirty=true;
}
playButton.addEventListener('click',startFilm);
addEventListener('wheel',stopFilm,{passive:true});addEventListener('touchstart',e=>{if(!e.target.closest('button,select,a'))stopFilm();},{passive:true});
addEventListener('keydown',e=>{if(!e.target.closest('button,select,input,textarea')&&['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(e.key))stopFilm();});
const scenes={},cameras={},models={},stats={draws:0,deltaMax:0,movingSeconds:0,movingFrames:0};
let blueprint,pipes,apartmentPath,apartmentLook,masterPath,masterLook;
const v=(x,y,z)=>new THREE.Vector3(x,y,z),bl=(x,y,z)=>v(x,z,-y),pos=v(0,0,0),aim=v(0,0,0);
const loader=new GLTFLoader();const assetStatus={};
chapterSelect.innerHTML=CHAPTERS.map(s=>`<option value="${s.id}">${s.label}</option>`).join('');
function setMotion(){document.documentElement.classList.toggle('reduced-tour',reduced);$('#journey-motion').textContent=reduced?'Ativar movimento':'Reduzir movimento';$('#journey-motion').setAttribute('aria-pressed',String(reduced));dirty=true;}
$('#journey-motion').addEventListener('click',()=>{stopFilm();reduced=!reduced;setMotion();});reduceQuery.addEventListener('change',e=>{stopFilm();reduced=e.matches;setMotion();});setMotion();
function navigate(id){stopFilm();exploration?.leave();const s=CHAPTERS.find(s=>s.id===id);if(s)scrollTo({top:(s.start+(s.end-s.start)*.38)*journeyLength,behavior:reduced?'instant':'smooth'});}
chapterSelect.addEventListener('change',()=>navigate(chapterSelect.value));
document.querySelectorAll('[data-chapter]').forEach(e=>e.addEventListener('click',()=>navigate(e.dataset.chapter)));
$('#journey-next').addEventListener('click',()=>{const i=CHAPTERS.indexOf(chapterAt(target));if(i<CHAPTERS.length-1)navigate(CHAPTERS[i+1].id);else $('#manifesto').scrollIntoView({behavior:reduced?'instant':'smooth'});});
document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>{stopFilm();mode=b.dataset.mode;document.querySelectorAll('[data-mode]').forEach(e=>e.setAttribute('aria-pressed',String(e===b)));dirty=true;}));
function measure(){const oldLength=journeyLength,oldProgress=target;journeyLength=Math.max(1,journey.offsetHeight-innerHeight);if(renderer&&oldLength>1){target=oldProgress;current=oldProgress;scrollTo({top:target*journeyLength,behavior:"instant"});}else target=clamp(scrollY/journeyLength);if(!renderer)return;const narrow=innerWidth<650;renderer.setPixelRatio(Math.min(devicePixelRatio,narrow?1.25:1.6));renderer.setSize(innerWidth,innerHeight);for(const camera of Object.values(cameras)){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}for(const rt of targets)rt.setSize(renderer.domElement.width,renderer.domElement.height);dirty=true;}
addEventListener('scroll',()=>{target=clamp(scrollY/journeyLength);dirty=true;},{passive:true});addEventListener('resize',measure);
document.addEventListener('visibilitychange',()=>{running=!document.hidden;if(!running)stopFilm();last=0;if(running&&!frame)frame=requestAnimationFrame(tick);});
function modelMaterial(o){if(!o.isMesh)return;o.frustumCulled=true;const materials=Array.isArray(o.material)?o.material:[o.material];for(const m of materials){if(m.map)m.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());if(m.name.startsWith('BAKED_')||m.isMeshBasicMaterial)m.toneMapped=false;if(/glass|vidro/i.test(m.name)){m.transmission=0;m.transparent=true;m.opacity=.12;m.depthWrite=false;m.side=THREE.DoubleSide;m.roughness=.12;m.envMapIntensity=.35;}}}
function realtimeMaterial(o){if(!o.isMesh)return;for(const m of Array.isArray(o.material)?o.material:[o.material]){m.toneMapped=true;for(const prop of ['map','normalMap','roughnessMap','metalnessMap','aoMap'])if(m[prop])m[prop].anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());m.envMapIntensity=.8;if(/glass|vidro/i.test(m.name)){m.transmission=0;m.transparent=true;m.opacity=.4;m.roughness=.13;m.metalness=.35;m.depthWrite=false;m.side=THREE.DoubleSide;}}}
async function loadModel(key,file){assetStatus[key]='loading';try{const gltf=await loader.loadAsync('/assets/reconstruction/'+file);gltf.scene.traverse(key==='construction'?realtimeMaterial:modelMaterial);assetStatus[key]='ready';models[key]=gltf.scene;dirty=true;return gltf.scene;}catch(e){assetStatus[key]='failed';console.error('AUREA_ASSET_ERROR',key,e);return null;}}
function camera(scene,posArray,lookArray,fov=55){if(exploration?.active&&exploration.scene===scene)return;const c=cameras[scene];c.position.fromArray(posArray);c.lookAt(...lookArray);c.userData.look=lookArray;if(scene==='tower'&&innerWidth>=650)c.setViewOffset(innerWidth,innerHeight,-innerWidth*.11,0,innerWidth,innerHeight);else c.clearViewOffset();const f=innerWidth<650?Math.max(fov,65):fov;if(c.fov!==f){c.fov=f;c.updateProjectionMatrix();}}
function pathCamera(scene,positions,looks,t,fov=55){const p=new THREE.CatmullRomCurve3(positions.map(x=>v(...x)),false,'centripetal'),l=new THREE.CatmullRomCurve3(looks.map(x=>v(...x)),false,'centripetal');p.getPoint(clamp(t),pos);l.getPoint(clamp(t),aim);camera(scene,pos.toArray(),aim.toArray(),fov);}

// Geometry, materials and the floor groups remain loaded. Scroll only changes transforms.
function updateTower(p){
  const planT=range(p,.08,.16),foundationT=range(p,.16,.26),buildT=range(p,.26,.46),facadeT=range(p,.46,.57);
  blueprint.visible=p>=.08&&p<.18;blueprint.scale.y=mix(.015,1,smooth(planT));
  if(construction){
    updateAureaProgress(construction,constructionProgress(p));
    construction.traverse(o=>{const d=o.userData;if(mode!=='architecture'&&['tower','base','roof'].includes(d.category)&&['finish','glass','greenery'].includes(d.phase))o.visible=false;});
  }
  if(pipes){pipes.visible=mode==='systems'&&p>=.29;pipes.scale.y=Math.max(.001,range(p,.26,.455));}
  const mobile=innerWidth<650,dist=mobile?1.3:1;
  if(p<.08){const t=range(p,0,.08);camera('tower',[mix(42,34,t)*dist,mix(24,36,t),mix(49,42,t)*dist],[0,0,0],52);}
  else if(p<.16){camera('tower',[48*dist,mix(38,59,smooth(planT)),72*dist],[0,mix(1,29,smooth(planT)),0],53);}
  else if(p<.26){camera('tower',[mix(36,29,foundationT)*dist,mix(25,15,foundationT),mix(43,32,foundationT)*dist],[0,-4,0],52);}
  else if(p<.46){const t=smooth(buildT),a=mix(.68,.42,t),r=mix(90,133,t)*dist;camera('tower',[Math.sin(a)*r,mix(40,62,t),Math.cos(a)*r],[0,mix(10,37,t),0],47);}
  else{const a=mix(.54,-.16,smooth(facadeT)),approach=smooth(range(facadeT,.58,1)),r=mix(129,32,approach)*dist;camera('tower',[Math.sin(a)*r,mix(50,5.1,approach),Math.cos(a)*r],[0,mix(36,3.0,approach),0],49);}
}
function updateLobby(p){const t=range(p,.565,.665);camera('lobby',[mix(0,3.4,smooth(t)),mix(1.7,1.65,t),mix(1.8,-10.8,smooth(t))],[mix(1,4.7,t),mix(2.8,1.6,t),mix(-12,-14,t)],58);
 if(models.lobby)for(const [name,direction]of [['LobbyDoorLeft',-1],['LobbyDoorRight',1]]){const door=models.lobby.getObjectByName(name);if(door){door.userData.closedX??=door.position.x;door.position.x=door.userData.closedX+direction*.65*smooth(range(t,.66,.94));}}}
function updateCab(p){const t=smooth(range(p,.665,.775)),y=6.8+18*3.3*t;
  if(models.cab)models.cab.position.y=y;
  camera('cab',[0,y+1.6,1.05],[mix(-.5,.35,t),y+1.45,-16],64);
  $('#journey-floor').textContent=t<.015?'T':String(Math.round(t*18)).padStart(2,'0');
}
function updateMaster(p){const t=smooth(range(p,.91,.995));masterPath.getPoint(t,pos);masterLook.getPoint(t,aim);camera('master',pos.toArray(),aim.toArray(),62);}
function updateApartment(p){const t=range(p,.78,.91);apartmentPath.getPoint(t,pos);apartmentLook.getPoint(t,aim);camera('apartment',pos.toArray(),aim.toArray(),55);}
function updateFoundation(p){const t=range(p,.16,.26),d=innerWidth<650?1.6:1;camera('foundation',[mix(36,29,t)*d,mix(24,18,t)*d,mix(43,39,t)*d],[0,-6,0],52);}
function updateScene(id,p){if(id==='tower')updateTower(p);else if(id==='foundation')updateFoundation(p);else if(id==='lobby')updateLobby(p);else if(id==='cab')updateCab(p);else if(id==='master')updateMaster(p);else updateApartment(p);}
const targets=[];let compositor,quadCamera,quadMaterial;
function createCompositor(){for(let i=0;i<2;i++)targets.push(new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,depthBuffer:true}));compositor=new THREE.Scene();quadCamera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);quadMaterial=new THREE.ShaderMaterial({uniforms:{a:{value:targets[0].texture},b:{value:targets[1].texture},blend:{value:0}},vertexShader:'varying vec2 uvv;void main(){uvv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D a,b;uniform float blend;varying vec2 uvv;void main(){gl_FragColor=mix(texture2D(a,uvv),texture2D(b,uvv),blend);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',depthTest:false,depthWrite:false,toneMapped:false});compositor.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),quadMaterial));}
function isLoaded(scene){return scene==='tower'?assetStatus.construction==='ready':assetStatus[scene==='apartment'?'apartment':scene]==='ready';}
function draw(p){const c=chapterAt(p),transition=reduced||exploration?.active?null:sceneTransition(p),loaded=isLoaded(c.scene);document.body.classList.toggle('scene-pending',!loaded);$('#scene-wait').hidden=loaded;$('#scene-wait').textContent='Preparando este ambiente…';
  const fallbackSrc='/cinema/'+({tower:p<.26?'abertura':'fachada',foundation:'abertura',lobby:'lobby',cab:'elevador',apartment:p>.87?'apto-cozinha':'apto-living',master:'apto-living'}[c.scene])+'/poster.webp';if($('#journey-fallback').getAttribute('src')!==fallbackSrc)$('#journey-fallback').setAttribute('src',fallbackSrc);
  if(!loaded)return;
  if(transition&&isLoaded(transition.from)&&isLoaded(transition.to)){
    [transition.from,transition.to].forEach((id,i)=>{updateScene(id,p);renderer.setRenderTarget(targets[i]);renderer.render(scenes[id],cameras[id]);});renderer.setRenderTarget(null);quadMaterial.uniforms.blend.value=transition.alpha;renderer.render(compositor,quadCamera);
  }else{updateScene(c.scene,p);renderer.setRenderTarget(null);renderer.render(scenes[c.scene],cameras[c.scene]);}stats.draws++;
  canvas.dataset.state=JSON.stringify({chapter:c.id,progress:+p.toFixed(5),visibleFloors:visibleFloorCount(p),mode,render:'realtime-3d',exploring:!!exploration?.active,camera:cameras[c.scene].position.toArray().map(n=>+n.toFixed(3)),drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,assets:assetStatus});
}
function visibleFloorCount(p){if(p<.26)return 0;const t=constructionProgress(p);return Math.max(0,Math.min(20,Math.ceil((t-.18)/.62*20)));}
let lastChapter='';function updateUI(p){const c=chapterAt(p);exploration?.setScene(c.scene,p,isLoaded(c.scene));const inTour=scrollY<journeyLength+innerHeight*.8;document.body.classList.toggle('outside-tour',!inTour);$('#journey-progress').style.transform=`scaleX(${p})`;$('#journey-count').hidden=!['construcao','elevador'].includes(c.id);$('#journey-disciplines').hidden=!['construcao','fachada'].includes(c.id);playButton.hidden=!['terreno','construcao','fachada'].includes(c.id)||assetStatus.construction!=='ready';
  if(c.id==='construcao'){$('#journey-floor').textContent=String(visibleFloorCount(p)).padStart(2,'0');$('#floor-caption').textContent='de 20 pavimentos';}else $('#floor-caption').textContent='pavimento';
  if(lastChapter!==c.id){lastChapter=c.id;document.body.dataset.chapter=c.id;$('#journey-eyebrow').textContent=c.label;$('#journey-title').textContent=c.title;$('#journey-copy').textContent=c.copy;$('#journey-label').textContent=c.label;chapterSelect.value=c.id;$('#journey-next').textContent=c.id===CHAPTERS.at(-1).id?'Conhecer o projeto':'Próxima etapa';updatePlanMarker(c);}
}
function tick(t){frame=0;if(!running)return;const dt=last?Math.min((t-last)/1000,.1):1/60;last=t;
  if(playing){const duration=18000;target=Math.min(.46,playFrom+(t-playStart)/duration*.2);scrollTo({top:target*journeyLength,behavior:'instant'});current=target;dirty=true;if(target>=.46)stopFilm();}
  if(reduced){const c=chapterAt(target);current=c.start+(c.end-c.start)*.5;}else{current+=(target-current)*(1-Math.exp(-dt*7));if(Math.abs(target-current)<.000025)current=target;}
  exploration?.update();updateUI(current);if(ready&&(dirty||Math.abs(current-previous)>.000001)&&scrollY<journeyLength+innerHeight){draw(current);stats.movingSeconds+=dt;stats.movingFrames++;stats.deltaMax=Math.max(stats.deltaMax,dt);previous=current;dirty=false;}
  frame=requestAnimationFrame(tick);
}
async function start(){
 try{
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;renderer.setClearColor('#c8c4b6');renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
  const hdr=await new HDRLoader().loadAsync('/assets/ph/hdri/venice_sunset.hdr').catch(()=>null);if(hdr){hdr.mapping=THREE.EquirectangularReflectionMapping;const pm=new THREE.PMREMGenerator(renderer);env=pm.fromEquirectangular(hdr).texture;pm.dispose();}
  for(const id of ['tower','foundation','lobby','cab','apartment','master']){scenes[id]=setupScene(env,{outside:id==='tower'||id==='cab',skyTexture:hdr});if(hdr&&(id==='lobby'||id==='apartment'||id==='master')){scenes[id].background=hdr;scenes[id].backgroundBlurriness=.1;scenes[id].backgroundIntensity=.6;}cameras[id]=new THREE.PerspectiveCamera(55,1,id==='tower'?1:id==='foundation'?.3:.07,1300);}
  const cityGroups=[city(scenes.tower),city(scenes.cab,{far:true})];scenes.foundation.background=new THREE.Color('#41483f');
  blueprint=plans(scenes.tower);
  pipes=new THREE.Group();for(const [i,color]of ['#5e8ea0','#bd9b56','#768d75'].entries()){const m=material(color,.45,.3);block(pipes,m,-2+i*1.8,36,-2,.18,72,.18);for(let k=0;k<20;k++)block(pipes,m,0,6.8+k*3.3+.3+i*.12,-2,15,.1,.1);}scenes.tower.add(pipes);
  apartmentPath=new THREE.CatmullRomCurve3([[-2.65,-.6,1.55],[-2.8,.4,1.55],[-2.6,6,1.55],[-2.65,10.4,1.55],[-2.6,12.5,1.55]].map(x=>bl(...x)),false,'centripetal');apartmentLook=new THREE.CatmullRomCurve3([[.15,10.8,1.37],[1,5.2,1.3],[.5,14.8,1.25],[1.5,16.6,1.4],[1.7,16.8,1.35]].map(x=>bl(...x)),false,'centripetal');
  exploration=new ExploreScene(cameras,canvas,()=>{dirty=true;},()=>{
    stopFilm();
    // Hold the visible stage when exploration interrupts a smooth chapter jump.
    target=current;
    scrollTo({top:current*journeyLength,behavior:'instant'});
  });
  masterPath=new THREE.CatmullRomCurve3(MASTER_PATH.positions.map(x=>v(...x)),false,'centripetal');masterLook=new THREE.CatmullRomCurve3(MASTER_PATH.looks.map(x=>v(...x)),false,'centripetal');
  assetStatus.master='loading';try{buildMasterSuite(scenes.master);assetStatus.master='ready';}catch(e){assetStatus.master='failed';console.error('AUREA_ASSET_ERROR','master',e);}
  createCompositor();measure();ready=true;frame=requestAnimationFrame(tick);
  const jobs=[
   (assetStatus.neighborhood='loading',addNeighborhood(loader,cityGroups,{mobile:innerWidth<650}).then(n=>{assetStatus.neighborhood='ready';console.log('AUREA_NEIGHBORHOOD',JSON.stringify(n));dirty=true;}).catch(e=>{assetStatus.neighborhood='failed';console.error('AUREA_ASSET_ERROR','neighborhood',e);})),
   loadModel('foundation','foundation.glb').then(o=>{if(o)scenes.foundation.add(o);dirty=true;}),
   loadModel('context','aurea-context.glb').then(o=>{if(o){scenes.tower.add(o);scenes.cab.add(o.clone(true));}dirty=true;}),
   loadModel('construction','aurea-construction-pbr.glb').then(o=>{if(o){construction=o;scenes.tower.add(o);o.traverse(n=>{if(!n.isMesh)return;n.castShadow=!/glass/i.test(n.userData.phase||'');n.receiveShadow=true;});}dirty=true;}),
   loadModel('lobby','aurea-lobby.glb').then(o=>{if(o)scenes.lobby.add(o);dirty=true;}),
   loadModel('cab','aurea-cab.glb').then(o=>{if(o){scenes.cab.add(o);const passing=new THREE.Group(),m=material('#a59783');for(let k=0;k<21;k++){block(passing,m,-6,6.8+k*3.3,0,6,.26,8);for(const z of [-3,3])block(passing,m,-3,8.3+k*3.3,z,.4,3.3,.4);}scenes.cab.add(passing);}dirty=true;}),
   loadModel('apartment','aurea-interior.glb').then(o=>{if(o)scenes.apartment.add(o);dirty=true;})
  ];
  await Promise.all(jobs);$('#journey-loading').hidden=true;document.body.classList.add('journey-ready');console.log('AUREA_COMPLETE_READY',JSON.stringify({assets:assetStatus,floors:20,chapters:CHAPTERS.map(c=>c.id),credits:0}));dirty=true;
  window.aureaQA=()=>({progress:current,target,chapter:chapterAt(current).id,floors:20,visibleFloors:visibleFloorCount(current),assets:{...assetStatus},reduced,mode,stats:{...stats},renderer:{calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,textures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries}});
 }catch(e){console.error('AUREA_COMPLETE_ERROR',e);$('#journey-loading').hidden=true;document.body.classList.add('scene-pending');$('#scene-wait').hidden=false;$('#scene-wait').textContent='O passeio 3D não abriu neste navegador. A galeria e a apresentação continuam disponíveis abaixo.';}
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;document.body.classList.add('scene-pending');$('#scene-wait').hidden=false;$('#scene-wait').textContent='A exibição 3D foi interrompida. Recarregue para continuar.';});
// Planta-guia: mostra em que ambiente do andar o visitante está.
const planMap=$('#journey-plan');
if(planMap){const r=v=>+v.toFixed(2);let s=`<svg viewBox="${PLATE.x0-.4} ${PLATE.z0-.4} ${PLATE.x1-PLATE.x0+.8} ${BALCONY.z1-PLATE.z0+.8}" aria-hidden="true">`;
 s+=`<rect class="mm-bal" x="${BALCONY.x0}" y="${BALCONY.z0}" width="${BALCONY.x1-BALCONY.x0}" height="${BALCONY.z1-BALCONY.z0}"/>`;
 for(const room of ROOMS)for(const [a,b,c,d] of room.rects)s+=`<rect class="mm-room" data-mm="${room.id}" x="${r(a)}" y="${r(b)}" width="${r(c-a)}" height="${r(d-b)}"/>`;
 s+=`<rect class="mm-core" x="${CORE.x0}" y="${CORE.z0}" width="${CORE.x1-CORE.x0}" height="${CORE.z1-CORE.z0}"/></svg><span id="journey-plan-label"></span>`;planMap.innerHTML=s;}
function updatePlanMarker(c){if(!planMap)return;planMap.hidden=!c.room;if(!c.room)return;const ids=c.room==='master'?['master','closet','banho']:[c.room];
 planMap.querySelectorAll('[data-mm]').forEach(e=>e.classList.toggle('on',ids.includes(e.dataset.mm)));$('#journey-plan-label').textContent='Você está em: '+c.label;}
plan();map();form();const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');e.target.querySelectorAll('[data-count]').forEach(n=>n.textContent=n.dataset.count);observer.unobserve(e.target);}}),{threshold:.05});document.querySelectorAll('.reveal,.split').forEach(e=>observer.observe(e));
document.querySelectorAll('[data-count]').forEach(n=>n.textContent=n.dataset.count);start();
