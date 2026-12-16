// Conteúdo institucional: revelações, contadores, planta interativa (gerada
// de data/layout.js), mapa estilizado, formulário e cursor.
import { ROOMS, WALLS, PLATE, COLUMNS, BALCONY, CORE, ELEVATOR, roomArea, fmtArea, TOTAL_AREA } from '../data/layout.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export function splitWords() {
  for (const el of $$('.split')) {
    let i = 0;
    const walk = (node) => {
      for (const n of [...node.childNodes]) {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((t) => {
            if (!t) return;
            if (/^\s+$/.test(t)) { frag.append(' '); return; }
            const w = document.createElement('span'); w.className = 'w';
            const s = document.createElement('span'); s.textContent = t; s.style.setProperty('--i', i++);
            w.append(s); frag.append(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      }
    };
    walk(el);
  }
}

export function reveals(loop) {
  const counters = [];
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('in'); io.unobserve(e.target);
      for (const c of $$('[data-count]', e.target)) counters.push({ el: c, to: +c.dataset.count, dec: +(c.dataset.dec || 0), t: 0 });
      if (e.target.matches('[data-count]')) counters.push({ el: e.target, to: +e.target.dataset.count, dec: +(e.target.dataset.dec || 0), t: 0 });
    }
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.01 });
  $$('.reveal, .split').forEach((el) => {
    const sib = el.parentElement ? [...el.parentElement.children].filter((x) => x.classList.contains('reveal')) : [];
    const idx = sib.indexOf(el); if (idx > 0) el.style.setProperty('--d', Math.min(idx, 6) * 90 + 'ms');
    io.observe(el);
  });
  // contadores animados pelo laço central (duração 1,6 s, por tempo)
  loop.add((t, dt) => {
    for (let i = counters.length - 1; i >= 0; i--) {
      const c = counters[i]; c.t = Math.min(1, c.t + dt / 1600);
      const e = 1 - Math.pow(1 - c.t, 4);
      c.el.textContent = (c.to * e).toLocaleString('pt-BR', { minimumFractionDigits: c.dec, maximumFractionDigits: c.dec });
      if (c.t >= 1) counters.splice(i, 1);
    }
  }, 50);
}

const SHORT = { jantar: 'Jantar', cozinha: 'Cozinha', office: 'Office', master: 'Suíte master', suite2: 'Suíte 2', suite3: 'Suíte 3', suite4: 'Suíte 4', corredor: 'Circulação', estar: 'Estar íntimo' };
export function plan() {
  const host = $('#plan'); if (!host) return;
  const pad = 1.4;
  const x0 = PLATE.x0 - pad, z0 = PLATE.z0 - pad, w = PLATE.x1 - PLATE.x0 + pad * 2 + 2.6, h = BALCONY.z1 - PLATE.z0 + pad * 2;
  const r = (v) => +v.toFixed(3);
  let s = `<svg viewBox="${r(x0)} ${r(z0)} ${r(w)} ${r(h)}" role="img" aria-label="Planta do pavimento-tipo do ÁUREA">`;
  s += `<rect class="bal" x="${BALCONY.x0}" y="${BALCONY.z0}" width="${BALCONY.x1 - BALCONY.x0}" height="${BALCONY.z1 - BALCONY.z0}" data-room="varanda"/>`;
  for (const room of ROOMS) for (const [a, b, c, d] of room.rects) s += `<rect class="room" data-room="${room.id}" x="${a}" y="${b}" width="${c - a}" height="${d - b}"/>`;
  s += `<rect class="ext" x="${PLATE.x0}" y="${PLATE.z0}" width="${PLATE.x1 - PLATE.x0}" height="${PLATE.z1 - PLATE.z0}"/>`;
  s += `<rect class="ext" x="${ELEVATOR.x0}" y="${ELEVATOR.z0}" width="${ELEVATOR.x1 - ELEVATOR.x0}" height="${ELEVATOR.z1 - ELEVATOR.z0}"/>`;
  s += `<rect class="col" x="${CORE.x0}" y="${CORE.z0}" width="${CORE.x1 - CORE.x0}" height="${CORE.z1 - CORE.z0}" opacity=".18"/>`;
  for (const [a, b, c, d] of WALLS) s += `<line class="wall" x1="${a}" y1="${b}" x2="${c}" y2="${d}"/>`;
  s += `<line class="glass" x1="${PLATE.x0 + 0.1}" y1="${PLATE.z1 - 0.12}" x2="${PLATE.x1 - 0.1}" y2="${PLATE.z1 - 0.12}"/>`;
  for (const [x, z] of COLUMNS) s += `<rect class="col" x="${x - 0.3}" y="${z - 0.3}" width=".6" height=".6"/>`;
  for (const room of ROOMS) {
    const [a, b, c, d] = room.rects[0]; if ((c - a) * (d - b) < 9) continue;
    s += `<text class="lbl" x="${r((a + c) / 2)}" y="${r((b + d) / 2)}" text-anchor="middle">${SHORT[room.id] || room.name}</text>`;
  }
  s += `<text class="lbl" x="${(BALCONY.x0 + BALCONY.x1) / 2}" y="${(BALCONY.z0 + BALCONY.z1) / 2 + 0.15}" text-anchor="middle">Varanda</text>`;
  s += `<text class="lbl" x="${PLATE.x1 + 1.3}" y="${ELEVATOR.z1 + 1}" text-anchor="middle">Elev.</text>`;
  s += '</svg>';
  host.innerHTML = s;
  const list = $('#plan-list');
  const all = [...ROOMS.map((x) => ({ id: x.id, name: x.name, area: roomArea(x) })), { id: 'varanda', name: 'Varanda gourmet', area: (BALCONY.x1 - BALCONY.x0) * (BALCONY.z1 - BALCONY.z0) }];
  list.innerHTML = all.map((x) => `<li data-room="${x.id}"><span>${x.name}</span><span>${fmtArea(x.area)}</span></li>`).join('');
  $('#plan-total').textContent = fmtArea(TOTAL_AREA);
  const title = $('#plan-room'), area = $('#plan-area');
  let selectedExplicitly = false;
  const select = (id) => {
    const it = all.find((x) => x.id === id);
    $$('[data-room]', host.parentElement.parentElement).forEach((el) => el.classList.toggle('on', el.dataset.room === id));
    title.textContent = it ? it.name : 'Passe o cursor pela planta';
    area.textContent = it ? fmtArea(it.area) : '—';
  };
  for (const el of $$('[data-room]', host.parentElement.parentElement)) {
    const item = all.find(x => x.id === el.dataset.room);
    el.setAttribute('tabindex', '0');
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', item ? `${item.name}, ${fmtArea(item.area)}` : el.dataset.room);
    el.addEventListener('pointerenter', () => { if (!selectedExplicitly) select(el.dataset.room); });
    el.addEventListener('click', () => { selectedExplicitly = true; select(el.dataset.room); });
    el.addEventListener('focus', () => select(el.dataset.room));
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectedExplicitly = true; select(el.dataset.room); } });
  }
  select('living');
}

export function map() {
  const host = $('#map'); if (!host) return;
  let s = '<svg viewBox="0 0 600 420"><rect width="600" height="420" fill="#e6dfd2"/>';
  let seed = 5; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // malha urbana levemente rotacionada (como os Jardins)
  s += '<g transform="rotate(-28 300 210)" stroke="#cfc6b6" stroke-width="7" fill="none">';
  for (let i = -6; i < 14; i++) s += `<line x1="${i * 58}" y1="-300" x2="${i * 58}" y2="760"/>`;
  for (let j = -6; j < 14; j++) s += `<line x1="-300" y1="${j * 46}" x2="900" y2="${j * 46}"/>`;
  s += '</g>';
  s += '<path d="M -20 300 C 120 250, 260 270, 620 120" stroke="#b9ae9b" stroke-width="16" fill="none"/>';
  s += '<path d="M 380 -20 C 400 120, 440 260, 470 440" stroke="#b9ae9b" stroke-width="12" fill="none"/>';
  s += '<ellipse cx="510" cy="350" rx="90" ry="60" fill="#bfc6a8"/>';
  s += '<text x="510" y="355" text-anchor="middle" font-family="Archivo Variable" font-size="11" letter-spacing="2" fill="#5d6448">IBIRAPUERA</text>';
  s += '<text x="40" y="282" font-family="Archivo Variable" font-size="11" letter-spacing="2" fill="#8b857b">AV. PAULISTA</text>';
  for (const r of [40, 80, 120]) s += `<circle cx="250" cy="190" r="${r}" fill="none" stroke="#b8955a" stroke-width="1" stroke-dasharray="3 5" opacity=".7"/>`;
  s += '<circle cx="250" cy="190" r="9" fill="#16161a"/><circle cx="250" cy="190" r="3.5" fill="#d8b77a"/>';
  s += '<text x="266" y="184" font-family="Archivo Variable" font-weight="800" font-size="16" fill="#16161a">ÁUREA</text>';
  s += '<text x="266" y="202" font-family="Instrument Serif" font-style="italic" font-size="15" fill="#b8955a">Jardins</text>';
  s += '</svg>';
  host.innerHTML = s;
}

export function form() {
  const f = $('#form'); if (!f) return;
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f));
    if (!f.reportValidity() || !d.nome || !d.email) { f.querySelector(d.nome ? '[name=email]' : '[name=nome]').focus(); return; }
    const body = `Nome: ${d.nome}\nE-mail: ${d.email}\nWhatsApp: ${d.fone || '-'}\nProjeto: ${d.tipo}\nÁrea: ${d.area || '-'} m²\n\n${d.msg || ''}`;
    $('#form-ok').hidden = false;
    $('#form-ok').textContent = `Prévia do pedido: ${d.tipo}. Esta é uma demonstração; seus dados não foram enviados nem armazenados.`;
  });
}

export function cursor(loop) {
  const el = $('#cursor');
  if (!el || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  document.documentElement.classList.add('has-cursor');
  let tx = -100, ty = -100, x = -100, y = -100, big = false;
  addEventListener('pointermove', (e) => { tx = e.clientX; ty = e.clientY; }, { passive: true });
  addEventListener('pointerover', (e) => {
    const b = !!e.target.closest('a,button,[data-cursor],.room,#plan-list li');
    if (b !== big) { big = b; el.classList.toggle('big', b); }
  }, { passive: true });
  loop.add((t, dt) => {
    const k = 1 - Math.exp(-dt / 55); // suavização por tempo (independe da taxa de quadros)
    const nx = x + (tx - x) * k, ny = y + (ty - y) * k;
    if (Math.abs(nx - x) + Math.abs(ny - y) < 0.05) return;
    x = nx; y = ny; el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
  }, 60);
}
