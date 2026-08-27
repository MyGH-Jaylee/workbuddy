-- ============================================================
-- 枢光（Hublit）3C 网站 - 迁移 002：种子数据（Seed）
-- 对应 PRD §7.3（默认分类与枚举，可调）
-- 执行顺序：在 migrations/001_schema.sql 之后执行
-- 执行：  sqlite3 hublit.db < migrations/002_seed.sql
-- 幂等：  本文件使用 INSERT OR IGNORE，重复执行不会因唯一约束报错
-- 注意：  admins 的 password_hash 仅为占位，生产环境务必用
--         passlib(bcrypt) 重新生成哈希并强制首登改密
-- ============================================================

-- 产品一级分类（8 类，PRD §7.3 默认建议值）
INSERT OR IGNORE INTO categories (parent_id, slug, name_zh, name_en, sort_order) VALUES
 (NULL, 'phone-tablet',   '智能手机/平板',  'Smartphone & Tablet',   1),
 (NULL, 'laptop-desktop', '笔记本/台式机', 'Laptop & Desktop',      2),
 (NULL, 'wearable',       '智能穿戴',       'Wearable',              3),
 (NULL, 'smart-home-iot', '智能家居 IoT',   'Smart Home IoT',        4),
 (NULL, 'av-entertain',   '影音娱乐',       'AV & Entertainment',    5),
 (NULL, 'office-periph',  '办公与外设',     'Office & Peripherals',  6),
 (NULL, 'accessories',    '配件周边',       'Accessories',           7),
 (NULL, 'network-storage','网络与存储',     'Network & Storage',     8);

-- 新闻分类（2 类，PRD §7.3 已预置）
INSERT OR IGNORE INTO news_categories (slug, name_zh, name_en, sort_order) VALUES
 ('corp', '企业新闻', 'Company News', 1),
 ('ind',  '行业资讯', 'Industry News', 2);

-- 品牌示例（自有 + 代理）
INSERT OR IGNORE INTO brands (name_zh, name_en, logo_url, is_self_owned) VALUES
 ('枢光', 'Hublit', '/uploads/brand/hublit.png', 1),
 ('寰宇科技', 'UniverseTec', '/uploads/brand/universe.png', 0);

-- 管理员（superadmin，密码占位，生产环境必须重新哈希并强制改密）
INSERT OR IGNORE INTO admins (username, password_hash, display_name, role, status) VALUES
 ('admin', 'REPLACE_WITH_BCRYPT_HASH', '超级管理员', 'superadmin', 1);

-- 单页占位（关于枢光 / 品牌介绍 / 联系我们）
INSERT OR IGNORE INTO pages (slug, title_zh, title_en, content_zh, content_en) VALUES
 ('about',   '关于枢光', 'About Hublit', '', ''),
 ('brand',   '品牌介绍', 'Brand',        '', ''),
 ('contact', '联系我们', 'Contact Us',   '', '');
