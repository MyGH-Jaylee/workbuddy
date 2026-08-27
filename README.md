# 枢光（Hublit）智能硬件 / 数码 3C 网站 · 项目交付总览

> 项目名称：**枢光（Hublit）** ｜ 定位：智能硬件 / 数码 3C 企业官网 + 后台管理系统
> 技术栈：前端 **React + Vite + TypeScript**；后端 **FastAPI + Pydantic v2 + SQLAlchemy 2.0**；数据库 **SQLite**（兼容 PostgreSQL）
> slogan：万物之中枢，连接以光

本目录为「需求 → 开发 → 数据 → 设计」四文档闭环 + 原型 + 可执行交付物的统一索引。

## 一、文档体系（建议阅读顺序）

| 顺序 | 文件 | 版本 | 类型 | 说明 |
| --- | --- | --- | --- | --- |
| 1 | `PRD_枢光Hublit_3C网站.md` | v1.2 | 需求文档 | 业务背景、前台 5 大栏目 + 二级导航、后台 5 模块、角色权限、数据模型摘要、API 概览、非功能需求、风险项 |
| 2 | `UIUX_枢光Hublit_3C网站.md` | v1.0 | 设计文档 | 设计目标、品牌识别、Design Tokens（色彩/字体/间距/圆角/图标/动效）、前台 11 视图、后台 11 视图、交互/无障碍/响应式/多语言规范 |
| 3 | `DEV_枢光Hublit_3C网站.md` | v1.2 | 开发技术文档 | 技术决策、架构图（图 2-1/2-2/2-3）、目录结构、数据库、全量接口设计、前后台实现指引、联调、任务拆解、安全/性能/SEO/验收 |
| 4 | `DB_枢光Hublit_3C网站.md` | v1.1 | 数据库设计文档 | E-R 图、13 张表数据字典、建表 SQL、索引与约束、种子与枚举、迁移扩展 |

## 二、可执行交付物

| 文件 | 用途 |
| --- | --- |
| `db_init.sql` | 一次性建库脚本（13 表 DDL + 索引 + 外键 + 种子），与 `DB_枢光Hublit_3C网站.md` 第 5 章一致 |
| `migrations/001_schema.sql` | 版本化 Schema 迁移（建表 + 索引 + 外键），`IF NOT EXISTS` 幂等 |
| `migrations/002_seed.sql` | 版本化种子迁移（8 分类 / 2 新闻分类 / 品牌 / superadmin / 单页），`INSERT OR IGNORE` 幂等 |
| `migrations/README.md` | 迁移执行顺序、幂等说明、方言提示、回滚约定 |
| `openapi.json` | OpenAPI 3.0 接口契约（覆盖 PRD §8 全部端点），供前后端对接与代码生成 |
| `tokens.css` | 设计变量（色彩/字体/阴影/圆角/层级/动效），供 React 直接引用，对齐 UI/UX 文档第 4 章 |

## 三、原型与设计图

| 文件 | 说明 |
| --- | --- |
| `prototype-frontend-v2.html` | 前台官网高保真原型：5 项主导航 + 二级、首页/产品中心/详情/案例/新闻/招聘+投递/关于我们/联系询盘、搜索浮层、中英双语、移动端抽屉 |
| `prototype-admin-v2.html` | 后台管理高保真原型：侧边栏 10 模块、数据表格 + 新增抽屉表单 + 询盘/投递详情抽屉 + 富文本占位 + 上传区、中英双语 |
| `prototype_枢光Hublit_导航.html` | 早期导航原型（顶部导航演示） |
| `er_枢光Hublit.svg` | DEV 文档图 5-1 数据库 E-R 图 |
| `er_db_枢光Hublit.svg` | DB 文档图 3-1 数据库 E-R 图（与数据字典同步） |
| `arch_overview.svg` | DEV 文档图 2-1 总体架构图 |
| `arch_frontend.svg` | DEV 文档图 2-2 前台系统模块图 |
| `arch_backend.svg` | DEV 文档图 2-3 后台系统模块图 |

## 四、本地快速起库

```bash
# 方式一：一次性建库
sqlite3 hublit.db < db_init.sql

# 方式二：版本化迁移
sqlite3 hublit.db < migrations/001_schema.sql
sqlite3 hublit.db < migrations/002_seed.sql
```

## 五、关键约定速记

- **双语**：用户可见文案字段带 `_zh` / `_en`；后端按 `?lang=` 返回对应语言（UI 文案用 i18n，业务数据按字段）。
- **公开提交防刷**：询盘 / 简历投递需频率限制 + 验证码（PRD §11、DEV §14）。
- **鉴权现状**：本期后台**无登录鉴权**（PRD 风险项）；所有 `/api/v1/admin` 预留 JWT 中间件接管位，生产必须补。
- **外键生效**：`PRAGMA foreign_keys = ON` 为连接级，FastAPI/SQLAlchemy 须每次建连启用（DB §2.9）。
- **updated_at**：SQLite 不支持 `ON UPDATE`，须应用层 / ORM（`onupdate=func.now()`）或触发器维护（DB §2.10）。
- **文件**：图片 + 简历落 `uploads/`，生产建议对象存储；简历限制类型/大小。

## 六、文档一致性

- PRD §7 / DEV §5 / DB §4 三处表结构、字段、枚举完全一致。
- `db_init.sql` 与 `DB_枢光Hublit_3C网站.md` 第 5 章、三张 E-R/SVG 图的外键关系一致。
- `openapi.json` 覆盖 PRD §8 全部 23 个端点。
