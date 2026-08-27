-- ============================================================
-- 枢光（Hublit）3C 网站 - SQLite 初始化脚本
-- 对应 PRD §7（数据模型）与 DEV 文档 §5
-- 编码：UTF-8；时间：UTC ISO-8601 字符串
-- 执行：sqlite3 hublit.db < db_init.sql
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

-- ============================================================
-- 种子数据（落地建议值，PRD §7.3，可调）
-- ============================================================

-- 产品一级分类（8 类）
INSERT INTO categories (parent_id, slug, name_zh, name_en, sort_order) VALUES
 (NULL, 'phone-tablet',   '智能手机/平板',  'Smartphone & Tablet',   1),
 (NULL, 'laptop-desktop', '笔记本/台式机', 'Laptop & Desktop',      2),
 (NULL, 'wearable',       '智能穿戴',       'Wearable',              3),
 (NULL, 'smart-home-iot', '智能家居 IoT',   'Smart Home IoT',        4),
 (NULL, 'av-entertain',   '影音娱乐',       'AV & Entertainment',    5),
 (NULL, 'office-periph',  '办公与外设',     'Office & Peripherals',  6),
 (NULL, 'accessories',    '配件周边',       'Accessories',           7),
 (NULL, 'network-storage','网络与存储',     'Network & Storage',     8);

-- 新闻分类（2 类）
INSERT INTO news_categories (slug, name_zh, name_en, sort_order) VALUES
 ('corp', '企业新闻', 'Company News', 1),
 ('ind',  '行业资讯', 'Industry News', 2);

-- 品牌示例（自有 + 代理）
INSERT INTO brands (name_zh, name_en, logo_url, is_self_owned) VALUES
 ('枢光', 'Hublit', '/uploads/brand/hublit.png', 1),
 ('寰宇科技', 'UniverseTec', '/uploads/brand/universe.png', 0);

-- 管理员（superadmin，密码请生产环境用 passlib 重新哈希并强制改密）
INSERT INTO admins (username, password_hash, display_name, role, status) VALUES
 ('admin', 'REPLACE_WITH_BCRYPT_HASH', '超级管理员', 'superadmin', 1);

-- 单页占位（关于枢光 / 品牌介绍 / 联系我们）
INSERT INTO pages (slug, title_zh, title_en, content_zh, content_en) VALUES
 ('about',   '关于枢光', 'About Hublit', '', ''),
 ('brand',   '品牌介绍', 'Brand',        '', ''),
 ('contact', '联系我们', 'Contact Us',   '', '');
