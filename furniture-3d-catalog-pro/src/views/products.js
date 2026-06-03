/* ============================================================
   Products module — list, CRUD form (tabs), detail + live 3D
   Desarrollado por Lerwinson Mendoza © 2026
   ============================================================ */
import { t } from '../i18n.js';
import {
  db, CATEGORIES, WOODS, FABRICS, FOAMS, METALS, FINISHES, COLORS,
  fmtMoney, computeBOM, createProduct, saveProduct, deleteProduct,
  duplicateProduct, setProductStatus,
} from '../store.js';
import { icons, esc, toast, openModal, closeModal, confirmDialog } from '../ui.js';
import { createViewer, productToSpec } from '../three/viewer.js';
import * as AI from '../ai.js';

let filters = { q: '', cat: 'all', status: 'active' };

/* ============================================================
   LIST
   ============================================================ */
export function renderProducts(host) {
  const draw = () => {
    const all = filters.status === 'archived' ? db.archivedProducts() : db.visibleProducts();
    let list = all.filter((p) => filters.status === 'all' || filters.status === 'archived' || p.status === filters.status);
    if (filters.cat !== 'all') list = list.filter((p) => p.category === filters.cat);
    if (filters.q) {
      const q = filters.q.toLowerCase();
      list = list.filter((p) => [p.name, p.sku, p.brand, p.subcategory, p.materials.wood, p.materials.fabric].join(' ').toLowerCase().includes(q));
    }

    const catOpts = ['all', ...Object.keys(CATEGORIES)].map((c) => `<option value="${c}" ${filters.cat === c ? 'selected' : ''}>${c === 'all' ? t('common.all') : c}</option>`).join('');

    host.innerHTML = `
      <div class="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h2 class="text-2xl sm:text-3xl font-extrabold tracking-tight">${esc(t('prod.title'))}</h2>
          <p class="text-slate-400 mt-1">${esc(t('prod.subtitle'))}</p>
        </div>
        <button id="new-prod" class="btn btn-primary">${icons.plus} ${esc(t('prod.new'))}</button>
      </div>

      <div class="glass card border border-white/10 p-3 mb-5 flex flex-wrap items-center gap-3">
        <div class="relative flex-1 min-w-[200px]">
          <span class="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400">${icons.search}</span>
          <input id="f-q" class="input pl-9" placeholder="${esc(t('common.search'))}…" value="${esc(filters.q)}">
        </div>
        <select id="f-cat" class="select w-auto">${catOpts}</select>
        <div class="flex rounded-xl overflow-hidden border border-white/10">
          ${tab('active', t('common.active'))}
          ${tab('out', t('common.out'))}
          ${tab('all', t('common.all'))}
          ${tab('archived', t('common.archived'))}
        </div>
      </div>

      ${list.length ? `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 stagger">
        ${list.map(cardHTML).join('')}
      </div>` : `<div class="glass card border border-white/10 p-12 text-center text-slate-400">${esc(t('prod.empty'))}</div>`}
      <p class="mt-4 text-xs text-slate-500">${list.length} ${list.length === 1 ? 'producto' : 'productos'}</p>
    `;

    host.querySelector('#new-prod').addEventListener('click', () => openProductForm(null, draw));
    const qEl = host.querySelector('#f-q');
    qEl.addEventListener('input', (e) => { filters.q = e.target.value; const pos = e.target.selectionStart; draw(); const n = host.querySelector('#f-q'); n.focus(); n.setSelectionRange(pos, pos); });
    host.querySelector('#f-cat').addEventListener('change', (e) => { filters.cat = e.target.value; draw(); });
    host.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { filters.status = b.dataset.tab; draw(); }));

    host.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation();
      const id = b.dataset.id; const act = b.dataset.act;
      if (act === 'edit') openProductForm(db.product(id), draw);
      else if (act === 'dup') { duplicateProduct(id); toast('Producto duplicado'); draw(); }
      else if (act === 'archive') { setProductStatus(id, 'archived'); toast('Archivado'); draw(); }
      else if (act === 'restore') { setProductStatus(id, 'active'); toast('Restaurado'); draw(); }
      else if (act === 'del') confirmDialog({ title: t('common.delete'), message: '¿Eliminar este producto permanentemente?', confirmText: t('common.delete'), onConfirm: () => { deleteProduct(id); toast('Eliminado', 'error'); draw(); } });
    }));
  };
  draw();
}

function tab(key, label) {
  const active = filters.status === key;
  return `<button data-tab="${key}" class="px-3 py-2 text-xs font-semibold transition ${active ? 'bg-electric text-white' : 'bg-white/5 text-slate-300 hover:bg-white/10'}">${esc(label)}</button>`;
}

function cardHTML(p) {
  const bom = computeBOM(p);
  const badge = p.status === 'active' ? `<span class="badge badge-green">${t('common.active')}</span>`
    : p.status === 'out' ? `<span class="badge badge-red">${t('common.out')}</span>`
    : `<span class="badge badge-slate">${t('common.archived')}</span>`;
  const low = p.stock <= p.minStock && p.status !== 'archived';
  return `
    <div class="glass card card-hover border border-white/10 overflow-hidden group flex flex-col">
      <a href="#/products/${p.id}" class="block relative h-40 overflow-hidden" style="background:linear-gradient(135deg,${esc(p.materials.color1)},${esc(p.materials.color2)})">
        ${p.images?.[0] ? `<img src="${esc(p.images[0].url || p.images[0])}" class="absolute inset-0 w-full h-full object-cover">` : `<div class="absolute inset-0 grid place-items-center text-white/70"><span class="h-12 w-12">${icons.sofa}</span></div>`}
        <div class="absolute top-2 left-2">${badge}</div>
        ${low ? `<div class="absolute top-2 right-2 badge badge-amber">${icons.alert} stock</div>` : ''}
        <div class="absolute bottom-2 right-2 bg-black/40 backdrop-blur px-2 py-1 rounded-lg text-[11px] font-semibold">${esc(p.sku)}</div>
      </a>
      <div class="p-4 flex flex-col flex-1">
        <div class="flex items-start justify-between gap-2">
          <a href="#/products/${p.id}" class="font-semibold leading-tight hover:text-electric-soft transition line-clamp-2">${esc(p.name)}</a>
        </div>
        <p class="text-[11px] text-slate-400 mt-0.5">${esc(p.category)} · ${esc(p.subcategory)}</p>
        <div class="mt-3 flex items-end justify-between">
          <div><span class="text-lg font-extrabold">${fmtMoney(p.price)}</span><span class="block text-[10px] text-slate-500">stock: ${p.stock} · ${bom.volume} m³</span></div>
        </div>
        <div class="mt-3 pt-3 border-t border-white/10 flex items-center gap-1.5 flex-wrap">
          <a href="#/products/${p.id}" class="btn btn-ghost btn-sm" title="${t('common.view')}">${icons.cube}</a>
          <button data-act="edit" data-id="${p.id}" class="btn btn-ghost btn-sm" title="${t('common.edit')}">${icons.edit}</button>
          <button data-act="dup" data-id="${p.id}" class="btn btn-ghost btn-sm" title="${t('common.duplicate')}">${icons.copy}</button>
          ${p.status === 'archived'
            ? `<button data-act="restore" data-id="${p.id}" class="btn btn-ghost btn-sm" title="${t('common.restore')}">${icons.restore}</button>`
            : `<button data-act="archive" data-id="${p.id}" class="btn btn-ghost btn-sm" title="${t('common.archive')}">${icons.archive}</button>`}
          <button data-act="del" data-id="${p.id}" class="btn btn-danger btn-sm ml-auto" title="${t('common.delete')}">${icons.trash}</button>
        </div>
      </div>
    </div>`;
}

/* ============================================================
   PRODUCT FORM (tabbed modal)
   ============================================================ */
export function openProductForm(existing, onDone) {
  const isNew = !existing;
  const p = existing ? JSON.parse(JSON.stringify(existing)) : createDraft();
  let tabKey = 'general';

  openModal(`
    <div class="flex items-center justify-between p-5 border-b border-white/10">
      <h3 class="text-lg font-bold">${isNew ? esc(t('prod.new')) : esc(t('common.edit')) + ': ' + esc(p.name)}</h3>
      <button class="btn btn-ghost btn-sm" data-close>${icons.close}</button>
    </div>
    <div class="px-5 pt-4 flex gap-1 flex-wrap border-b border-white/10">
      ${formTab('general', t('prod.general'))}
      ${formTab('dimensions', t('prod.dimensions'))}
      ${formTab('materials', t('prod.materials'))}
      ${formTab('structure', t('prod.structure'))}
      ${formTab('images', t('prod.images'))}
    </div>
    <div id="form-body" class="p-5 max-h-[60vh] overflow-y-auto"></div>
    <div class="flex items-center justify-between gap-3 p-5 border-t border-white/10">
      <div id="form-calc" class="text-xs text-slate-400"></div>
      <div class="flex gap-3">
        <button class="btn btn-ghost" data-close>${esc(t('common.cancel'))}</button>
        <button id="save-prod" class="btn btn-primary">${icons.plus} ${esc(t('common.save'))}</button>
      </div>
    </div>
  `, { size: 'xl' });

  const body = document.getElementById('form-body');
  const calc = document.getElementById('form-calc');

  function refreshCalc() {
    const bom = computeBOM(p);
    calc.innerHTML = `<span class="text-electric-soft">${icons.sparkles}</span> Vol: <b>${bom.volume} m³</b> · Tela: <b>${bom.fabricM2} m²</b> · Costo est.: <b>${fmtMoney(bom.cost)}</b> · Sugerido: <b>${fmtMoney(bom.suggestedPrice)}</b>`;
  }

  function drawTab() {
    document.querySelectorAll('[data-ftab]').forEach((b) => b.classList.toggle('text-electric-soft', b.dataset.ftab === tabKey));
    document.querySelectorAll('[data-ftab]').forEach((b) => b.classList.toggle('border-electric', b.dataset.ftab === tabKey));
    if (tabKey === 'general') body.innerHTML = generalTab(p);
    else if (tabKey === 'dimensions') body.innerHTML = dimsTab(p);
    else if (tabKey === 'materials') body.innerHTML = materialsTab(p);
    else if (tabKey === 'structure') body.innerHTML = structureTab(p);
    else if (tabKey === 'images') body.innerHTML = imagesTab(p);
    wireTab();
    refreshCalc();
  }

  function wireTab() {
    body.querySelectorAll('[data-bind]').forEach((inp) => {
      inp.addEventListener('input', () => {
        const path = inp.dataset.bind;
        let v = inp.type === 'number' ? (inp.value === '' ? '' : Number(inp.value)) : inp.value;
        setPath(p, path, v);
        if (path === 'category') { p.subcategory = (CATEGORIES[p.category] || [''])[0]; drawTab(); }
        refreshCalc();
      });
    });

    // AI buttons
    body.querySelector('#ai-desc')?.addEventListener('click', () => {
      const { short, full } = AI.generateDescription(p);
      p.shortDesc = short; p.fullDesc = full; drawTab();
      toast('Descripción generada con IA', 'info');
    });
    body.querySelector('#ai-price')?.addEventListener('click', () => {
      const r = AI.suggestPrice(p); p.price = r.price; p.cost = r.cost; drawTab();
      toast('Precio sugerido: ' + fmtMoney(r.price), 'info');
    });
    body.querySelector('#ai-dims')?.addEventListener('click', () => {
      const res = AI.validateDimensions(p);
      const html = res.map((r) => `<div class="flex items-start gap-2 py-1"><span class="${r.level === 'error' ? 'text-red-300' : r.level === 'warn' ? 'text-amber-300' : 'text-emerald-300'}">${r.level === 'ok' ? '✔' : '!'}</span><span class="text-sm">${esc(r.msg)}</span></div>`).join('');
      openModal(`<div class="p-6"><h3 class="font-bold mb-3 flex items-center gap-2">${icons.sparkles} ${t('ai.checkDims')}</h3>${html}<div class="mt-5 text-right"><button class="btn btn-primary" data-close>OK</button></div></div>`, { size: 'md' });
    });

    // image handlers
    wireImages(p, drawTab);
    // color swatches
    body.querySelectorAll('[data-color]').forEach((sw) => sw.addEventListener('click', () => {
      const target = sw.dataset.target; setPath(p, target, sw.dataset.color); drawTab();
    }));
  }

  document.querySelectorAll('[data-ftab]').forEach((b) => b.addEventListener('click', () => { tabKey = b.dataset.ftab; drawTab(); }));

  document.getElementById('save-prod').addEventListener('click', () => {
    if (!p.name?.trim()) { toast('El nombre es obligatorio', 'error'); tabKey = 'general'; drawTab(); return; }
    const bom = computeBOM(p);
    if (!p.cost) p.cost = bom.cost;
    if (!p.price) p.price = bom.suggestedPrice;
    saveProduct(p);
    closeModal();
    toast(isNew ? 'Producto creado' : 'Cambios guardados');
    onDone && onDone();
  });

  drawTab();
}

function createDraft() {
  const cat = 'Sofás';
  return {
    name: '', sku: '(automático)', category: cat, subcategory: CATEGORIES[cat][0],
    brand: 'Mendoza Design', manufacturer: 'Taller Lerwinson', shortDesc: '', fullDesc: '',
    status: 'active', seats: 3,
    dimensions: { length: 200, width: 90, height: 85, depth: 90, seatHeight: 45, seatDepth: 56, backHeight: 78, armHeight: 60, thickness: 18, weight: 40, maxLoad: 250 },
    materials: { wood: 'Roble', fabric: 'Lino', foam: 'HR Alta densidad', metal: 'Acero inoxidable', finish: 'Mate', color1: '#0066FF', color2: '#001F4D', structural: 'Contrachapado', woodThickness: 18, reinforcement: 'Esquineros metálicos', joints: 'Espiga + tornillo' },
    images: [], stock: 0, minStock: 4, price: 0, cost: 0,
  };
}

function formTab(key, label) {
  return `<button data-ftab="${key}" class="px-3 py-2 text-sm font-semibold border-b-2 border-transparent -mb-px transition text-slate-300 hover:text-white">${esc(label)}</button>`;
}

/* ---------- tab renderers ---------- */
function field(label, path, value, type = 'text', extra = '') {
  return `<div><label class="label">${esc(label)}</label><input class="input" data-bind="${path}" type="${type}" value="${esc(value ?? '')}" ${extra}></div>`;
}
function selectField(label, path, value, opts) {
  return `<div><label class="label">${esc(label)}</label><select class="select" data-bind="${path}">${opts.map((o) => `<option value="${esc(o)}" ${o === value ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></div>`;
}

function generalTab(p) {
  return `
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      ${field(t('prod.name'), 'name', p.name)}
      <div><label class="label">${t('prod.sku')}</label><input class="input opacity-70" value="${esc(p.sku)}" readonly></div>
      ${selectField(t('prod.category'), 'category', p.category, Object.keys(CATEGORIES))}
      ${selectField(t('prod.subcategory'), 'subcategory', p.subcategory, CATEGORIES[p.category] || [])}
      ${field(t('prod.brand'), 'brand', p.brand)}
      ${field(t('prod.manufacturer'), 'manufacturer', p.manufacturer)}
      ${selectField(t('prod.status'), 'status', p.status, ['active', 'out', 'archived'])}
      <div class="grid grid-cols-2 gap-3">
        ${field(t('prod.price'), 'price', p.price, 'number')}
        ${field(t('prod.stock'), 'stock', p.stock, 'number')}
      </div>
    </div>
    <div class="mt-4 grid grid-cols-1 gap-4">
      <div>
        <div class="flex items-center justify-between"><label class="label">${t('prod.shortDesc')}</label>
          <button id="ai-desc" class="btn btn-ghost btn-sm text-electric-soft">${icons.sparkles} ${t('ai.generate')}</button></div>
        <textarea class="textarea" rows="2" data-bind="shortDesc">${esc(p.shortDesc)}</textarea>
      </div>
      <div><label class="label">${t('prod.fullDesc')}</label><textarea class="textarea" rows="4" data-bind="fullDesc">${esc(p.fullDesc)}</textarea></div>
    </div>`;
}

function dimsTab(p) {
  const d = p.dimensions;
  return `
    <div class="flex items-center justify-end mb-3">
      <button id="ai-dims" class="btn btn-ghost btn-sm text-electric-soft">${icons.sparkles} ${t('ai.checkDims')}</button>
    </div>
    <div class="grid grid-cols-2 sm:grid-cols-3 gap-4">
      ${field(t('dim.length') + ' (cm)', 'dimensions.length', d.length, 'number')}
      ${field(t('dim.width') + ' (cm)', 'dimensions.width', d.width, 'number')}
      ${field(t('dim.height') + ' (cm)', 'dimensions.height', d.height, 'number')}
      ${field(t('dim.depth') + ' (cm)', 'dimensions.depth', d.depth, 'number')}
      ${field(t('dim.seatHeight') + ' (cm)', 'dimensions.seatHeight', d.seatHeight, 'number')}
      ${field(t('dim.seatDepth') + ' (cm)', 'dimensions.seatDepth', d.seatDepth, 'number')}
      ${field(t('dim.backHeight') + ' (cm)', 'dimensions.backHeight', d.backHeight, 'number')}
      ${field(t('dim.armHeight') + ' (cm)', 'dimensions.armHeight', d.armHeight, 'number')}
      ${field(t('dim.thickness') + ' (mm)', 'dimensions.thickness', d.thickness, 'number')}
      ${field(t('dim.weight') + ' (kg)', 'dimensions.weight', d.weight, 'number')}
      ${field(t('dim.maxLoad') + ' (kg)', 'dimensions.maxLoad', d.maxLoad, 'number')}
      ${field('Plazas', 'seats', p.seats, 'number')}
    </div>
    <p class="mt-4 text-xs text-slate-400 flex items-center gap-2">${icons.info} Al cambiar una medida se recalculan automáticamente volumen, materiales y costos, y se actualiza el modelo 3D.</p>`;
}

function colorSwatches(target, current) {
  return `<div class="flex flex-wrap gap-2 mt-1">${COLORS.map((c) => `<button type="button" data-color="${c.hex}" data-target="${target}" class="swatch ${current === c.hex ? 'selected' : ''}" style="background:${c.hex}" title="${esc(c.name)}"></button>`).join('')}</div>`;
}

function materialsTab(p) {
  const m = p.materials;
  return `
    <div class="grid grid-cols-2 sm:grid-cols-3 gap-4">
      ${selectField(t('mat.wood'), 'materials.wood', m.wood, WOODS)}
      ${selectField(t('mat.fabric'), 'materials.fabric', m.fabric, FABRICS)}
      ${selectField(t('mat.foam'), 'materials.foam', m.foam, FOAMS)}
      ${selectField(t('mat.metal'), 'materials.metal', m.metal, METALS)}
      ${selectField(t('mat.finish'), 'materials.finish', m.finish, FINISHES)}
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-5 mt-5">
      <div><label class="label">${t('mat.color1')}</label><div class="flex items-center gap-2"><span class="h-9 w-9 rounded-lg border border-white/20" style="background:${esc(m.color1)}"></span><input class="input" data-bind="materials.color1" value="${esc(m.color1)}"></div>${colorSwatches('materials.color1', m.color1)}</div>
      <div><label class="label">${t('mat.color2')}</label><div class="flex items-center gap-2"><span class="h-9 w-9 rounded-lg border border-white/20" style="background:${esc(m.color2)}"></span><input class="input" data-bind="materials.color2" value="${esc(m.color2)}"></div>${colorSwatches('materials.color2', m.color2)}</div>
    </div>`;
}

function structureTab(p) {
  const m = p.materials;
  return `
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      ${field(t('mat.structural'), 'materials.structural', m.structural)}
      ${field(t('mat.woodThickness') + ' (mm)', 'materials.woodThickness', m.woodThickness, 'number')}
      ${field(t('mat.reinforcement'), 'materials.reinforcement', m.reinforcement)}
      ${field(t('mat.joints'), 'materials.joints', m.joints)}
      ${field(t('dim.maxLoad') + ' (kg)', 'dimensions.maxLoad', p.dimensions.maxLoad, 'number')}
    </div>`;
}

function imagesTab(p) {
  return `
    <div id="dropzone" class="border-2 border-dashed border-white/15 rounded-xl p-8 text-center cursor-pointer hover:border-electric/50 transition">
      <span class="mx-auto h-10 w-10 grid place-items-center text-electric-soft">${icons.download}</span>
      <p class="mt-2 text-sm">Arrastra imágenes aquí o haz clic para subir</p>
      <p class="text-[11px] text-slate-500 mt-1">JPG · PNG · WEBP · SVG</p>
      <input id="file-input" type="file" accept="image/*" multiple class="hidden">
    </div>
    <div id="gallery" class="grid grid-cols-3 sm:grid-cols-4 gap-3 mt-4">
      ${(p.images || []).map((img, i) => `
        <div class="relative group rounded-lg overflow-hidden aspect-square border border-white/10" draggable="true" data-idx="${i}">
          <img src="${esc(img.url || img)}" class="w-full h-full object-cover">
          <button data-rm="${i}" class="absolute top-1 right-1 h-6 w-6 grid place-items-center rounded-md bg-black/60 text-red-300 opacity-0 group-hover:opacity-100 transition">${icons.close}</button>
          ${i === 0 ? '<span class="absolute bottom-1 left-1 badge badge-blue">portada</span>' : ''}
        </div>`).join('')}
    </div>`;
}

/* ---------- image upload / DnD / reorder ---------- */
function wireImages(p, redraw) {
  const dz = document.getElementById('dropzone');
  const input = document.getElementById('file-input');
  if (!dz) return;
  p.images = p.images || [];
  const addFiles = (files) => {
    [...files].forEach((f) => {
      if (!f.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = () => { p.images.push({ url: reader.result, name: f.name }); redraw(); };
      reader.readAsDataURL(f);
    });
  };
  dz.addEventListener('click', () => input.click());
  input.addEventListener('change', (e) => addFiles(e.target.files));
  dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('border-electric'); });
  dz.addEventListener('dragleave', () => dz.classList.remove('border-electric'));
  dz.addEventListener('drop', (e) => { e.preventDefault(); dz.classList.remove('border-electric'); addFiles(e.dataTransfer.files); });

  document.querySelectorAll('[data-rm]').forEach((b) => b.addEventListener('click', () => { p.images.splice(Number(b.dataset.rm), 1); redraw(); }));

  // drag reorder
  let dragIdx = null;
  document.querySelectorAll('#gallery [draggable]').forEach((tile) => {
    tile.addEventListener('dragstart', () => { dragIdx = Number(tile.dataset.idx); });
    tile.addEventListener('dragover', (e) => e.preventDefault());
    tile.addEventListener('drop', () => { const to = Number(tile.dataset.idx); if (dragIdx === null || dragIdx === to) return; const [m] = p.images.splice(dragIdx, 1); p.images.splice(to, 0, m); redraw(); });
  });
}

/* ---------- path setter ---------- */
function setPath(obj, path, val) {
  const parts = path.split('.'); let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) cur = cur[parts[i]] = cur[parts[i]] || {};
  cur[parts[parts.length - 1]] = val;
}

/* ============================================================
   DETAIL + LIVE 3D VIEWER
   ============================================================ */
export function renderProductDetail(host, id) {
  const product = db.product(id);
  if (!product) { host.innerHTML = `<div class="glass card p-10 text-center text-slate-400">Producto no encontrado. <a href="#/products" class="text-electric-soft">Volver</a></div>`; return; }
  const p = JSON.parse(JSON.stringify(product)); // working copy for live edits
  let viewer = null;

  const matSwatch = (hex, name, sel) => `<button data-mc="${hex}" class="swatch ${sel ? 'selected' : ''}" style="background:${hex}" title="${esc(name)}"></button>`;

  host.innerHTML = `
    <div class="flex items-center gap-3 mb-5">
      <a href="#/products" class="btn btn-ghost btn-sm">${icons.restore} ${t('nav.products')}</a>
      <div class="ml-auto flex gap-2">
        <button id="edit-full" class="btn btn-ghost btn-sm">${icons.edit} ${t('common.edit')}</button>
        <button id="save-live" class="btn btn-primary btn-sm">${icons.plus} ${t('common.save')}</button>
      </div>
    </div>

    <div class="grid grid-cols-1 xl:grid-cols-5 gap-6">
      <!-- 3D + controls -->
      <div class="xl:col-span-3 space-y-4">
        <div class="glass card border border-white/10 p-3">
          <div class="canvas-3d relative w-full" style="aspect-ratio:16/10">
            <canvas id="viewer-canvas" class="w-full h-full block rounded-xl"></canvas>
            <div class="absolute top-3 left-3 flex items-center gap-2 text-xs bg-black/40 backdrop-blur px-2.5 py-1.5 rounded-lg">
              <span class="h-3.5 w-3.5 text-electric-soft">${icons.cube}</span> ${esc(t('viewer.title'))}
            </div>
            <div class="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-black/45 backdrop-blur p-1.5 rounded-xl">
              <button id="v-rotate" class="btn btn-ghost btn-sm" title="${t('viewer.rotate')}">${icons.rotate}</button>
              <button id="v-measure" class="btn btn-ghost btn-sm" title="${t('viewer.measure')}">${icons.ruler}</button>
              <button id="v-reset" class="btn btn-ghost btn-sm" title="${t('viewer.reset')}">${icons.restore}</button>
            </div>
          </div>
          <div class="mt-3 px-1">
            <label class="label flex items-center justify-between">${t('viewer.explode')} <span id="explode-val" class="text-electric-soft">0%</span></label>
            <input id="v-explode" type="range" min="0" max="100" value="0" class="w-full">
          </div>
        </div>

        <!-- live material/color controls -->
        <div class="glass card border border-white/10 p-4">
          <h3 class="font-bold mb-3 flex items-center gap-2">${icons.sparkles} ${t('viewer.material')} <span class="badge badge-blue ml-auto">${t('viewer.auto')}</span></h3>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><label class="label">${t('mat.color1')}</label><div id="sw-1" class="flex flex-wrap gap-2"></div></div>
            <div><label class="label">${t('mat.fabric')}</label><select id="live-fabric" class="select">${FABRICS.map((f) => `<option ${f === p.materials.fabric ? 'selected' : ''}>${f}</option>`).join('')}</select>
            <label class="label mt-3">${t('mat.wood')}</label><select id="live-wood" class="select">${WOODS.map((w) => `<option ${w === p.materials.wood ? 'selected' : ''}>${w}</option>`).join('')}</select></div>
          </div>
        </div>
      </div>

      <!-- info -->
      <div class="xl:col-span-2 space-y-4">
        <div class="glass card border border-white/10 p-5">
          <div class="flex items-start justify-between gap-3">
            <div><h2 class="text-2xl font-extrabold leading-tight">${esc(p.name)}</h2>
            <p class="text-slate-400 text-sm mt-1">${esc(p.category)} · ${esc(p.subcategory)} · ${esc(p.brand)}</p></div>
            <span class="badge ${p.status === 'active' ? 'badge-green' : p.status === 'out' ? 'badge-red' : 'badge-slate'}">${esc(p.sku)}</span>
          </div>
          <p class="mt-3 text-slate-300 text-sm">${esc(p.shortDesc || p.fullDesc || 'Sin descripción.')}</p>
          <div class="mt-4 flex items-end gap-4">
            <div><span class="text-3xl font-extrabold grad-text">${fmtMoney(p.price)}</span></div>
            <div class="text-xs text-slate-400">stock: <b>${p.stock}</b></div>
          </div>
        </div>

        <!-- live dimensions -->
        <div class="glass card border border-white/10 p-5">
          <h3 class="font-bold mb-3">${t('prod.dimensions')}</h3>
          <div class="grid grid-cols-2 gap-3" id="live-dims">
            ${liveDim(t('dim.length'), 'length', p.dimensions.length, 100, 350)}
            ${liveDim(t('dim.height'), 'height', p.dimensions.height, 40, 140)}
            ${liveDim(t('dim.depth'), 'depth', p.dimensions.depth, 40, 200)}
            ${liveDim(t('dim.seatHeight'), 'seatHeight', p.dimensions.seatHeight, 35, 60)}
          </div>
          <div id="calc-box" class="mt-4 grid grid-cols-3 gap-2 text-center"></div>
        </div>

        <!-- AI panel -->
        <div class="glass card border border-white/10 p-5">
          <h3 class="font-bold mb-3 flex items-center gap-2">${icons.sparkles} ${t('ai.assistant')}</h3>
          <div class="flex flex-wrap gap-2">
            <button id="ai-d" class="btn btn-ghost btn-sm">${t('ai.generate')}</button>
            <button id="ai-p" class="btn btn-ghost btn-sm">${t('ai.suggestPrice')}</button>
            <button id="ai-v" class="btn btn-ghost btn-sm">${t('ai.checkDims')}</button>
          </div>
          <div id="ai-out" class="mt-3 text-sm text-slate-300"></div>
        </div>

        <!-- similar -->
        <div class="glass card border border-white/10 p-5">
          <h3 class="font-bold mb-3">Productos similares</h3>
          <div class="grid grid-cols-2 gap-3">
            ${AI.recommendSimilar(p).map((s) => `<a href="#/products/${s.id}" class="flex items-center gap-2 group">
              <span class="h-10 w-10 rounded-lg shrink-0" style="background:linear-gradient(135deg,${esc(s.materials.color1)},${esc(s.materials.color2)})"></span>
              <span class="min-w-0"><span class="block text-sm truncate group-hover:text-electric-soft">${esc(s.name)}</span><span class="text-[11px] text-slate-400">${fmtMoney(s.price)}</span></span></a>`).join('')}
          </div>
        </div>
      </div>
    </div>`;

  // ----- init 3D -----
  const canvas = host.querySelector('#viewer-canvas');
  viewer = createViewer(canvas);
  const rebuild = () => viewer.setSpec(productToSpec(p), { keepCamera: true });
  viewer.setSpec(productToSpec(p));

  const refreshCalc = () => {
    const bom = computeBOM(p);
    host.querySelector('#calc-box').innerHTML = `
      ${calcChip(t('dim.volume'), bom.volume + ' m³')}
      ${calcChip(t('dim.weight'), bom.weight + ' kg')}
      ${calcChip(t('prod.cost'), fmtMoney(bom.cost))}`;
  };
  refreshCalc();

  // swatches
  const sw1 = host.querySelector('#sw-1');
  sw1.innerHTML = COLORS.map((c) => matSwatch(c.hex, c.name, c.hex === p.materials.color1)).join('');
  sw1.querySelectorAll('[data-mc]').forEach((b) => b.addEventListener('click', () => {
    p.materials.color1 = b.dataset.mc;
    sw1.querySelectorAll('[data-mc]').forEach((x) => x.classList.toggle('selected', x === b));
    rebuild();
  }));
  host.querySelector('#live-fabric').addEventListener('change', (e) => { p.materials.fabric = e.target.value; refreshCalc(); });
  host.querySelector('#live-wood').addEventListener('change', (e) => { p.materials.wood = e.target.value; rebuild(); });

  // live dims
  host.querySelectorAll('[data-dim]').forEach((sl) => sl.addEventListener('input', (e) => {
    const k = sl.dataset.dim; p.dimensions[k] = Number(e.target.value);
    host.querySelector(`#dimv-${k}`).textContent = e.target.value + ' cm';
    rebuild(); refreshCalc();
  }));

  // viewer controls
  let rotating = false, measuring = false;
  host.querySelector('#v-rotate').addEventListener('click', (e) => { rotating = !rotating; viewer.setAutoRotate(rotating); e.currentTarget.classList.toggle('btn-primary', rotating); });
  host.querySelector('#v-measure').addEventListener('click', (e) => { measuring = !measuring; viewer.setMeasure(measuring); e.currentTarget.classList.toggle('btn-primary', measuring); });
  host.querySelector('#v-reset').addEventListener('click', () => { viewer.reset(); host.querySelector('#v-explode').value = 0; host.querySelector('#explode-val').textContent = '0%'; });
  host.querySelector('#v-explode').addEventListener('input', (e) => { viewer.setExplode(e.target.value / 100); host.querySelector('#explode-val').textContent = e.target.value + '%'; });

  // AI
  host.querySelector('#ai-d').addEventListener('click', () => { const r = AI.generateDescription(p); p.shortDesc = r.short; p.fullDesc = r.full; host.querySelector('#ai-out').innerHTML = `<p class="mb-1"><b>Corta:</b> ${esc(r.short)}</p><p class="text-slate-400">${esc(r.full)}</p>`; });
  host.querySelector('#ai-p').addEventListener('click', () => { const r = AI.suggestPrice(p); p.price = r.price; host.querySelector('#ai-out').innerHTML = `<p>${esc(r.reasoning)}</p>`; });
  host.querySelector('#ai-v').addEventListener('click', () => { const res = AI.validateDimensions(p); host.querySelector('#ai-out').innerHTML = res.map((r) => `<div class="flex gap-2 py-0.5"><span class="${r.level === 'error' ? 'text-red-300' : r.level === 'warn' ? 'text-amber-300' : 'text-emerald-300'}">${r.level === 'ok' ? '✔' : '!'}</span><span>${esc(r.msg)}</span></div>`).join(''); });

  host.querySelector('#edit-full').addEventListener('click', () => openProductForm(db.product(id), () => renderProductDetail(host, id)));
  host.querySelector('#save-live').addEventListener('click', () => { saveProduct(p); toast('Cambios guardados'); });

  return () => { try { viewer?.dispose(); } catch (e) {} };
}

function liveDim(label, key, value, min, max) {
  return `<div>
    <label class="label flex items-center justify-between">${esc(label)} <span id="dimv-${key}" class="text-electric-soft normal-case">${value} cm</span></label>
    <input data-dim="${key}" type="range" min="${min}" max="${max}" value="${value}" class="w-full">
  </div>`;
}
function calcChip(label, value) {
  return `<div class="glass card border border-white/10 py-2 rounded-lg"><p class="text-[10px] text-slate-400 uppercase">${esc(label)}</p><p class="font-bold text-sm">${esc(value)}</p></div>`;
}
