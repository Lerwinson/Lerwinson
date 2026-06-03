/* ============================================================
   UI helpers — icons, toasts, modals, charts, DOM utils
   Desarrollado por Lerwinson Mendoza © 2026
   ============================================================ */

/* ---------- safe HTML escaping ---------- */
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- SVG icon set (stroke-based, inherits currentColor) ---------- */
const I = (p) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" class="icon">${p}</svg>`;
export const icons = {
  dashboard: I('<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>'),
  sofa: I('<path d="M4 11V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3"/><path d="M3 11a2 2 0 0 1 2 2v3h14v-3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v5H1v-5a2 2 0 0 1 2-2Z"/><path d="M5 19v2M19 19v2"/>'),
  box: I('<path d="M21 8 12 3 3 8v8l9 5 9-5Z"/><path d="m3 8 9 5 9-5M12 13v8"/>'),
  cube: I('<path d="M12 2 2 7v10l10 5 10-5V7Z"/><path d="m2 7 10 5 10-5M12 12v10"/>'),
  inventory: I('<path d="M3 7h18v4H3zM5 11v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8M9 15h6"/>'),
  users: I('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13A4 4 0 0 1 16 11"/>'),
  doc: I('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M9 13h6M9 17h4"/>'),
  chart: I('<path d="M3 3v18h18"/><path d="m7 14 3-3 3 3 5-6"/>'),
  info: I('<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>'),
  search: I('<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>'),
  plus: I('<path d="M12 5v14M5 12h14"/>'),
  edit: I('<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>'),
  trash: I('<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>'),
  copy: I('<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>'),
  archive: I('<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8M10 12h4"/>'),
  restore: I('<path d="M3 7v6h6"/><path d="M3 13a9 9 0 1 0 3-7.7L3 8"/>'),
  close: I('<path d="M18 6 6 18M6 6l12 12"/>'),
  sun: I('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
  moon: I('<path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z"/>'),
  rotate: I('<path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 3v5h-5"/>'),
  explode: I('<path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l2.5 2.5M16.5 16.5 19 19M19 5l-2.5 2.5M7.5 16.5 5 19"/>'),
  ruler: I('<path d="M3 8h18v8H3z"/><path d="M7 8v3M11 8v4M15 8v3M19 8v4"/>'),
  download: I('<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>'),
  qr: I('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v7M17 20h4"/>'),
  whatsapp: I('<path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 21l2.2-5.3A8.5 8.5 0 1 1 21 11.5Z"/><path d="M8.5 9.5c.5 3 2.5 5 5.5 5.5"/>'),
  sparkles: I('<path d="M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8Z"/><path d="M5 16l.8 1.8L7.5 18.5l-1.7.7L5 21l-.8-1.8L2.5 18.5l1.7-.7ZM19 14l.6 1.4 1.4.6-1.4.6L19 18l-.6-1.4-1.4-.6 1.4-.6Z"/>'),
  menu: I('<path d="M3 6h18M3 12h18M3 18h18"/>'),
  layers: I('<path d="m12 2 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 17l9 5 9-5"/>'),
  alert: I('<path d="M10.3 3.3 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.3a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/>'),
  cart: I('<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/>'),
  trend: I('<path d="M23 6l-9.5 9.5-5-5L1 18"/><path d="M17 6h6v6"/>'),
  globe: I('<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20 15 15 0 0 1 0-20Z"/>'),
};

/* ---------- toasts ---------- */
export function toast(msg, type = 'success') {
  const root = document.getElementById('toasts');
  const colors = { success: 'border-emerald-400/40 text-emerald-200', error: 'border-red-400/40 text-red-200', info: 'border-electric/50 text-blue-100' };
  const el = document.createElement('div');
  el.className = `toast glass card border ${colors[type] || colors.info} px-4 py-3 rounded-xl shadow-glow-sm flex items-center gap-3 max-w-xs`;
  el.innerHTML = `<span class="h-2 w-2 rounded-full ${type === 'error' ? 'bg-red-400' : type === 'info' ? 'bg-electric' : 'bg-emerald-400'} shrink-0"></span><span class="text-sm">${esc(msg)}</span>`;
  root.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateY(8px)'; el.style.transition = 'all .3s'; setTimeout(() => el.remove(), 300); }, 2800);
}

/* ---------- modal ---------- */
export function openModal(html, { size = 'lg', onMount } = {}) {
  const root = document.getElementById('modal-root');
  const sizes = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl', full: 'max-w-7xl' };
  root.innerHTML = `
    <div class="fixed inset-0 z-[110] flex items-start justify-center overflow-y-auto p-4 sm:p-6" id="modal-overlay">
      <div class="fixed inset-0 bg-black/70 backdrop-blur-sm" data-close></div>
      <div class="relative my-6 w-full ${sizes[size]} glass card rounded-2xl border border-white/10 shadow-glow view-enter">
        ${html}
      </div>
    </div>`;
  const overlay = root.querySelector('#modal-overlay');
  overlay.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeModal));
  const escHandler = (e) => { if (e.key === 'Escape') closeModal(); };
  document.addEventListener('keydown', escHandler);
  root._escHandler = escHandler;
  if (onMount) onMount(root);
  return root;
}
export function closeModal() {
  const root = document.getElementById('modal-root');
  if (root._escHandler) document.removeEventListener('keydown', root._escHandler);
  root.innerHTML = '';
}

export function confirmDialog({ title, message, confirmText = 'Confirmar', danger = true, onConfirm }) {
  openModal(`
    <div class="p-6">
      <h3 class="text-lg font-bold mb-2">${esc(title)}</h3>
      <p class="text-slate-300 text-sm mb-6">${esc(message)}</p>
      <div class="flex justify-end gap-3">
        <button class="btn btn-ghost" data-close>Cancelar</button>
        <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="confirm-ok">${esc(confirmText)}</button>
      </div>
    </div>`, { size: 'sm' });
  document.getElementById('confirm-ok').addEventListener('click', () => { closeModal(); onConfirm && onConfirm(); });
}

/* ---------- simple SVG charts (no deps) ---------- */
export function barChart(data, { height = 160, color = '#0066FF', valueKey = 'value', labelKey = 'label' } = {}) {
  const max = Math.max(1, ...data.map((d) => d[valueKey]));
  const bw = 100 / data.length;
  const bars = data.map((d, i) => {
    const h = (d[valueKey] / max) * 84;
    const x = i * bw + bw * 0.18;
    const w = bw * 0.64;
    return `<g>
      <rect x="${x}" y="${90 - h}" width="${w}" height="${h}" rx="1.4" fill="url(#barg)"><title>${esc(d[labelKey])}: ${d[valueKey]}</title></rect>
      <text x="${x + w / 2}" y="98" font-size="3.2" fill="#7e8aa3" text-anchor="middle">${esc(d[labelKey])}</text>
    </g>`;
  }).join('');
  return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" style="width:100%;height:${height}px">
    <defs><linearGradient id="barg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="#001F4D"/></linearGradient></defs>
    ${bars}</svg>`;
}

export function lineChart(data, { height = 170, valueKey = 'value' } = {}) {
  const max = Math.max(1, ...data.map((d) => d[valueKey]));
  const min = Math.min(...data.map((d) => d[valueKey]));
  const span = Math.max(1, max - min);
  const pts = data.map((d, i) => {
    const x = (i / (data.length - 1)) * 100;
    const y = 90 - ((d[valueKey] - min) / span) * 78;
    return [x, y];
  });
  const path = pts.map((p, i) => (i === 0 ? `M ${p[0]} ${p[1]}` : `L ${p[0]} ${p[1]}`)).join(' ');
  const area = `${path} L 100 100 L 0 100 Z`;
  const dots = pts.map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="1.1" fill="#0066FF"/>`).join('');
  return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" style="width:100%;height:${height}px">
    <defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0066FF" stop-opacity=".45"/><stop offset="1" stop-color="#0066FF" stop-opacity="0"/></linearGradient></defs>
    <path d="${area}" fill="url(#lg)"/>
    <path d="${path}" fill="none" stroke="#3D8BFF" stroke-width="1.4" vector-effect="non-scaling-stroke"/>
    ${dots}</svg>`;
}

export function donut(segments, { size = 150 } = {}) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  let acc = 0; const r = 16; const C = 2 * Math.PI * r;
  const arcs = segments.map((s) => {
    const frac = s.value / total; const dash = frac * C;
    const seg = `<circle cx="21" cy="21" r="${r}" fill="none" stroke="${s.color}" stroke-width="6"
      stroke-dasharray="${dash} ${C - dash}" stroke-dashoffset="${-acc * C}" transform="rotate(-90 21 21)"><title>${esc(s.label)}: ${s.value}</title></circle>`;
    acc += frac; return seg;
  }).join('');
  return `<svg viewBox="0 0 42 42" style="width:${size}px;height:${size}px">
    <circle cx="21" cy="21" r="${r}" fill="none" stroke="rgba(255,255,255,.06)" stroke-width="6"/>${arcs}
    <text x="21" y="21" text-anchor="middle" dominant-baseline="central" font-size="6" font-weight="700" fill="#fff">${total}</text></svg>`;
}

/* ---------- DOM helper ---------- */
export function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
