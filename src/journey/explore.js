import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';

// Exploration changes the camera around actual geometry; it never moves a flat image.
export class ExploreScene {
  constructor(cameras, canvas, invalidate, stopPlayback) {
    this.cameras=cameras; this.canvas=canvas; this.invalidate=invalidate; this.stopPlayback=stopPlayback;
    this.button=document.querySelector('#explore-scene');this.panel=document.querySelector('#explore-controls');
    this.active=false;this.scene='tower';this.controls=null;
    this.button.addEventListener('click',()=>this.active?this.leave():this.enter());
    this.panel.querySelectorAll('[data-orbit]').forEach(b=>b.addEventListener('click',()=>this.adjust(b.dataset.orbit)));
    canvas.addEventListener('keydown',e=>{if(!this.active)return;const keys={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down','+':'in','-':'out',Escape:'close'};if(keys[e.key]){e.preventDefault();this.adjust(keys[e.key]);}});
  }
  setScene(scene,p,loaded=true) {
    const available=loaded&&(scene==='tower'||scene==='foundation');
    if(this.active&&this.scene!==scene)this.leave();
    this.scene=scene;this.progress=p;this.button.hidden=!available;
  }
  enter() {
    this.stopPlayback();const camera=this.cameras[this.scene];if(!camera)return;
    this.active=true;camera.clearViewOffset();
    this.controls=new OrbitControls(camera,this.canvas);this.controls.enableDamping=true;this.controls.dampingFactor=.12;this.controls.enablePan=false;
    this.controls.minPolarAngle=.12;this.controls.maxPolarAngle=Math.PI*.48;
    this.controls.minDistance=this.scene==='foundation'?22:35;this.controls.maxDistance=230;
    this.controls.target.set(0,this.scene==='foundation'?-5: this.progress<.26?3:Math.min(37,10+Math.max(0,this.progress-.26)/.2*27),0);
    this.controls.addEventListener('change',this.invalidate);this.controls.update();
    this.button.textContent='Voltar ao passeio';this.button.setAttribute('aria-pressed','true');this.panel.hidden=false;
    document.body.classList.add('exploring');this.canvas.tabIndex=0;this.canvas.focus({preventScroll:true});this.invalidate();
  }
  leave() {
    if(!this.active)return;this.controls.dispose();this.controls=null;this.active=false;
    this.canvas.style.touchAction='pan-y';this.canvas.removeAttribute('tabindex');
    this.button.textContent='Explorar em 3D';this.button.setAttribute('aria-pressed','false');this.panel.hidden=true;document.body.classList.remove('exploring');this.invalidate();
  }
  adjust(action) {
    if(action==='close'){this.leave();this.button.focus();return;}if(!this.controls)return;
    const c=this.cameras[this.scene],offset=c.position.clone().sub(this.controls.target),s=new THREE.Spherical().setFromVector3(offset);
    if(action==='left')s.theta-=.22;if(action==='right')s.theta+=.22;if(action==='up')s.phi-=.13;if(action==='down')s.phi+=.13;
    if(action==='in')s.radius*=.85;if(action==='out')s.radius/= .85;
    s.phi=THREE.MathUtils.clamp(s.phi,this.controls.minPolarAngle,this.controls.maxPolarAngle);s.radius=THREE.MathUtils.clamp(s.radius,this.controls.minDistance,this.controls.maxDistance);
    c.position.copy(this.controls.target).add(new THREE.Vector3().setFromSpherical(s));this.controls.update();this.invalidate();
  }
  update(){this.controls?.update();}
}
