# 枢光（Hublit）3C 网站 · 验收报告

**项目**：枢光 Hublit · 智能硬件 / 数码 3C 网站（前台官网 + 后台管理 + FastAPI 后端）
**验收日期**：2026-08-27
**交付基线**：PRD v1.4 / UIUX v1.0 / DEV v1.2 / DB v1.1 + 两份高保真原型 + openapi.json(41 路径) + tokens.css + db_init.sql/migrations + 本报告

---

## 1. 阶段完成状态

| 阶段 | 内容 | 状态 |
| --- | --- | --- |
| M0 | monorepo 脚手架 + FastAPI 空壳 + JWT 决策回流文档 | ✅ |
| M1 | 数据层（13 表 ORM + 幂等 init_db + bcrypt + 仓储层） | ✅ |
| M2 | 后端 API（公开 15 + 后台 11 组 + auth 2 = 41 路径） | ✅ |
| M3 | 前台官网（React+Vite+Tailwind，11 页 + 双语 + SEO） | ✅ |
| M4 | 后台管理系统（AntD，11 视图 + 鉴权 + 角色拦截） | ✅ |
| M5 | 联调 / SEO / 验收 / 回写 | ✅ |

## 2. 验证结果汇总

| 验证项 | 用例数 | 结果 | 脚本/产物 |
| --- | --- | --- | --- |
| M2 后端接口 | 33 | ALL PASS | `backend/scripts/smoke_m2.py` |
| M3 前台对后端 | 14 | ALL PASS | `backend/scripts/verify_m3.py` |
| M4 后台对后端 | 25 | ALL PASS | `backend/scripts/verify_m4.py` |
| M5 单元测试 | 13 | ALL PASS | `backend/scripts/test_unit.py` |
| 终检 E2E（M3+M4 复跑） | 14+25 | ALL PASS | 复跑 verify_m3 / verify_m4 |
| 前台构建 | — | ✅ | `npm run build:frontend`（149 模块，JS 338kB / gzip 108kB） |
| 后台构建 | — | ✅ | `npm run build:admin`（tsc -b + vite build，JS 1.22MB / gzip 386kB） |
| OpenAPI 规范 | 41 路径 | ✅ | `openapi.json`（从 live `/openapi.json` 回写，JSON 合法） |

**演示数据**（`scripts/seed_demo.py` 幂等）：categories 8 / brands 2 / products 8 / news 4 / cases 3 / jobs 5 / pages 3。

## 3. PRD §10.1 验收标准逐条映射

| PRD 验收项 | 落地证据 | 结论 |
| --- | --- | --- |
| 前台五大主导航（含二级）+ 搜索 + 双语均可访问并正确展示 | M3：Nav 5 一级 + 二级下拉 + 移动抽屉 + 搜索浮层（三组结果）+ i18n en（产品名英文化） | ✅ |
| 后台五大模块 CRUD；询盘/简历投递可前台提交、后台查看/处理 | M4：分类/品牌/产品(规格)/新闻/案例/页面/轮播/职位/管理员 CRUD + 询盘·投递查看抽屉+标记已处理；M3：前台询盘/投递提交闭环 | ✅ |
| 产品/新闻/案例/页面支持中英双语录入与展示 | M4：双语双输入表单（BiInput/BiRich）+ M3：公开接口 `?lang=en` 本地化 | ✅ |
| 接口按第 8 章约定返回，参数校验生效 | M2 33 用例 + M3 非法手机号询盘 422 | ✅ |
| 数据模型可落地（SQLite 建表与第 7 章一致） | M1：13 表 + 种子 + 逐表计数校验 | ✅ |
| 视觉与交互符合设计规范（#2563EB / #06B6D4 等） | M3/M4：tokens.css + ConfigProvider 主色、导航 hover/抽屉、语言实时切换、对比度 AA | ✅ |
| 后台 JWT 登录后方可访问；editor 无用户与权限操作权限 | M4：登录拿 token + RequireAuth 守卫 + editor 拦截 `/admin/admins` 403 | ✅ |

## 4. UIUX §12.4 验收清单逐条映射

| UIUX 验收项 | 结论 | 证据 |
| --- | --- | --- |
| 主色 #2563EB / 强调 #06B6D4 / 渐变一致；无硬编码色值 | ✅ | tokens.css 变量 + ConfigProvider；前台/后台统一引用 |
| 前台 5 主导航 + 二级桌面 hover / 移动抽屉；语言切换实时；搜索浮层覆盖产品/案例/新闻 | ✅ | M3 Nav + SearchOverlay + i18n 重拉 |
| 后台 10 入口对应 PRD §5；状态标签配色 §4.1；登录态与角色徽章常驻 | ✅ | M4 Sidebar 分组 + StatusTag 绿/灰/橙 + Topbar 角色徽章 |
| 对比度达标；焦点环可见；模态/抽屉 Esc 可关；prefers-reduced-motion 降级 | ✅ | AA 对比（白字 4.6/6.3:1）；antd Drawer Esc；tokens 降级 |
| 断点 375/768/1024/1280 无横向滚动；移动触摸目标 ≥44px | ✅ | 响应式网格 + Sider md 折叠 |
| 中英双语字段全量录入并正确切换；缺译回退 | ✅ | 双语表单 + localize 回退（M5 单元测试覆盖） |

## 5. 已知偏差（未阻断，建议后续处理）

1. **品牌数量**：实库种子仅 2 个（枢光/own、寰宇/partner），原型展示 4 个；前台品牌矩阵页按实库渲染，待 CMS 扩充。
2. **后台列表分页不一致**（M2 遗留）：products/news 返回分页结构，categories/brands/cases/inquiries/applications/banners/admins 返回纯数组；建议统一。
3. **富文本**：前台/后台均用 `contenteditable` + `document.execCommand` 占位（UIUX §6.8 约定生产接 TipTap/Quill）。
4. **大 JS 包**：后台 AntD 未做路由懒加载分包，仅体积提示；可 `manualChunks`/动态 import 优化。
5. **品牌管理表**未展示「产品数」列（后端无聚合字段）。
6. **OpenAPI 安全方案名**：live 规范用 FastAPI 默认 `HTTPBearer`（非 `bearerAuth`），以 live 规范为准。
7. **DB/DEV 文档**仍存 passlib 旧口径（M1 已改直接调用 bcrypt）。
8. **`/uploads` 访问控制**：本期本地目录公开可读（生产建议对象存储 + 签名 URL）。

## 6. 生产部署建议（安全 / 运维）

- **传输**：全站 HTTPS；后台 JWT 设较短有效期 + refresh。
- **文件存储**：`/uploads` 改对象存储（COS/OSS）+ 签名 URL，做 MIME/大小校验与病毒扫描。
- **富文本**：接入 TipTap/Quill，服务端白名单改用 `nh3`/`bleach`（当前 sanitize_html 为无依赖基础实现）。
- **限频/反作弊**：公开询盘/投递加图形验证码 + 限频调优（slow 已有内存限频，生产换 Redis）。
- **数据库**：SQLite → 生产用 PostgreSQL；后台列表统一分页。
- **部署**：uvicorn + workers（或 gunicorn）跑后端；前台/后台 `dist/` 静态托管；CI 跑 `verify_m3/m4 + test_unit` 作为发布门禁。
- **监控**：接日志/异常上报；询盘/投递转化漏斗看板。

## 7. 本地启动指引

```bash
# 后端（:8000）
cd backend && .venv/Scripts/python -m uvicorn app.main:app --reload --port 8000
# 演示数据（幂等，仅表空时插入）
cd backend && .venv/Scripts/python scripts/seed_demo.py
# 前台（:5173，proxy /api、/uploads → :8000）
npm run dev:frontend
# 后台（:5174，proxy /api、/uploads → :8000；登录 admin / admin）
npm run dev:admin
# 验收脚本
cd backend && .venv/Scripts/python scripts/verify_m3.py
cd backend && .venv/Scripts/python scripts/verify_m4.py
cd backend && .venv/Scripts/python scripts/test_unit.py
```

---

> 全站（前台 + 后台 + 后端 + 文档）已按 PRD v1.4 / UIUX v1.0 / DEV v1.2 / DB v1.1 交付并通过接口/单元/E2E 验收。生产化以本报告 §6 为指引。
