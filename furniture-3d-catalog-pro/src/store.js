/* ============================================================
   Store — reactive state with localStorage persistence
   Desarrollado por Lerwinson Mendoza © 2026
   ============================================================ */

const KEY = 'f3d.db.v1';

/* ---------- catalog reference data ---------- */
export const CATEGORIES = {
  'Sofás': ['Modular', '2 plazas', '3 plazas', 'Esquinero', 'Cama', 'Reclinable'],
  'Sillas': ['Comedor', 'Oficina', 'Lounge', 'Bar'],
  'Mesas': ['Comedor', 'Centro', 'Auxiliar', 'Escritorio'],
  'Camas': ['Individual', 'Matrimonial', 'Queen', 'King'],
  'Almacenaje': ['Closet', 'Estantería', 'Cómoda', 'Vitrina'],
};

export const WOODS = ['Roble', 'Nogal', 'Pino', 'Cedro', 'Caoba', 'MDF', 'Contrachapado', 'Teca'];
export const FABRICS = ['Lino', 'Terciopelo', 'Chenille', 'Cuero', 'Microfibra', 'Bouclé', 'Pana'];
export const FOAMS = ['HR Alta densidad', 'Memory foam', 'Espuma estándar', 'Látex', 'Fibra siliconada'];
export const METALS = ['Acero inoxidable', 'Aluminio', 'Hierro forjado', 'Latón', 'Ninguno'];
export const FINISHES = ['Mate', 'Satinado', 'Brillante', 'Natural', 'Lacado'];
export const LEGS = ['Cónicas madera', 'Metálicas negras', 'Doradas', 'Ocultas', 'Ruedas'];
export const ARMS = ['Rectos', 'Redondeados', 'Sin brazos', 'Anchos'];
export const BACKS = ['Recto', 'Reclinable', 'Tufting', 'Cojines sueltos'];

export const COLORS = [
  { name: 'Azul eléctrico', hex: '#0066FF' }, { name: 'Azul marino', hex: '#001F4D' },
  { name: 'Negro', hex: '#111317' }, { name: 'Gris piedra', hex: '#8A94A6' },
  { name: 'Beige', hex: '#D8C9B0' }, { name: 'Camel', hex: '#B07B4F' },
  { name: 'Verde bosque', hex: '#2F5D4F' }, { name: 'Terracota', hex: '#C26B4B' },
  { name: 'Mostaza', hex: '#D9A441' }, { name: 'Blanco hueso', hex: '#EDE7DC' },
  { name: 'Vino', hex: '#6E1E2C' }, { name: 'Carbón', hex: '#3A3F47' },
];

/* ---------- utilities ---------- */
export const uid = (p = 'id') => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const fmtMoney = (n) => '$' + Number(n || 0).toLocaleString('es-CO', { maximumFractionDigits: 0 });
export const todayISO = () => new Date().toISOString().slice(0, 10);

let _skuSeq = 1000;
export function nextSku(category = 'GEN') {
  const prefix = (category || 'GEN').slice(0, 3).toUpperCase().replace(/[^A-Z]/g, 'X');
  _skuSeq += 1;
  return `${prefix}-${_skuSeq}`;
}

/* ---------- material/cost engine (used live by viewer & designer) ---------- */
/** dims in cm -> volume m3 */
export function computeVolume(d) {
  const L = (d.length || 0) / 100, W = (d.depth || d.width || 0) / 100, H = (d.height || 0) / 100;
  return +(L * W * H).toFixed(3);
}

/** Estimate bill of materials + cost from dimensions & materials */
export function computeBOM(p) {
  const d = p.dimensions || {};
  const seats = p.seats || Math.max(1, Math.round((d.length || 200) / 65));
  const volume = computeVolume(d);
  // surfaces in m2
  const faceFront = ((d.length || 0) * (d.height || 0)) / 10000;
  const faceSide = ((d.depth || 0) * (d.height || 0)) / 10000;
  const seatArea = ((d.length || 0) * (d.depth || 0)) / 10000;
  const fabricM2 = +(faceFront * 1.6 + faceSide * 2 + seatArea * 1.4 + 0.6 * seats).toFixed(2);
  const foamM3 = +(seatArea * 0.18 + faceFront * 0.05).toFixed(3);
  const woodBoardM2 = +(seatArea * 1.2 + faceSide * 1.1).toFixed(2);
  const metalKg = (p.materials?.metal && p.materials.metal !== 'Ninguno') ? +(seats * 0.9).toFixed(1) : 0;

  // unit costs (USD-ish reference)
  const C = { fabric: 14, foam: 95, wood: 22, metal: 6, labor: 38 };
  const cost = Math.round(fabricM2 * C.fabric + foamM3 * 1000 * (C.foam / 100) + woodBoardM2 * C.wood + metalKg * C.metal + seats * C.labor + 40);
  const suggestedPrice = Math.round(cost * 2.35 / 5) * 5;
  const weight = +(woodBoardM2 * 7.2 + foamM3 * 35 + fabricM2 * 0.5 + metalKg).toFixed(1);

  return { seats, volume, fabricM2, foamM3, woodBoardM2, metalKg, cost, suggestedPrice, weight };
}

/* ---------- seed data ---------- */
function seed() {
  const mk = (over) => {
    const base = {
      id: uid('prod'),
      name: 'Producto',
      sku: nextSku(over.category),
      category: 'Sofás',
      subcategory: '3 plazas',
      brand: 'Mendoza Design',
      manufacturer: 'Taller Lerwinson',
      shortDesc: '',
      fullDesc: '',
      status: 'active', // active | out | archived
      seats: 3,
      dimensions: { length: 220, width: 95, height: 85, depth: 95, seatHeight: 45, seatDepth: 58, backHeight: 80, armHeight: 62, thickness: 18, weight: 48, maxLoad: 300 },
      materials: { wood: 'Roble', fabric: 'Lino', foam: 'HR Alta densidad', metal: 'Acero inoxidable', finish: 'Mate', color1: '#0066FF', color2: '#001F4D', structural: 'Contrachapado', woodThickness: 18, reinforcement: 'Esquineros metálicos', joints: 'Espiga + tornillo' },
      images: [],
      stock: 12, minStock: 4, price: 0, cost: 0, sold: 0,
      createdAt: Date.now(),
    };
    const merged = { ...base, ...over, dimensions: { ...base.dimensions, ...(over.dimensions || {}) }, materials: { ...base.materials, ...(over.materials || {}) } };
    const bom = computeBOM(merged);
    merged.cost = merged.cost || bom.cost;
    merged.price = merged.price || bom.suggestedPrice;
    return merged;
  };

  const products = [
    mk({ name: 'Sofá Modular Aurora', category: 'Sofás', subcategory: 'Modular', seats: 4, dimensions: { length: 280, depth: 160, height: 82 }, materials: { fabric: 'Bouclé', color1: '#8A94A6' }, shortDesc: 'Modular en L para espacios amplios.', stock: 8, sold: 34, price: 1890 }),
    mk({ name: 'Sofá Nórdico Helsinki', category: 'Sofás', subcategory: '3 plazas', seats: 3, materials: { fabric: 'Lino', color1: '#D8C9B0' }, shortDesc: 'Líneas limpias estilo escandinavo.', stock: 15, sold: 51, price: 1290 }),
    mk({ name: 'Sofá Reclinable Titan', category: 'Sofás', subcategory: 'Reclinable', seats: 2, materials: { fabric: 'Cuero', color1: '#3A3F47' }, shortDesc: 'Reclinable eléctrico premium.', stock: 0, status: 'out', sold: 22, price: 2150 }),
    mk({ name: 'Sofá Cama Loft', category: 'Sofás', subcategory: 'Cama', seats: 3, materials: { fabric: 'Microfibra', color1: '#2F5D4F' }, shortDesc: 'Convierte en cama matrimonial.', stock: 6, sold: 18, price: 1490 }),
    mk({ name: 'Silla Lounge Eclipse', category: 'Sillas', subcategory: 'Lounge', seats: 1, dimensions: { length: 78, depth: 80, height: 95, weight: 14 }, materials: { fabric: 'Terciopelo', color1: '#6E1E2C', metal: 'Latón' }, shortDesc: 'Butaca giratoria de diseño.', stock: 22, sold: 64, price: 690 }),
    mk({ name: 'Mesa Centro Onyx', category: 'Mesas', subcategory: 'Centro', dimensions: { length: 120, depth: 60, height: 40, weight: 28 }, materials: { wood: 'Nogal', fabric: 'Lino', metal: 'Acero inoxidable', color1: '#111317' }, shortDesc: 'Tapa de madera maciza y base metálica.', stock: 18, sold: 40, price: 540 }),
    mk({ name: 'Cama King Solaris', category: 'Camas', subcategory: 'King', dimensions: { length: 210, depth: 200, height: 120, weight: 75 }, materials: { fabric: 'Pana', color1: '#001F4D' }, shortDesc: 'Cabecero tapizado capitoné.', stock: 5, sold: 12, price: 1750 }),
    mk({ name: 'Estantería Vertex', category: 'Almacenaje', subcategory: 'Estantería', dimensions: { length: 90, depth: 35, height: 200, weight: 42 }, materials: { wood: 'Roble', metal: 'Hierro forjado', color1: '#B07B4F' }, shortDesc: 'Industrial de 5 niveles.', stock: 3, minStock: 5, sold: 27, price: 460 }),
  ];

  const clients = [
    { id: uid('cli'), name: 'Distribuidora Bella Casa', email: 'compras@bellacasa.com', phone: '+57 300 111 2233', city: 'Bogotá', purchases: 9, spent: 14200, favorites: [products[0].id, products[1].id], createdAt: Date.now() },
    { id: uid('cli'), name: 'Arq. Valeria Ríos', email: 'valeria@studioterra.com', phone: '+57 311 555 9090', city: 'Medellín', purchases: 4, spent: 6800, favorites: [products[4].id], createdAt: Date.now() },
    { id: uid('cli'), name: 'Hotel Marenostrum', email: 'gerencia@marenostrum.co', phone: '+57 320 777 4545', city: 'Cartagena', purchases: 6, spent: 22100, favorites: [], createdAt: Date.now() },
  ];

  const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const sales = months.map((m, i) => ({ month: m, revenue: 8000 + Math.round(Math.sin(i / 1.7) * 3500 + i * 850 + Math.random() * 1500), units: 12 + Math.round(Math.random() * 22) }));

  const movements = [
    { id: uid('mov'), productId: products[1].id, type: 'in', qty: 20, note: 'Lote producción Q2', date: todayISO() },
    { id: uid('mov'), productId: products[1].id, type: 'out', qty: 5, note: 'Venta mostrador', date: todayISO() },
    { id: uid('mov'), productId: products[7].id, type: 'out', qty: 2, note: 'Pedido online', date: todayISO() },
  ];

  const quotes = [];

  return { products, clients, sales, movements, quotes, meta: { skuSeq: _skuSeq, createdAt: Date.now() } };
}

/* ---------- persistence ---------- */
let state = load();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      _skuSeq = parsed.meta?.skuSeq || _skuSeq;
      return parsed;
    }
  } catch (e) { console.warn('Store load failed, reseeding', e); }
  const fresh = seed();
  persist(fresh);
  return fresh;
}

function persist(s = state) {
  s.meta = s.meta || {};
  s.meta.skuSeq = _skuSeq;
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { console.warn('persist failed', e); }
}

const listeners = new Set();
export function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function emit() { persist(); listeners.forEach((fn) => fn(state)); }

/* ---------- selectors ---------- */
export const db = {
  get all() { return state; },
  products: () => state.products,
  visibleProducts: () => state.products.filter((p) => p.status !== 'archived'),
  archivedProducts: () => state.products.filter((p) => p.status === 'archived'),
  product: (id) => state.products.find((p) => p.id === id),
  clients: () => state.clients,
  client: (id) => state.clients.find((c) => c.id === id),
  sales: () => state.sales,
  movements: () => state.movements,
  quotes: () => state.quotes,
};

/* ---------- mutations ---------- */
export function saveProduct(p) {
  const i = state.products.findIndex((x) => x.id === p.id);
  // recompute derived cost on save
  const bom = computeBOM(p);
  p.dimensions.weight = p.dimensions.weight || bom.weight;
  if (i >= 0) state.products[i] = { ...state.products[i], ...p };
  else { p.id = p.id || uid('prod'); p.createdAt = Date.now(); state.products.unshift(p); }
  emit();
  return p;
}

export function createProduct(partial = {}) {
  const cat = partial.category || 'Sofás';
  const p = {
    id: uid('prod'), name: partial.name || 'Nuevo producto', sku: nextSku(cat),
    category: cat, subcategory: partial.subcategory || (CATEGORIES[cat]?.[0] || ''),
    brand: 'Mendoza Design', manufacturer: 'Taller Lerwinson', shortDesc: '', fullDesc: '',
    status: 'active', seats: partial.seats || 3,
    dimensions: { length: 200, width: 90, height: 85, depth: 90, seatHeight: 45, seatDepth: 56, backHeight: 78, armHeight: 60, thickness: 18, weight: 40, maxLoad: 250, ...(partial.dimensions || {}) },
    materials: { wood: 'Roble', fabric: 'Lino', foam: 'HR Alta densidad', metal: 'Acero inoxidable', finish: 'Mate', color1: '#0066FF', color2: '#001F4D', structural: 'Contrachapado', woodThickness: 18, reinforcement: 'Esquineros metálicos', joints: 'Espiga + tornillo', ...(partial.materials || {}) },
    images: partial.images || [], stock: partial.stock ?? 0, minStock: partial.minStock ?? 4,
    price: partial.price || 0, cost: partial.cost || 0, sold: 0, createdAt: Date.now(),
  };
  const bom = computeBOM(p);
  p.cost = p.cost || bom.cost; p.price = p.price || bom.suggestedPrice;
  state.products.unshift(p); emit(); return p;
}

export function deleteProduct(id) { state.products = state.products.filter((p) => p.id !== id); emit(); }
export function duplicateProduct(id) {
  const src = db.product(id); if (!src) return;
  const copy = JSON.parse(JSON.stringify(src));
  copy.id = uid('prod'); copy.sku = nextSku(copy.category); copy.name = src.name + ' (copia)';
  copy.createdAt = Date.now(); copy.sold = 0;
  state.products.unshift(copy); emit(); return copy;
}
export function setProductStatus(id, status) { const p = db.product(id); if (p) { p.status = status; emit(); } }

export function adjustStock(productId, type, qty, note) {
  const p = db.product(productId); if (!p) return;
  const q = Math.abs(Number(qty) || 0);
  if (type === 'in') p.stock += q;
  else if (type === 'out') p.stock = Math.max(0, p.stock - q);
  else if (type === 'adjust') p.stock = q;
  if (p.stock === 0 && p.status === 'active') p.status = 'out';
  if (p.stock > 0 && p.status === 'out') p.status = 'active';
  state.movements.unshift({ id: uid('mov'), productId, type, qty: q, note: note || '', date: todayISO() });
  emit();
}

export function saveClient(c) {
  const i = state.clients.findIndex((x) => x.id === c.id);
  if (i >= 0) state.clients[i] = { ...state.clients[i], ...c };
  else { c.id = uid('cli'); c.createdAt = Date.now(); c.purchases = 0; c.spent = 0; c.favorites = []; state.clients.unshift(c); }
  emit(); return c;
}
export function deleteClient(id) { state.clients = state.clients.filter((c) => c.id !== id); emit(); }

export function saveQuote(q) {
  q.id = q.id || uid('quote');
  q.code = q.code || ('COT-' + new Date().getFullYear() + '-' + String(state.quotes.length + 1).padStart(4, '0'));
  q.createdAt = q.createdAt || Date.now();
  state.quotes.unshift(q); emit(); return q;
}
export function deleteQuote(id) { state.quotes = state.quotes.filter((q) => q.id !== id); emit(); }

export function resetData() { localStorage.removeItem(KEY); state = seed(); emit(); }
export function exportJSON() { return JSON.stringify(state, null, 2); }
