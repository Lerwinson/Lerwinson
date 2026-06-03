# API REST — FURNITURE 3D CATALOG PRO

> Desarrollado por Lerwinson Mendoza © 2026

Especificación de la API para el backend de producción (Node.js + Express + Prisma + PostgreSQL).
Todas las rutas (salvo auth) requieren `Authorization: Bearer <accessToken>`.
Base URL: `/api/v1`.

## Convenciones

- JSON en request/response. Fechas en ISO-8601 (UTC).
- Paginación: `?page=1&limit=20` → `{ data: [...], page, limit, total }`.
- Errores: `{ error: { code, message, details? } }` con códigos HTTP estándar.
- Permisos por rol: `admin` (total), `designer` (productos/3D), `seller` (catálogo/cotizaciones), `client` (lectura).

---

## Autenticación

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/auth/register` | Crea usuario (email + password). |
| POST | `/auth/login` | Devuelve `{ accessToken, refreshToken, user }`. |
| POST | `/auth/google` | Login con `idToken` de Google. |
| POST | `/auth/refresh` | Renueva el `accessToken`. |
| POST | `/auth/logout` | Revoca el refresh token. |
| GET  | `/auth/me` | Usuario autenticado actual. |

---

## Productos

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/products` | Lista. Filtros: `q, category, status, minPrice, maxPrice, brand, sort`. |
| GET | `/products/:id` | Detalle con dimensiones, materiales y assets. |
| POST | `/products` | Crea (SKU autogenerado). `designer/admin`. |
| PUT | `/products/:id` | Actualiza (recalcula volumen/costo). |
| PATCH | `/products/:id/status` | `active \| out \| archived`. |
| POST | `/products/:id/duplicate` | Duplica el producto. |
| DELETE | `/products/:id` | Elimina. `admin`. |
| GET | `/products/:id/similar` | Recomendaciones. |

**Ejemplo — crear producto**

```http
POST /api/v1/products
{
  "name": "Sofá Modular Aurora",
  "categoryId": "...", "subcategoryId": "...",
  "dimensions": { "length": 280, "depth": 160, "height": 82, "seatHeight": 45 },
  "materials": { "fabric": "Bouclé", "colorPrimary": "#0066FF" },
  "price": 1890, "seats": 4
}
```

---

## Assets (imágenes / PDFs / modelos 3D → S3)

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/products/:id/assets/sign` | Devuelve URL prefirmada de S3 para subir. |
| POST | `/products/:id/assets` | Registra asset subido (`kind`, `s3Key`, `position`). |
| PUT | `/products/:id/assets/reorder` | Reordena la galería. |
| DELETE | `/assets/:assetId` | Elimina asset (y objeto S3). |

Formatos: imágenes `jpg/png/webp/svg`; modelos `glb/gltf/obj/fbx/stl`; documentos `pdf`.

---

## Inventario

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/inventory` | Stock por producto + flag `lowStock`. |
| POST | `/inventory/movements` | Registra `in/out/adjust/transfer`. |
| GET | `/inventory/movements` | Historial (filtros `productId, type, from, to`). |
| GET | `/inventory/alerts` | Productos bajo el stock mínimo. |

---

## Clientes

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET/POST | `/clients` | Lista / crea. |
| GET/PUT/DELETE | `/clients/:id` | Detalle / actualiza / elimina. |
| POST/DELETE | `/clients/:id/favorites/:productId` | Gestiona favoritos. |
| GET/POST | `/clients/:id/projects` | Proyectos 3D guardados. |

---

## Cotizaciones

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET/POST | `/quotes` | Lista / crea (calcula subtotal/impuesto/total). |
| GET | `/quotes/:id` | Detalle con items. |
| PATCH | `/quotes/:id/status` | `draft\|sent\|accepted\|rejected\|expired`. |
| GET | `/quotes/:id/pdf` | Genera PDF profesional. |
| GET | `/quotes/:id/qr` | PNG/SVG del código QR. |
| POST | `/quotes/:id/whatsapp` | Texto/enlace para compartir. |

---

## Reportes / Sistema

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/reports/dashboard` | KPIs y series de ventas. |
| GET | `/reports/export?format=csv\|xlsx\|pdf` | Exporta catálogo/ventas. |
| GET | `/backups` · POST `/backups` | Lista / dispara copia de seguridad. |
| GET | `/notifications` · PATCH `/notifications/:id/read` | Notificaciones. |

---

## IA

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/ai/description` | Genera descripción corta + completa. |
| POST | `/ai/datasheet` | Ficha técnica estructurada. |
| POST | `/ai/price` | Sugerencia de precio con razonamiento. |
| POST | `/ai/validate-dimensions` | Detecta errores dimensionales/ergonómicos. |
| POST | `/ai/recommend-materials` | Materiales recomendados por uso. |

> En la demo, estos endpoints están implementados como funciones locales en `src/ai.js`. En producción se conectan a OpenAI / AWS Bedrock manteniendo el mismo contrato.
