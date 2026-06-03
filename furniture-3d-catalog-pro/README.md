# FURNITURE 3D CATALOG PRO

**Plataforma empresarial de catálogo de muebles con visualización 3D interactiva en tiempo real.**

> Desarrollado por **Lerwinson Mendoza** © 2026

Solución profesional para fabricantes, diseñadores, carpinteros, tapiceros, arquitectos, tiendas de muebles y vendedores. Permite administrar muebles, sofás y productos personalizados, diseñarlos en 3D y generar cotizaciones, todo desde una interfaz moderna, premium y responsive.

---

## ✨ Funcionalidades incluidas en esta versión (demo funcional)

Esta entrega es una **aplicación web totalmente funcional que corre 100% en el navegador, sin build ni instalación**. Los datos se guardan en `localStorage`, por lo que puedes crear, editar y borrar sin backend.

| Módulo | Qué hace |
|--------|----------|
| **Dashboard** | KPIs (productos, sofás, activos, agotados, inventario, ventas), gráficas de ventas por mes, inventario por categoría, resumen financiero, más vendidos y últimos agregados. |
| **Productos** | CRUD completo: crear, editar, eliminar, **duplicar, archivar y restaurar**. Campos de información general, **medidas detalladas**, materiales, estructura interna e imágenes (subir / arrastrar y soltar / reordenar). |
| **Visualizador 3D** | Three.js + WebGL en tiempo real: rotación 360°, zoom, **vista explodida**, **medición dinámica**, cambio de **materiales/colores**. Al cambiar una medida, **se actualiza el modelo 3D y se recalculan volumen, materiales y costos**. |
| **Diseñador de sofás** | Configurador paramétrico: plazas, medidas, respaldos, brazos, patas, telas y colores con resultado **instantáneo en 3D** y **cálculo automático** de materiales, costo, volumen, peso y precio sugerido. Se guarda como producto. |
| **Inventario** | Entradas, salidas, ajustes, transferencias, stock mínimo, **alertas automáticas** e historial completo. |
| **Clientes** | Registro, historial de compras, total gastado, favoritos. |
| **Cotizaciones** | Presupuesto detallado con subtotal/envío/impuesto, **PDF profesional** (impresión), **compartir por WhatsApp** y **código QR**. |
| **Reportes** | Analítica, **exportar a Excel/CSV**, **PDF** y **copia de seguridad JSON**. |
| **Asistente IA** | Genera descripciones y fichas técnicas, **sugiere precios**, **valida dimensiones** y recomienda materiales y productos similares (motor heurístico local; intercambiable por un LLM en producción). |
| **Buscador inteligente** | Búsqueda global por nombre, SKU, material, color, categoría, precio y marca. |
| **Multilenguaje** | Español 🇪🇸 · Português 🇧🇷 · English 🇺🇸. |
| **Diseño** | Paleta azul eléctrico `#0066FF` → azul oscuro `#001F4D` → negro, degradados, **modo oscuro/claro**, animaciones, hover y responsive (móvil/tablet/PC). |

La marca **"Desarrollado por Lerwinson Mendoza © 2026"** aparece en pantalla de inicio, "Acerca de", panel, reportes, PDFs, cotizaciones y pie de página.

---

## 🚀 Cómo ejecutar la demo

No requiere `npm install` ni compilación. Necesitas conexión a internet la primera vez (carga Tailwind, Three.js y fuentes desde CDN).

**Opción A — Servidor local (recomendado, por los ES Modules):**

```bash
# Python 3
python3 -m http.server 8080
# o con Node
npx serve .
```

Luego abre `http://localhost:8080`.

**Opción B — Doble clic en `index.html`.** Funciona en la mayoría de navegadores modernos; si tu navegador bloquea módulos vía `file://`, usa la Opción A.

> 💡 Los modelos 3D son **paramétricos** (generados desde las medidas), así que no necesitas archivos `.glb/.gltf`. El cargador para formatos externos (GLB/GLTF/OBJ/FBX/STL) está descrito en la hoja de ruta.

---

## 🗂️ Estructura del proyecto

```
furniture-3d-catalog-pro/
├── index.html                 # App shell (Tailwind CDN, importmap Three.js)
├── README.md
├── src/
│   ├── main.js                # Router + layout (sidebar, header, footer)
│   ├── styles.css             # Design system / tema
│   ├── store.js               # Estado + persistencia + motor de costos (BOM)
│   ├── i18n.js                # ES / PT / EN
│   ├── ui.js                  # Iconos, toasts, modales, gráficas SVG
│   ├── ai.js                  # Asistente IA (heurístico)
│   ├── three/
│   │   └── viewer.js          # Visualizador 3D paramétrico (Three.js)
│   └── views/
│       ├── dashboard.js  products.js  designer.js
│       ├── inventory.js  clients.js   quotes.js
│       └── reports.js    about.js
└── docs/
    ├── ARCHITECTURE.md        # Arquitectura objetivo + hoja de ruta
    ├── schema.sql             # Esquema PostgreSQL completo
    └── api.md                 # Especificación de la API REST
```

---

## 🏗️ Arquitectura objetivo (producción)

La demo prueba el producto end-to-end en el front. Para la versión empresarial completa, consulta [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md):

- **Frontend:** React + Next.js + TypeScript + Tailwind CSS
- **Backend:** Node.js + Express + Prisma
- **Base de datos:** PostgreSQL (ver [`docs/schema.sql`](docs/schema.sql))
- **Almacenamiento:** AWS S3 (imágenes, PDFs, modelos 3D)
- **Auth:** JWT + Google Login, roles y permisos
- **IA:** OpenAI / AWS Bedrock detrás de la misma interfaz de `src/ai.js`
- **API REST:** ver [`docs/api.md`](docs/api.md)

---

## 👤 Autor

**Lerwinson Mendoza** — Arquitecto de software, diseño UX/UI, modelado 3D e ingeniería de sistemas empresariales.

**Desarrollado por Lerwinson Mendoza © 2026.** Todos los derechos reservados.
