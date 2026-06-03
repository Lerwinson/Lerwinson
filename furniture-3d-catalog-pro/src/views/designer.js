/* ============================================================
   Sofa Designer — parametric live 3D + auto cost/material calc
   Desarrollado por Lerwinson Mendoza © 2026
   ============================================================ */
import { t } from '../i18n.js';
import { FABRICS, LEGS, ARMS, BACKS, COLORS, computeBOM, fmtMoney, saveProduct, nextSku } from '../store.js';
import { icons, esc, toast } from '../ui.js';
import { createViewer } from '../three/viewer.js';

export function renderDesigner(host) {
  const cfg = {
    name: 'Sofá personalizado',
    seats: 3,
    dims: { length: 220, depth: 95, height: 85, seatHeight: 45, seatDepth: 58, backHeight: 80, armHeight: 62, thickness: 18, maxLoad: 300 },
    fabric: 'Lino',
    legs: 'Cónicas madera',
    arms: 'Rectos',
    back: 'Recto',
    color: '#0066FF',
    color2: '#001F4D',
  };
  let viewer = null;

  host.innerHTML = `
    <div class="mb-6">
      <h2 class="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-3">${icons.sofa} ${esc(t('designer.title'))}</h2>
      <p class="text-slate-400 mt-1">${esc(t('designer.subtitle'))}</p>
    </div>

    <div class="grid grid-cols-1 xl:grid-cols-5 gap-6">
      <!-- 3D stage -->
      <div class="xl:col-span-3 space-y-4">
        <div class="glass card border border-white/10 p-3">
          <div class="canvas-3d relative w-full" style="aspect-ratio:16/10">
            <canvas id="dz-canvas" class="w-full h-full block rounded-xl"></canvas>
            <div class="absolute top-3 left-3 flex items-center gap-2 text-xs bg-black/40 backdrop-blur px-2.5 py-1.5 rounded-lg"><span class="h-3.5 w-3.5 text-electric-soft">${icons.cube}</span> Vista en tiempo real</div>
            <div class="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-black/45 backdrop-blur p-1.5 rounded-xl">
              <button id="dz-rotate" class="btn btn-ghost btn-sm" title="${t('viewer.rotate')}">${icons.rotate}</button>
              <button id="dz-measure" class="btn btn-ghost btn-sm" title="${t('viewer.measure')}">${icons.ruler}</button>
              <button id="dz-reset" class="btn btn-ghost btn-sm">${icons.restore}</button>
            </div>
          </div>
        </div>

        <!-- calc -->
        <div class="glass card border border-white/10 p-5">
          <h3 class="font-bold mb-3 flex items-center gap-2">${icons.sparkles} ${t('designer.calc')}</h3>
          <div id="dz-calc" class="grid grid-cols-2 sm:grid-cols-4 gap-3"></div>
          <div class="mt-4">
            <h4 class="label">${t('designer.materialsNeeded')}</h4>
            <div id="dz-materials" class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-sm"></div>
          </div>
        </div>
      </div>

      <!-- controls -->
      <div class="xl:col-span-2 space-y-4">
        <div class="glass card border border-white/10 p-5 space-y-4">
          <div><label class="label">${t('prod.name')}</label><input id="dz-name" class="input" value="${esc(cfg.name)}"></div>

          <div>
            <label class="label flex justify-between">${t('designer.modules')} <span id="v-seats" class="text-electric-soft normal-case">${cfg.seats} plazas</span></label>
            <input id="c-seats" type="range" min="1" max="6" value="${cfg.seats}" class="w-full">
          </div>

          ${slider('length', t('dim.length'), cfg.dims.length, 120, 360)}
          ${slider('depth', t('dim.depth'), cfg.dims.depth, 70, 180)}
          ${slider('height', t('dim.height'), cfg.dims.height, 60, 120)}
          ${slider('seatHeight', t('dim.seatHeight'), cfg.dims.seatHeight, 35, 55)}
          ${slider('backHeight', t('dim.backHeight'), cfg.dims.backHeight, 50, 110)}
          ${slider('armHeight', t('designer.arms') + ' (' + t('dim.height').toLowerCase() + ')', cfg.dims.armHeight, 40, 80)}
        </div>

        <div class="glass card border border-white/10 p-5 grid grid-cols-2 gap-4">
          ${sel('c-legs', t('designer.legs'), LEGS, cfg.legs)}
          ${sel('c-arms', t('designer.arms'), ARMS, cfg.arms)}
          ${sel('c-back', t('designer.back'), BACKS, cfg.back)}
          ${sel('c-fabric', t('designer.fabric'), FABRICS, cfg.fabric)}
        </div>

        <div class="glass card border border-white/10 p-5">
          <label class="label">${t('designer.color')}</label>
          <div id="dz-colors" class="flex flex-wrap gap-2"></div>
        </div>

        <button id="dz-save" class="btn btn-primary w-full">${icons.plus} ${esc(t('designer.saveAsProduct'))}</button>
      </div>
    </div>`;

  // build spec
  const toSpec = () => ({
    type: 'sofa', dims: { ...cfg.dims }, seats: cfg.seats,
    colors: { primary: cfg.color, secondary: cfg.color2, wood: '#b5895a', metal: '#9aa3ad' },
    parts: { legs: cfg.legs.toLowerCase().includes('metál') || cfg.legs.toLowerCase().includes('dorad') ? 'metal' : 'wood', arms: cfg.arms !== 'Sin brazos', back: cfg.back },
  });

  const canvas = host.querySelector('#dz-canvas');
  viewer = createViewer(canvas);
  const rebuild = () => viewer.setSpec(toSpec(), { keepCamera: true });
  viewer.setSpec(toSpec());

  const refresh = () => {
    const pseudo = { dimensions: cfg.dims, seats: cfg.seats, materials: { metal: cfg.legs.includes('metál') ? 'Acero inoxidable' : 'Ninguno', fabric: cfg.fabric } };
    const bom = computeBOM(pseudo);
    host.querySelector('#dz-calc').innerHTML = `
      ${chip(t('dim.volume'), bom.volume + ' m³')}
      ${chip(t('dim.weight'), bom.weight + ' kg')}
      ${chip(t('prod.cost'), fmtMoney(bom.cost))}
      ${chip(t('designer.suggestedPrice'), fmtMoney(bom.suggestedPrice), true)}`;
    host.querySelector('#dz-materials').innerHTML = `
      ${matChip('Tela ' + cfg.fabric, bom.fabricM2 + ' m²')}
      ${matChip('Espuma', bom.foamM3 + ' m³')}
      ${matChip('Tablero', bom.woodBoardM2 + ' m²')}
      ${matChip('Metal', bom.metalKg + ' kg')}`;
    cfg._bom = bom;
  };
  refresh();

  // colors
  const cwrap = host.querySelector('#dz-colors');
  cwrap.innerHTML = COLORS.map((c) => `<button data-c="${c.hex}" class="swatch ${c.hex === cfg.color ? 'selected' : ''}" style="background:${c.hex}" title="${esc(c.name)}"></button>`).join('');
  cwrap.querySelectorAll('[data-c]').forEach((b) => b.addEventListener('click', () => { cfg.color = b.dataset.c; cwrap.querySelectorAll('[data-c]').forEach((x) => x.classList.toggle('selected', x === b)); rebuild(); }));

  // seats
  host.querySelector('#c-seats').addEventListener('input', (e) => {
    cfg.seats = Number(e.target.value);
    host.querySelector('#v-seats').textContent = cfg.seats + ' plazas';
    // auto-scale length to seats for realism
    rebuild(); refresh();
  });

  // dim sliders
  host.querySelectorAll('[data-d]').forEach((sl) => sl.addEventListener('input', (e) => {
    const k = sl.dataset.d; cfg.dims[k] = Number(e.target.value);
    host.querySelector(`#dv-${k}`).textContent = e.target.value + ' cm';
    rebuild(); refresh();
  }));

  // selects
  host.querySelector('#c-legs').addEventListener('change', (e) => { cfg.legs = e.target.value; rebuild(); refresh(); });
  host.querySelector('#c-arms').addEventListener('change', (e) => { cfg.arms = e.target.value; rebuild(); });
  host.querySelector('#c-back').addEventListener('change', (e) => { cfg.back = e.target.value; rebuild(); });
  host.querySelector('#c-fabric').addEventListener('change', (e) => { cfg.fabric = e.target.value; refresh(); });
  host.querySelector('#dz-name').addEventListener('input', (e) => { cfg.name = e.target.value; });

  // viewer controls
  let rot = false, mea = false;
  host.querySelector('#dz-rotate').addEventListener('click', (e) => { rot = !rot; viewer.setAutoRotate(rot); e.currentTarget.classList.toggle('btn-primary', rot); });
  host.querySelector('#dz-measure').addEventListener('click', (e) => { mea = !mea; viewer.setMeasure(mea); e.currentTarget.classList.toggle('btn-primary', mea); });
  host.querySelector('#dz-reset').addEventListener('click', () => viewer.reset());

  // save as product
  host.querySelector('#dz-save').addEventListener('click', () => {
    const bom = cfg._bom || computeBOM({ dimensions: cfg.dims, seats: cfg.seats, materials: {} });
    const product = {
      id: undefined, name: cfg.name || 'Sofá personalizado', sku: nextSku('Sofás'),
      category: 'Sofás', subcategory: cfg.seats + ' plazas', brand: 'Mendoza Design', manufacturer: 'Taller Lerwinson',
      shortDesc: `Sofá a medida de ${cfg.seats} plazas, ${cfg.dims.length}×${cfg.dims.depth}×${cfg.dims.height} cm.`,
      fullDesc: `Diseñado en el configurador 3D. Tela ${cfg.fabric}, patas ${cfg.legs}, brazos ${cfg.arms}, respaldo ${cfg.back}.`,
      status: 'active', seats: cfg.seats,
      dimensions: { ...cfg.dims, width: cfg.dims.depth, seatDepth: cfg.dims.seatDepth, weight: bom.weight },
      materials: { wood: 'Roble', fabric: cfg.fabric, foam: 'HR Alta densidad', metal: cfg.legs.includes('metál') ? 'Acero inoxidable' : 'Ninguno', finish: 'Mate', color1: cfg.color, color2: cfg.color2, structural: 'Contrachapado', woodThickness: 18, reinforcement: 'Esquineros metálicos', joints: 'Espiga + tornillo' },
      images: [], stock: 1, minStock: 2, price: bom.suggestedPrice, cost: bom.cost,
    };
    saveProduct(product);
    toast('Sofá guardado como producto: ' + product.name);
    location.hash = '#/products';
  });

  return () => { try { viewer?.dispose(); } catch (e) {} };
}

function slider(key, label, value, min, max) {
  return `<div>
    <label class="label flex justify-between">${esc(label)} <span id="dv-${key}" class="text-electric-soft normal-case">${value} cm</span></label>
    <input data-d="${key}" type="range" min="${min}" max="${max}" value="${value}" class="w-full">
  </div>`;
}
function sel(id, label, opts, value) {
  return `<div><label class="label">${esc(label)}</label><select id="${id}" class="select">${opts.map((o) => `<option ${o === value ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></div>`;
}
function chip(label, value, hot) {
  return `<div class="glass card border ${hot ? 'border-electric/50' : 'border-white/10'} rounded-xl p-3 text-center"><p class="text-[10px] uppercase text-slate-400">${esc(label)}</p><p class="font-extrabold ${hot ? 'grad-text text-lg' : ''}">${esc(value)}</p></div>`;
}
function matChip(label, value) {
  return `<div class="flex items-center justify-between glass card border border-white/10 rounded-lg px-3 py-2"><span class="text-slate-400 text-xs">${esc(label)}</span><b>${esc(value)}</b></div>`;
}
