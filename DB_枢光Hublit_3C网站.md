# 枢光（Hublit）智能硬件 / 数码 3C 网站 · 数据库设计文档

| 项目 | 内容 |
| --- | --- |
| 文档名称 | 枢光（Hublit）智能硬件 / 数码 3C 网站 · 数据库设计文档 |
| 项目名称 | 枢光（Hublit） |
| 版本 | v1.1 |
| 日期 | 2026-08-27 |
| 数据库 | SQLite（本期）；设计兼容 PostgreSQL 迁移 |
| 依据文档 | `PRD_枢光Hublit_3C网站.md`（v1.2，§7 数据模型）、`DEV_枢光Hublit_3C网站.md`（v1.2，§5 数据库设计 / §6 后端）、`db_init.sql`（可执行 DDL） |
| 配套图 | `er_db_枢光Hublit.svg`（E-R 图，由「架构图与流程图绘制专家」技能生成） |
| 文档状态 | v1.1：架构师审核修订（E-R 图 cases 外键补绘、updated_at/外键 PRAGMA 约定、cases.category_id 索引） |

> 本文档是「需求（PRD）→ 开发（DEV）→ 数据（本文档）」三文档闭环中的数据库专项设计，供后端工程师与 DBA 直接落地。字段名、枚举值、约束与 `db_init.sql` 完全一致。

---

## 1. 文档信息与依据

| 文档 | 本文档引用章节 | 用途 |
| --- | --- | --- |
| PRD v1.2 | §7.1 实体关系概览、§7.2 主要表结构、§7.3 默认分类与枚举 | 实体、字段、关系的需求来源 |
| DEV v1.2 | §5.1 表清单、§5.2 核心表字段、§5.3 索引、§5.4 种子、§5.5 迁移 | 字段要点、索引、种子、迁移策略 |
| db_init.sql | 全文 | 可执行建库脚本（本文档第 5 章同其内容） |

**读者**：后端工程师、DBA、测试。
**交付物**：`DB_枢光Hublit_3C网站.md`（本文件）+ `er_db_枢光Hublit.svg` + 同仓 `db_init.sql`。

---

## 2. 设计原则与约定

1. **双语字段**：所有面向用户的「文案」类字段以 `_zh` / `_en` 后缀区分（如 `name_zh` / `name_en`），后端按 `?lang=` 返回对应语言；仅标识/系统字段（slug、sku、type 等）不区分语言。
2. **状态用整型枚举**：`status` 统一用 `INTEGER`，取值见第 7 章「枚举值对照表」；避免字符串状态带来的歧义与索引膨胀。
3. **时间存储 UTC**：`DATETIME` 字段存 UTC ISO-8601 字符串（如 `2026-08-27T09:11:36Z`），由 SQLite `strftime('%Y-%m-%dT%H:%M:%SZ','now')` 默认写入；应用层按访客时区展示。
4. **主键与自增**：所有表主键 `INTEGER PRIMARY KEY AUTOINCREMENT`（SQLite 别名 `ROWID`）。
5. **命名规范**：表名 / 字段名**蛇形、全小写**；外键字段名 = `{关联表单数}_id`（如 `category_id`、`brand_id`、`job_id`）；路由标识用 `slug`。
6. **JSON 字段**：SQLite 无原生 JSON 类型，`gallery_json` / `tags` 用 `TEXT` 存 JSON 数组字符串；迁移 PostgreSQL 时可改为 `JSON` / `JSONB`。
7. **软删除**：列表类数据（产品、新闻、案例、职位）通过 `status` 控制上下线，不物理删除；`categories` / `product_specs` 物理删除时级联（见第 6 章）。
8. **字符集与方言**：SQLite 文件 UTF-8；本期启用 `PRAGMA foreign_keys = ON` 与 `PRAGMA journal_mode = WAL`。
9. **外键约束需逐连接启用**：`PRAGMA foreign_keys = ON` 是**连接级**设置，不持久化于数据库文件；`db_init.sql` / `001_schema.sql` 头部虽已设置，但 FastAPI/SQLAlchemy 每次新建连接也必须在连接事件里执行该 PRAGMA（如 SQLAlchemy `event.listen(engine, 'connect', lambda c, _: c.execute('PRAGMA foreign_keys=ON'))`），否则第 6.2 节的 `RESTRICT` / `ON DELETE CASCADE` 实际不生效。
10. **`updated_at` 由应用层维护**：SQLite 不支持 `ON UPDATE` 自动刷新；`products` / `jobs` 的 `updated_at` 仅在建表默认里写入插入时间，行更新后不会改变。须在业务代码 / ORM（`onupdate=func.now()`）或数据库触发器里显式维护，否则该字段恒等于 `created_at`，无法反映真实变更时间。

---

## 3. E-R 图

> 由「架构图与流程图绘制专家（diagram-builder）」技能生成静态 SVG（680×700，域色着色，PK/FK 标注）。实体含 13 张表；其中 `pages / banners / admins` 为完全独立实体（无任何外键），`cases` 含可空外键 `category_id → categories`（见下方「外键关系一览」）。

![图 3-1 数据库 E-R 图（枢光 Hublit · 13 张表）](er_db_枢光Hublit.svg)

**外键关系一览**

| 子表 | 外键字段 | 父表 | 基数 | 级联 |
| --- | --- | --- | --- | --- |
| categories | parent_id | categories（自身） | 1—N（自关联） | ON DELETE CASCADE |
| products | category_id | categories | 1—N | 限制（默认） |
| products | brand_id | brands | 1—N | 限制（默认） |
| product_specs | product_id | products | 1—N | ON DELETE CASCADE |
| news | category_id | news_categories | 1—N | 限制（默认） |
| cases | category_id | categories | 1—N（可空） | 限制（默认） |
| applications | job_id | jobs | 1—N | 限制（默认） |
| inquiries | product_id | products | 1—N（**可空**，关联产品选填） | 限制（默认） |

---

## 4. 数据字典（13 张表）

> 字段表列：字段 | 类型 | 约束 | 默认值 | 说明。约束缩写：PK=主键，FK=外键，NN=非空，UQ=唯一。「默认值」列中 `now(UTC)` 为简写，实际 DDL 默认值为 SQLite `strftime('%Y-%m-%dT%H:%M:%SZ','now')`（见 §2.3）。

### 4.1 categories（产品分类，自关联）
用途：产品一级/二级分类树。对应 PRD §7.2、DEV §5.2。

| 字段 | 类型 | 约束 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| id | INTEGER | PK, AUTOINCREMENT | — | 分类 ID |
| parent_id | INTEGER | FK→categories(id), NULL | NULL | 父分类；一级分类为 NULL（自关联） |
| slug | TEXT | NN, UQ | — | 路由标识（如 `phone-tablet`） |
| name_zh | TEXT | NN | — | 分类名（中文） |
| name_en | TEXT | NN | — | 分类名（英文） |
| sort_order | INTEGER | NN | 0 | 排序 |
| is_active | INTEGER | NN | 1 | 0=停用，1=启用 |

### 4.2 brands（品牌）
用途：自有 / 代理品牌字典，`is_self_owned` 区分。对应 PRD §7.2、DEV §5.2。

| 字段 | 类型 | 约束 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| id | INTEGER | PK, AUTOINCREMENT | — | 品牌 ID |
| name_zh | TEXT | NN | — | 品牌名（中文） |
| name_en | TEXT | NN | — | 品牌名（英文） |
| logo_url | TEXT | NULL | NULL | Logo 地址 |
| is_self_owned | INTEGER | NN | 1 | 0=代理，1=自有 |

### 4.3 products（产品）
用途：核心产品表，前产品中心/详情页数据源。对应 PRD §7.2、DEV §5.2。

| 字段 | 类型 | 约束 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| id | INTEGER | PK, AUTOINCREMENT | — | 产品 ID |
| category_id | INTEGER | FK→categories(id), NN | — | 所属分类 |
| brand_id | INTEGER | FK→brands(id), NN | — | 所属品牌 |
| sku | TEXT | NULL, UQ | NULL | 货号 |
| name_zh | TEXT | NN | — | 名称（中文） |
| name_en | TEXT | NN | — | 名称（英文） |
| model | TEXT | NULL | NULL | 型号 |
| summary_zh | TEXT | NULL | NULL | 简述（中文） |
| summary_en | TEXT | NULL | NULL | 简述（英文） |
| description_zh | TEXT | NULL | NULL | 详情富文本（中文） |
| description_en | TEXT | NULL | NULL | 详情富文本（英文） |
| cover_image | TEXT | NULL | NULL | 封面图地址 |
| gallery_json | TEXT | NULL | NULL | 图集（JSON 数组） |
| price_ref | REAL | NULL | NULL | 参考价 |
| is_recommend | INTEGER | NN | 0 | 0=否，1=首页推荐 |
| status | INTEGER | NN | 0 | 0=草稿，1=已发布 |
| created_at | TEXT | NN | now(UTC) | 创建时间 |
| updated_at | TEXT | NN | now(UTC) | 更新时间 |

### 4.4 product_specs（产品规格参数）
用途：产品规格键值对，1 产品多规格。对应 PRD §7.2、DEV §5.2。

| 字段 | 类型 | 约束 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| id | INTEGER | PK, AUTOINCREMENT | — | 规格 ID |
| product_id | INTEGER | FK→products(id), NN | — | 所属产品（级联删除） |
| name_zh | TEXT | NN | — | 参数名（中文） |
| name_en | TEXT | NN | — | 参数名（英文） |
| value_zh | TEXT | NN | — | 参数值（中文） |
| value_en | TEXT | NN | — | 参数值（英文） |

### 4.5 news_categories（新闻分类）
用途：新闻二级分类字典，预置「企业新闻 / 行业资讯」。对应 PRD §7.2、DEV §5.2。

| 字段 | 类型 | 约束 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| id | INTEGER | PK, AUTOINCREMENT | — | 分类 ID |
| slug | TEXT | NN, UQ | — | 路由标识（如 `corp`/`ind`） |
| name_zh | TEXT | NN | — | 分类名（中文） |
| name_en | TEXT | NN | — | 分类名（英文） |
| sort_order | INTEGER | NN | 0 | 排序 |
| is_active | INTEGER | NN | 1 | 0=停用，1=启用 |

### 4.6 news（新闻资讯）
用途：企业新闻 / 行业资讯文章。对应 PRD §7.2、DEV §5.2。

| 字段 | 类型 | 约束 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| id | INTEGER | PK, AUTOINCREMENT | — | 文章 ID |
| category_id | INTEGER | FK→news_categories(id), NN | — | 所属新闻分类 |
| title_zh | TEXT | NN | — | 标题（中文） |
| title_en | TEXT | NN | — | 标题（英文） |
| summary_zh | TEXT | NULL | NULL | 摘要（中文） |
| summary_en | TEXT | NULL | NULL | 摘要（英文） |
| content_zh | TEXT | NULL | NULL | 正文富文本（中文） |
| content_en | TEXT | NULL | NULL | 正文富文本（英文） |
| cover_image | TEXT | NULL | NULL | 封面图 |
| author | TEXT | NULL | NULL | 作者 |
| published_at | TEXT | NULL | NULL | 发布时间 |
| status | INTEGER | NN | 0 | 0=草稿，1=已发布 |

### 4.7 cases（案例展示，原 solutions）
用途：前台「产品 > 新案例展示」内容，`category_id` 可空。对应 PRD §7.2、DEV §5.2。

| 字段 | 类型 | 约束 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| id | INTEGER | PK, AUTOINCREMENT | — | 案例 ID |
| category_id | INTEGER | FK→categories(id), NULL | NULL | 所属产品分类（可空） |
| title_zh | TEXT | NN | — | 标题（中文） |
| title_en | TEXT | NN | — | 标题（英文） |
| summary_zh | TEXT | NULL | NULL | 摘要（中文） |
| summary_en | TEXT | NULL | NULL | 摘要（英文） |
| content_zh | TEXT | NULL | NULL | 正文富文本（中文） |
| content_en | TEXT | NULL | NULL | 正文富文本（英文） |
| cover_image | TEXT | NULL | NULL | 封面图 |
| tags | TEXT | NULL | NULL | 场景标签（JSON 数组） |
| author | TEXT | NULL | NULL | 作者 |
| published_at | TEXT | NULL | NULL | 发布时间 |
| status | INTEGER | NN | 0 | 0=草稿，1=已发布 |

### 4.8 jobs（职位）
用途：招聘入口职位，社招/校招由 `type` 区分。对应 PRD §7.2、DEV §5.2。

| 字段 | 类型 | 约束 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| id | INTEGER | PK, AUTOINCREMENT | — | 职位 ID |
| type | TEXT | NN | — | `social`=社招，`campus`=校招 |
| title_zh | TEXT | NN | — | 职位名（中文） |
| title_en | TEXT | NN | — | 职位名（英文） |
| department | TEXT | NULL | NULL | 部门 |
| location_zh | TEXT | NULL | NULL | 地点（中文） |
| location_en | TEXT | NULL | NULL | 地点（英文） |
| description_zh | TEXT | NULL | NULL | 职位描述富文本（中文） |
| description_en | TEXT | NULL | NULL | 职位描述富文本（英文） |
| status | INTEGER | NN | 0 | 0=草稿，1=已发布，2=已下架 |
| published_at | TEXT | NULL | NULL | 发布时间 |
| created_at | TEXT | NN | now(UTC) | 创建时间 |
| updated_at | TEXT | NN | now(UTC) | 更新时间 |

### 4.9 applications（简历投递）
用途：前台职位详情在线投递，简历文件由 `resume_url` 存址。对应 PRD §7.2、DEV §5.2。

| 字段 | 类型 | 约束 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| id | INTEGER | PK, AUTOINCREMENT | — | 投递 ID |
| job_id | INTEGER | FK→jobs(id), NN | — | 关联职位 |
| name | TEXT | NN | — | 申请人姓名 |
| phone | TEXT | NN | — | 手机号 |
| email | TEXT | NN | — | 邮箱 |
| resume_url | TEXT | NULL | NULL | 简历文件地址 |
| resume_name | TEXT | NULL | NULL | 简历原始文件名（后台识别） |
| message | TEXT | NULL | NULL | 留言 |
| status | INTEGER | NN | 0 | 0=未处理，1=已处理 |
| note | TEXT | NULL | NULL | 处理备注 |
| created_at | TEXT | NN | now(UTC) | 提交时间 |
| handled_at | TEXT | NULL | NULL | 处理时间 |

### 4.10 inquiries（询盘 / 留言）
用途：联系我们 / 招商表单提交。对应 PRD §7.2、DEV §5.2。

| 字段 | 类型 | 约束 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| id | INTEGER | PK, AUTOINCREMENT | — | 询盘 ID |
| type | TEXT | NN | — | `contact`=一般咨询，`franchise`=招商加盟 |
| name | TEXT | NN | — | 姓名 |
| company | TEXT | NULL | NULL | 公司（选填） |
| phone | TEXT | NN | — | 手机号 |
| email | TEXT | NN | — | 邮箱 |
| product_id | INTEGER | FK→products(id), NULL | NULL | 关联产品（选填） |
| message | TEXT | NULL | NULL | 留言 |
| status | INTEGER | NN | 0 | 0=未处理，1=已处理 |
| note | TEXT | NULL | NULL | 处理备注 |
| created_at | TEXT | NN | now(UTC) | 提交时间 |
| handled_at | TEXT | NULL | NULL | 处理时间 |

### 4.11 pages（单页 CMS）
用途：关于枢光 / 品牌介绍 / 联系我们 等单页内容。对应 PRD §7.2、DEV §5.2。

| 字段 | 类型 | 约束 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| id | INTEGER | PK, AUTOINCREMENT | — | 页面 ID |
| slug | TEXT | NN, UQ | — | 路由标识（about/brand/contact） |
| title_zh | TEXT | NN | — | 标题（中文） |
| title_en | TEXT | NN | — | 标题（英文） |
| content_zh | TEXT | NULL | NULL | 正文富文本（中文） |
| content_en | TEXT | NULL | NULL | 正文富文本（英文） |
| updated_at | TEXT | NN | now(UTC) | 更新时间 |

### 4.12 banners（首页轮播）
用途：首页 Hero 轮播图配置。对应 PRD §7.2、DEV §5.2。

| 字段 | 类型 | 约束 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| id | INTEGER | PK, AUTOINCREMENT | — | 轮播 ID |
| title | TEXT | NULL | NULL | 标题 |
| image_url | TEXT | NULL | NULL | 图片地址 |
| link_url | TEXT | NULL | NULL | 跳转链接 |
| sort_order | INTEGER | NN | 0 | 排序 |
| is_active | INTEGER | NN | 1 | 0=停用，1=启用 |

### 4.13 admins（后台管理员）
用途：后台账号与角色，`role` 控制权限。对应 PRD §7.2、DEV §5.2。

| 字段 | 类型 | 约束 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| id | INTEGER | PK, AUTOINCREMENT | — | 管理员 ID |
| username | TEXT | NN, UQ | — | 登录名 |
| password_hash | TEXT | NN | — | 密码哈希（bcrypt/passlib） |
| display_name | TEXT | NULL | NULL | 显示名 |
| role | TEXT | NN | `editor` | `superadmin`=超管，`editor`=编辑 |
| status | INTEGER | NN | 1 | 0=停用，1=启用 |
| created_at | TEXT | NN | now(UTC) | 创建时间 |

---

## 5. 建表 SQL（完整可执行 DDL）

> 以下内容与同仓 `db_init.sql` 完全一致；执行：`sqlite3 hublit.db < db_init.sql`。UTF-8 编码，时间存 UTC。

```sql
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
```

---

## 6. 索引与约束

### 6.1 索引清单（性能）
| 索引名 | 表 | 字段 | 用途 |
| --- | --- | --- | --- |
| idx_categories_parent | categories | (parent_id) | 自关联树遍历 |
| uq_categories_slug | categories | (slug) | 路由唯一 |
| uq_brands_name | brands | (name_zh, name_en) | 品牌名唯一 |
| idx_products_cat | products | (category_id) | 分类筛选 |
| idx_products_brand | products | (brand_id) | 品牌筛选 |
| idx_products_status | products | (status) | 已发布过滤 |
| idx_products_recommend | products | (is_recommend) | 首页推荐 |
| uq_products_sku | products | (sku) | 货号唯一 |
| idx_specs_product | product_specs | (product_id) | 规格级联查询 |
| uq_news_cat_slug | news_categories | (slug) | 路由唯一 |
| idx_news_cat_status | news | (category_id, status) | 分类+状态联合过滤 |
| idx_cases_status | cases | (status) | 案例状态过滤 |
| idx_cases_cat | cases | (category_id) | 分类筛选（外键，原缺索引，v1.1 补） |
| idx_jobs_type_status | jobs | (type, status) | 社招/校招 + 状态 |
| idx_applications_job | applications | (job_id) | 职位投递查询 |
| idx_inquiries_status | inquiries | (status) | 询盘状态过滤 |
| uq_pages_slug | pages | (slug) | 单页路由唯一 |
| idx_banners_active | banners | (is_active) | 启用轮播过滤 |
| uq_admins_username | admins | (username) | 登录名唯一 |

### 6.2 外键约束
- `categories.parent_id` → `categories(id)` **ON DELETE CASCADE**（删父分类级联删子分类）。
- `products.category_id` → `categories(id)`、**products.brand_id** → `brands(id)`（限制删除，避免悬空）。
- `product_specs.product_id` → `products(id)` **ON DELETE CASCADE**（删产品级联删规格）。
- `news.category_id` → `news_categories(id)`（限制删除）。
- `cases.category_id` → `categories(id)`（可空，限制删除）。
- `applications.job_id` → `jobs(id)`（限制删除）。
- `inquiries.product_id` → `products(id)`（**可空**，关联产品选填，限制删除）。

> 所有外键依赖 `PRAGMA foreign_keys = ON` 才生效（见 `db_init.sql` 头部）；迁移至 PostgreSQL 后由 `REFERENCES` 原生约束保证。

---

## 7. 种子数据与枚举值

### 7.1 种子数据（落地建议值，PRD §7.3，可调）
- **产品一级分类 8 类**（slug + 中英双语）：`phone-tablet` 智能手机/平板、`laptop-desktop` 笔记本/台式机、`wearable` 智能穿戴、`smart-home-iot` 智能家居 IoT、`av-entertain` 影音娱乐、`office-periph` 办公与外设、`accessories` 配件周边、`network-storage` 网络与存储。
- **新闻分类 2 类**：`corp` 企业新闻、`ind` 行业资讯。
- **品牌示例**：枢光 Hublit（自有）、寰宇科技 UniverseTec（代理）。
- **管理员**：`admin`（superadmin，密码哈希占位，生产环境用 passlib 重新哈希并强制改密）。
- **单页占位**：about 关于枢光、brand 品牌介绍、contact 联系我们。

### 7.2 枚举值对照表
| 表 | 字段 | 取值 | 含义 |
| --- | --- | --- | --- |
| products | status | 0 / 1 | 草稿 / 已发布 |
| jobs | status | 0 / 1 / 2 | 草稿 / 已发布 / 已下架 |
| jobs | type | social / campus | 社会招聘 / 校园招聘 |
| applications | status | 0 / 1 | 未处理 / 已处理 |
| inquiries | status | 0 / 1 | 未处理 / 已处理 |
| inquiries | type | contact / franchise | 一般咨询 / 招商加盟 |
| admins | role | superadmin / editor | 超级管理员 / 编辑 |
| admins | status | 0 / 1 | 停用 / 启用 |
| categories / news_categories | is_active | 0 / 1 | 停用 / 启用 |
| banners | is_active | 0 / 1 | 停用 / 启用 |
| brands | is_self_owned | 0 / 1 | 代理 / 自有 |
| products | is_recommend | 0 / 1 | 否 / 是（首页推荐） |

---

## 8. 迁移与扩展

1. **SQLite → PostgreSQL**：仅需改 `SQLALCHEMY_DATABASE_URL` 与少量方言差异：`AUTOINCREMENT` → `SERIAL`/`GENERATED`；`TEXT` 存 JSON 改为 `JSONB`；`strftime(...)` 默认时间改为 `now()` 或应用层写入；唯一/外键约束语义一致。
2. **结构变更**：本期 SQLite 直接执行 `db_init.sql` 建库；后续变更用 `alembic`（ORM 场景）或手动版本化 SQL（`migrations/001_*.sql` 递增），避免直接 `ALTER` 破坏种子。
3. **容量与性能**：本期数据量小（产品/新闻/职位均千级），单列索引足够；新闻/案例列表常按 `published_at` 倒序，数据量增长后建议在 `news(published_at)`、`cases(published_at)` 补充索引以加速排序；全文检索可用 SQLite `FTS5` 或 PG `tsvector`，支撑 PRD §4.8 全站搜索。
4. **安全**：`admins.password_hash` 必须用 bcrypt/passlib 哈希，禁止明文（对应 PRD §11 风险项）；`applications.resume_url` / `inquiries` 含 PII，生产环境应限频 + 验证码防刷（见 DEV §14.1）。
5. **备份**：WAL 模式下定期 `sqlite3 .backup` 或文件级备份 `hublit.db` + `-wal`/`-shm`；生产建议迁移 PostgreSQL 以获得在线备份与并发。

---

## 9. 变更记录

| 版本 | 日期 | 修订 |
| --- | --- | --- |
| v1.0 | 2026-08-27 | 初稿：13 表数据字典、E-R 图、建表 SQL、索引约束、种子枚举、迁移扩展 |
| v1.1 | 2026-08-27 | 架构师审核修订：① §3 与 E-R 图修正 `cases` 实为含可空外键 `category_id→categories`（非独立实体），补绘 SVG 外键框与图例；② §2 新增「外键 PRAGMA 逐连接启用」「updated_at 应用层维护」两项架构约定；③ §6.1 为 `cases.category_id` 补 `idx_cases_cat` 索引（同步更新 db_init.sql / 001_schema.sql）；④ §8 补充 `published_at` 排序索引建议 |

---

> 文档结束。本文件与 `PRD_枢光Hublit_3C网站.md`、`DEV_枢光Hublit_3C网站.md`、`db_init.sql`、`er_db_枢光Hublit.svg` 共同构成枢光 Hublit 3C 网站交付基线。
