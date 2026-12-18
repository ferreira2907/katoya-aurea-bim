// Suíte master do 18º pavimento, modelada em geometria real (sem imagens planas).
// Dimensões de src/data/layout.js: dormitório 4,6 × 8 m, closet 2,8 × 4,4 m,
// banho 2,8 × 3,6 m, forro a 2,80 m. Janelas nas fachadas dos fundos (z = −8) e leste (x = 9).
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {BEDROOM,CLOSET,BATH,CORRIDOR_EAST,MASTER_DOOR,MASTER_CLOSET_DOOR,CEILING_H,FURNITURE} from './master-data.js';

const H=CEILING_H,T=.12,DOOR_H=2.3;
const seeded=s=>()=>{s=(s*16807)%2147483647;return(s-1)/2147483646;};

function canvasTexture(size,draw,repeat=[1,1],{srgb=true,w=size,h=size}={}){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...repeat);
  if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
}
function woodGrain(base,light,dark,planks,seed){
  return (g,w,h)=>{const r=seeded(seed);g.fillStyle=base;g.fillRect(0,0,w,h);const pw=w/planks;
    for(let i=0;i<planks;i++){g.fillStyle=`rgba(${r()<.5?'255,240,220':'60,35,20'},${.04+r()*.07})`;g.fillRect(i*pw,0,pw,h);
      for(let k=0;k<26;k++){g.strokeStyle=r()<.5?light:dark;g.globalAlpha=.08+r()*.16;g.lineWidth=.6+r()*1.6;g.beginPath();const x=i*pw+r()*pw;g.moveTo(x,0);
        for(let y=0;y<=h;y+=h/8)g.lineTo(x+Math.sin(y/h*6+r()*2)*pw*.06,y);g.stroke();}
      g.globalAlpha=.55;g.fillStyle=dark;g.fillRect(i*pw,0,1.2,h);
      const cut=r()*h;g.fillRect(i*pw,cut,pw,1);}
    g.globalAlpha=1;};
}
function marble(g,w,h){const r=seeded(91);g.fillStyle='#ece9e3';g.fillRect(0,0,w,h);
  for(let k=0;k<40;k++){g.strokeStyle=k%5?'#b9b4ab':'#8f897f';g.globalAlpha=.12+r()*.3;g.lineWidth=.5+r()*2.2;g.beginPath();let x=r()*w,y=r()*h;g.moveTo(x,y);
    for(let s=0;s<6;s++){const nx=x+(r()-.3)*w*.35,ny=y+(r()-.5)*h*.3;g.quadraticCurveTo((x+nx)/2+(r()-.5)*60,(y+ny)/2+(r()-.5)*60,nx,ny);x=nx;y=ny;}g.stroke();}
  g.globalAlpha=1;}
function linen(base){return (g,w,h)=>{const r=seeded(7);g.fillStyle=base;g.fillRect(0,0,w,h);
  for(let i=0;i<w;i+=2){g.fillStyle=`rgba(${r()<.5?'255,255,255':'0,0,0'},${r()*.05})`;g.fillRect(i,0,1,h);g.fillRect(0,i,w,1);}};}
function rug(g,w,h){const r=seeded(23);g.fillStyle='#cfc4b2';g.fillRect(0,0,w,h);
  for(let i=0;i<9000;i++){g.fillStyle=`rgba(${r()<.5?'90,75,60':'250,245,235'},${r()*.12})`;g.fillRect(r()*w,r()*h,2,2);}
  g.strokeStyle='#8e7b64';g.lineWidth=w*.012;g.strokeRect(w*.05,h*.05,w*.9,h*.9);g.lineWidth=w*.004;g.strokeRect(w*.08,h*.08,w*.84,h*.84);}
function art(g,w,h){g.fillStyle='#e7dfd1';g.fillRect(0,0,w,h);
  const shapes=[['#b46a45',.18,.55,.34],['#2f3a33',.62,.4,.26],['#d6b47e',.46,.7,.2],['#7d8a72',.8,.75,.14]];
  for(const [c,x,y,s] of shapes){g.fillStyle=c;g.beginPath();g.ellipse(x*w,y*h,s*w,s*h*.8,x*3,0,Math.PI*2);g.fill();}
  g.strokeStyle='#1e1d1b';g.lineWidth=w*.008;g.beginPath();g.moveTo(w*.1,h*.82);g.bezierCurveTo(w*.35,h*.3,w*.6,h*.95,w*.9,h*.25);g.stroke();}

function makeMaterials(){
  const std=(o)=>new THREE.MeshStandardMaterial(o),phys=(o)=>new THREE.MeshPhysicalMaterial(o);
  const floorTex=canvasTexture(1024,woodGrain('#b48d63','#d8b68c','#6c4b30',6,11),[1,1]);
  const walnutTex=canvasTexture(512,woodGrain('#5d3f2a','#8a6446','#2e1d12',4,5),[1,1]);
  const oakTex=canvasTexture(512,woodGrain('#a98460','#cfae86','#6b4c33',5,17),[1,1]);
  return {
    floorTex,
    floor:std({map:floorTex,roughness:.5,envMapIntensity:.7}),
    plaster:std({color:'#e8e2d8',roughness:.93}),
    ceiling:std({color:'#f3f0ea',roughness:.96}),
    walnut:std({map:walnutTex,roughness:.48}),
    oak:std({map:oakTex,roughness:.55}),
    slat:std({map:walnutTex,roughness:.5}),
    marble:std({map:canvasTexture(1024,marble,[1,1]),roughness:.18,envMapIntensity:.9}),
    stone:std({color:'#3a3733',roughness:.35}),
    headboard:phys({map:canvasTexture(256,linen('#b8aa95'),[3,2]),roughness:.95,sheen:1,sheenColor:new THREE.Color('#efe3d0'),sheenRoughness:.7}),
    sheet:phys({map:canvasTexture(256,linen('#f4f1ea'),[3,3]),roughness:.9,sheen:.8,sheenColor:new THREE.Color('#ffffff'),sheenRoughness:.6}),
    duvet:phys({map:canvasTexture(256,linen('#e4dccd'),[3,3]),roughness:.92,sheen:1,sheenColor:new THREE.Color('#f6efe3'),sheenRoughness:.7}),
    throwMat:phys({map:canvasTexture(256,linen('#a6603f'),[4,1]),roughness:.95,sheen:1,sheenColor:new THREE.Color('#e0a07c'),sheenRoughness:.6}),
    sage:phys({color:'#87907a',roughness:.95,sheen:1,sheenColor:new THREE.Color('#c7cfb6')}),
    camel:phys({color:'#c1a27b',roughness:.95,sheen:1,sheenColor:new THREE.Color('#ead6b8')}),
    boucle:phys({map:canvasTexture(256,linen('#ece6da'),[4,4]),roughness:1,sheen:1,sheenColor:new THREE.Color('#ffffff'),sheenRoughness:.9}),
    leather:std({color:'#6f4429',roughness:.42}),
    brass:std({color:'#b8955a',metalness:1,roughness:.28}),
    black:std({color:'#24221f',metalness:.6,roughness:.45}),
    porcelain:phys({color:'#f7f6f2',roughness:.12,clearcoat:1,clearcoatRoughness:.08}),
    mirror:std({color:'#dfe3e3',metalness:1,roughness:.03}),
    glass:phys({color:'#dfe9ec',roughness:.04,transparent:true,opacity:.12,depthWrite:false,side:THREE.DoubleSide,envMapIntensity:1.2}),
    showerGlass:phys({color:'#e9f0f0',roughness:.06,transparent:true,opacity:.18,depthWrite:false,side:THREE.DoubleSide}),
    sheer:std({color:'#f4efe5',roughness:1,transparent:true,opacity:.62,side:THREE.DoubleSide,depthWrite:false}),
    shade:std({color:'#f5e6cb',emissive:new THREE.Color('#ffc983'),emissiveIntensity:1.6,roughness:1,side:THREE.DoubleSide}),
    led:new THREE.MeshBasicMaterial({color:new THREE.Color('#ffe0ae').multiplyScalar(1.6)}),
    rug:std({map:canvasTexture(512,rug,[1,1]),roughness:1}),
    art:std({map:canvasTexture(512,art,[1,1],{w:512,h:384}),roughness:.85}),
    leaf:std({color:'#4f6440',roughness:.7,side:THREE.DoubleSide}),
    pot:std({color:'#8a7a68',roughness:.9}),
  };
}

const unit=new THREE.BoxGeometry(1,1,1);
function box(parent,mat,x0,y0,z0,x1,y1,z1,{cast=true}={}){
  const m=new THREE.Mesh(unit,mat);m.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);m.scale.set(x1-x0,y1-y0,z1-z0);
  m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m;
}
function rounded(parent,mat,cx,cy,cz,w,h,d,r=.04,rot=null){
  const m=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,4,Math.min(r,w/2,h/2,d/2)),mat);m.position.set(cx,cy,cz);
  if(rot)m.rotation.set(...rot);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
/** Parede ao longo de x (em z) ou de z (em x), com vãos {a,b,y0,y1}. */
function wall(parent,mat,axis,at,from,to,holes=[]){
  const seg=(a,b,y0,y1)=>{if(b-a<1e-3||y1-y0<1e-3)return;
    if(axis==='x')box(parent,mat,a,y0,at-T/2,b,y1,at+T/2);else box(parent,mat,at-T/2,y0,a,at+T/2,y1,b);};
  let cur=from;
  for(const h of [...holes].sort((p,q)=>p.a-q.a)){seg(cur,h.a,0,H);seg(h.a,h.b,0,h.y0);seg(h.a,h.b,h.y1,H);cur=h.b;}
  seg(cur,to,0,H);
}
function windowFrame(parent,m,axis,at,a,b,y0,y1,step=1.3){
  const n=Math.max(1,Math.round((b-a)/step)),pane=(b-a)/n,f=.05;
  const put=(p0,q0,p1,q1)=>axis==='x'?box(parent,m.black,p0,q0,at-f/2,p1,q1,at+f/2):box(parent,m.black,at-f/2,q0,p0,at+f/2,q1,p1);
  put(a,y0,b,y0+f);put(a,y1-f,b,y1);
  for(let i=0;i<=n;i++){const p=a+i*pane;put(p-f/2,y0,p+f/2,y1);}
  const g=new THREE.Mesh(new THREE.PlaneGeometry(b-a,y1-y0),m.glass);g.position.set(axis==='x'?(a+b)/2:at,(y0+y1)/2,axis==='x'?at:(a+b)/2);
  if(axis==='z')g.rotation.y=Math.PI/2;g.renderOrder=2;parent.add(g);
}
function curtain(parent,mat,axis,at,a,b){
  const w=b-a,geo=new THREE.PlaneGeometry(w,H-.12,Math.ceil(w*30),1),pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setZ(i,Math.sin((pos.getX(i)+w/2)/w*Math.PI*w*7)*.045);
  geo.computeVertexNormals();const c=new THREE.Mesh(geo,mat);c.position.y=(H-.12)/2+.02;
  if(axis==='x'){c.position.x=(a+b)/2;c.position.z=at;}else{c.position.z=(a+b)/2;c.position.x=at;c.rotation.y=Math.PI/2;}
  c.castShadow=true;parent.add(c);
}
function lamp(parent,m,x,z,y=.5){
  const base=new THREE.Mesh(new THREE.CylinderGeometry(.05,.08,.32,20),m.brass);base.position.set(x,y+.16,z);base.castShadow=true;parent.add(base);
  const shade=new THREE.Mesh(new THREE.CylinderGeometry(.15,.19,.24,32,1,true),m.shade);shade.position.set(x,y+.42,z);parent.add(shade);
  const light=new THREE.PointLight('#ffc98a',1.6,4.2,2);light.position.set(x,y+.42,z);parent.add(light);
}
function plant(parent,m,x,z){
  const r=seeded(Math.round(x*100+z*10)),pot=new THREE.Mesh(new THREE.CylinderGeometry(.22,.17,.5,24),m.pot);pot.position.set(x,.25,z);pot.castShadow=true;parent.add(pot);
  const leaf=new THREE.SphereGeometry(.16,10,6);leaf.scale(1,.12,.45);
  for(let i=0;i<26;i++){const l=new THREE.Mesh(leaf,m.leaf),a=r()*Math.PI*2,h=.55+r()*1.1;
    l.position.set(x+Math.cos(a)*(.1+r()*.25),h,z+Math.sin(a)*(.1+r()*.25));l.rotation.set(r()-.5,a,(r()-.3)*1.2);l.castShadow=true;parent.add(l);}
  const stem=new THREE.Mesh(new THREE.CylinderGeometry(.015,.02,1.4,6),m.walnut);stem.position.set(x,1.0,z);parent.add(stem);
}

export function buildMasterSuite(scene){
  const m=makeMaterials(),g=new THREE.Group();g.name='Suíte master';
  const [bx0,bz0,bx1,bz1]=BEDROOM,[cx0,cz0,cx1,cz1]=CLOSET,[tx0,tz0,tx1,tz1]=BATH,[,,,kz1]=CORRIDOR_EAST;

  // Pisos e forros
  const floorPlane=(mat,x0,z0,x1,z1,y=0,down=false)=>{const p=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,z1-z0),mat);p.rotation.x=down?Math.PI/2:-Math.PI/2;p.position.set((x0+x1)/2,y,(z0+z1)/2);p.receiveShadow=true;p.castShadow=down;g.add(p);return p;};
  m.floorTex.repeat.set((bx1-cx0)/1.4,(kz1-bz0)/2.2);
  floorPlane(m.floor,cx0,bz0,bx1,kz1);
  const bathFloor=m.marble.clone();bathFloor.map=m.marble.map.clone();bathFloor.map.repeat.set(2,2.5);floorPlane(bathFloor,tx0,tz0,tx1,tz1,.004);
  floorPlane(m.ceiling,cx0,bz0,bx1,kz1,H,true);
  // Forro rebaixado com sanca de luz no dormitório
  box(g,m.ceiling,bx0+.45,H-.14,bz0+.45,bx1-.45,H-.02,bz1-.45);
  for(const [x0,z0,x1,z1] of [[bx0+.42,bz0+.42,bx1-.42,bz0+.45],[bx0+.42,bz1-.45,bx1-.42,bz1-.42],[bx0+.42,bz0+.42,bx0+.45,bz1-.42],[bx1-.45,bz0+.42,bx1-.42,bz1-.42]])box(g,m.led,x0,H-.16,z0,x1,H-.15,z1,{cast:false});
  for(const [x,z] of [[3,-1.2],[3,-3.3],[3.3,-5.6],[2.6,-7]]){const d=new THREE.Mesh(new THREE.CircleGeometry(.06,20),m.led);d.rotation.x=Math.PI/2;d.position.set(x,H-.005,z);g.add(d);}

  // Paredes: fachadas com janelas, divisórias com portas
  wall(g,m.plaster,'x',bz0,cx0-T/2,bx1+T/2,[{a:2.7,b:4.1,y0:1.15,y1:2.45},{a:bx0+.4,b:bx1-.3,y0:.06,y1:2.62}]);
  wall(g,m.plaster,'z',bx1,bz0,kz1,[{a:bz0+.5,b:bz1-.6,y0:.06,y1:2.62}]);
  wall(g,m.plaster,'x',bz1,cx0,bx1,[{a:MASTER_DOOR.x0,b:MASTER_DOOR.x1,y0:0,y1:DOOR_H}]);
  wall(g,m.plaster,'x',kz1,cx0,bx1);
  wall(g,m.plaster,'z',bx0,bz0,bz1,[{a:MASTER_CLOSET_DOOR.z0,b:MASTER_CLOSET_DOOR.z1,y0:0,y1:DOOR_H}]);
  wall(g,m.plaster,'z',cx0,bz0,kz1);
  wall(g,m.plaster,'x',cz0,cx0,cx1,[{a:2.4,b:3.3,y0:0,y1:DOOR_H}]);
  windowFrame(g,m,'x',bz0,bx0+.4,bx1-.3,.06,2.62);windowFrame(g,m,'z',bx1,bz0+.5,bz1-.6,.06,2.62);windowFrame(g,m,'x',bz0,2.7,4.1,1.15,2.45,1.4);
  // Porta da suíte aberta para dentro; batentes em madeira
  const leaf=box(g,m.oak,-.45,0,-.02,.45,DOOR_H-.02,.02);leaf.position.set(MASTER_DOOR.x1-.03+Math.cos(-1.45)*.45,(DOOR_H-.02)/2,Math.sin(-1.45)*.45);leaf.rotation.y=1.45;
  box(g,m.brass,MASTER_DOOR.x1-.08,1.02,-.86,MASTER_DOOR.x1-.05,1.06,-.7);
  for(const x of [MASTER_DOOR.x0,MASTER_DOOR.x1])box(g,m.oak,x-.03,0,bz1-T/2-.01,x+.03,DOOR_H,bz1+T/2+.01);
  box(g,m.oak,MASTER_DOOR.x0-.03,DOOR_H,bz1-T/2-.01,MASTER_DOOR.x1+.03,DOOR_H+.06,bz1+T/2+.01);

  // Dormitório: painel ripado e cabeceira na parede do closet
  const slatGeo=new THREE.BoxGeometry(.035,H-.02,.06),slats=new THREE.InstancedMesh(slatGeo,m.slat,64),d=new THREE.Object3D();let n=0;
  for(let z=-6.85;z<=-2.35&&n<64;z+=.095){d.position.set(bx0+T/2+.02,(H-.02)/2,z);d.updateMatrix();slats.setMatrixAt(n++,d.matrix);}
  slats.count=n;slats.castShadow=slats.receiveShadow=true;g.add(slats);
  box(g,m.led,bx0+T/2+.04,H-.05,-6.9,bx0+T/2+.06,H-.04,-2.3,{cast:false});
  const [bedX0,bedZ0,bedX1,bedZ1]=FURNITURE.bed,bcz=(bedZ0+bedZ1)/2;
  rounded(g,m.headboard,bx0+T/2+.13,.82,bcz,.12,1.3,3.5,.05);
  rounded(g,m.walnut,(bedX0+bedX1)/2+.08,.17,bcz,bedX1-bedX0-.2,.3,bedZ1-bedZ0-.1,.03);
  box(g,m.black,(bedX0+bedX1)/2-.9,0,bcz-.9,(bedX0+bedX1)/2+.9,.05,bcz+.9);
  rounded(g,m.sheet,(bedX0+bedX1)/2+.05,.44,bcz,2.05,.24,1.98,.07);
  rounded(g,m.duvet,bedX1-.85,.585,bcz,1.55,.1,2.12,.045);
  rounded(g,m.throwMat,bedX1-.38,.645,bcz,.46,.035,2.16,.015);
  for(const z of [bcz-.47,bcz+.47])rounded(g,m.sheet,bx0+T/2+.36,.73,z,.2,.42,.78,.09,[0,0,-.32]);
  rounded(g,m.sage,bx0+T/2+.6,.72,bcz-.3,.16,.36,.46,.07,[0,0,-.25]);rounded(g,m.camel,bx0+T/2+.6,.72,bcz+.3,.16,.36,.46,.07,[0,0,-.25]);
  rounded(g,m.boucle,bx0+T/2+.78,.68,bcz,.14,.24,.5,.07,[0,0,-.2]);
  for(const key of ['nightstandN','nightstandS']){const [a,b,c,e]=FURNITURE[key];rounded(g,m.walnut,(a+c)/2,.25,(b+e)/2,c-a,.5,e-b,.025);box(g,m.brass,(a+c)/2-.12,.3,(b+e)/2-.005+(e-b)/2,(a+c)/2+.12,.31,(b+e)/2+.005+(e-b)/2);lamp(g,m,(a+c)/2+.02,(b+e)/2,.5);}
  {const [a,b,c,e]=FURNITURE.bench;rounded(g,m.leather,(a+c)/2,.36,(b+e)/2,c-a,.14,e-b,.05);for(const z of [b+.08,e-.08])box(g,m.brass,(a+c)/2-.15,0,z-.015,(a+c)/2+.15,.3,z+.015);}
  const rugMesh=new THREE.Mesh(new THREE.PlaneGeometry(2.9,3.7),m.rug);rugMesh.rotation.x=-Math.PI/2;rugMesh.position.set(6.25,.006,bcz);rugMesh.receiveShadow=true;g.add(rugMesh);
  {const [a,b,c,e]=FURNITURE.lounge,x=(a+c)/2,z=(b+e)/2;rounded(g,m.boucle,x,.34,z+.04,.72,.2,.62,.08);rounded(g,m.boucle,x,.62,b+.1,.76,.5,.16,.07,[-.18,0,0]);
    for(const s of [-1,1]){rounded(g,m.boucle,x+s*.36,.48,z,.12,.32,.7,.05);}
    for(const [dx,dz] of [[-.3,-.25],[.3,-.25],[-.3,.3],[.3,.3]])box(g,m.walnut,x+dx-.02,0,z+dz-.02,x+dx+.02,.24,z+dz+.02);
    const side=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.03,32),m.stone);side.position.set(c+.35,.5,z+.25);g.add(side);const leg=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.5,12),m.brass);leg.position.set(c+.35,.25,z+.25);g.add(leg);}
  {const [a,b,c,e]=FURNITURE.dresser;rounded(g,m.walnut,(a+c)/2,.39,(b+e)/2,c-a,.78,e-b,.02);box(g,m.stone,a,.78,b,c,.81,e);
    for(let i=1;i<4;i++)box(g,m.black,a+(c-a)*i/4-.004,.08,b-.002,a+(c-a)*i/4+.004,.74,b+.002,{cast:false});
    const frame=box(g,m.black,(a+c)/2-.62,1.2,e-.03,(a+c)/2+.62,2.12,e-.005);frame.castShadow=false;
    const pic=new THREE.Mesh(new THREE.PlaneGeometry(1.16,.84),m.art);pic.position.set((a+c)/2,1.66,e-.035);pic.rotation.y=Math.PI;g.add(pic);
    const vase=new THREE.Mesh(new THREE.SphereGeometry(.1,20,14),m.porcelain);vase.scale.set(1,1.4,1);vase.position.set(a+.25,.95,(b+e)/2);g.add(vase);}
  plant(g,m,bx1-.5,bz1-1.15);
  curtain(g,m.sheer,'x',bz0+.14,bx0+.25,bx0+.85);curtain(g,m.sheer,'x',bz0+.14,bx1-.75,bx1-.15);
  curtain(g,m.sheer,'z',bx1-.14,bz0+.2,bz0+.8);curtain(g,m.sheer,'z',bx1-.14,bz1-.75,bz1-.15);

  // Closet: armários em carvalho com luz, ilha com tampo em pedra
  box(g,m.oak,cx0+T/2,0,cz0+T/2+.05,cx0+T/2+.6,2.62,cz1-T/2-.05);
  for(let z=cz0+.6;z<cz1-.3;z+=.55)box(g,m.black,cx0+T/2+.6,.1,z-.004,cx0+T/2+.605,2.5,z+.004,{cast:false});
  box(g,m.led,cx0+T/2+.58,2.55,cz0+.2,cx0+T/2+.6,2.57,cz1-.2,{cast:false});
  box(g,m.oak,cx0+T/2+.65,0,cz1-T/2-.6,cx1-T/2-.05,2.62,cz1-T/2);
  for(let x=cx0+1.2;x<cx1-.1;x+=.5)box(g,m.black,x-.004,.1,cz1-T/2-.605,x+.004,2.5,cz1-T/2-.6,{cast:false});
  rounded(g,m.walnut,3.25,.44,-2.55,.75,.88,1.25,.02);box(g,m.stone,2.85,.88,-3.2,3.65,.91,-1.9);
  const tray=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.02,24),m.brass);tray.position.set(3.25,.93,-2.4);g.add(tray);

  // Banho: revestimento em mármore, bancada dupla, espelho com luz, banheira e box
  box(g,m.marble,cx0+T/2,0,tz0+T/2,cx0+T/2+.01,H,tz1-T/2,{cast:false});
  box(g,m.marble,cx0+T/2,0,tz0+T/2,tx1-T/2,1.15,tz0+T/2+.01,{cast:false});
  box(g,m.marble,tx1-T/2-.01,0,tz0+T/2,tx1-T/2,H,tz1-T/2,{cast:false});
  rounded(g,m.walnut,cx0+T/2+.28,.62,-6.3,.54,.36,2.3,.02);box(g,m.stone,cx0+T/2,.8,-7.47,cx0+T/2+.58,.84,-5.13);
  for(const z of [-6.85,-5.75]){const sink=new THREE.Mesh(new THREE.CylinderGeometry(.19,.15,.13,32),m.porcelain);sink.position.set(cx0+T/2+.3,.905,z);g.add(sink);
    box(g,m.brass,cx0+T/2+.02,.98,z-.015,cx0+T/2+.17,1.0,z+.015);}
  const mirror=new THREE.Mesh(new THREE.PlaneGeometry(2.1,1.05),m.mirror);mirror.position.set(cx0+T/2+.02,1.62,-6.3);mirror.rotation.y=Math.PI/2;g.add(mirror);
  box(g,m.led,cx0+T/2+.02,2.18,-7.33,cx0+T/2+.04,2.2,-5.27,{cast:false});
  rounded(g,m.porcelain,3.35,.29,-7.38,1.55,.58,.76,.2);
  const water=new THREE.Mesh(new THREE.PlaneGeometry(1.35,.56),m.glass);water.rotation.x=-Math.PI/2;water.position.set(3.35,.5,-7.38);g.add(water);
  box(g,m.brass,4.05,.58,-7.4,4.07,.9,-7.36);
  box(g,m.showerGlass,3.6,0,-5.9,3.62,2.2,-4.55,{cast:false});box(g,m.black,3.59,2.2,-5.9,3.63,2.23,-4.55);
  rounded(g,m.boucle,tx1-T/2-.06,1.1,-5.2,.06,.55,.4,.03);

  g.traverse(o=>{if(o.isMesh&&o.material===m.glass)o.castShadow=false;});
  scene.add(g);

  // Sol entrando baixo pelas fachadas dos fundos e leste; o restante é luz ambiente do HDR.
  for(const l of scene.children)if(l.isDirectionalLight)l.intensity=.35;
  for(const l of scene.children)if(l.isHemisphereLight)l.intensity=.9;
  const sun=new THREE.DirectionalLight('#ffe2bd',3.2);sun.position.set(26,15,-24);sun.target.position.set(5.5,0,-4);
  sun.castShadow=true;sun.shadow.mapSize.set(innerWidth<650?1024:2048,innerWidth<650?1024:2048);
  Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:5,far:60});sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;
  scene.add(sun,sun.target);
  const fill=new THREE.PointLight('#ffd9a8',2.2,9,2);fill.position.set(6.7,2.5,-4);scene.add(fill);
  const closetFill=new THREE.PointLight('#ffe3bd',1.2,5,2);closetFill.position.set(3,2.4,-2.2);scene.add(closetFill);
  const bathFill=new THREE.PointLight('#fff0dc',1.3,5,2);bathFill.position.set(3,2.4,-6.3);scene.add(bathFill);
  return g;
}
