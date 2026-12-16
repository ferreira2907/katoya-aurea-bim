// Motor de sequência de imagens pré-renderizadas (opção B/C) para receber
// renders do Blender/Unreal/Lumion/D5 quando existirem.
//
// · carrega progressivamente: primeiro um quadro a cada 8, depois preenche
// · prioriza os quadros perto da posição atual (e na direção do movimento)
// · decodifica fora da thread principal (createImageBitmap)
// · cache LRU com limite de memória (bytes = w × h × 4)
// · nunca mostra tela preta: desenha o quadro carregado mais próximo
// · versões separadas para desktop e celular (manifest.variants)
//
// manifest.json: { "count": 240, "fps": 30, "variants": { "desktop": { "w": 1920, "h": 1080, "path": "d/%04d.webp" }, "mobile": { "w": 1080, "h": 1920, "path": "m/%04d.webp" } } }
export class FrameSequence {
  constructor(canvas, baseUrl, { memoryMB = (matchMedia('(pointer: coarse)').matches ? 160 : 360), concurrency = 6, variant } = {}) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d', { alpha: false, desynchronized: true });
    this.base = baseUrl.replace(/\/$/, '') + '/';
    this.memLimit = memoryMB * 1048576; this.conc = concurrency; this.variantName = variant;
    this.cache = new Map(); // i → ImageBitmap (ordem = uso recente)
    this.inflight = new Map(); this.failed = new Set();
    this.target = 0; this.drawn = -1; this.dir = 1; this.bytes = 0; this.ready = false;
    this.stats = { decoded: 0, evicted: 0, misses: 0, fallbacks: 0 };
  }
  async init() {
    const m = await (await fetch(this.base + 'manifest.json')).json();
    this.m = m; this.count = m.count;
    const portrait = innerHeight > innerWidth;
    const name = this.variantName || (portrait && m.variants.mobile ? 'mobile' : 'desktop');
    this.v = m.variants[name]; this.frameBytes = this.v.w * this.v.h * 4;
    this.maxFrames = Math.max(12, Math.floor(this.memLimit / this.frameBytes));
    // passada inicial esparsa: garante um quadro "perto" de qualquer posição
    const coarse = []; for (let i = 0; i < this.count; i += 8) coarse.push(i);
    await Promise.all(coarse.slice(0, 4).map((i) => this.load(i)));
    this.ready = true; this.coarse = coarse.slice(4);
    return this;
  }
  url(i) { return this.base + this.v.path.replace(/%0(\d)d/, (_, n) => String(i + 1).padStart(+n, '0')); }
  async load(i) {
    if (this.cache.has(i) || this.inflight.has(i) || this.failed.has(i)) return;
    const ctrl = new AbortController();
    const job = (async () => {
      try {
        const r = await fetch(this.url(i), { signal: ctrl.signal, priority: Math.abs(i - this.target) < 6 ? 'high' : 'low' });
        if (!r.ok) throw new Error(r.status);
        const bmp = await createImageBitmap(await r.blob());
        this.cache.set(i, bmp); this.bytes += this.frameBytes; this.stats.decoded++;
        this.evict();
        if (Math.abs(i - this.target) < Math.abs(this.drawn - this.target)) this.needsDraw = true;
      } catch (e) { if (e.name !== 'AbortError') this.failed.add(i); }
      finally { this.inflight.delete(i); }
    })();
    this.inflight.set(i, { job, ctrl });
    return job;
  }
  evict() {
    while (this.cache.size > this.maxFrames) {
      // remove o quadro mais distante da posição atual (não só o mais antigo)
      let far = -1, fd = -1;
      for (const k of this.cache.keys()) { const d = Math.abs(k - this.target) * (Math.sign(k - this.target) === this.dir ? 0.6 : 1); if (d > fd) { fd = d; far = k; } }
      const b = this.cache.get(far); b.close?.(); this.cache.delete(far); this.bytes -= this.frameBytes; this.stats.evicted++;
    }
  }
  /** chamado pelo laço central com t ∈ [0,1] */
  update(t) {
    if (!this.ready) return false;
    const i = Math.round(t * (this.count - 1));
    if (i !== this.target) { this.dir = Math.sign(i - this.target) || this.dir; this.target = i; }
    // cancela downloads que ficaram longe (inversão de direção, saltos)
    for (const [k, { ctrl }] of this.inflight) if (Math.abs(k - i) > this.maxFrames / 2) ctrl.abort();
    // fila: janela à frente (direção do movimento) + atrás + passada esparsa
    const want = [];
    for (let d = 0; d < 24; d++) { want.push(i + d * this.dir); if (d < 10) want.push(i - d * this.dir); }
    while (this.coarse.length && want.length < 40) want.push(this.coarse.shift());
    for (const k of want) { if (this.inflight.size >= this.conc) break; if (k >= 0 && k < this.count) this.load(k); }
    return this.draw();
  }
  draw() {
    const i = this.target;
    let k = i;
    if (!this.cache.has(i)) {
      this.stats.misses++;
      // quadro válido mais próximo (prefere o lado de onde viemos → movimento coerente)
      for (let d = 1; d < this.count; d++) { if (this.cache.has(i - d * this.dir)) { k = i - d * this.dir; break; } if (this.cache.has(i + d * this.dir)) { k = i + d * this.dir; break; } }
      if (!this.cache.has(k)) return false;
      this.stats.fallbacks++;
    }
    if (k === this.drawn && !this.needsDraw) return false;
    const bmp = this.cache.get(k); this.cache.delete(k); this.cache.set(k, bmp); // LRU
    const { width: W, height: H } = this.canvas;
    const s = Math.max(W / bmp.width, H / bmp.height); // cover
    const w = bmp.width * s, h = bmp.height * s;
    this.ctx.drawImage(bmp, (W - w) / 2, (H - h) / 2, w, h);
    this.drawn = k; this.needsDraw = false;
    return true;
  }
  dispose() { for (const b of this.cache.values()) b.close?.(); this.cache.clear(); for (const { ctrl } of this.inflight.values()) ctrl.abort(); }
}
