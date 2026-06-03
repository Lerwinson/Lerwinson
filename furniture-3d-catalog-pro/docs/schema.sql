-- ============================================================
-- FURNITURE 3D CATALOG PRO — PostgreSQL schema
-- Desarrollado por Lerwinson Mendoza © 2026
-- ============================================================
-- Target: PostgreSQL 14+
-- Run: psql -d furniture3d -f schema.sql
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";   -- gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS "pg_trgm";     -- fuzzy search

-- ---------- enums ----------
CREATE TYPE user_role      AS ENUM ('admin', 'designer', 'seller', 'client');
CREATE TYPE product_status AS ENUM ('active', 'out', 'archived', 'draft');
CREATE TYPE movement_type  AS ENUM ('in', 'out', 'adjust', 'transfer');
CREATE TYPE quote_status   AS ENUM ('draft', 'sent', 'accepted', 'rejected', 'expired');
CREATE TYPE asset_kind     AS ENUM ('image', 'pdf', 'plan', 'catalog', 'manual', 'spec', 'model3d');

-- ---------- helper: updated_at trigger ----------
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- USERS & AUTH
-- ============================================================
CREATE TABLE users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name          TEXT NOT NULL,
    email         CITEXT UNIQUE NOT NULL,
    password_hash TEXT,                       -- null when Google-only
    google_id     TEXT UNIQUE,
    avatar_url    TEXT,
    role          user_role NOT NULL DEFAULT 'seller',
    locale        TEXT NOT NULL DEFAULT 'es', -- es | pt | en
    is_active     BOOLEAN NOT NULL DEFAULT true,
    last_login_at TIMESTAMPTZ,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER trg_users_updated BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- granular permission overrides (role gives defaults, this overrides)
CREATE TABLE permissions (
    id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    resource  TEXT NOT NULL,                  -- e.g. 'products', 'quotes'
    can_read  BOOLEAN NOT NULL DEFAULT true,
    can_write BOOLEAN NOT NULL DEFAULT false,
    can_delete BOOLEAN NOT NULL DEFAULT false,
    UNIQUE (user_id, resource)
);

CREATE TABLE refresh_tokens (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- CATALOG: categories, brands, manufacturers
-- ============================================================
CREATE TABLE categories (
    id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name      TEXT NOT NULL,
    parent_id UUID REFERENCES categories(id) ON DELETE SET NULL, -- subcategory tree
    slug      TEXT UNIQUE NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE brands (
    id   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE
);

CREATE TABLE manufacturers (
    id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name    TEXT NOT NULL UNIQUE,
    contact TEXT
);

-- ============================================================
-- PRODUCTS
-- ============================================================
CREATE TABLE products (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sku             TEXT UNIQUE NOT NULL,
    name            TEXT NOT NULL,
    category_id     UUID REFERENCES categories(id) ON DELETE SET NULL,
    subcategory_id  UUID REFERENCES categories(id) ON DELETE SET NULL,
    brand_id        UUID REFERENCES brands(id) ON DELETE SET NULL,
    manufacturer_id UUID REFERENCES manufacturers(id) ON DELETE SET NULL,
    short_desc      TEXT,
    full_desc       TEXT,
    status          product_status NOT NULL DEFAULT 'active',
    seats           INT,
    price           NUMERIC(12,2) NOT NULL DEFAULT 0,
    cost            NUMERIC(12,2) NOT NULL DEFAULT 0,
    currency        TEXT NOT NULL DEFAULT 'USD',
    sold            INT NOT NULL DEFAULT 0,
    created_by      UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TRIGGER trg_products_updated BEFORE UPDATE ON products
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE INDEX idx_products_name_trgm ON products USING gin (name gin_trgm_ops);
CREATE INDEX idx_products_status    ON products (status);
CREATE INDEX idx_products_category  ON products (category_id);

-- detailed dimensions (1:1)
CREATE TABLE product_dimensions (
    product_id  UUID PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE,
    length      NUMERIC(8,2),   -- cm
    width       NUMERIC(8,2),
    height      NUMERIC(8,2),
    depth       NUMERIC(8,2),
    seat_height NUMERIC(8,2),
    seat_depth  NUMERIC(8,2),
    back_height NUMERIC(8,2),
    arm_height  NUMERIC(8,2),
    thickness   NUMERIC(8,2),   -- mm
    weight      NUMERIC(8,2),   -- kg
    max_load    NUMERIC(8,2),   -- kg
    volume_m3   NUMERIC(10,4)   -- derived
);

-- materials & structure (1:1)
CREATE TABLE product_materials (
    product_id     UUID PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE,
    wood           TEXT,
    fabric         TEXT,
    foam           TEXT,
    metal          TEXT,
    finish         TEXT,
    color_primary  TEXT,        -- hex
    color_secondary TEXT,
    structural     TEXT,
    wood_thickness NUMERIC(8,2),
    reinforcement  TEXT,
    joints         TEXT
);

-- ============================================================
-- ASSETS (images, pdfs, plans, 3D models) -> AWS S3
-- ============================================================
CREATE TABLE product_assets (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    kind       asset_kind NOT NULL,
    s3_key     TEXT NOT NULL,          -- e.g. products/<id>/cover.webp
    url        TEXT,                   -- CDN url
    format     TEXT,                   -- jpg|png|webp|svg|glb|gltf|obj|fbx|stl|pdf
    title      TEXT,
    position   INT NOT NULL DEFAULT 0, -- gallery order
    bytes      BIGINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_assets_product ON product_assets (product_id, position);

-- ============================================================
-- INVENTORY
-- ============================================================
CREATE TABLE inventory (
    product_id  UUID PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE,
    stock       INT NOT NULL DEFAULT 0,
    min_stock   INT NOT NULL DEFAULT 0,
    location    TEXT,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE inventory_movements (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    type       movement_type NOT NULL,
    qty        INT NOT NULL,
    note       TEXT,
    from_loc   TEXT,
    to_loc     TEXT,
    user_id    UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_mov_product ON inventory_movements (product_id, created_at DESC);

-- ============================================================
-- CLIENTS / CRM
-- ============================================================
CREATE TABLE clients (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name       TEXT NOT NULL,
    email      CITEXT,
    phone      TEXT,
    city       TEXT,
    notes      TEXT,
    owner_id   UUID REFERENCES users(id) ON DELETE SET NULL, -- seller
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE client_favorites (
    client_id  UUID REFERENCES clients(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id) ON DELETE CASCADE,
    PRIMARY KEY (client_id, product_id)
);

-- saved 3D configurations / projects
CREATE TABLE client_projects (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id  UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    name       TEXT NOT NULL,
    config     JSONB NOT NULL,        -- parametric sofa config
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- QUOTES & SALES
-- ============================================================
CREATE TABLE quotes (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code       TEXT UNIQUE NOT NULL,   -- COT-2026-0001
    client_id  UUID REFERENCES clients(id) ON DELETE SET NULL,
    seller_id  UUID REFERENCES users(id) ON DELETE SET NULL,
    status     quote_status NOT NULL DEFAULT 'draft',
    subtotal   NUMERIC(12,2) NOT NULL DEFAULT 0,
    shipping   NUMERIC(12,2) NOT NULL DEFAULT 0,
    tax_rate   NUMERIC(5,2)  NOT NULL DEFAULT 0,
    tax        NUMERIC(12,2) NOT NULL DEFAULT 0,
    total      NUMERIC(12,2) NOT NULL DEFAULT 0,
    currency   TEXT NOT NULL DEFAULT 'USD',
    qr_payload TEXT,
    valid_until DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE quote_items (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quote_id   UUID NOT NULL REFERENCES quotes(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id) ON DELETE SET NULL,
    name       TEXT NOT NULL,          -- snapshot
    unit_price NUMERIC(12,2) NOT NULL,
    qty        INT NOT NULL DEFAULT 1,
    line_total NUMERIC(12,2) NOT NULL
);

CREATE TABLE sales (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quote_id   UUID REFERENCES quotes(id) ON DELETE SET NULL,
    client_id  UUID REFERENCES clients(id) ON DELETE SET NULL,
    total      NUMERIC(12,2) NOT NULL,
    units      INT NOT NULL,
    sold_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_sales_date ON sales (sold_at);

-- ============================================================
-- SYSTEM: notifications, audit, backups
-- ============================================================
CREATE TABLE notifications (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID REFERENCES users(id) ON DELETE CASCADE,
    type       TEXT NOT NULL,          -- low_stock | new_quote | ...
    title      TEXT NOT NULL,
    body       TEXT,
    read       BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE audit_log (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID REFERENCES users(id) ON DELETE SET NULL,
    action     TEXT NOT NULL,          -- create|update|delete
    entity     TEXT NOT NULL,          -- products|quotes|...
    entity_id  UUID,
    diff       JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================
-- VIEW: dashboard helper
-- ============================================================
CREATE OR REPLACE VIEW v_product_overview AS
SELECT p.id, p.sku, p.name, p.status, p.price, p.cost, p.sold,
       c.name AS category, i.stock, i.min_stock,
       (i.stock <= i.min_stock) AS low_stock,
       d.volume_m3, d.weight
FROM products p
LEFT JOIN categories c ON c.id = p.category_id
LEFT JOIN inventory i  ON i.product_id = p.id
LEFT JOIN product_dimensions d ON d.product_id = p.id;
