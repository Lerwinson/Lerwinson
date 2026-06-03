/* ============================================================
   AI Assistant (rule-based, on-device) — descriptions, pricing,
   dimensional validation, material & product recommendations.
   Desarrollado por Lerwinson Mendoza © 2026

   NOTE: This module is fully local/heuristic so the app works
   without external API keys. The same interface can be swapped
   for an LLM endpoint (OpenAI/Bedrock) in production — see
   docs/ARCHITECTURE.md.
   ============================================================ */
import { computeBOM, db } from './store.js';

const styleWords = ['elegante', 'contemporáneo', 'atemporal', 'sofisticado', 'minimalista', 'acogedor', 'premium'];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

/** Generate a short + full marketing description from product attributes. */
export function generateDescription(p) {
  const d = p.dimensions || {}, m = p.materials || {};
  const style = pick(styleWords);
  const short = `${p.name}: ${p.subcategory} ${style} en ${m.fabric || m.wood || 'materiales nobles'}, ${d.length || '—'}×${d.depth || '—'}×${d.height || '—'} cm.`;
  const full = [
    `El ${p.name} combina diseño ${style} con una construcción duradera pensada para uso intensivo.`,
    `Estructura en ${m.structural || 'madera'} de ${m.woodThickness || 18} mm con ${m.reinforcement || 'refuerzos internos'} y uniones tipo ${m.joints || 'espiga'}, soportando hasta ${d.maxLoad || 250} kg.`,
    `Tapizado en ${m.fabric || 'tela premium'} sobre espuma ${m.foam || 'de alta densidad'}, con acabado ${m.finish || 'mate'} para un tacto superior.`,
    `Medidas: ${d.length || '—'} cm de largo, ${d.depth || '—'} cm de fondo y ${d.height || '—'} cm de alto. Altura de asiento ${d.seatHeight || '—'} cm para una ergonomía óptima.`,
    `Una pieza ${style} que eleva cualquier ambiente residencial o comercial.`,
  ].join(' ');
  return { short, full };
}

/** Generate a structured technical datasheet (markdown-ish). */
export function generateDatasheet(p) {
  const d = p.dimensions || {}, m = p.materials || {};
  const bom = computeBOM(p);
  return [
    `FICHA TÉCNICA — ${p.name} (${p.sku})`,
    `Categoría: ${p.category} / ${p.subcategory}`,
    `Dimensiones: ${d.length}×${d.depth}×${d.height} cm · Asiento ${d.seatHeight} cm · Respaldo ${d.backHeight} cm`,
    `Materiales: ${m.wood} · ${m.fabric} · espuma ${m.foam} · ${m.metal}`,
    `Estructura: ${m.structural} ${m.woodThickness}mm · ${m.reinforcement} · uniones ${m.joints}`,
    `Volumen: ${bom.volume} m³ · Peso aprox.: ${bom.weight} kg · Carga máx.: ${d.maxLoad} kg`,
    `Materiales estimados: tela ${bom.fabricM2} m² · espuma ${bom.foamM3} m³ · tablero ${bom.woodBoardM2} m² · metal ${bom.metalKg} kg`,
  ].join('\n');
}

/** Suggest a sales price with reasoning. */
export function suggestPrice(p) {
  const bom = computeBOM(p);
  const margin = 2.35;
  const price = bom.suggestedPrice;
  return {
    price,
    cost: bom.cost,
    reasoning: `Costo estimado ${bom.cost} (materiales + mano de obra). Aplicando margen ${margin}× → precio sugerido ${price}. Margen bruto ≈ ${Math.round((1 - bom.cost / price) * 100)}%.`,
  };
}

/** Validate dimensions; returns array of {level, msg}. */
export function validateDimensions(p) {
  const d = p.dimensions || {}; const out = [];
  const warn = (msg) => out.push({ level: 'warn', msg });
  const err = (msg) => out.push({ level: 'error', msg });
  const ok = (msg) => out.push({ level: 'ok', msg });

  if (d.seatHeight && (d.seatHeight < 38 || d.seatHeight > 52)) warn(`Altura de asiento ${d.seatHeight} cm fuera del rango ergonómico recomendado (38–52 cm).`);
  if (d.seatDepth && (d.seatDepth < 48 || d.seatDepth > 70)) warn(`Profundidad de asiento ${d.seatDepth} cm fuera de 48–70 cm.`);
  if (d.height && d.seatHeight && d.height <= d.seatHeight) err(`El alto total (${d.height}) debe ser mayor que la altura del asiento (${d.seatHeight}).`);
  if (d.backHeight && d.height && d.backHeight > d.height) err(`La altura del respaldo (${d.backHeight}) no puede superar el alto total (${d.height}).`);
  if (d.depth && d.seatDepth && d.seatDepth > d.depth) warn(`La profundidad del asiento (${d.seatDepth}) supera la profundidad total (${d.depth}).`);
  if (d.length && d.length < 50) warn('Largo muy reducido; verifica unidades (cm).');
  if (d.thickness && d.thickness < 12) warn(`Espesor ${d.thickness} mm puede comprometer la rigidez estructural.`);
  if (d.maxLoad && d.maxLoad < 120) warn(`Carga máxima ${d.maxLoad} kg es baja para un asiento.`);

  if (!out.length) ok('Todas las dimensiones son coherentes y ergonómicas. ✔');
  return out;
}

/** Recommend materials based on category/use. */
export function recommendMaterials(p) {
  const recs = [];
  if (p.category === 'Sofás') {
    recs.push('Para alto tránsito comercial: tela Microfibra o Cuero por su resistencia y limpieza.');
    recs.push('Espuma HR de alta densidad (≥35 kg/m³) para conservar la forma del asiento.');
    recs.push('Estructura en contrachapado de 18 mm con esquineros metálicos.');
  } else if (p.category === 'Mesas') {
    recs.push('Tapa en Nogal o Roble macizo; base metálica para estabilidad.');
    recs.push('Acabado satinado resistente a líquidos para uso diario.');
  } else if (p.category === 'Camas') {
    recs.push('Cabecero en Pana o Terciopelo con espuma de media densidad.');
    recs.push('Refuerzo central de listones para distribuir la carga.');
  } else {
    recs.push('Roble o MDF lacado según presupuesto; herrajes de cierre suave.');
  }
  return recs;
}

/** Recommend similar products by category/price proximity. */
export function recommendSimilar(p, limit = 4) {
  return db.visibleProducts()
    .filter((x) => x.id !== p.id)
    .map((x) => ({ x, score: (x.category === p.category ? 2 : 0) + (x.subcategory === p.subcategory ? 1 : 0) - Math.abs(x.price - p.price) / 2000 }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((r) => r.x);
}
