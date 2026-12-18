import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {PLATE,CORE,ROOMS,TOTAL_AREA,FLOOR_H,LOBBY_H,floorBase,BALCONY} from '../src/data/layout.js';
import {MASTER_PATH,walkable,clearOfFurniture} from '../src/journey/master-data.js';

const rects=ROOMS.flatMap(r=>r.rects.map(q=>({id:r.id,q})));
const overlap=([a,b,c,d],[e,f,g,h])=>Math.min(c,g)-Math.max(a,e)>1e-9&&Math.min(d,h)-Math.max(b,f)>1e-9;

test('Plan matches the 3D tower: 18 × 16 m plate, 6.8 m ground floor, 3.3 m floors',()=>{
 assert.deepEqual([PLATE.x1-PLATE.x0,PLATE.z1-PLATE.z0],[18,16]);
 assert.equal(LOBBY_H,6.8);assert.equal(FLOOR_H,3.3);
 assert.ok(Math.abs(floorBase(18)-62.9)<1e-9,'PAV_18 slab top in the GLB is y = 62.9');
 assert.ok(BALCONY.z0===PLATE.z1&&BALCONY.z1<=10&&BALCONY.x1<=6.3);
});
test('Rooms stay inside the plate, never overlap and fill it except the core',()=>{
 for(const {id,q:[a,b,c,d]} of rects)assert.ok(a>=PLATE.x0&&c<=PLATE.x1&&b>=PLATE.z0&&d<=PLATE.z1,id);
 for(let i=0;i<rects.length;i++){
  assert.ok(!overlap(rects[i].q,[CORE.x0,CORE.z0,CORE.x1,CORE.z1]),rects[i].id+' × core');
  for(let j=i+1;j<rects.length;j++)assert.ok(!overlap(rects[i].q,rects[j].q),rects[i].id+' × '+rects[j].id);
 }
 const gross=(PLATE.x1-PLATE.x0)*(PLATE.z1-PLATE.z0),core=(CORE.x1-CORE.x0)*(CORE.z1-CORE.z0);
 assert.ok(Math.abs(TOTAL_AREA-(gross-core))<1e-6);
});
test('The apartment keeps four suites',()=>{
 assert.deepEqual(ROOMS.filter(r=>/^(master|suite\d)$/.test(r.id)).map(r=>r.id),['master','suite2','suite3','suite4']);
});
test('Master suite camera never crosses walls or furniture',()=>{
 const curve=new THREE.CatmullRomCurve3(MASTER_PATH.positions.map(p=>new THREE.Vector3(...p)),false,'centripetal'),v=new THREE.Vector3();
 for(let i=0;i<=400;i++){curve.getPoint(i/400,v);assert.ok(walkable(v.x,v.z),`wall at ${v.x.toFixed(2)},${v.z.toFixed(2)}`);assert.ok(clearOfFurniture(v.x,v.z),`furniture at ${v.x.toFixed(2)},${v.z.toFixed(2)}`);assert.ok(v.y>1.4&&v.y<1.8);}
});

import {streetSlots,ROADS,STREET} from '../src/journey/neighborhood.js';
test('Street trees and furniture stand on sidewalks, never on the road or at crossings',()=>{
 for(const opts of [{spacing:22,offset:STREET.treeOffset,phase:4},{spacing:44,offset:STREET.furnitureOffset,phase:15}]){
  const slots=streetSlots(opts);assert.ok(slots.length>8);
  for(const {x,z} of slots)for(const r of ROADS){
   const onX=Math.abs(x-r)<=STREET.half&&Math.abs(z)<200,onZ=Math.abs(z-r)<=STREET.half&&Math.abs(x)<200;
   assert.ok(!onX&&!onZ,`on road at ${x},${z}`);
  }
 }
});
