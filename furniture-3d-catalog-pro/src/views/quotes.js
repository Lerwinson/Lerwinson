/* ============================================================
   Quotations — builder, PDF (print), WhatsApp share, QR code
   Desarrollado por Lerwinson Mendoza © 2026
   ============================================================ */
import { t } from '../i18n.js';
import { db, saveQuote, deleteQuote, fmtMoney, todayISO } from '../store.js';
import { icons, esc, toast, openModal, closeModal, confirmDialog } from '../ui.js';

const CREDIT = 'Desarrollado por Lerwinson Mendoza © 2026';

export function renderQuotes(host) {
  const draw = () => {
    const quotes = db.quotes();
    host.innerHTML = `
      <div class="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h2 class="text-2xl sm:text-3xl font-extrabold tracking-tight">${esc(t('quote.title'))}</h2>
          <p class="text-slate-400 mt-1">${esc(t('quote.subtitle'))}</p>
        </div>
        <button id="new-q" class="btn btn-primary">${icons.plus} ${esc(t('quote.new'))}</button>
      </div>

      ${quotes.length ? `<div class="grid grid-cols-1 lg:grid-cols-2 gap-4 stagger">
        ${quotes.map((q) => {
          const client = db.client(q.clientId);
          return `<div class="glass card card-hover border border-white/10 p-5">
            <div class="flex items-start justify-between">
              <div><h3 class="font-bold">${esc(q.code)}</h3><p class="text-sm text-slate-400">${esc(client?.name || q.clientName || '—')} · ${esc(q.date)}</p></div>
              <span class="text-2xl font-extrabold grad-text">${fmtMoney(q.total)}</span>
            </div>
            <div class="mt-3 text-sm text-slate-300">${q.items.length} ${t('quote.items').toLowerCase()} · envío ${fmtMoney(q.shipping)}</div>
            <div class="mt-4 pt-4 border-t border-white/10 flex flex-wrap gap-2">
              <button data-pdf="${q.id}" class="btn btn-ghost btn-sm">${icons.download} ${t('quote.pdf')}</button>
              <button data-wa="${q.id}" class="btn btn-ghost btn-sm">${icons.whatsapp} WhatsApp</button>
              <button data-qr="${q.id}" class="btn btn-ghost btn-sm">${icons.qr} QR</button>
              <button data-del="${q.id}" class="btn btn-danger btn-sm ml-auto">${icons.trash}</button>
            </div>
          </div>`;
        }).join('')}
      </div>` : `<div class="glass card border border-white/10 p-12 text-center text-slate-400">Aún no hay cotizaciones. Crea la primera.</div>`}
    `;

    host.querySelector('#new-q').addEventListener('click', () => quoteBuilder(draw));
    host.querySelectorAll('[data-pdf]').forEach((b) => b.addEventListener('click', () => exportPDF(db.quotes().find((q) => q.id === b.dataset.pdf))));
    host.querySelectorAll('[data-wa]').forEach((b) => b.addEventListener('click', () => shareWhatsApp(db.quotes().find((q) => q.id === b.dataset.wa))));
    host.querySelectorAll('[data-qr]').forEach((b) => b.addEventListener('click', () => showQR(db.quotes().find((q) => q.id === b.dataset.qr))));
    host.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => confirmDialog({ title: t('common.delete'), message: '¿Eliminar esta cotización?', onConfirm: () => { deleteQuote(b.dataset.del); toast('Cotización eliminada', 'error'); draw(); } })));
  };
  draw();
}

/* ---------- builder ---------- */
function quoteBuilder(onDone) {
  const clients = db.clients();
  const products = db.visibleProducts();
  const state = { clientId: clients[0]?.id || '', items: [], shipping: 80, taxRate: 19 };

  openModal(`
    <div class="p-5 border-b border-white/10 flex items-center justify-between"><h3 class="font-bold">${t('quote.new')}</h3><button class="btn btn-ghost btn-sm" data-close>${icons.close}</button></div>
    <div class="p-5 space-y-4 max-h-[62vh] overflow-y-auto">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div><label class="label">${t('quote.client')}</label><select id="q-client" class="select">${clients.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></div>
        <div><label class="label">Agregar producto</label><select id="q-add" class="select"><option value="">— seleccionar —</option>${products.map((p) => `<option value="${p.id}">${esc(p.name)} · ${fmtMoney(p.price)}</option>`).join('')}</select></div>
      </div>
      <div id="q-items" class="space-y-2"></div>
      <div class="grid grid-cols-2 gap-4">
        <div><label class="label">${t('quote.shipping')}</label><input id="q-ship" type="number" class="input" value="${state.shipping}"></div>
        <div><label class="label">${t('quote.tax')} (%)</label><input id="q-tax" type="number" class="input" value="${state.taxRate}"></div>
      </div>
      <div id="q-totals" class="glass card border border-white/10 p-4"></div>
    </div>
    <div class="p-5 border-t border-white/10 flex justify-end gap-3"><button class="btn btn-ghost" data-close>${t('common.cancel')}</button><button id="q-save" class="btn btn-primary">${icons.doc} ${t('common.save')}</button></div>
  `, { size: 'lg' });

  const itemsBox = document.getElementById('q-items');
  const totalsBox = document.getElementById('q-totals');

  const calc = () => {
    const subtotal = state.items.reduce((s, it) => s + it.price * it.qty, 0);
    const tax = Math.round(subtotal * (state.taxRate / 100));
    const total = subtotal + tax + Number(state.shipping || 0);
    return { subtotal, tax, total };
  };

  const drawItems = () => {
    itemsBox.innerHTML = state.items.length ? state.items.map((it, i) => `
      <div class="flex items-center gap-3 glass card border border-white/10 rounded-lg p-2.5">
        <span class="h-9 w-9 rounded-md shrink-0" style="background:linear-gradient(135deg,${esc(it.color1)},${esc(it.color2)})"></span>
        <span class="flex-1 min-w-0 text-sm truncate">${esc(it.name)}</span>
        <input type="number" min="1" value="${it.qty}" data-qi="${i}" class="input w-16 py-1 text-center">
        <span class="w-24 text-right text-sm font-semibold">${fmtMoney(it.price * it.qty)}</span>
        <button data-ri="${i}" class="btn btn-danger btn-sm">${icons.close}</button>
      </div>`).join('') : `<p class="text-sm text-slate-400 text-center py-3">Agrega productos a la cotización.</p>`;
    const { subtotal, tax, total } = calc();
    totalsBox.innerHTML = `
      ${row(t('quote.subtotal'), fmtMoney(subtotal))}
      ${row(t('quote.shipping'), fmtMoney(state.shipping))}
      ${row(t('quote.tax') + ' (' + state.taxRate + '%)', fmtMoney(tax))}
      <div class="flex items-center justify-between pt-2 mt-2 border-t border-white/10"><span class="font-bold">${t('quote.total')}</span><span class="text-xl font-extrabold grad-text">${fmtMoney(total)}</span></div>`;
    itemsBox.querySelectorAll('[data-ri]').forEach((b) => b.addEventListener('click', () => { state.items.splice(Number(b.dataset.ri), 1); drawItems(); }));
    itemsBox.querySelectorAll('[data-qi]').forEach((inp) => inp.addEventListener('input', () => { state.items[Number(inp.dataset.qi)].qty = Math.max(1, Number(inp.value)); drawItems(); }));
  };
  drawItems();

  document.getElementById('q-add').addEventListener('change', (e) => {
    const p = db.product(e.target.value); if (!p) return;
    const found = state.items.find((it) => it.id === p.id);
    if (found) found.qty++; else state.items.push({ id: p.id, name: p.name, price: p.price, qty: 1, color1: p.materials.color1, color2: p.materials.color2 });
    e.target.value = ''; drawItems();
  });
  document.getElementById('q-client').addEventListener('change', (e) => state.clientId = e.target.value);
  document.getElementById('q-ship').addEventListener('input', (e) => { state.shipping = Number(e.target.value); drawItems(); });
  document.getElementById('q-tax').addEventListener('input', (e) => { state.taxRate = Number(e.target.value); drawItems(); });

  document.getElementById('q-save').addEventListener('click', () => {
    if (!state.items.length) { toast('Agrega al menos un producto', 'error'); return; }
    const { subtotal, tax, total } = calc();
    const client = db.client(state.clientId);
    const q = saveQuote({ clientId: state.clientId, clientName: client?.name, items: state.items, subtotal, tax, taxRate: state.taxRate, shipping: Number(state.shipping), total, date: todayISO() });
    closeModal(); toast('Cotización ' + q.code + ' creada'); onDone && onDone();
  });
}

function row(label, value) { return `<div class="flex items-center justify-between text-sm py-0.5"><span class="text-slate-400">${esc(label)}</span><span class="font-semibold">${esc(value)}</span></div>`; }

/* ---------- PDF (print) ---------- */
function exportPDF(q) {
  if (!q) return;
  const client = db.client(q.clientId);
  let area = document.getElementById('print-area');
  if (!area) { area = document.createElement('div'); area.id = 'print-area'; document.body.appendChild(area); }
  area.innerHTML = `
    <div style="font-family:Sora,Arial,sans-serif;color:#0b1f3a;padding:40px;max-width:800px;margin:auto">
      <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:4px solid #0066FF;padding-bottom:16px">
        <div>
          <h1 style="margin:0;font-size:26px;color:#001F4D">FURNITURE 3D CATALOG PRO</h1>
          <p style="margin:4px 0;color:#0066FF;font-weight:700">COTIZACIÓN ${esc(q.code)}</p>
        </div>
        <div style="text-align:right;font-size:12px;color:#445">
          <p style="margin:0">Fecha: ${esc(q.date)}</p>
          <p style="margin:0">Mendoza Design</p>
        </div>
      </div>
      <div style="margin:20px 0;font-size:14px">
        <strong>Cliente:</strong> ${esc(client?.name || q.clientName || '—')}<br>
        ${client?.email ? esc(client.email) + '<br>' : ''}${client?.phone ? esc(client.phone) + '<br>' : ''}${client?.city ? esc(client.city) : ''}
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:13px">
        <thead><tr style="background:#001F4D;color:#fff">
          <th style="text-align:left;padding:10px">Producto</th><th style="padding:10px">Cant.</th><th style="text-align:right;padding:10px">Precio</th><th style="text-align:right;padding:10px">Total</th>
        </tr></thead>
        <tbody>
          ${q.items.map((it, i) => `<tr style="background:${i % 2 ? '#f2f6fd' : '#fff'}">
            <td style="padding:10px">${esc(it.name)}</td><td style="text-align:center;padding:10px">${it.qty}</td>
            <td style="text-align:right;padding:10px">${fmtMoney(it.price)}</td><td style="text-align:right;padding:10px">${fmtMoney(it.price * it.qty)}</td></tr>`).join('')}
        </tbody>
      </table>
      <div style="margin-top:20px;margin-left:auto;width:280px;font-size:14px">
        <div style="display:flex;justify-content:space-between;padding:4px 0"><span>Subtotal</span><b>${fmtMoney(q.subtotal)}</b></div>
        <div style="display:flex;justify-content:space-between;padding:4px 0"><span>Envío</span><b>${fmtMoney(q.shipping)}</b></div>
        <div style="display:flex;justify-content:space-between;padding:4px 0"><span>Impuesto (${q.taxRate}%)</span><b>${fmtMoney(q.tax)}</b></div>
        <div style="display:flex;justify-content:space-between;padding:10px 0;margin-top:6px;border-top:2px solid #0066FF;font-size:18px"><span>TOTAL</span><b style="color:#0066FF">${fmtMoney(q.total)}</b></div>
      </div>
      <p style="margin-top:50px;text-align:center;color:#0066FF;font-weight:700;border-top:1px solid #cdd9ee;padding-top:16px">${CREDIT}</p>
    </div>`;
  toast('Abriendo diálogo de impresión / PDF…', 'info');
  setTimeout(() => window.print(), 250);
}

/* ---------- WhatsApp ---------- */
function shareWhatsApp(q) {
  if (!q) return;
  const lines = [
    `*COTIZACIÓN ${q.code}* — FURNITURE 3D CATALOG PRO`,
    `Cliente: ${q.clientName || '—'}`,
    ...q.items.map((it) => `• ${it.name} x${it.qty} = ${fmtMoney(it.price * it.qty)}`),
    `Subtotal: ${fmtMoney(q.subtotal)} | Envío: ${fmtMoney(q.shipping)} | Imp.: ${fmtMoney(q.tax)}`,
    `*TOTAL: ${fmtMoney(q.total)}*`,
    CREDIT,
  ];
  window.open('https://wa.me/?text=' + encodeURIComponent(lines.join('\n')), '_blank');
}

/* ---------- QR (loads qrcode-generator from CDN at runtime) ---------- */
let qrLib = null;
function loadQR() {
  if (qrLib) return Promise.resolve(qrLib);
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js';
    s.onload = () => { qrLib = window.qrcode; resolve(qrLib); };
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

async function showQR(q) {
  if (!q) return;
  const payload = `FURNITURE 3D CATALOG PRO | ${q.code} | ${q.clientName || ''} | TOTAL ${fmtMoney(q.total)} | ${CREDIT}`;
  openModal(`<div class="p-6 text-center">
    <h3 class="font-bold mb-1">${t('quote.qr')} — ${esc(q.code)}</h3>
    <p class="text-sm text-slate-400 mb-4">Escanea para ver el resumen de la cotización</p>
    <div id="qr-box" class="bg-white p-4 rounded-xl inline-block min-h-[180px] min-w-[180px] grid place-items-center"><span class="text-slate-400 text-sm">Generando…</span></div>
    <p class="mt-4 text-xs grad-text font-semibold">${esc(CREDIT)}</p>
    <div class="mt-4"><button class="btn btn-primary" data-close>${t('common.close')}</button></div>
  </div>`, { size: 'sm' });
  try {
    const qrcode = await loadQR();
    const qr = qrcode(0, 'M'); qr.addData(payload); qr.make();
    document.getElementById('qr-box').innerHTML = qr.createSvgTag({ cellSize: 5, margin: 1 });
  } catch (e) {
    document.getElementById('qr-box').innerHTML = `<span class="text-slate-500 text-xs">No se pudo cargar el generador QR (sin conexión). Datos: ${esc(q.code)}</span>`;
  }
}
