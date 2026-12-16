// O ÚNICO requestAnimationFrame do site. Ordem fixa por quadro:
// 1) Lenis avança o scroll (amortecimento por tempo, única suavização)
// 2) leitores calculam estado a partir do scroll (sem ler layout)
// 3) escritas no DOM e desenho WebGL
export class Loop {
  constructor() { this.tasks = []; this.running = false; this.last = 0; this._tick = this.tick.bind(this); }
  add(fn, order = 0) { this.tasks.push({ fn, order }); this.tasks.sort((a, b) => a.order - b.order); return () => (this.tasks = this.tasks.filter((t) => t.fn !== fn)); }
  start() { if (this.running) return; this.running = true; this.last = performance.now(); requestAnimationFrame(this._tick); }
  stop() { this.running = false; }
  tick(t) {
    if (!this.running) return;
    const dt = Math.min(100, t - this.last); this.last = t;
    for (const k of this.tasks) k.fn(t, dt);
    requestAnimationFrame(this._tick);
  }
}

/** resolução adaptativa: baixa a densidade de pixels quando o quadro passa do orçamento */
export class Governor {
  constructor(renderer, { max, min = 0.6, maxPixels }) {
    this.r = renderer; this.max = max; this.min = min; this.maxPixels = maxPixels;
    this.ratio = max; this.ema = 16.7; this.bad = 0; this.good = 0; this.cooldown = 0; this.w = 1; this.h = 1;
  }
  fit(w, h) {
    this.w = w; this.h = h;
    const cap = Math.sqrt(this.maxPixels / (w * h));
    this.ceiling = Math.min(this.max, cap); // o teto de pixels vale mesmo abaixo do mínimo (telas 2K/4K)
    this.floor = Math.min(this.min, this.ceiling);
    this.ratio = Math.min(this.ratio, this.ceiling);
    this.apply();
  }
  apply() { this.r.setPixelRatio(this.ratio); this.r.setSize(this.w, this.h, false); this.onApply?.(this.w, this.h, this.ratio); }
  sample(dt) {
    if (this.cooldown > 0) { this.cooldown--; return; }
    this.ema += (dt - this.ema) * 0.08;
    if (this.ema > 19.5) { if (++this.bad > 12 && this.ratio > this.floor) { this.ratio = Math.max(this.floor, this.ratio - 0.12); this.apply(); this.bad = 0; this.cooldown = 40; this.ema = 16.7; } }
    else this.bad = 0;
    if (this.ema < 12.5) { if (++this.good > 240 && this.ratio < this.ceiling) { this.ratio = Math.min(this.ceiling, this.ratio + 0.1); this.apply(); this.good = 0; this.cooldown = 60; } }
    else this.good = 0;
  }
}
