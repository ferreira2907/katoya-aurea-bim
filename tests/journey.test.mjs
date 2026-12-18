import test from 'node:test';
import assert from 'node:assert/strict';
import {CHAPTERS,chapterAt,floorState,sceneTransition} from '../src/journey/timeline.js';
test('Complete route covers every progress value without gaps',()=>{
 assert.equal(CHAPTERS[0].start,0);assert.equal(CHAPTERS.at(-1).end,1);
 for(let i=1;i<CHAPTERS.length;i++)assert.equal(CHAPTERS[i].start,CHAPTERS[i-1].end);
 assert.deepEqual(CHAPTERS.map(c=>c.id),['terreno','projeto','fundacoes','construcao','fachada','lobby','elevador','living','jantar','cozinha','suite-master']);
 for(let p=0;p<1;p+=.001){const c=chapterAt(p);assert.ok(p>=c.start&&p<c.end);}
});
test('20 floors build in order and finishes never precede structure',()=>{
 for(let p=0;p<=1;p+=.001)for(let k=0;k<20;k++){
  const s=floorState(p,k);assert.ok(s.finish<=s.structure);
  if(k)assert.ok(s.structure<=floorState(p,k-1).structure);
 }
 for(let k=0;k<20;k++){assert.equal(floorState(.25,k).structure,0);assert.equal(floorState(.46,k).finish,1);}
});
test('Scrolling backwards restores exactly the previous construction state',()=>{
 const forward=Array.from({length:201},(_,i)=>Array.from({length:20},(_,k)=>floorState(i/200,k)));
 for(let i=200;i>=0;i--)assert.deepEqual(Array.from({length:20},(_,k)=>floorState(i/200,k)),forward[i]);
});
test('Scene joins are continuous and blend at their boundaries',()=>{
 for(const p of [.16,.26,.57,.66,.78,.91]){assert.ok(Math.abs(sceneTransition(p).alpha-.5)<1e-8);assert.equal(sceneTransition(p-.009).alpha,0);assert.equal(sceneTransition(p+.009).alpha,1);}
 assert.equal(sceneTransition(.4),null);
});
