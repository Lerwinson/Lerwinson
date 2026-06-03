/* ============================================================
   Inventory — movements (in/out/adjust/transfer), alerts, history
   Desarrollado por Lerwinson Mendoza © 2026
   ============================================================ */
import { t } from '../i18n.js';
import { db, adjustStock, fmtMoney } from '../store.js';
import { icons, esc, toast, openModal, closeModal } from '../ui.js';

export function renderInventory(host) {
  const draw = () => {
    const products = db.visibleProducts();
    const movements = db.movements();
    const low = products.filter((p) => p.stock <= p.minStock);
    const totalUnits = products.reduce((s, p) => s + p.stock, 0);
    const stockValue = products.reduce((s, p) => s + p.stock * p.cost, 0);

    host.innerHTML = `
      <div class="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h2 class="text-2xl sm:text-3xl font-extrabold tracking-tight">${esc(t('inv.title'))}</h2>
          <p class="text-slate-400 mt-1">${esc(t('inv.subtitle'))}</p>
        </div>
        <button id="new-mov" class="btn btn-primary">${icons.plus} ${esc(t('inv.movement'))}</button>
      </div>

      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6 stagger">
        ${stat(t('dash.inventory'), totalUnits + ' uds', icons.inventory, 'grad-electric')}
        ${stat('Valor de inventario', fmtMoney(stockValue), icons.trend, 'grad-deep')}
        ${stat(t('inv.lowStock'), low.length, icons.alert, 'bg-amber-500/20 text-amber-300')}
        ${stat(t('inv.history'), movements.length, icons.doc, 'bg-electric/20 text-electric-soft')}
      </div>

      ${low.length ? `<div class="glass card border border-amber-400/30 p-4 mb-6">
        <h3 class="font-bold text-amber-300 flex items-center gap-2 mb-3">${icons.alert} ${esc(t('inv.lowStock'))}</h3>
        <div class="flex flex-wrap gap-2">
          ${low.map((p) => `<a href="#/products/${p.id}" class="badge badge-amber hover:scale-105 transition">${esc(p.name)} · ${p.stock}/${p.minStock}</a>`).join('')}
        </div>
      </div>` : ''}

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- stock table -->
        <div class="glass card border border-white/10 overflow-hidden">
          <div class="p-4 border-b border-white/10 font-bold">Existencias por producto</div>
          <div class="overflow-x-auto"><table class="w-full text-sm">
            <thead><tr class="text-left text-slate-400 text-xs uppercase">
              <th class="px-4 py-2">${t('prod.name')}</th><th class="px-4 py-2">SKU</th>
              <th class="px-4 py-2 text-right">${t('prod.stock')}</th><th class="px-4 py-2 text-right">${t('inv.minStock')}</th>
              <th class="px-4 py-2"></th></tr></thead>
            <tbody>
              ${products.map((p) => `<tr class="table-row border-t border-white/5">
                <td class="px-4 py-2.5"><a href="#/products/${p.id}" class="hover:text-electric-soft">${esc(p.name)}</a></td>
                <td class="px-4 py-2.5 text-slate-400">${esc(p.sku)}</td>
                <td class="px-4 py-2.5 text-right font-semibold ${p.stock <= p.minStock ? 'text-amber-300' : ''}">${p.stock}</td>
                <td class="px-4 py-2.5 text-right text-slate-400">${p.minStock}</td>
                <td class="px-4 py-2.5 text-right"><button data-quick="${p.id}" class="btn btn-ghost btn-sm">${icons.edit}</button></td>
              </tr>`).join('')}
            </tbody>
          </table></div>
        </div>

        <!-- history -->
        <div class="glass card border border-white/10 overflow-hidden">
          <div class="p-4 border-b border-white/10 font-bold">${esc(t('inv.history'))}</div>
          <div class="max-h-[28rem] overflow-y-auto divide-y divide-white/5">
            ${movements.length ? movements.map((m) => {
              const p = db.product(m.productId);
              const meta = { in: ['badge-green', t('inv.in'), '+'], out: ['badge-red', t('inv.out'), '−'], adjust: ['badge-blue', t('inv.adjust'), '='], transfer: ['badge-slate', t('inv.transfer'), '→'] }[m.type] || ['badge-slate', m.type, ''];
              return `<div class="flex items-center gap-3 px-4 py-3">
                <span class="badge ${meta[0]}">${esc(meta[1])}</span>
                <div class="flex-1 min-w-0"><p class="text-sm truncate">${esc(p?.name || 'Producto')}</p><p class="text-[11px] text-slate-400">${esc(m.note || '')} · ${esc(m.date)}</p></div>
                <span class="font-bold">${meta[2]}${m.qty}</span>
              </div>`;
            }).join('') : `<div class="p-8 text-center text-slate-400 text-sm">Sin movimientos.</div>`}
          </div>
        </div>
      </div>`;

    host.querySelector('#new-mov').addEventListener('click', () => movementModal(null, draw));
    host.querySelectorAll('[data-quick]').forEach((b) => b.addEventListener('click', () => movementModal(b.dataset.quick, draw)));
  };
  draw();
}

function movementModal(productId, onDone) {
  const products = db.visibleProducts();
  openModal(`
    <div class="p-5 border-b border-white/10 flex items-center justify-between"><h3 class="font-bold">${t('inv.movement')}</h3><button class="btn btn-ghost btn-sm" data-close>${icons.close}</button></div>
    <div class="p-5 space-y-4">
      <div><label class="label">${t('prod.name')}</label><select id="m-prod" class="select">${products.map((p) => `<option value="${p.id}" ${p.id === productId ? 'selected' : ''}>${esc(p.name)} (stock: ${p.stock})</option>`).join('')}</select></div>
      <div><label class="label">${t('inv.movement')}</label><div class="grid grid-cols-4 gap-2" id="m-type">
        ${typeBtn('in', t('inv.in'), true)} ${typeBtn('out', t('inv.out'))} ${typeBtn('adjust', t('inv.adjust'))} ${typeBtn('transfer', t('inv.transfer'))}
      </div></div>
      <div class="grid grid-cols-2 gap-4">
        <div><label class="label">${t('inv.qty')}</label><input id="m-qty" type="number" class="input" value="1" min="0"></div>
        <div><label class="label">Nota</label><input id="m-note" class="input" placeholder="opcional"></div>
      </div>
    </div>
    <div class="p-5 border-t border-white/10 flex justify-end gap-3"><button class="btn btn-ghost" data-close>${t('common.cancel')}</button><button id="m-save" class="btn btn-primary">${t('common.save')}</button></div>
  `, { size: 'md' });

  let type = 'in';
  document.querySelectorAll('[data-mt]').forEach((b) => b.addEventListener('click', () => {
    type = b.dataset.mt;
    document.querySelectorAll('[data-mt]').forEach((x) => x.classList.toggle('btn-primary', x === b));
    document.querySelectorAll('[data-mt]').forEach((x) => x.classList.toggle('btn-ghost', x !== b));
  }));
  document.getElementById('m-save').addEventListener('click', () => {
    const pid = document.getElementById('m-prod').value;
    const qty = Number(document.getElementById('m-qty').value);
    const note = document.getElementById('m-note').value;
    adjustStock(pid, type, qty, note);
    closeModal(); toast('Movimiento registrado'); onDone && onDone();
  });
}

function typeBtn(key, label, active) {
  return `<button data-mt="${key}" class="btn btn-sm ${active ? 'btn-primary' : 'btn-ghost'}">${esc(label)}</button>`;
}
function stat(label, value, icon, accent) {
  return `<div class="glass card card-hover border border-white/10 p-5">
    <div class="flex items-start justify-between"><div><p class="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">${esc(label)}</p><p class="mt-2 text-2xl font-extrabold">${esc(value)}</p></div>
    <span class="h-10 w-10 grid place-items-center rounded-xl ${accent}">${icon}</span></div>
    <div class="kpi-accent mt-4"></div></div>`;
}
