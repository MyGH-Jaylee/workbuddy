# 枢光（Hublit）智能硬件 / 数码 3C 网站 · 开发技术文档

| 项目 | 内容 |
| --- | --- |
| 文档名称 | 枢光（Hublit）3C 网站开发技术文档 |
| 版本 | v1.2 |
| 日期 | 2026-08-27 |
| 依据文档 | `PRD_枢光Hublit_3C网站.md`（v1.2）、`UIUX_枢光Hublit_3C网站.md`（v1.0）、`tokens.css` |
| 原型参考 | `prototype-frontend-v2.html`、`prototype-admin-v2.html` |
| 技术栈 | 前端 React + Vite + TypeScript；后端 FastAPI + Pydantic v2 + SQLAlchemy 2.0；数据库 SQLite |
| 文档状态 | v1.2：图 5-1 E-R 图由 diagram-builder 技能转为静态 SVG；新增图 2-2 前台系统模块图、图 2-3 后台系统模块图（均为技能生成 SVG）；**v1.3 同步**：鉴权由「无鉴权」改为本期实现 JWT 登录（§1.2 / §6.1 / §8 / §14.1），openapi.json 增加 `/admin/login`、`/admin/me` |

> 本文档是 PRD（做什么）与 UI/UX（长什么样）的**工程落地规范**，定义数据库、接口契约、前后端开发流程与任务拆解。所有需求边界以 PRD 为准，视觉与交互以 UI/UX 为准。

---

## 1. 文档信息与技术决策

### 1.1 文档目的
- 为前后端工程师提供**可直接编码**的数据库 DDL、接口契约、目录规范、联调方式与任务清单。
- 与 PRD / UI/UX 保持双向可追溯：每个接口标注 PRD §8 来源，每个页面标注 UI/UX 视图标识。

### 1.2 默认技术决策（本版采用）
| 维度 | 决策 |
| --- | --- |
| 后端框架 | FastAPI（异步 ASGI）+ Pydantic v2 校验 |
| ORM / 数据库 | SQLAlchemy 2.0（声明式）+ **SQLite**（`aiosqlite` 驱动）；本期 SQLite，预留 PostgreSQL 切换位 |
| 后端分层 | `api/routers`（路由）→ `schemas`（DTO）→ `services`（业务）→ `models`（ORM）→ `core`（配置/安全/依赖/数据库） |
| 统一响应 | `{ code, message, data }`；分页 `{ list, total, page, page_size }` |
| 前端框架 | React 18 + TypeScript + Vite |
| 应用划分 | **前台官网 + 后台管理为两个独立 React 应用**（单仓 `apps/frontend`、`apps/admin`），共享 `packages/ui` 与 `packages/api-client` |
| 前台 UI | Tailwind CSS + 自定义组件，接入 `tokens.css`（对齐 UI/UX §4） |
| 后台 UI | Ant Design（对齐 UI/UX §6） |
| 状态管理 | Zustand（业务态）/ React Context（i18n、用户态） |
| 请求层 | `axios` 封装 + 错误拦截 + 取消；`?lang=` 透传 |
| 多语言 | UI 文案用 `react-i18next`；**业务数据双语存库**，按 `?lang=zh|en` 由后端返回对应字段 |
| 文件存储 | 本地 `uploads/` 目录（图片 + 简历）；生产预留对象存储接入位（PRD §11） |
| 鉴权 | 本期**实现 JWT 登录鉴权**（用户决策覆盖 PRD 原「无鉴权」）：`/admin/*` 统一加前缀并挂载 `get_current_admin` 依赖；`editor` 角色中间件拦截 `/admin/admins`；登录 `POST /admin/login`、当前用户 `GET /admin/me`（见 §6.1 / §8） |
| SEO | 前台建议 Vite + 预渲染 / 轻量 SSR（如 Vike），保证搜索引擎收录（PRD §11） |
| 工程化 | 前端 ESLint + Prettier + Husky；后端 `ruff` + `black`；Git `main`/`dev` + 功能分支 |

### 1.3 约定与术语
- **双语字段**：库表统一以 `_zh` / `_en` 后缀存储；公开接口按 `lang` 解析为无后缀的本地化字段（`title`、`summary`、`content` 等），同时保留 `_zh/_en` 原值供前端即时切换。
- **status 枚举**（整型，文档统一）：内容类 `0=草稿,1=已发布`；职位 `0=草稿,1=已发布,2=已下架`；线索类（inquiries/applications）`0=未处理,1=已处理`；分类/品牌/轮播 `is_active 1=启用,0=停用`。
- **时间**：`DATETIME` 以 UTC `ISO-8601` 字符串存储（`YYYY-MM-DDTHH:MM:SSZ`）。
- **错误码**：`200` 成功；`400` 参数错误；`401` 未授权（预留）；`404` 资源不存在；`422` 校验失败；`429` 限频；`500` 服务错误。

---

## 2. 技术栈与总体架构

### 2.1 部署拓扑
```
[浏览器] ── HTTP/JSON ──▶ [React 前台官网 SPA]  (Vite 构建, Nginx/静态托管)
[浏览器] ── HTTP/JSON ──▶ [React 后台管理 SPA]  (Vite 构建, Nginx/静态托管)
                                   │
                                   ▼
                            [FastAPI 后端]  /api/v1 , /api/v1/admin
                                   │
                                   ▼
                            [SQLite]  +  [uploads/ 静态资源目录]
```
- 前后端分离：前端构建产物由 Nginx/静态服务托管，后端仅提供 API 与静态文件服务。
- 跨域：开发期前端代理 `/api` 到后端（Vite proxy）；生产期由 Nginx 反代或后端开启 CORS（见 §6.5）。

**图 2-1 总体架构图（静态 SVG，由 diagram-builder 技能生成）**

![图 2-1 总体架构图](arch_overview.svg)

### 2.2 前台系统架构（模块图）

> 由「架构图与流程图绘制专家（diagram-builder）」技能生成静态 SVG。前台为独立 React SPA，按「全局框架 / 内容展示 / 转化留资 / 基础设施」四组模块组织，通过 axios 调用后端 `/api/v1`。

![图 2-2 前台系统模块图](arch_frontend.svg)

### 2.3 后台系统架构（模块图）

> 由「架构图与流程图绘制专家（diagram-builder）」技能生成静态 SVG。后台为独立 React 管理 SPA，按 FastAPI 分层（接口层 / 服务层 / 数据访问层 / 数据层）对接，管理接口预留 JWT 中间件接管位。

![图 2-3 后台系统模块图](arch_backend.svg)

### 2.4 职责边界
- **后端**：数据持久化、业务校验、文件落盘、搜索聚合、统一响应。
- **前台**：品牌展示、SEO 友好渲染、访客交互（搜索/询盘/投递）、i18n 切换。
- **后台**：运营 CRUD、内容发布、线索处理、账号权限（本期无鉴权）。

---

## 3. 工程化与开发环境

### 3.1 环境要求
| 项 | 版本 |
| --- | --- |
| Node.js | ≥ 20 LTS |
| Python | ≥ 3.11（推荐 3.13） |
| 包管理 | 前端 `pnpm`；后端 `venv` + `pip` |
| 数据库 | SQLite 3（文件 `hublit.db`） |

### 3.2 关键依赖
**后端**：`fastapi`、`uvicorn[standard]`、`pydantic>=2`、`sqlalchemy>=2`、`aiosqlite`、`python-multipart`（文件上传）、`pydantic-settings`、`alembic`（可选迁移）、`python-jose`/`passlib`（预留 JWT）。
**前端**：`react`、`react-dom`、`react-router-dom`、`axios`、`zustand`、`react-i18next`、`tailwindcss`（前台）、`antd`（后台）、`vite`、`typescript`。

### 3.3 Git 与协作
- 分支：`main`（发布）/ `dev`（集成分支）/ `feature/*`（功能）。
- Commit 规范：`feat/fix/docs/refactor(chore): 简述`。
- 接口变更须同步更新本文档 §7/§8 与 `openapi.json` 版本号。

---

## 4. 仓库与目录结构

```
hublit/
├── apps/
│   ├── frontend/                # 前台官网 React 应用
│   │   ├── src/
│   │   │   ├── views/           # 页面：home/product-center/product-detail/cases/news/recruit/about/search
│   │   │   ├── components/      # 导航/页脚/产品卡/搜索浮层/表单/Toast
│   │   │   ├── hooks/           # useProducts/useNews/useI18n ...
│   │   │   ├── api/             # axios 实例 + 接口函数
│   │   │   ├── i18n/            # zh.json / en.json（UI 文案）
│   │   │   ├── styles/          # 引入 tokens.css
│   │   │   └── router.tsx
│   │   └── vite.config.ts
│   └── admin/                   # 后台管理 React 应用
│       ├── src/
│       │   ├── layouts/         # 侧边栏 + 顶栏框架
│       │   ├── modules/         # products/brands/news/cases/pages/banners/inquiries/jobs/applications/admins
│       │   ├── components/      # DataTable/DrawerForm/Upload/RichText
│       │   └── api/
│       └── vite.config.ts
├── packages/
│   ├── ui/                      # 共享组件（可选）
│   └── api-client/              # 共享请求封装（可选）
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI 入口
│   │   ├── core/                # config/database/security/deps
│   │   ├── api/
│   │   │   ├── routers/         # public.py / admin.py
│   │   │   └── deps.py
│   │   ├── schemas/             # Pydantic DTO
│   │   ├── services/            # 业务逻辑
│   │   ├── models/              # SQLAlchemy ORM
│   │   └── db/                  # db_init.sql 初始化
│   ├── uploads/                 # 运行时上传目录（gitignore）
│   └── requirements.txt
├── db_init.sql                  # 建表 + 种子（见 §5 / 同目录文件）
├── openapi.json                # 接口契约（见 §7/§8）
└── docs/                        # PRD / UIUX / 本文件
```

---

## 5. 数据库设计（详细）

> 完整可执行 DDL 见同仓库 `db_init.sql`。本节给出表清单、字段要点、索引与种子，字段名与 PRD §7.2 一一对应。

### 5.1 表清单（13 张）
`categories`、`brands`、`products`、`product_specs`、`news_categories`、`news`、`cases`、`jobs`、`applications`、`inquiries`、`pages`、`banners`、`admins`。

### 5.2 核心表字段（与 PRD §7.2 对齐）
- **categories**：`id, parent_id(NULL), slug, name_zh, name_en, sort_order, is_active`。自关联（parent_id）。
- **brands**：`id, name_zh, name_en, logo_url, is_self_owned(0/1)`。
- **products**：`id, category_id(FK), brand_id(FK), sku, name_zh, name_en, model, summary_zh, summary_en, description_zh, description_en, cover_image, gallery_json(JSON), price_ref(REAL), is_recommend, status, created_at, updated_at`。
- **product_specs**：`id, product_id(FK), name_zh, name_en, value_zh, value_en`。
- **news_categories**：`id, slug, name_zh, name_en, sort_order, is_active`；预置「企业新闻 / 行业资讯」。
- **news**：`id, category_id(FK), title_zh/en, summary_zh/en, content_zh/en, cover_image, author, published_at, status`。
- **cases**：`id, category_id(FK), title_zh/en, summary_zh/en, content_zh/en, cover_image, tags(JSON), author, published_at, status`（对应「产品 > 新案例展示」）。
- **jobs**：`id, type(social/campus), title_zh/en, department, location_zh/en, description_zh/en, status(0/1/2), published_at, created_at, updated_at`。
- **applications**：`id, job_id(FK), name, phone, email, resume_url, resume_name, message, status(0/1), note, created_at, handled_at`。
- **inquiries**：`id, type(contact/franchise), name, company, phone, email, product_id(NULL), message, status(0/1), note, created_at, handled_at`。
- **pages**：`id, slug, title_zh/en, content_zh/en, updated_at`（slug 如 about/brand/contact）。
- **banners**：`id, title, image_url, link_url, sort_order, is_active`。
- **admins**：`id, username, password_hash, display_name, role(superadmin/editor), status, created_at`。

**图 5-1 数据库 E-R 图（由 diagram-builder 技能生成）**

> 实体含 13 张表，仅标注确认的外键关系（FK）；`cases / pages / banners / admins` 为独立实体（应用层字段见 §5.2）。`products.category_id`、`products.brand_id`、`news.category_id`、`applications.job_id`、`inquiries.product_id` 为外键；`inquiries.product_id` 可空（关联产品选填）。

![图 5-1 数据库 E-R 图（枢光 Hublit · 13 张表）](er_枢光Hublit.svg)

> 由「架构图与流程图绘制专家（diagram-builder）」技能生成静态 SVG（原 Mermaid 代码块已替换为图片，便于文档与演示直接引用）。实体含 13 张表，仅标注确认的外键关系；`cases / pages / banners / admins` 为独立实体。外键：`products.category_id`、`products.brand_id`、`news.category_id`、`applications.job_id`、`inquiries.product_id`（可空）。
### 5.3 索引（性能）
- `idx_products_cat` ON `products(category_id)`；`idx_products_brand` ON `products(brand_id)`；`idx_products_status` ON `products(status)`；`idx_products_recommend` ON `products(is_recommend)`。
- `idx_news_cat_status` ON `news(category_id, status)`；`idx_cases_status` ON `cases(status)`。
- `idx_jobs_type_status` ON `jobs(type, status)`；`idx_applications_job` ON `applications(job_id)`。
- `idx_inquiries_status` ON `inquiries(status)`；`idx_categories_parent` ON `categories(parent_id)`。

### 5.4 种子数据（落地建议值，PRD §7.3）
- 产品一级分类 8 类：智能手机/平板、笔记本/台式机、智能穿戴、智能家居 IoT、影音娱乐、办公与外设、配件周边、网络与存储（均带 `slug` 与中英双语名）。
- 新闻分类 2 类：企业新闻、行业资讯。
- 职位类型枚举：`social`、`campus`（写入 `jobs.type` 取值约定，不另建表）。
- `admins` 初始化一条 `superadmin`（密码哈希，首次登录强制改密——生产建议）。

### 5.5 迁移策略
- 本期 SQLite 直接执行 `db_init.sql` 建库；结构变更用 `alembic` 或手动版本化 SQL（`migrations/001_*.sql`）。
- 切换 PostgreSQL 仅需改 `SQLALCHEMY_DATABASE_URL` 与少量方言差异（如 `JSON` 类型、`AUTOINCREMENT`）。

---

## 6. 后端架构与开发流程

### 6.1 分层与数据流
```
请求 → router(校验 path/query) → service(业务+权限预留) → model(ORM) → DB
响应 ← schema(序列化) ← service 返回 DTO ← model
```
- 每个公开资源：`routers/public.py` 暴露；管理资源：`routers/admin.py` 暴露。
- 统一依赖 `deps.get_db`（异步 session）、`deps.get_current_admin`（预留 JWT，本期返回占位）。

### 6.2 统一响应与错误
```json
{ "code": 200, "message": "OK", "data": { } }
{ "code": 422, "message": "校验失败", "data": { "field": ["说明"] } }
```
- 成功 `code=200`，业务分页 `data={ list, total, page, page_size }`。
- 全局异常处理器映射 Pydantic `ValidationError→422`、未找到 `→404`、服务异常 `→500`。

### 6.3 分页与筛选约定
- 列表接口统一支持：`page`(默认1)、`page_size`(默认10，最大50)、`keyword`、`sort`(综合/最新/价格)。
- 价格/最新排序：`order_by` 由 service 映射到 `price_ref` / `created_at`。

### 6.4 文件上传
- 图片（后台）：`POST /admin/upload`（multipart，`file`）→ 落 `uploads/` → 返回 URL。
- 简历（公开）：**不单独暴露 admin 端点**，`POST /applications` 以 `multipart/form-data` 携带 `resume` 文件，服务端校验类型（pdf/doc/docx）与大小（≤10MB）后落盘，回写 `resume_url` + `resume_name`。

### 6.5 CORS 与安全基线
- 开发期 Vite 代理；生产期 Nginx 反代 `/api`。若直连，后端开启 CORS 白名单（域名列表来自配置）。
- 公开提交（询盘/投递）加**频率限制 + 图形验证码/ honeypot**（PRD §11 防垃圾）；简历文件限制类型/大小，PII 最小化采集。
- 本期鉴权：所有 `/admin/*` 在 `main.py` 挂载 `get_current_admin` 依赖（登录签发 JWT，见 §8 新增 auth 路由）；生产环境仍须启用 HTTPS 与定期改密。

---

## 7. 后端详细接口设计（前台公开）

> 基础路径 `/api/v1`，语言 `?lang=zh|en`。所有响应包 `{code,message,data}`。

### 7.1 首页与基础
**GET `/banners`** — 首页轮播
- 响应 `data`: `[{ id, title, image_url, link_url, sort_order }]`（仅 `is_active=1`，按 `sort_order`）。

**GET `/categories`** — 分类树
- 响应 `data`: 树形 `[{ id, name(本地化), slug, children:[...] }]`（`parent_id` 聚合为 children）。

**GET `/brands`** — 品牌列表
- 响应 `data`: `[{ id, name(本地化), logo_url, is_self_owned }]`。

### 7.2 产品
**GET `/products`** — 产品列表（筛选+分页+排序）
- Query：`category_id`、`brand_id`、`keyword`、`recommend(0/1)`、`sort(综合|latest|price)`、`page`、`page_size`、`lang`。
- 响应 `data`: `{ list:[{ id, name(本地化), model, summary(本地化), cover_image, price_ref, brand:{id,name}, category:{id,name} }], total, page, page_size }`。

**GET `/products/{id}`** — 产品详情（含规格）
- 响应 `data`: `{ ..., description(本地化), gallery_json, specs:[{ name(本地化), value(本地化) }], brand, category }`。
- 404 当不存在或 `status!=1`。

### 7.3 新闻与案例
**GET `/news`** — 新闻列表
- Query：`category_id`（企业新闻/行业资讯）、`keyword`、`page`、`page_size`、`lang`。
- 响应 `data.list`: `[{ id, title(本地化), summary(本地化), cover_image, author, published_at }]`。

**GET `/news/{id}`** — 新闻详情（响应含 `content` 富文本）。

**GET `/cases`** — 案例列表（Query 含 `category_id`、`tag`、`keyword`）。
**GET `/cases/{id}`** — 案例详情（含 `tags`、富文本 `content`）。

### 7.4 招聘与投递
**GET `/jobs`** — 职位列表
- Query：`type(social/campus)`、`keyword`、`page`、`page_size`、`lang`。
- 响应 `data.list`: `[{ id, type, title(本地化), department, location(本地化), status(仅已发布), published_at }]`。

**GET `/jobs/{id}`** — 职位详情（含 `description` 富文本）。

**POST `/applications`** — 提交简历投递
- Content-Type：`multipart/form-data`
- 字段：`job_id`(int,必填)、`name`(必填)、`phone`(必填,正则)、`email`(必填,邮箱)、`resume`(File,必填,pdf/doc/docx ≤10MB)、`message`(选填)。
- 成功 `201`：`{ code:200, data:{ id, status:0 } }`；422 校验失败；429 限频。

### 7.5 页面与搜索与询盘
**GET `/pages/{slug}`** — 单页内容（about/brand/contact）
- 响应 `data`: `{ slug, title(本地化), content(本地化) }`（联系我们页由前端据字段渲染询盘表单）。

**GET `/search?q=`** — 全站搜索（产品+案例+新闻）
- Query：`q`(必填)、`lang`。
- 响应 `data`: `{ products:[...], cases:[...], news:[...] }`（各取前 N 条，命中标题/摘要/型号/规格/标签）。

**POST `/inquiries`** — 提交询盘（联系我们）
- Body(JSON)：`type`(contact/franchise)、`name`、`company`(选填)、`phone`、`email`、`product_id`(选填)、`message`。
- 成功 `200`：`{ code:200, data:{ id, status:0 } }`；422 校验；429 限频。

---

## 8. 后端详细接口设计（后台管理）

> 路径前缀 `/api/v1/admin`。本期无鉴权，所有接口标 `🔓 待接入 JWT`。CRUD 通用约定：列表支持分页/筛选；写操作返回更新后对象；删除软/硬删依表（`is_active` 或物理删）。

### 8.1 产品与分类
- `GET/POST /admin/categories` — 列表/新建（含 `parent_id` 支持二级）。
- `GET/PUT/DELETE /admin/categories/{id}`。
- `GET/POST /admin/brands`、`GET/PUT/DELETE /admin/brands/{id}`（含 `is_self_owned`）。
- `GET/POST /admin/products`、`GET/PUT/DELETE /admin/products/{id}`。
  - 新建/编辑 Body：`category_id, brand_id, sku, name_zh, name_en, model, summary_zh, summary_en, description_zh, description_en, cover_image, gallery_json, price_ref, is_recommend, status`。
  - 规格随产品一并提交：`specs:[{ name_zh, name_en, value_zh, value_en }]`（PUT 时全量替换）。

### 8.2 内容管理 CMS
- `GET/POST /admin/news`、`GET/PUT/DELETE /admin/news/{id}`（Body 含 `category_id, title_zh/en, summary_zh/en, content_zh/en, cover_image, author, status`）。
- `GET/POST /admin/cases`、`GET/PUT/DELETE /admin/cases/{id}`（Body 增 `tags` JSON）。
- `GET/POST /admin/pages`、`GET/PUT/DELETE /admin/pages/{id}`（按 `slug` 编辑 about/brand/contact 内容）。
- `GET/POST /admin/banners`、`GET/PUT/DELETE /admin/banners/{id}`（`title, image_url, link_url, sort_order, is_active`）。

### 8.3 线索与招聘
- `GET /admin/inquiries`（筛选 `status, type`）、`GET /admin/inquiries/{id}`、`PUT /admin/inquiries/{id}`（Body：`status, note` 处理）。
- `GET/POST /admin/jobs`、`GET/PUT/DELETE /admin/jobs/{id}`（Body：`type, title_zh/en, department, location_zh/en, description_zh/en, status`）。
- `GET /admin/applications`（筛选 `status, job_id`）、`GET /admin/applications/{id}`（含 `resume_url` 可下载）、`PUT /admin/applications/{id}`（Body：`status, note`）。

### 8.4 用户与权限
- `GET/POST /admin/admins`、`GET/PUT/DELETE /admin/admins/{id}`（Body：`username, display_name, role(superadmin/editor), status, password(新建/改密)`；密码服务端 `passlib` 哈希）。
- `editor` 角色：可访问产品/CMS/线索/招聘；**不可**访问 `/admin/admins`（由 `require_role('superadmin')` 中间件强制，见 §6.1）。

### 8.5 上传
- `POST /admin/upload`（multipart `file`，图片类型，≤5MB）→ 返回 `{ url }`（用于富文本/封面/Logo）。

### 8.6 错误与状态码
同 §6.2；写操作校验失败 `422`（如 sku 重复、必填缺失、双语字段缺其一可允许但建议补全）；资源不存在 `404`。

---

## 9. 前端架构与开发流程

### 9.1 前台（apps/frontend）
- **路由**（`react-router-dom`）：`/`(home)、`/products`(product-center)、`/products/:id`(detail)、`/cases`(cases)、`/news` + `/news/:cat`(corp/ind)、`/recruit` + `/recruit/:type` + `/jobs/:id`(job-detail+投递)、`/about` + 子路由(about/brand/contact)。
- **视图 ↔ UI/UX**：home→`view-home`、products→`view-product-center`、detail→`view-product-detail`、cases→`view-cases`、news→`view-news-corp/ind`、recruit→`view-job-social/campus`、job-detail→`view-job-detail`、about→`view-about/*`、search→浮层。
- **状态**：Zustand 存产品筛选/语言偏好；Context 存 `lang`（持久化 localStorage，对齐 UI/UX §10）。
- **API 层**：`api/client.ts` 封装 axios（baseURL `/api/v1`，拦截器注入 `?lang`、统一错误 Toast）；`api/*.ts` 导出 `getProducts/getNews/postInquiry/...`。
- **i18n**：`i18n/zh.json`、`en.json` 管 UI 文案；业务数据按 `lang` 由后端解析，前端直接用 `name/title` 等无后缀字段（切换语言即重新请求或读取 `_zh/_en`）。
- **Token 接入**：`styles/tokens.css` 由 `tokens.css` 复制为 CSS 变量；Tailwind `theme.extend.colors` 引用同一组 hex（主色 `#2563EB`、强调 `#06B6D4`、文字 `#0F172A/#475569` 等，见 UI/UX §4.1）。
- **组件库**：导航栏（5 一级+二级下拉+移动抽屉）、页脚、ProductCard、SearchOverlay、InquiryForm、ApplicationForm、Toast、空/加载态。

### 9.2 后台（apps/admin）
- **框架**：左侧栏（10 模块，见 UI/UX §6.1）+ 顶栏（面包屑/语言/角色徽章/无鉴权提示条）。
- **模块 ↔ UI/UX**：products→`view-products`、brands→`view-brands`、news/cases/pages/banners→CMS、inquiries+applications→线索(`view-*`)、jobs→招聘、admins→`view-admins`。
- **UI 库**：Ant Design（Table/Form/Drawer/Upload/Message/Select）。数据表列含状态 Tag（绿=已发布/已处理，灰=草稿/未处理，橙=已下架）。
- **抽屉表单**：新增/编辑走右抽屉（含富文本编辑器占位、Upload 上传区、双语字段双输入）。
- **详情抽屉**：询盘/投递详情展示申请人信息与简历下载入口（`resume_url`），可标记处理状态 + 备注。

### 9.3 SEO（前台）
- 路由级 `react-helmet` 设置 title/description；Vite 构建建议加预渲染（关键页 home/products/news）或用 Vike 做轻 SSR，保证收录（PRD §11）。

---

## 10. 前台页面实现指引（对照 UI/UX §5）

| 页面 | 视图标识 | 调用接口 | 关键组件/交互 |
| --- | --- | --- | --- |
| 首页 | `view-home` | `/banners`,`/products?recommend=1`,`/cases`,`/news` | Hero 轮播、推荐产品卡、案例精选、新闻精选、页脚 |
| 产品中心 | `view-product-center` | `/products`(筛选),`/categories`,`/brands` | 分类树+品牌筛选+排序+搜索+分页 |
| 产品详情 | `view-product-detail` | `/products/{id}` | 图集、规格表、咨询按钮（跳联系我们并带 `product_id`） |
| 新案例展示 | `view-cases` | `/cases` | 案例卡网格、标签筛选 |
| 新闻 | `view-news-corp`/`ind` | `/news?category_id=` | 两类切换、列表+详情 |
| 招聘 | `view-job-social`/`campus` | `/jobs?type=` | 社招/校招列表 |
| 职位详情+投递 | `view-job-detail` | `/jobs/{id}`,`POST /applications` | 描述富文本、申请表单+简历上传 |
| 关于我们 | `view-about/*` | `/pages/{slug}` | 关于枢光/品牌介绍/联系我们（询盘表单） |
| 搜索浮层 | — | `/search?q=` | 居中浮层、三组结果（产品/案例/新闻） |

- 导航严格按 PRD §4.1：5 一级（首页/产品/新闻/招聘入口/关于我们）+ 二级；搜索与语言切换在导航栏右侧（不占主导航位）。
- 双语：切换 `lang` 即时刷新全部文案与业务数据（见 UI/UX §10）。

---

## 11. 后台页面实现指引（对照 UI/UX §6）

| 模块 | 视图标识 | 接口 | 关键交互 |
| --- | --- | --- | --- |
| 概览看板 | `view-dashboard` | 聚合统计（建议后续补，PRD §11 待确认） | 卡片计数（产品/新闻/询盘/投递） |
| 产品与分类 | `view-products` | `/admin/products`,`/admin/categories` | 表格+筛选+抽屉表单（含规格编辑） |
| 品牌 | `view-brands` | `/admin/brands` | 表格+Logo 上传+自有标记 |
| 新闻 | `view-news` | `/admin/news` | 表格+富文本+分类 |
| 案例 | `view-cases` | `/admin/cases` | 同新闻+tags |
| 页面 | `view-pages` | `/admin/pages` | 按 slug 编辑 about/brand/contact |
| 轮播 | `view-banners` | `/admin/banners` | 排序+启停+图片 |
| 询盘 | `view-inquiries` | `/admin/inquiries` | 列表+详情抽屉+处理状态/备注 |
| 职位 | `view-jobs` | `/admin/jobs` | 表格+社招/校招+抽屉表单 |
| 简历投递 | `view-applications` | `/admin/applications` | 列表+简历下载+处理 |
| 用户权限 | `view-admins` | `/admin/admins` | 账号+角色(superadmin/editor)+状态 |

- 后台顶部「无鉴权」提示条（引 PRD §11 风险），明确标注生产前须接入登录。
- 通用组件：DataTable（分页/筛选/状态 Tag）、DrawerForm（新增/编辑）、Upload、RichText（占位）、Toast（保存反馈）。

---

## 12. 前后端联调、Mock 与契约

- **环境变量**：前端 `.env` `VITE_API_BASE=/api/v1`；开发期 Vite proxy `/api → http://localhost:8000`。
- **契约**：`openapi.json` 为机器可读契约；可用 `openapi-typescript` 生成前端类型，或后端 `app.openapi()` 实时导出。
- **Mock**：接口未就绪时前端用 `msw` 拦截返回样例（样例数据参考 `prototype-*-v2.html` 内 8 产品/新闻/职位）。
- **CORS**：生产 Nginx 反代；直连时后端 `CORSMiddleware` 白名单（域名来自 `core/config`）。
- **回归**：接口变更须同步 `openapi.json` 与本文档版本号。

---

## 13. 开发任务拆解与里程碑

对齐 PRD §10.2（M1–M5），工单级清单：

| 阶段 | 工单 | 交付物 | 验收 |
| --- | --- | --- | --- |
| M1 | T1 数据模型 + 建表脚本 | `db_init.sql`、13 表 + 种子 | 可执行、与 PRD §7 一致 |
| M1 | T2 接口契约 | `openapi.json`、统一响应/分页/错误码 | 覆盖 §7/§8 全部端点 |
| M2 | T3 公开接口 | `/banners /categories /brands /products /news /cases /jobs /search /pages` | 筛选/分页/双语/搜索三组 |
| M2 | T4 线索与投递接口 | `POST /inquiries`、`POST /applications`(含简历上传) | 校验/限频/落盘 |
| M2 | T5 后台 CRUD 接口 | 11 组 admin 端点 | 增删改查/状态流转 |
| M3 | T6 前台框架+首页 | 导航(5+二级)/语言/搜索浮层/首页 | 对照 UI/UX §5.1/§5.2 |
| M3 | T7 前台业务页 | 产品中心/详情/案例/新闻/招聘+投递/关于我们 | 双语+表单提交联调 |
| M4 | T8 后台框架 | 侧栏+顶栏+无鉴权提示 | 对照 UI/UX §6.1 |
| M4 | T9 后台模块 | 产品/品牌/CMS/询盘/职位/投递/用户 | 表格+抽屉+上传+富文本 |
| M5 | T10 联调+SEO+验收 | 全链路、预渲染、PRD §10.1 验收 | 五大导航+双语+线索闭环 |

---

## 14. 安全 / 性能 / SEO / 部署 与 验收

### 14.1 安全（落实 PRD §11）
- 🔴 **鉴权（本期已实现）**：后台 `/admin/*` 已接入 JWT 登录（`POST /admin/login`）+ `get_current_admin` 依赖；`editor` 角色中间件拦截 `/admin/admins`（DEV §8.4）。生产前仍须启用 HTTPS、强制首登改密，密码以 bcrypt 哈希存储（PRD §11 风险项已同步）。
- **PII**：简历含个人信息，限制类型/大小，最小化采集，文件存 `uploads/` 需访问控制（生产对象存储 + 签名 URL）。
- **注入/XSS**：SQLAlchemy 参数化防注入；富文本输出做安全过滤（白名单标签）；公开提交服务端校验。
- **防刷**：询盘/投递加频率限制 + 验证码/honeypot。

### 14.2 性能
- 列表分页（≤50/页）；关键查询加索引（§5.3）；图片懒加载；静态资源 CDN/缓存。

### 14.3 SEO
- 前台标题/描述/结构化数据；预渲染或轻 SSR（§9.3）；`sitemap.xml` + `robots.txt` 建议。

### 14.4 部署（建议）
- 前端：`pnpm build` → Nginx 静态托管。
- 后端：`uvicorn app.main:app` + `gunicorn`(多 worker)；SQLite 文件随服务；`uploads/` 持久卷。
- 反向代理统一入口 `/`(前端) + `/api`(后端) + `/uploads`(静态)。

### 14.5 验收标准（对齐 PRD §10.1）
- 前台五大主导航（含二级）+ 搜索 + 双语均可访问并正确展示。
- 后台五大模块可 CRUD；询盘与简历投递均可前台提交、后台查看/处理。
- 产品/新闻/案例/页面内容均支持中英双语录入与展示。
- 接口按 §7/§8 约定返回，参数校验生效。
- 数据模型可落地（`db_init.sql` 与 §5 一致）。
- 测试计划：单元（service 校验）、接口（pytest + httpx 覆盖各端点错误码）、E2E（前台关键路径 + 后台 CRUD）。

---

> 本文档为开发基线；接口/结构变更须同步 `openapi.json` 与本文档版本号，并回写 PRD 变更记录。
