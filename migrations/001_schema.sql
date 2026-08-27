-- ============================================================
-- 枢光（Hublit）3C 网站 - 迁移 001：Schema（建表 + 索引 + 外键）
-- 对应 PRD §7（数据模型）、DEV §5、DB 文档
-- 方言：SQLite；编码：UTF-8；时间：UTC ISO-8601 字符串
-- 执行顺序：先本文件，再 migrations/002_seed.sql
-- 执行：  sqlite3 hublit.db < migrations/001_schema.sql
-- 幂等：  所有 CREATE TABLE / INDEX 均带 IF NOT EXISTS，可重复执行
-- ============================================================

PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

-- ---------- 分类（自关联） ----------
CREATE TABLE IF NOT EXISTS categories (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    parent_id   INTEGER NULL,
    slug        TEXT    NOT NULL,
    name_zh     TEXT    NOT NULL,
    name_en     TEXT    NOT NULL,
    sort_order  INTEGER NOT NULL DEFAULT 0,
    is_active   INTEGER NOT NULL DEFAULT 1,
    FOREIGN KEY (parent_id) REFERENCES categories(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_categories_parent ON categories(parent_id);
CREATE UNIQUE INDEX IF NOT EXISTS uq_categories_slug ON categories(slug);

-- ---------- 品牌 ----------
CREATE TABLE IF NOT EXISTS brands (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    name_zh      TEXT NOT NULL,
    name_en      TEXT NOT NULL,
    logo_url     TEXT,
    is_self_owned INTEGER NOT NULL DEFAULT 1
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_brands_name ON brands(name_zh, name_en);

-- ---------- 产品 ----------
CREATE TABLE IF NOT EXISTS products (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    category_id   INTEGER NOT NULL,
    brand_id      INTEGER NOT NULL,
    sku           TEXT,
    name_zh       TEXT NOT NULL,
    name_en       TEXT NOT NULL,
    model         TEXT,
    summary_zh    TEXT,
    summary_en    TEXT,
    description_zh TEXT,
    description_en TEXT,
    cover_image   TEXT,
    gallery_json  TEXT,        -- JSON 数组
    price_ref     REAL,
    is_recommend  INTEGER NOT NULL DEFAULT 0,
    status        INTEGER NOT NULL DEFAULT 0,  -- 0=草稿 1=已发布
    created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
    updated_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
    FOREIGN KEY (category_id) REFERENCES categories(id),
    FOREIGN KEY (brand_id)   REFERENCES brands(id)
);
CREATE INDEX IF NOT EXISTS idx_products_cat      ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_brand    ON products(brand_id);
CREATE INDEX IF NOT EXISTS idx_products_status   ON products(status);
CREATE INDEX IF NOT EXISTS idx_products_recommend ON products(is_recommend);
CREATE UNIQUE INDEX IF NOT EXISTS uq_products_sku ON products(sku);

-- ---------- 产品规格 ----------
CREATE TABLE IF NOT EXISTS product_specs (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL,
    name_zh    TEXT NOT NULL,
    name_en    TEXT NOT NULL,
    value_zh   TEXT NOT NULL,
    value_en   TEXT NOT NULL,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_specs_product ON product_specs(product_id);

-- ---------- 新闻分类 ----------
CREATE TABLE IF NOT EXISTS news_categories (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    slug       TEXT NOT NULL,
    name_zh    TEXT NOT NULL,
    name_en    TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active  INTEGER NOT NULL DEFAULT 1
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_news_cat_slug ON news_categories(slug);

-- ---------- 新闻 ----------
CREATE TABLE IF NOT EXISTS news (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    category_id  INTEGER NOT NULL,
    title_zh     TEXT NOT NULL,
    title_en     TEXT NOT NULL,
    summary_zh   TEXT,
    summary_en   TEXT,
    content_zh   TEXT,
    content_en   TEXT,
    cover_image  TEXT,
    author       TEXT,
    published_at TEXT,
    status       INTEGER NOT NULL DEFAULT 0,  -- 0=草稿 1=已发布
    FOREIGN KEY (category_id) REFERENCES news_categories(id)
);
CREATE INDEX IF NOT EXISTS idx_news_cat_status ON news(category_id, status);

-- ---------- 案例（原 solutions，对应"产品>新案例展示"） ----------
CREATE TABLE IF NOT EXISTS cases (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    category_id  INTEGER,
    title_zh     TEXT NOT NULL,
    title_en     TEXT NOT NULL,
    summary_zh   TEXT,
    summary_en   TEXT,
    content_zh   TEXT,
    content_en   TEXT,
    cover_image  TEXT,
    tags         TEXT,        -- JSON 数组
    author       TEXT,
    published_at TEXT,
    status       INTEGER NOT NULL DEFAULT 0,  -- 0=草稿 1=已发布
    FOREIGN KEY (category_id) REFERENCES categories(id)
);
CREATE INDEX IF NOT EXISTS idx_cases_status ON cases(status);
CREATE INDEX IF NOT EXISTS idx_cases_cat    ON cases(category_id);

-- ---------- 职位 ----------
CREATE TABLE IF NOT EXISTS jobs (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    type         TEXT NOT NULL,   -- social / campus
    title_zh     TEXT NOT NULL,
    title_en     TEXT NOT NULL,
    department   TEXT,
    location_zh  TEXT,
    location_en  TEXT,
    description_zh TEXT,
    description_en TEXT,
    status       INTEGER NOT NULL DEFAULT 0,  -- 0=草稿 1=已发布 2=已下架
    published_at TEXT,
    created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
    updated_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_jobs_type_status ON jobs(type, status);

-- ---------- 简历投递 ----------
CREATE TABLE IF NOT EXISTS applications (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    job_id      INTEGER NOT NULL,
    name        TEXT NOT NULL,
    phone       TEXT NOT NULL,
    email       TEXT NOT NULL,
    resume_url  TEXT,
    resume_name TEXT,
    message     TEXT,
    status      INTEGER NOT NULL DEFAULT 0,  -- 0=未处理 1=已处理
    note        TEXT,
    created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
    handled_at  TEXT,
    FOREIGN KEY (job_id) REFERENCES jobs(id)
);
CREATE INDEX IF NOT EXISTS idx_applications_job ON applications(job_id);

-- ---------- 询盘 ----------
CREATE TABLE IF NOT EXISTS inquiries (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    type       TEXT NOT NULL,   -- contact / franchise
    name       TEXT NOT NULL,
    company    TEXT,
    phone      TEXT NOT NULL,
    email      TEXT NOT NULL,
    product_id INTEGER NULL,
    message    TEXT,
    status     INTEGER NOT NULL DEFAULT 0,  -- 0=未处理 1=已处理
    note       TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
    handled_at TEXT,
    FOREIGN KEY (product_id) REFERENCES products(id)
);
CREATE INDEX IF NOT EXISTS idx_inquiries_status ON inquiries(status);

-- ---------- 单页 CMS ----------
CREATE TABLE IF NOT EXISTS pages (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    slug       TEXT NOT NULL,   -- about / brand / contact
    title_zh   TEXT NOT NULL,
    title_en   TEXT NOT NULL,
    content_zh TEXT,
    content_en TEXT,
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_pages_slug ON pages(slug);

-- ---------- 首页轮播 ----------
CREATE TABLE IF NOT EXISTS banners (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    title      TEXT,
    image_url  TEXT,
    link_url   TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_active  INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS idx_banners_active ON banners(is_active);

-- ---------- 后台管理员 ----------
CREATE TABLE IF NOT EXISTS admins (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    username      TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    display_name  TEXT,
    role          TEXT NOT NULL DEFAULT 'editor',  -- superadmin / editor
    status        INTEGER NOT NULL DEFAULT 1,
    created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_admins_username ON admins(username);
