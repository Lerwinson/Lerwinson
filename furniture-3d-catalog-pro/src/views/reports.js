/* ============================================================
   Reports — analytics + exports (Excel/CSV, PDF, JSON backup)
   Desarrollado por Lerwinson Mendoza © 2026
   ============================================================ */
import { t } from '../i18n.js';
import { db, fmtMoney, exportJSON, resetData, CATEGORIES } from '../store.js';
import { icons, esc, toast, barChart, confirmDialog } from '../ui.js';

const CREDIT = 'Desarrollado por Lerwinson Mendoza © 2026';

export function renderReports(host) {
  const draw = () => {
    const products = db.visibleProducts();
    const sales = db.sales();
    const revenue = products.reduce((s, p) => s + p.price * p.sold, 0);
    const cost = products.reduce((s, p) => s + p.cost * p.sold, 0);
    const units = products.reduce((s, p) => s + p.sold, 0);

    const byCat = Object.keys(CATEGORIES).map((c) => ({
      label: c.slice(0, 4), value: products.filter((p) => p.category === c).reduce((s, p) => s + p.sold * p.price, 0),
    }));
    const top = [...products].sort((a, b) => b.sold * b.price - a.sold * a.price).slice(0, 6);

    host.innerHTML = `
      <div class="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div><h2 class="text-2xl sm:text-3xl font-extrabold tracking-tight">${esc(t('nav.reports'))}</h2><p class="text-slate-400 mt-1">Analítica de negocio y exportaciones</p></div>
        <div class="flex flex-wrap gap-2">
          <button id="exp-xls" class="btn btn-ghost btn-sm">${icons.download} Excel/CSV</button>
          <button id="exp-pdf" class="btn btn-ghost btn-sm">${icons.doc} PDF</button>
          <button id="exp-json" class="btn btn-ghost btn-sm">${icons.archive} Backup JSON</button>
        </div>
      </div>

      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6 stagger">
        ${stat(t('dash.revenue'), fmtMoney(revenue), 'grad-electric')}
        ${stat(t('dash.cost'), fmtMoney(cost), 'grad-deep')}
        ${stat(t('dash.profit'), fmtMoney(revenue - cost), 'bg-emerald-500/20 text-emerald-300')}
        ${stat('Unidades vendidas', units, 'bg-electric/20 text-electric-soft')}
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div class="glass card border border-white/10 p-5">
          <h3 class="font-bold mb-4">${t('dash.salesByMonth')}</h3>
          ${barChart(sales.map((s) => ({ label: s.month, value: s.revenue })), { height: 200 })}
        </div>
        <div class="glass card border border-white/10 p-5">
          <h3 class="font-bold mb-4">Ingresos por categoría</h3>
          ${barChart(byCat, { height: 200, color: '#3D8BFF' })}
        </div>
      </div>

      <div class="glass card border border-white/10 overflow-hidden mb-6">
        <div class="p-4 border-b border-white/10 font-bold">${t('dash.topProducts')} (por facturación)</div>
        <div class="overflow-x-auto"><table class="w-full text-sm">
          <thead><tr class="text-left text-slate-400 text-xs uppercase">
            <th class="px-4 py-2">Producto</th><th class="px-4 py-2">Categoría</th>
            <th class="px-4 py-2 text-right">Vendidos</th><th class="px-4 py-2 text-right">Precio</th><th class="px-4 py-2 text-right">Facturación</th>
          </tr></thead>
          <tbody>${top.map((p) => `<tr class="table-row border-t border-white/5">
            <td class="px-4 py-2.5"><a href="#/products/${p.id}" class="hover:text-electric-soft">${esc(p.name)}</a></td>
            <td class="px-4 py-2.5 text-slate-400">${esc(p.category)}</td>
            <td class="px-4 py-2.5 text-right">${p.sold}</td>
            <td class="px-4 py-2.5 text-right">${fmtMoney(p.price)}</td>
            <td class="px-4 py-2.5 text-right font-semibold">${fmtMoney(p.sold * p.price)}</td></tr>`).join('')}</tbody>
        </table></div>
      </div>

      <div class="glass card border border-red-400/20 p-5 flex items-center justify-between flex-wrap gap-3">
        <div><h3 class="font-bold text-red-300">Restablecer datos de demostración</h3><p class="text-sm text-slate-400">Borra los datos locales y recarga el catálogo inicial.</p></div>
        <button id="reset-data" class="btn btn-danger btn-sm">${icons.restore} Restablecer</button>
      </div>`;

    host.querySelector('#exp-xls').addEventListener('click', exportCSV);
    host.querySelector('#exp-pdf').addEventListener('click', () => exportReportPDF(products, revenue, cost, units));
    host.querySelector('#exp-json').addEventListener('click', exportBackup);
    host.querySelector('#reset-data').addEventListener('click', () => confirmDialog({ title: 'Restablecer', message: 'Se perderán los cambios locales. ¿Continuar?', confirmText: 'Restablecer', onConfirm: () => { resetData(); toast('Datos restablecidos'); draw(); } }));
  };
  draw();
}

/* ---------- exports ---------- */
function download(filename, content, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

function exportCSV() {
  const rows = [['SKU', 'Nombre', 'Categoría', 'Subcategoría', 'Estado', 'Precio', 'Costo', 'Stock', 'Vendidos', 'Largo', 'Ancho', 'Alto', 'Peso']];
  db.products().forEach((p) => rows.push([p.sku, p.name, p.category, p.subcategory, p.status, p.price, p.cost, p.stock, p.sold, p.dimensions.length, p.dimensions.depth, p.dimensions.height, p.dimensions.weight]));
  const csv = '\uFEFF' + rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(';')).join('\n');
  download('catalogo_productos.csv', csv, 'text/csv;charset=utf-8;');
  toast('Exportado a CSV (Excel)');
}

function exportBackup() {
  download('furniture3d_backup_' + new Date().toISOString().slice(0, 10) + '.json', exportJSON(), 'application/json');
  toast('Copia de seguridad descargada');
}

function exportReportPDF(products, revenue, cost, units) {
  let area = document.getElementById('print-area');
  if (!area) { area = document.createElement('div'); area.id = 'print-area'; document.body.appendChild(area); }
  area.innerHTML = `
    <div style="font-family:Sora,Arial,sans-serif;color:#0b1f3a;padding:40px">
      <h1 style="color:#001F4D;border-bottom:4px solid #0066FF;padding-bottom:12px">Reporte ejecutivo — FURNITURE 3D CATALOG PRO</h1>
      <p style="color:#445">Generado: ${new Date().toLocaleString('es')}</p>
      <div style="display:flex;gap:20px;margin:20px 0">
        <div><small>Ingresos</small><h2 style="margin:0;color:#0066FF">${fmtMoney(revenue)}</h2></div>
        <div><small>Costos</small><h2 style="margin:0">${fmtMoney(cost)}</h2></div>
        <div><small>Utilidad</small><h2 style="margin:0;color:#1a9c5b">${fmtMoney(revenue - cost)}</h2></div>
        <div><small>Unidades</small><h2 style="margin:0">${units}</h2></div>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:12px">
        <thead><tr style="background:#001F4D;color:#fff"><th style="padding:8px;text-align:left">SKU</th><th style="padding:8px;text-align:left">Producto</th><th style="padding:8px">Stock</th><th style="padding:8px">Vendidos</th><th style="padding:8px;text-align:right">Precio</th></tr></thead>
        <tbody>${products.map((p, i) => `<tr style="background:${i % 2 ? '#f2f6fd' : '#fff'}"><td style="padding:7px">${esc(p.sku)}</td><td style="padding:7px">${esc(p.name)}</td><td style="padding:7px;text-align:center">${p.stock}</td><td style="padding:7px;text-align:center">${p.sold}</td><td style="padding:7px;text-align:right">${fmtMoney(p.price)}</td></tr>`).join('')}</tbody>
      </table>
      <p style="margin-top:40px;text-align:center;color:#0066FF;font-weight:700">${CREDIT}</p>
    </div>`;
  toast('Abriendo PDF…', 'info');
  setTimeout(() => window.print(), 250);
}

function stat(label, value, accent) {
  return `<div class="glass card card-hover border border-white/10 p-5"><div class="flex items-start justify-between"><div><p class="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">${esc(label)}</p><p class="mt-2 text-2xl font-extrabold">${esc(value)}</p></div><span class="h-10 w-10 grid place-items-center rounded-xl ${accent}">${icons.trend}</span></div><div class="kpi-accent mt-4"></div></div>`;
}
