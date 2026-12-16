// Textos sobre a cena. Tudo calculado a partir de p; só escreve no DOM
// quando o valor muda (sem leituras de layout dentro do quadro).
import * as THREE from 'three';
import { SCENES, local, remap, window01, smooth, sceneAt } from '../core/timeline.js';
import { ROOMS, roomArea, fmtArea, FLOORS } from '../data/layout.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

class Prop {
  constructor(el, prop) { this.el = el; this.prop = prop; this.v = null; }
  set(v) { if (this.v === v) return; this.v = v; this.el.style.setProperty(this.prop, v); }
}

export class Hud {
  constructor(world) {
    this.world = world;
    this.title = $('#title');
    this.letters = $$('#title .t-word span').map((el, i, arr) => ({ el, o: new Prop(el, '--o'), x: new Prop(el, '--x'), k: i - (arr.length - 1) / 2 }));
    this.titleO = new Prop(this.title, '--o');
    this.caps = $$('.cap').map((el) => ({
      el, scene: el.dataset.scene, a: +el.dataset.a, b: +el.dataset.b,
      o: new Prop(el, '--o'), y: new Prop(el, '--y'),
    }));
    this.floorsEl = $('#floors-n'); this.floorsV = -1;
    this.disc = $$('#disc li').map((el) => ({ el, a: +el.dataset.a, b: +el.dataset.b, on: null }));
    this.garageList = $$('#garage-list li').map((el) => ({ el, at: +el.dataset.at, on: null }));
    this.clash = $('#clash'); this.clashO = new Prop(this.clash, '--o'); this.clashX = new Prop(this.clash, '--cx'); this.clashY = new Prop(this.clash, '--cy');
    this.clashOk = null;
    this.elev = $('#elev'); this.elevN = $('#elev-n'); this.elevV = null;
    this.rooms = $$('#rooms li');
    this.roomData = this.rooms.map((el) => ({ el, a: +el.dataset.a, b: +el.dataset.b, o: new Prop(el, '--o') }));
    for (const r of this.rooms) { const room = ROOMS.find((x) => x.id === r.dataset.room); if (room) r.querySelector('small').textContent = fmtArea(roomArea(room)); }
    this.progBar = new Prop($('#prog'), '--p');
    this.progLabel = $('#prog-label'); this.progN = $('#prog-n'); this.lastScene = null;
    this.hint = new Prop($('#hint'), '--o');
    this.v3 = new THREE.Vector3();
    this.w = innerWidth; this.h = innerHeight;
  }
  resize(w, h) { this.w = w; this.h = h; }

  update(p, inCine) {
    // título monumental: letras se afastam e somem (como a abertura do vídeo)
    const lt = local(p, 'terreno');
    const spread = smooth(remap(lt, 0.05, 0.85));
    this.titleO.set((1 - remap(lt, 0.35, 0.85)).toFixed(3));
    for (const L of this.letters) { L.x.set((L.k * spread * 28).toFixed(2) + 'vw'); L.o.set((1 - spread * (0.6 + Math.abs(L.k) * 0.2)).toFixed(3)); }
    this.hint.set((1 - remap(lt, 0.02, 0.2)).toFixed(3));

    for (const c of this.caps) {
      const x = local(p, c.scene);
      const o = window01(x, c.a, c.b, 0.07);
      c.o.set(o.toFixed(3));
      c.y.set(((1 - o) * (x < (c.a + c.b) / 2 ? 24 : -24)).toFixed(1) + 'px');
    }
    // pavimentos
    const fl = this.world.state.floor;
    if (fl !== this.floorsV) { this.floorsV = fl; this.floorsEl.textContent = String(Math.min(FLOORS, fl)).padStart(2, '0'); }
    const lc = local(p, 'construcao');
    for (const d of this.disc) { const on = lc >= d.a && lc < d.b ? 'on' : lc >= d.b ? 'done' : ''; if (on !== d.on) { d.on = on; d.el.className = on; } }
    const lg = local(p, 'garagem');
    for (const g of this.garageList) { const on = lg >= g.at; if (on !== g.on) { g.on = on; g.el.classList.toggle('on', on); } }
    // marcador de interferência (clash) projetado no modelo
    const co = window01(lc, 0.72, 0.88, 0.03);
    this.clashO.set(co.toFixed(3));
    if (co > 0) {
      this.v3.copy(this.world.state.clash).project(this.world.camera);
      this.clashX.set(((this.v3.x * 0.5 + 0.5) * this.w).toFixed(1) + 'px');
      this.clashY.set(((-this.v3.y * 0.5 + 0.5) * this.h).toFixed(1) + 'px');
      const ok = lc > 0.8;
      if (ok !== this.clashOk) { this.clashOk = ok; this.clash.classList.toggle('ok', ok); }
    }
    // elevador
    const le = local(p, 'elevador');
    const showE = le > 0.3 && le < 0.995 ? 1 : 0;
    this.elev.style.opacity = showE;
    const n = this.world.state.cabFloor; const txt = n === 0 ? 'T' : String(n).padStart(2, '0');
    if (txt !== this.elevV) { this.elevV = txt; this.elevN.textContent = txt; }
    // ambientes do apartamento
    const la = local(p, 'apto');
    for (const r of this.roomData) r.o.set(window01(la, r.a, r.b, 0.04).toFixed(3));
    // progresso por cena
    const s = sceneAt(p);
    this.progBar.set(p.toFixed(4));
    if (s !== this.lastScene) { this.lastScene = s; this.progLabel.textContent = s.label; this.progN.textContent = String(SCENES.indexOf(s) + 1).padStart(2, '0'); }
  }
}
