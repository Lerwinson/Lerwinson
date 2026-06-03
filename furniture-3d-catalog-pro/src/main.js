/* ============================================================
   FURNITURE 3D CATALOG PRO — App shell & router
   Desarrollado por Lerwinson Mendoza © 2026
   ============================================================ */
import { t, setLang, getLang, LANGS } from './i18n.js';
import { icons, esc } from './ui.js';
import { subscribe } from './store.js';

import { renderDashboard } from './views/dashboard.js';
import { renderProducts, renderProductDetail } from './views/products.js';
import { renderDesigner } from './views/designer.js';
import { renderInventory } from './views/inventory.js';
import { renderClients } from './views/clients.js';
import { renderQuotes } from './views/quotes.js';
import { renderReports } from './views/reports.js';
import { renderAbout } from './views/about.js';

const CREDIT = 'Desarrollado por Lerwinson Mendoza © 2026';

/* ---------- theme ---------- */
function initTheme() {
  const saved = localStorage.getItem('f3d.theme') || 'dark';
  document.documentElement.classList.toggle('dark', saved !== 'light');
}
function toggleTheme() {
  const isDark = document.documentElement.classList.toggle('dark');
  localStorage.setItem('f3d.theme', isDark ? 'dark' : 'light');
  renderShell();
}

/* ---------- navigation model ---------- */
const NAV = [
  { section: 'nav.section.manage', items: [
    { route: 'dashboard', icon: 'dashboard', label: 'nav.dashboard' },
    { route: 'products', icon: 'box', label: 'nav.products' },
    { route: 'designer', icon: 'sofa', label: 'nav.designer' },
    { route: 'inventory', icon: 'inventory', label: 'nav.inventory' },
  ]},
  { section: 'nav.section.commercial', items: [
    { route: 'clients', icon: 'users', label: 'nav.clients' },
    { route: 'quotes', icon: 'doc', label: 'nav.quotes' },
    { route: 'reports', icon: 'chart', label: 'nav.reports' },
  ]},
  { section: 'nav.section.system', items: [
    { route: 'about', icon: 'info', label: 'nav.about' },
  ]},
];

/* ---------- router ---------- */
function parseHash() {
  const h = location.hash.replace(/^#\/?/, '') || 'dashboard';
  const [route, ...rest] = h.split('/');
  return { route, params: rest };
}

const ROUTES = {
  dashboard: (host) => renderDashboard(host),
  products: (host, params) => params[0] ? renderProductDetail(host, params[0]) : renderProducts(host),
  designer: (host) => renderDesigner(host),
  inventory: (host) => renderInventory(host),
  clients: (host) => renderClients(host),
  quotes: (host) => renderQuotes(host),
  reports: (host) => renderReports(host),
  about: (host) => renderAbout(host),
};

let _cleanup = null;

function renderRoute() {
  const { route, params } = parseHash();
  const host = document.getElementById('view-host');
  if (!host) { renderShell(); return renderRoute(); }
  if (typeof _cleanup === 'function') { try { _cleanup(); } catch (e) {} _cleanup = null; }
  host.innerHTML = '';
  host.classList.remove('view-enter'); void host.offsetWidth; host.classList.add('view-enter');
  const fn = ROUTES[route] || ROUTES.dashboard;
  _cleanup = fn(host, params) || null;
  // update active states
  document.querySelectorAll('.nav-link').forEach((a) => a.classList.toggle('active', a.dataset.route === route));
  // close mobile drawer
  document.getElementById('sidebar')?.classList.add('-translate-x-full', 'lg:translate-x-0');
  window.scrollTo({ top: 0 });
}

/* ---------- layout shell ---------- */
function sidebarHTML() {
  const groups = NAV.map((g) => `
    <div class="mb-5">
      <p class="px-3 mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-500">${esc(t(g.section))}</p>
      <nav class="space-y-1">
        ${g.items.map((it) => `
          <a href="#/${it.route}" data-route="${it.route}" class="nav-link">
            <span class="grid place-items-center h-5 w-5 shrink-0">${icons[it.icon]}</span>
            <span>${esc(t(it.label))}</span>
          </a>`).join('')}
      </nav>
    </div>`).join('');

  return `
    <aside id="sidebar" class="fixed z-40 inset-y-0 left-0 w-72 -translate-x-full lg:translate-x-0 transition-transform duration-300 glass border-r border-white/10 flex flex-col">
      <div class="p-5 flex items-center gap-3 border-b border-white/10">
        <div class="h-11 w-11 rounded-xl grad-electric shadow-glow grid place-items-center shrink-0">
          <svg viewBox="0 0 100 100" class="h-6 w-6"><path d="M22 40h56v8H22zM26 48h6v22h-6zM68 48h6v22h-6zM22 34a6 6 0 016-6h44a6 6 0 016 6v6H22z" fill="#fff"/></svg>
        </div>
        <div class="leading-tight">
          <h1 class="font-extrabold text-[15px] tracking-tight">FURNITURE 3D</h1>
          <p class="text-[11px] text-electric-soft font-semibold">CATALOG PRO</p>
        </div>
      </div>
      <div class="flex-1 overflow-y-auto p-3 hide-scrollbar">${groups}</div>
      <div class="p-4 border-t border-white/10">
        <div class="glass card rounded-xl p-3 text-center">
          <p class="text-[11px] text-slate-400">${esc(t('app.tagline'))}</p>
          <p class="mt-1 text-[11px] font-semibold grad-text">${esc(CREDIT)}</p>
        </div>
      </div>
    </aside>`;
}

function headerHTML() {
  const lang = getLang();
  const langOpts = Object.entries(LANGS).map(([code, m]) => `<option value="${code}" ${code === lang ? 'selected' : ''}>${m.flag} ${m.label}</option>`).join('');
  const isDark = document.documentElement.classList.contains('dark');
  return `
    <header class="sticky top-0 z-30 glass border-b border-white/10">
      <div class="flex items-center gap-3 px-4 sm:px-6 h-16">
        <button id="menu-btn" class="lg:hidden btn btn-ghost btn-sm" aria-label="menu">${icons.menu}</button>
        <div class="relative flex-1 max-w-xl">
          <span class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4">${icons.search}</span>
          <input id="global-search" class="input pl-9" placeholder="${esc(t('common.search'))}… (productos, SKU, material, color)" autocomplete="off" />
          <div id="search-results" class="absolute mt-2 w-full glass card rounded-xl border border-white/10 shadow-glow overflow-hidden hidden z-50 max-h-80 overflow-y-auto"></div>
        </div>
        <div class="flex items-center gap-2 ml-auto">
          <div class="hidden sm:flex items-center gap-2 text-slate-400">
            <span class="h-4 w-4">${icons.globe}</span>
            <select id="lang-select" class="select py-1.5 pr-7 text-sm w-auto">${langOpts}</select>
          </div>
          <button id="theme-btn" class="btn btn-ghost btn-sm" title="Modo claro/oscuro">${isDark ? icons.sun : icons.moon}</button>
          <a href="#/about" class="hidden md:flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl glass card card-hover border border-white/10">
            <span class="h-8 w-8 rounded-lg grad-electric grid place-items-center text-xs font-bold">LM</span>
            <span class="text-left leading-tight"><span class="block text-[12px] font-semibold">Lerwinson Mendoza</span><span class="block text-[10px] text-slate-400">Administrador</span></span>
          </a>
        </div>
      </div>
    </header>`;
}

function renderShell() {
  const app = document.getElementById('app');
  app.innerHTML = `
    ${sidebarHTML()}
    <div id="sidebar-backdrop" class="fixed inset-0 z-30 bg-black/50 hidden lg:hidden"></div>
    <div class="lg:pl-72 min-h-screen flex flex-col">
      ${headerHTML()}
      <main id="view-host" class="flex-1 p-4 sm:p-6 lg:p-8"></main>
      <footer class="border-t border-white/10 px-6 py-5 text-center">
        <p class="text-sm font-semibold grad-text">${esc(CREDIT)}</p>
        <p class="text-[11px] text-slate-500 mt-1">FURNITURE 3D CATALOG PRO · Plataforma empresarial de catálogo 3D</p>
      </footer>
    </div>`;

  wireShell();
}

function wireShell() {
  document.getElementById('theme-btn')?.addEventListener('click', toggleTheme);
  document.getElementById('lang-select')?.addEventListener('change', (e) => { setLang(e.target.value); renderShell(); renderRoute(); });

  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');
  document.getElementById('menu-btn')?.addEventListener('click', () => {
    sidebar.classList.toggle('-translate-x-full');
    backdrop.classList.toggle('hidden');
  });
  backdrop?.addEventListener('click', () => { sidebar.classList.add('-translate-x-full'); backdrop.classList.add('hidden'); });

  wireSearch();
}

/* ---------- global intelligent search ---------- */
function wireSearch() {
  const input = document.getElementById('global-search');
  const box = document.getElementById('search-results');
  if (!input) return;
  import('./store.js').then(({ db }) => {
    const run = () => {
      const q = input.value.trim().toLowerCase();
      if (!q) { box.classList.add('hidden'); return; }
      const res = db.visibleProducts().filter((p) => {
        const hay = [p.name, p.sku, p.category, p.subcategory, p.brand, p.materials?.wood, p.materials?.fabric, p.materials?.color1, String(p.price)].join(' ').toLowerCase();
        return q.split(/\s+/).every((tok) => hay.includes(tok));
      }).slice(0, 8);
      if (!res.length) { box.innerHTML = `<div class="p-4 text-sm text-slate-400">Sin resultados para “${esc(input.value)}”.</div>`; box.classList.remove('hidden'); return; }
      box.innerHTML = res.map((p) => `
        <a href="#/products/${p.id}" class="flex items-center gap-3 px-4 py-2.5 hover:bg-electric/10 transition" data-pick>
          <span class="h-8 w-8 rounded-lg" style="background:linear-gradient(135deg,${esc(p.materials?.color1 || '#0066FF')},${esc(p.materials?.color2 || '#001F4D')})"></span>
          <span class="flex-1 min-w-0"><span class="block text-sm font-medium truncate">${esc(p.name)}</span><span class="block text-[11px] text-slate-400">${esc(p.sku)} · ${esc(p.category)}</span></span>
          <span class="text-sm font-semibold text-electric-soft">$${p.price}</span>
        </a>`).join('');
      box.classList.remove('hidden');
      box.querySelectorAll('[data-pick]').forEach((a) => a.addEventListener('click', () => { box.classList.add('hidden'); input.value = ''; }));
    };
    input.addEventListener('input', run);
    input.addEventListener('focus', run);
    document.addEventListener('click', (e) => { if (!input.contains(e.target) && !box.contains(e.target)) box.classList.add('hidden'); });
  });
}

/* ---------- boot ---------- */
function boot() {
  initTheme();
  renderShell();
  renderRoute();
  window.addEventListener('hashchange', renderRoute);
  // re-render header credit badges etc on data change is not needed; views subscribe themselves
  document.getElementById('splash')?.remove();
}

window.addEventListener('DOMContentLoaded', boot);
