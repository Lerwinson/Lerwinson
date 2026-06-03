/* ============================================================
   Clients — registry, purchase history, favorites, follow-up
   Desarrollado por Lerwinson Mendoza © 2026
   ============================================================ */
import { t } from '../i18n.js';
import { db, saveClient, deleteClient, fmtMoney } from '../store.js';
import { icons, esc, toast, openModal, closeModal, confirmDialog } from '../ui.js';

export function renderClients(host) {
  const draw = () => {
    const clients = db.clients();
    const totalSpent = clients.reduce((s, c) => s + (c.spent || 0), 0);

    host.innerHTML = `
      <div class="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h2 class="text-2xl sm:text-3xl font-extrabold tracking-tight">${esc(t('cli.title'))}</h2>
          <p class="text-slate-400 mt-1">${esc(t('cli.subtitle'))}</p>
        </div>
        <button id="new-cli" class="btn btn-primary">${icons.plus} ${esc(t('cli.new'))}</button>
      </div>

      <div class="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6 stagger">
        ${stat(t('cli.title'), clients.length, icons.users, 'grad-electric')}
        ${stat(t('cli.spent'), fmtMoney(totalSpent), icons.trend, 'grad-deep')}
        ${stat(t('cli.purchases'), clients.reduce((s, c) => s + (c.purchases || 0), 0), icons.cart, 'bg-electric/20 text-electric-soft')}
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 stagger">
        ${clients.map((c) => `
          <div class="glass card card-hover border border-white/10 p-5">
            <div class="flex items-center gap-3">
              <span class="h-12 w-12 rounded-xl grad-electric grid place-items-center font-bold text-lg">${esc(initials(c.name))}</span>
              <div class="min-w-0"><h3 class="font-semibold truncate">${esc(c.name)}</h3><p class="text-[11px] text-slate-400">${esc(c.city || '')}</p></div>
            </div>
            <div class="mt-4 space-y-1.5 text-sm text-slate-300">
              <p class="flex items-center gap-2 truncate">${icons.doc}<span class="truncate">${esc(c.email || '—')}</span></p>
              <p class="flex items-center gap-2">${icons.users}<span>${esc(c.phone || '—')}</span></p>
            </div>
            <div class="mt-4 grid grid-cols-2 gap-2 text-center">
              <div class="glass card border border-white/10 rounded-lg py-2"><p class="text-[10px] uppercase text-slate-400">${t('cli.purchases')}</p><p class="font-bold">${c.purchases || 0}</p></div>
              <div class="glass card border border-white/10 rounded-lg py-2"><p class="text-[10px] uppercase text-slate-400">${t('cli.spent')}</p><p class="font-bold">${fmtMoney(c.spent || 0)}</p></div>
            </div>
            ${(c.favorites || []).length ? `<div class="mt-3"><p class="label">Favoritos</p><div class="flex gap-1.5">${c.favorites.map((id) => { const p = db.product(id); return p ? `<a href="#/products/${id}" class="h-7 w-7 rounded-md" title="${esc(p.name)}" style="background:linear-gradient(135deg,${esc(p.materials.color1)},${esc(p.materials.color2)})"></a>` : ''; }).join('')}</div></div>` : ''}
            <div class="mt-4 pt-4 border-t border-white/10 flex gap-2">
              <button data-edit="${c.id}" class="btn btn-ghost btn-sm flex-1">${icons.edit} ${t('common.edit')}</button>
              <button data-del="${c.id}" class="btn btn-danger btn-sm">${icons.trash}</button>
            </div>
          </div>`).join('')}
      </div>`;

    host.querySelector('#new-cli').addEventListener('click', () => clientModal(null, draw));
    host.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => clientModal(db.client(b.dataset.edit), draw)));
    host.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => confirmDialog({ title: t('common.delete'), message: '¿Eliminar este cliente?', onConfirm: () => { deleteClient(b.dataset.del); toast('Cliente eliminado', 'error'); draw(); } })));
  };
  draw();
}

function clientModal(c, onDone) {
  const isNew = !c;
  const d = c || { name: '', email: '', phone: '', city: '' };
  openModal(`
    <div class="p-5 border-b border-white/10 flex items-center justify-between"><h3 class="font-bold">${isNew ? t('cli.new') : t('common.edit')}</h3><button class="btn btn-ghost btn-sm" data-close>${icons.close}</button></div>
    <div class="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div class="sm:col-span-2"><label class="label">${t('cli.name')}</label><input id="c-name" class="input" value="${esc(d.name)}"></div>
      <div><label class="label">${t('cli.email')}</label><input id="c-email" class="input" value="${esc(d.email)}"></div>
      <div><label class="label">${t('cli.phone')}</label><input id="c-phone" class="input" value="${esc(d.phone)}"></div>
      <div class="sm:col-span-2"><label class="label">${t('cli.city')}</label><input id="c-city" class="input" value="${esc(d.city)}"></div>
    </div>
    <div class="p-5 border-t border-white/10 flex justify-end gap-3"><button class="btn btn-ghost" data-close>${t('common.cancel')}</button><button id="c-save" class="btn btn-primary">${t('common.save')}</button></div>
  `, { size: 'md' });
  document.getElementById('c-save').addEventListener('click', () => {
    const name = document.getElementById('c-name').value.trim();
    if (!name) { toast('El nombre es obligatorio', 'error'); return; }
    saveClient({ ...(c || {}), name, email: document.getElementById('c-email').value, phone: document.getElementById('c-phone').value, city: document.getElementById('c-city').value });
    closeModal(); toast(isNew ? 'Cliente creado' : 'Cliente actualizado'); onDone && onDone();
  });
}

function initials(name) { return (name || '?').split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase(); }
function stat(label, value, icon, accent) {
  return `<div class="glass card card-hover border border-white/10 p-5"><div class="flex items-start justify-between"><div><p class="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">${esc(label)}</p><p class="mt-2 text-2xl font-extrabold">${esc(value)}</p></div><span class="h-10 w-10 grid place-items-center rounded-xl ${accent}">${icon}</span></div><div class="kpi-accent mt-4"></div></div>`;
}
