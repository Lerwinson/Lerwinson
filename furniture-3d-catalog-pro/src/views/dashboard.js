/* ============================================================
   Dashboard view
   Desarrollado por Lerwinson Mendoza © 2026
   ============================================================ */
import { t } from '../i18n.js';
import { db, fmtMoney, CATEGORIES } from '../store.js';
import { icons, esc, lineChart, barChart, donut } from '../ui.js';

export function renderDashboard(host) {
  const products = db.visibleProducts();
  const sofas = products.filter((p) => p.category === 'Sofás');
  const active = products.filter((p) => p.status === 'active');
  const out = products.filter((p) => p.status === 'out');
  const totalStock = products.reduce((s, p) => s + (p.stock || 0), 0);
  const sales = db.sales();
  const monthSales = sales[sales.length - 1] || { revenue: 0, units: 0 };

  const revenue = products.reduce((s, p) => s + p.price * p.sold, 0);
  const cost = products.reduce((s, p) => s + p.cost * p.sold, 0);
  const profit = revenue - cost;
  const margin = revenue ? Math.round((profit / revenue) * 100) : 0;

  const top = [...products].sort((a, b) => b.sold - a.sold).slice(0, 5);
  const latest = [...products].sort((a, b) => b.createdAt - a.createdAt).slice(0, 5);

  const palette = ['#0066FF', '#3D8BFF', '#001F4D', '#6E9BFF', '#1f4f8f', '#8A94A6'];
  const byCat = Object.keys(CATEGORIES).map((c, i) => ({
    label: c, color: palette[i % palette.length],
    value: products.filter((p) => p.category === c).reduce((s, p) => s + p.stock, 0),
  })).filter((s) => s.value > 0);

  const kpi = (label, value, icon, accent, sub) => `
    <div class="glass card card-hover border border-white/10 p-5 relative overflow-hidden">
      <div class="flex items-start justify-between">
        <div>
          <p class="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">${esc(label)}</p>
          <p class="mt-2 text-3xl font-extrabold tracking-tight">${esc(value)}</p>
          ${sub ? `<p class="mt-1 text-xs text-slate-400">${esc(sub)}</p>` : ''}
        </div>
        <span class="h-10 w-10 grid place-items-center rounded-xl ${accent} shrink-0">${icon}</span>
      </div>
      <div class="kpi-accent mt-4"></div>
    </div>`;

  host.innerHTML = `
    <div class="mb-6">
      <h2 class="text-2xl sm:text-3xl font-extrabold tracking-tight">${esc(t('dash.title'))}</h2>
      <p class="text-slate-400 mt-1">${esc(t('dash.subtitle'))}</p>
    </div>

    <div class="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 stagger mb-6">
      ${kpi(t('dash.totalProducts'), products.length, icons.box, 'grad-electric', `${active.length} ${t('common.active').toLowerCase()}`)}
      ${kpi(t('dash.totalSofas'), sofas.length, icons.sofa, 'bg-electric/20 text-electric-soft')}
      ${kpi(t('dash.activeProducts'), active.length, icons.trend, 'bg-emerald-500/20 text-emerald-300')}
      ${kpi(t('dash.outProducts'), out.length, icons.alert, 'bg-red-500/20 text-red-300')}
      ${kpi(t('dash.inventory'), totalStock, icons.inventory, 'bg-electric/20 text-electric-soft', 'unidades')}
      ${kpi(t('dash.monthlySales'), fmtMoney(monthSales.revenue), icons.cart, 'grad-deep', `${monthSales.units} uds`)}
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">
      <div class="lg:col-span-2 glass card border border-white/10 p-5">
        <div class="flex items-center justify-between mb-4">
          <h3 class="font-bold flex items-center gap-2"><span class="h-4 w-4 text-electric-soft">${icons.chart}</span> ${esc(t('dash.salesByMonth'))}</h3>
          <span class="badge badge-blue">${new Date().getFullYear()}</span>
        </div>
        ${lineChart(sales, { valueKey: 'revenue', height: 190 })}
        <div class="grid grid-cols-12 mt-2 text-[10px] text-slate-500">
          ${sales.map((s) => `<span class="text-center">${esc(s.month)}</span>`).join('')}
        </div>
      </div>

      <div class="glass card border border-white/10 p-5">
        <h3 class="font-bold flex items-center gap-2 mb-2"><span class="h-4 w-4 text-electric-soft">${icons.layers}</span> ${esc(t('dash.stockByCategory'))}</h3>
        <div class="flex items-center gap-4">
          <div class="shrink-0">${donut(byCat, { size: 140 })}</div>
          <div class="flex-1 space-y-2">
            ${byCat.map((s) => `<div class="flex items-center gap-2 text-sm"><span class="h-3 w-3 rounded-sm" style="background:${s.color}"></span><span class="flex-1 text-slate-300">${esc(s.label)}</span><span class="font-semibold">${s.value}</span></div>`).join('')}
          </div>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <!-- Financial -->
      <div class="glass card border border-white/10 p-5">
        <h3 class="font-bold mb-4 flex items-center gap-2"><span class="h-4 w-4 text-electric-soft">${icons.trend}</span> ${esc(t('dash.financial'))}</h3>
        <div class="space-y-3">
          ${finRow(t('dash.revenue'), fmtMoney(revenue), 'text-emerald-300')}
          ${finRow(t('dash.cost'), fmtMoney(cost), 'text-red-300')}
          ${finRow(t('dash.profit'), fmtMoney(profit), 'text-electric-soft')}
          <div class="pt-3 border-t border-white/10">
            <div class="flex items-center justify-between mb-1"><span class="text-sm text-slate-400">${esc(t('dash.margin'))}</span><span class="font-bold">${margin}%</span></div>
            <div class="h-2 rounded-full bg-white/10 overflow-hidden"><div class="h-full grad-electric" style="width:${Math.min(100, margin)}%"></div></div>
          </div>
        </div>
      </div>

      <!-- Top products -->
      <div class="glass card border border-white/10 p-5">
        <h3 class="font-bold mb-4 flex items-center gap-2"><span class="h-4 w-4 text-electric-soft">${icons.cart}</span> ${esc(t('dash.topProducts'))}</h3>
        <div class="space-y-3">
          ${top.map((p, i) => `
            <a href="#/products/${p.id}" class="flex items-center gap-3 group">
              <span class="text-xs font-bold w-5 text-slate-500">${i + 1}</span>
              <span class="h-9 w-9 rounded-lg shrink-0" style="background:linear-gradient(135deg,${esc(p.materials.color1)},${esc(p.materials.color2)})"></span>
              <span class="flex-1 min-w-0"><span class="block text-sm font-medium truncate group-hover:text-electric-soft transition">${esc(p.name)}</span><span class="block text-[11px] text-slate-400">${p.sold} vendidos</span></span>
              <span class="text-sm font-semibold">${fmtMoney(p.price)}</span>
            </a>`).join('')}
        </div>
      </div>

      <!-- Latest products -->
      <div class="glass card border border-white/10 p-5">
        <h3 class="font-bold mb-4 flex items-center gap-2"><span class="h-4 w-4 text-electric-soft">${icons.box}</span> ${esc(t('dash.latest'))}</h3>
        <div class="space-y-3">
          ${latest.map((p) => `
            <a href="#/products/${p.id}" class="flex items-center gap-3 group">
              <span class="h-9 w-9 rounded-lg shrink-0" style="background:linear-gradient(135deg,${esc(p.materials.color1)},${esc(p.materials.color2)})"></span>
              <span class="flex-1 min-w-0"><span class="block text-sm font-medium truncate group-hover:text-electric-soft transition">${esc(p.name)}</span><span class="block text-[11px] text-slate-400">${esc(p.sku)} · ${esc(p.category)}</span></span>
              <span class="badge ${p.status === 'active' ? 'badge-green' : p.status === 'out' ? 'badge-red' : 'badge-slate'}">${esc(statusLabel(p.status))}</span>
            </a>`).join('')}
        </div>
      </div>
    </div>`;
}

function finRow(label, value, color) {
  return `<div class="flex items-center justify-between"><span class="text-sm text-slate-400">${esc(label)}</span><span class="font-semibold ${color}">${esc(value)}</span></div>`;
}
function statusLabel(s) { return s === 'active' ? t('common.active') : s === 'out' ? t('common.out') : t('common.archived'); }
