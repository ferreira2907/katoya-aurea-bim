import * as THREE from 'three';
import {buildCity} from './city.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const seeded=seed=>()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646;};
const box=new THREE.BoxGeometry(1,1,1);
export function material(color,roughness=.8,metalness=0){return new THREE.MeshStandardMaterial({color,roughness,metalness});}
export function block(parent,mat,x,y,z,w,h,d){const o=new THREE.Mesh(box,mat);o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
export function city(scene,{far=false}={}){
  const group=new THREE.Group();group.name='Contexto urbano';const rand=seeded(1534);
  group.add(buildCity('medium'));const dummy=new THREE.Object3D();
  const earth=material('#777a6c');
  block(group,earth,0,-.25,-370,1300,.4,560);block(group,earth,0,-.25,370,1300,.4,560);
  block(group,earth,-370,-.25,0,560,.4,180);block(group,earth,370,-.25,0,560,.4,180);
  // The street grid, pavement and neighbouring blocks have their own depth.
  const asphalt=material('#535454',.95),curb=material('#aaa99f'),mark=material('#c7c6ac');
  for(const n of [-156,-96,96,156]){
    block(group,asphalt,n,-.015,0,12,.1,430);block(group,asphalt,0,-.012,n,430,.1,12);
    for(const d of [-1,1]){block(group,curb,n+d*6.2,.04,0,.25,.24,430);block(group,curb,0,.04,n+d*6.2,430,.24,.25);}
    for(let i=-210;i<210;i+=9){if(Math.abs(i-n)>8){block(group,mark,n,.045,i,.14,.01,3.8);block(group,mark,i,.048,n,3.8,.01,.14);}}
  }
  for(const mat of [earth,asphalt,curb,mark]){
    const parts=group.children.filter(o=>o.isMesh&&o.material===mat),geometries=[];
    for(const o of parts){o.updateMatrix();geometries.push(o.geometry.clone().applyMatrix4(o.matrix));group.remove(o);}
    const surface=new THREE.Mesh(mergeGeometries(geometries),mat);surface.receiveShadow=true;group.add(surface);geometries.forEach(g=>g.dispose());
  }
  const shadow=new THREE.ShadowMaterial({opacity:.28,color:'#151e17'});
  for(const [x,z,w,d] of [[0,-52.5,180,75],[0,52.5,180,75],[-53.5,0,73,30],[53.5,0,73,30]]){
    const receiver=new THREE.Mesh(new THREE.PlaneGeometry(w,d),shadow);receiver.rotation.x=-Math.PI/2;receiver.position.set(x,.19,z);receiver.receiveShadow=true;group.add(receiver);
  }
  // Fine, irregular crowns stay behind the entire camera path, never in front of the tower.
  const leaf=material('#68725b'),trees=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),leaf,110*24);
  const trunks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.18,.34,1,6),material('#665643'),110);
  let li=0;
  for(let i=0;i<110;i++){
    const a=rand()*Math.PI*2,r=175+rand()*250,x=Math.cos(a)*r,z=Math.sin(a)*r,s=3+rand()*4,h=5+rand()*5;
    dummy.rotation.set(0,0,0);dummy.position.set(x,h/2,z);dummy.scale.set(1,h,1);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);
    for(let j=0;j<24;j++){const angle=rand()*Math.PI*2,rad=Math.sqrt(rand())*s,dy=(rand()-.5)*s*.8;
      dummy.position.set(x+Math.cos(angle)*rad,h+dy,z+Math.sin(angle)*rad);dummy.rotation.set(rand(),rand()*6,rand());dummy.scale.set(.7+rand()*.6,.5+rand()*.6,.7+rand()*.7);dummy.updateMatrix();trees.setMatrixAt(li,dummy.matrix);trees.setColorAt(li++,new THREE.Color().setHSL(.19+rand()*.06,.12+rand()*.18,.2+rand()*.15));}
  }
  group.add(trees,trunks);scene.add(group);return group;
}
export function setupScene(env,{outside=false,skyTexture=null}={}){
  const scene=new THREE.Scene();scene.environment=env;scene.background=new THREE.Color(outside?'#c8c4b6':'#b5b8ad');
  if(outside){scene.fog=new THREE.FogExp2('#c6c7bf',.00115);
    const sky=new THREE.Mesh(new THREE.SphereGeometry(1200,24,16),new THREE.ShaderMaterial({uniforms:{skyMap:{value:skyTexture},hasSky:{value:!!skyTexture},horizon:{value:new THREE.Color('#c6c7bf')}},side:THREE.BackSide,depthWrite:false,vertexShader:'varying vec3 dir;void main(){dir=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}',fragmentShader:'uniform sampler2D skyMap;uniform bool hasSky;uniform vec3 horizon;varying vec3 dir;void main(){vec3 d=normalize(dir);float h=d.y;vec3 col=vec3(.24,.37,.51);if(hasSky){float u=atan(d.z,d.x)*.15915494+.5;float v=asin(clamp(.58+max(0.,h)*.40,0.,.99))*.31830989+.5;col=texture2D(skyMap,vec2(u,v)).rgb*.75;}col=mix(horizon,col,smoothstep(-.03,.55,h));gl_FragColor=vec4(col,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',toneMapped:true}));sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);
  }
  scene.environmentIntensity=outside?.65:1;
  scene.add(new THREE.HemisphereLight('#dce5ed','#746e5b',outside?.55:1.45));
  const sun=new THREE.DirectionalLight('#ffe8ce',outside?3.1:2.6);sun.position.set(-65,110,70);sun.target.position.set(0,28,0);scene.add(sun,sun.target);
  if(outside){sun.castShadow=true;sun.shadow.mapSize.set(innerWidth<650?1024:2048,innerWidth<650?1024:2048);Object.assign(sun.shadow.camera,{left:-65,right:65,top:65,bottom:-65,near:1,far:240});sun.shadow.bias=-.00015;sun.shadow.normalBias=.065;sun.shadow.radius=2;}
  return scene;
}
export function foundation(scene){
  const g=new THREE.Group();g.name='Fundações em corte';
  const stone=material('#a5a092'),dark=material('#746f63'),soil=material('#6a5741'),metal=material('#4b4944',.55,.45);
  // The cutaway is bounded to this demonstration's lot; the city ground stays below it.
  block(g,soil,0,-8.2,0,32,.5,28);
  block(g,dark,0,-4,-14,32,8,.4);block(g,dark,-16,-4,0,.4,8,28);block(g,dark,16,-4,0,.4,8,28);
  const piles=new THREE.Group(),slabs=new THREE.Group();g.add(piles,slabs);
  for(const x of [-12,-6,0,6,12])for(const z of [-10,-3,5,11]){
    const pile=new THREE.Mesh(new THREE.CylinderGeometry(.28,.28,8,12),dark);pile.position.set(x,-12,z);piles.add(pile);
    block(slabs,stone,x,-7.55,z,1.7,.7,1.7);block(slabs,stone,x,-3.8,z,.48,7.6,.48);
  }
  for(const y of [-7.9,-4])block(slabs,stone,0,y,0,31,.26,27);
  const lines=[];for(const y of [-7.72,-3.82])for(const x of [-13,-10.4,-7.8,-5.2,-2.6,0,2.6,5.2,7.8,10.4,13])for(const z of [-10,7]){lines.push(x,y,z,x,y,z+4.8);}
  const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute(lines,3));slabs.add(new THREE.LineSegments(geom,new THREE.LineBasicMaterial({color:'#e6dbb5'})));
  for(const y of [-.4,-4.4])for(const z of [-9,3,9])block(slabs,metal,0,y,z,28,.12,.2);
  scene.add(g);return {group:g,piles,slabs};
}
export function plans(scene){
  const g=new THREE.Group();const pts=[];const seg=(a,b)=>pts.push(...a,...b);
  for(let x=-9;x<=9;x+=4.5){seg([x,.05,-8],[x,.05,10]);seg([x,0,-8],[x,73,-8]);}
  for(let z=-8;z<=8;z+=4){seg([-9,.05,z],[9,.05,z]);}
  for(const y of [6.8,23.3,39.8,56.3,72.8])for(const [a,b]of [[[-9,y,-8],[9,y,-8]],[[9,y,-8],[9,y,8]],[[9,y,8],[-9,y,8]],[[-9,y,8],[-9,y,-8]]])seg(a,b);
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));const mat=new THREE.LineBasicMaterial({color:'#efdec0',transparent:true,opacity:.7});g.add(new THREE.LineSegments(geometry,mat));scene.add(g);return g;
}
