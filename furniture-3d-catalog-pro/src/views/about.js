/* ============================================================
   About — author branding, roles, feature overview
   Desarrollado por Lerwinson Mendoza © 2026
   ============================================================ */
import { t } from '../i18n.js';
import { icons, esc } from '../ui.js';

const CREDIT = 'Desarrollado por Lerwinson Mendoza © 2026';

export function renderAbout(host) {
  const roles = [
    { name: 'Administrador', desc: 'Acceso total: usuarios, productos, reportes, configuración y permisos.', icon: 'users', perms: ['Gestión total', 'Reportes', 'Permisos', 'Backups'] },
    { name: 'Diseñador', desc: 'Gestión de productos y modelos 3D, materiales y dimensiones.', icon: 'cube', perms: ['Productos', 'Modelos 3D', 'Materiales'] },
    { name: 'Vendedor', desc: 'Catálogo, clientes y generación de cotizaciones.', icon: 'cart', perms: ['Catálogo', 'Clientes', 'Cotizaciones'] },
    { name: 'Cliente', desc: 'Visualización del catálogo 3D, favoritos y consultas.', icon: 'info', perms: ['Ver catálogo', 'Favoritos', 'Consultas'] },
  ];

  const features = [
    ['cube', 'Visualizador 3D', 'Three.js + WebGL en tiempo real: 360°, zoom, vista explodida, medición y cambio de materiales.'],
    ['sofa', 'Diseñador de sofás', 'Configurador paramétrico con cálculo automático de materiales, costos, volumen y precio.'],
    ['box', 'Gestión de productos', 'CRUD completo, duplicar, archivar, restaurar; medidas, materiales, estructura e imágenes.'],
    ['inventory', 'Inventario', 'Entradas, salidas, ajustes, transferencias, stock mínimo, alertas e historial.'],
    ['doc', 'Cotizaciones', 'PDF profesional, compartir por WhatsApp y código QR con tu marca.'],
    ['sparkles', 'Asistente IA', 'Descripciones, fichas técnicas, sugerencia de precios y validación dimensional.'],
    ['globe', 'Multilenguaje', 'Español, Português e English con cambio instantáneo.'],
    ['chart', 'Reportes', 'Analítica, exportación a Excel/CSV, PDF y copias de seguridad JSON.'],
  ];

  host.innerHTML = `
    <!-- Hero -->
    <div class="relative overflow-hidden rounded-3xl glass card border border-white/10 p-8 sm:p-12 mb-8">
      <div class="absolute -top-20 -right-20 h-72 w-72 rounded-full bg-electric/20 blur-[100px]"></div>
      <div class="relative">
        <span class="badge badge-blue mb-4">${icons.sparkles} Plataforma empresarial</span>
        <h1 class="text-3xl sm:text-5xl font-extrabold tracking-tight grad-text">FURNITURE 3D CATALOG PRO</h1>
        <p class="mt-4 max-w-2xl text-slate-300">Plataforma profesional para fabricantes, diseñadores, carpinteros, tapiceros, arquitectos y tiendas de muebles. Administra muebles, sofás y productos personalizados con visualización 3D interactiva en tiempo real.</p>
        <div class="mt-6 flex flex-wrap gap-3">
          <a href="#/designer" class="btn btn-primary">${icons.sofa} Probar el diseñador 3D</a>
          <a href="#/products" class="btn btn-ghost">${icons.box} Ver catálogo</a>
        </div>
      </div>
    </div>

    <!-- Author -->
    <div class="glass card border border-electric/30 p-6 sm:p-8 mb-8 flex flex-col sm:flex-row items-center gap-6 text-center sm:text-left">
      <div class="h-24 w-24 rounded-2xl grad-electric grid place-items-center text-3xl font-extrabold shadow-glow shrink-0">LM</div>
      <div class="flex-1">
        <p class="text-[11px] uppercase tracking-widest text-electric-soft font-bold">${esc(t('about.role'))}</p>
        <h2 class="text-2xl font-extrabold mt-1">Lerwinson Mendoza</h2>
        <p class="text-slate-400 mt-2">Arquitecto de software, diseño UX/UI, modelado 3D e ingeniería de sistemas empresariales. Autor oficial y responsable del diseño integral de esta plataforma.</p>
      </div>
      <div class="text-center">
        <div class="text-4xl font-extrabold grad-text">2026</div>
        <p class="text-xs text-slate-400">Versión 1.0</p>
      </div>
    </div>

    <!-- Features -->
    <h3 class="text-xl font-bold mb-4">Módulos de la plataforma</h3>
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8 stagger">
      ${features.map((f) => `<div class="glass card card-hover border border-white/10 p-5">
        <span class="h-11 w-11 grid place-items-center rounded-xl grad-electric mb-3">${icons[f[0]]}</span>
        <h4 class="font-bold">${esc(f[1])}</h4>
        <p class="text-sm text-slate-400 mt-1">${esc(f[2])}</p>
      </div>`).join('')}
    </div>

    <!-- Roles -->
    <h3 class="text-xl font-bold mb-4">Roles de usuario</h3>
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8 stagger">
      ${roles.map((r) => `<div class="glass card card-hover border border-white/10 p-5">
        <div class="flex items-center gap-3 mb-3"><span class="h-10 w-10 grid place-items-center rounded-xl bg-electric/20 text-electric-soft">${icons[r.icon]}</span><h4 class="font-bold">${esc(r.name)}</h4></div>
        <p class="text-sm text-slate-400">${esc(r.desc)}</p>
        <div class="mt-3 flex flex-wrap gap-1.5">${r.perms.map((p) => `<span class="badge badge-slate">${esc(p)}</span>`).join('')}</div>
      </div>`).join('')}
    </div>

    <!-- Tech stack -->
    <h3 class="text-xl font-bold mb-4">Arquitectura objetivo (producción)</h3>
    <div class="glass card border border-white/10 p-6 mb-8">
      <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 text-center">
        ${['React / Next.js', 'TypeScript', 'Tailwind CSS', 'Node.js / Express', 'PostgreSQL', 'AWS S3', 'JWT + Google', 'Three.js / WebGL', 'REST API', 'i18n', 'Notificaciones', 'Backups'].map((tname) => `<div class="glass card border border-white/10 rounded-xl py-3 text-sm font-semibold">${esc(tname)}</div>`).join('')}
      </div>
      <p class="text-xs text-slate-400 mt-4">${icons.info} Esta demo funciona 100% en el navegador (sin build) usando almacenamiento local. La documentación incluye el esquema PostgreSQL y la API REST para desplegar el backend completo (ver <code class="text-electric-soft">docs/</code>).</p>
    </div>

    <!-- Credit -->
    <div class="text-center py-8">
      <div class="inline-flex items-center gap-3 glass card border border-electric/30 rounded-2xl px-6 py-4">
        <span class="h-10 w-10 rounded-xl grad-electric grid place-items-center">${icons.sparkles}</span>
        <div class="text-left"><p class="font-bold grad-text">${esc(CREDIT)}</p><p class="text-xs text-slate-400">Todos los derechos reservados.</p></div>
      </div>
    </div>`;
}
