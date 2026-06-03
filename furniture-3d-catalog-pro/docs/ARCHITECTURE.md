# Arquitectura y hoja de ruta — FURNITURE 3D CATALOG PRO

> Desarrollado por Lerwinson Mendoza © 2026

Este documento describe cómo evolucionar la **demo funcional** (que corre 100% en el navegador) hacia la **plataforma empresarial completa** descrita en el alcance del proyecto.

---

## 1. Estado actual (esta entrega)

Aplicación **frontend funcional sin build**, ideal para validar UX, flujo de datos y el motor 3D paramétrico:

- **UI/UX completa** con el sistema de diseño (azul eléctrico → azul oscuro → negro, modo oscuro, animaciones, responsive).
- **Lógica de negocio real**: CRUD de productos, inventario, clientes, cotizaciones, reportes.
- **Motor 3D paramétrico** (Three.js): el modelo se genera desde las medidas y se actualiza en tiempo real; recálculo automático de volumen, materiales (BOM) y costos en `src/store.js → computeBOM()`.
- **Persistencia** en `localStorage` (capa intercambiable por API REST).
- **IA heurística** local (`src/ai.js`) con el mismo contrato que tendrá el servicio LLM.

> Es deliberadamente **agnóstica de framework** para servir como prototipo de referencia y como base de componentes que luego se portan a React/Next.js.

---

## 2. Arquitectura objetivo (producción)

```
┌────────────────────────────────────────────────────────────┐
│  Cliente: Next.js (App Router) + TypeScript + Tailwind      │
│  - React Three Fiber (envoltorio de Three.js)               │
│  - React Query (datos) · Zustand (estado UI) · i18next      │
└───────────────▲───────────────────────────┬────────────────┘
                │ HTTPS / JWT                │ S3 presigned URLs
┌───────────────┴───────────────┐   ┌────────▼───────────────┐
│  API: Node.js + Express        │   │  AWS S3                │
│  - Prisma ORM                  │   │  imágenes / PDF / 3D   │
│  - Auth JWT + Google           │   └────────────────────────┘
│  - RBAC + audit log            │
│  - Servicio IA (Bedrock/OpenAI)│   ┌────────────────────────┐
│  - Generación PDF/QR/Excel     │   │  PostgreSQL (Prisma)   │
└───────────────┬────────────────┘   │  (docs/schema.sql)     │
                └─────────────────────►                        │
                                      └────────────────────────┘
```

### Decisiones técnicas

| Capa | Tecnología | Notas |
|------|------------|-------|
| Framework | **Next.js + TypeScript** | SSR/ISR para catálogo público y SEO. |
| Estilos | **Tailwind CSS** | Reutilizar tokens de `src/styles.css`. |
| 3D | **React Three Fiber + drei** | Portar `src/three/viewer.js`; cargadores `GLTFLoader/OBJLoader/FBXLoader/STLLoader` para modelos externos. |
| API | **Express + Prisma** | Contrato en `docs/api.md`. |
| DB | **PostgreSQL** | Esquema en `docs/schema.sql`. |
| Archivos | **AWS S3 + CloudFront** | Subida con URLs prefirmadas. |
| Auth | **JWT (access+refresh) + Google OAuth** | RBAC por rol + overrides en `permissions`. |
| IA | **AWS Bedrock / OpenAI** | Misma interfaz que `src/ai.js`. |
| Infra | **Docker + ECS/Fargate** o Vercel + RDS | CI/CD con GitHub Actions. |

---

## 3. Mapa: demo → producción

| Demo (cliente) | Producción (servidor) |
|----------------|------------------------|
| `store.js` (localStorage) | API REST + PostgreSQL (Prisma) |
| `computeBOM()` en cliente | Mismo cálculo en servicio compartido (`packages/core`) |
| `ai.js` heurístico | Endpoints `/ai/*` con LLM |
| Imágenes en `dataURL` | Subida a S3 con URL prefirmada |
| Modelos 3D paramétricos | + Cargadores GLB/GLTF/OBJ/FBX/STL |
| PDF con `window.print()` | PDF server-side (Puppeteer / pdf-lib) |
| QR con lib de cliente | QR server-side + almacenado en S3 |
| Export CSV en cliente | Export XLSX server-side (exceljs) |

---

## 4. Hoja de ruta sugerida

1. **Fase 1 — Backend base:** PostgreSQL + Prisma + Auth (JWT/Google) + CRUD de productos e inventario.
2. **Fase 2 — Assets:** integración S3 (imágenes, PDFs) y cargadores 3D externos.
3. **Fase 3 — Comercial:** clientes, cotizaciones (PDF/QR/WhatsApp), ventas y reportes/Excel.
4. **Fase 4 — IA:** conectar `/ai/*` a un LLM (descripciones, fichas, precios, validación).
5. **Fase 5 — Operación:** notificaciones, backups automáticos, multilenguaje server-side, auditoría y panel de permisos.
6. **Fase 6 — Móvil:** app con React Native / Expo reutilizando la API y el visor 3D.

---

## 5. Seguridad y calidad

- Validación de entrada (Zod) en todos los endpoints.
- RBAC + `audit_log` para trazabilidad.
- Rate limiting y CORS estricto.
- Backups programados de PostgreSQL y versionado de objetos S3.
- Tests: unitarios (motor BOM/IA), integración (API) y E2E (Playwright).

---

**Desarrollado por Lerwinson Mendoza © 2026.**
