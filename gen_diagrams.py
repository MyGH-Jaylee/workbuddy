# -*- coding: utf-8 -*-
"""生成枢光 Hublit 技术文档三张 SVG 图（diagram-builder 规范）。
遵循：viewBox 宽 680；<style> 复用类；箭头 marker 朝右 + orient=auto；中文 sans-serif；品牌色。
"""
import os

OUT = os.path.dirname(os.path.abspath(__file__))

# ---------- 通用样式 ----------
STYLE = """
  svg { font-family: sans-serif; }
  .bg { fill:#ffffff; }
  .title { font-size:15px; font-weight:700; fill:#0F172A; }
  .legend { font-size:10px; fill:#475569; }
  .domA { fill:#2563EB; }   /* 产品域 */
  .domB { fill:#06B6D4; }   /* 内容域 */
  .domC { fill:#7C3AED; }   /* 招聘/系统域 */
  .hdtext { fill:#ffffff; font-size:11px; font-weight:700; }
  .fld { fill:#334155; font-size:9.5px; }
  .pk  { fill:#9333EA; font-weight:700; }
  .fk  { fill:#0891B2; font-weight:700; }
  .edge { fill:none; stroke:#64748B; stroke-width:1.6; }
  .elabel { fill:#475569; font-size:9px; font-weight:600; }
  .grpbox { fill:#F8FAFC; stroke:#CBD5E1; stroke-width:1.2; }
  .grptitle { fill:#0F172A; font-size:11px; font-weight:700; }
  .chip { fill:#EFF6FF; stroke:#2563EB; stroke-width:1; }
  .chipt { fill:#1E3A8A; font-size:9.5px; }
  .extbox { fill:#ECFDF5; stroke:#059669; stroke-width:1.2; }
  .extt { fill:#065F46; font-size:10px; font-weight:700; }
  .layer { fill:#F1F5F9; stroke:#94A3B8; stroke-width:1.4; }
  .layert { fill:#0F172A; font-size:11px; font-weight:700; }
  .sub { fill:#475569; font-size:9.5px; }
"""

ARROW = ('<defs><marker id="ah" markerWidth="10" markerHeight="10" refX="8" refY="3" '
         'orient="auto" markerUnits="userSpaceOnUse">'
         '<path d="M0,0 L8,3 L0,6 Z" fill="#64748B"/></marker>'
         '<marker id="ahb" markerWidth="10" markerHeight="10" refX="8" refY="3" '
         'orient="auto" markerUnits="userSpaceOnUse">'
         '<path d="M0,0 L8,3 L0,6 Z" fill="#0891B2"/></marker></defs>')

W = 680
BOX_W = 196
COL_X = [18, 230, 442]
ROW_Y = [20, 140, 260, 380, 500]
BOX_H = 112
HEADER_H = 22

# entity: (table, domain, fields, (col,row))
ENT = {
 'categories':     ('categories', 'A', ['PK id','slug','name_zh / name_en','parent_id','is_active'], (0,0)),
 'brands':         ('brands', 'A', ['PK id','name_zh / name_en','logo_url','is_self_owned'], (0,1)),
 'products':       ('products', 'A', ['PK id','FK category_id','FK brand_id','name_zh / sku','price_ref / status'], (0,2)),
 'product_specs':  ('product_specs', 'A', ['PK id','FK product_id','name_zh','value_zh'], (0,3)),
 'inquiries':      ('inquiries', 'A', ['PK id','type','name / phone','FK product_id?','status'], (0,4)),
 'news_categories':('news_categories', 'B', ['PK id','slug','name_zh / name_en'], (1,0)),
 'news':           ('news', 'B', ['PK id','FK category_id','title_zh','status'], (1,1)),
 'cases':          ('cases', 'B', ['PK id','title_zh','tags','status'], (1,2)),
 'pages':          ('pages', 'B', ['PK id','slug (about/brand/contact)','title_zh','content_zh'], (1,3)),
 'banners':        ('banners', 'B', ['PK id','title','image_url','sort_order / is_active'], (1,4)),
 'jobs':           ('jobs', 'C', ['PK id','type: social/campus','title_zh','status'], (2,0)),
 'applications':   ('applications', 'C', ['PK id','FK job_id','name / phone','resume_url','status'], (2,1)),
 'admins':         ('admins', 'C', ['PK id','username','password_hash','role / status'], (2,2)),
}
POS = {k: (COL_X[c], ROW_Y[r]) for k,(tbl,d,fields,(c,r)) in ENT.items()}

def dom_class(d): return {'A':'domA','B':'domB','C':'domC'}[d]

def er_box(k):
    tbl,d,fields,(c,r) = ENT[k]
    x,y = POS[k]
    s = [f'<g>']
    s.append(f'<rect class="bg" x="{x-2}" y="{y-2}" width="{BOX_W+4}" height="{BOX_H+4}" rx="8" stroke="#E2E8F0"/>')
    s.append(f'<rect x="{x}" y="{y}" width="{BOX_W}" height="{HEADER_H}" rx="7" class="{dom_class(d)}"/>')
    s.append(f'<text class="hdtext" x="{x+BOX_W/2}" y="{y+15}" text-anchor="middle">{tbl}</text>')
    ty = y + HEADER_H + 13
    for f in fields:
        cls = 'pk' if f.startswith('PK') else ('fk' if f.startswith('FK') else 'fld')
        s.append(f'<text class="{cls}" x="{x+10}" y="{ty}">{f}</text>')
        ty += 15
    s.append('</g>')
    return ''.join(s)

# relationships: (from, to, label, path)
REL = [
 ('categories','products','分类包含 1—N', 'M116,76 H8 V316 H116'),
 ('brands','products','品牌拥有 1—N', 'M116,252 V260'),
 ('products','product_specs','含规格 1—N', 'M116,372 V380'),
 ('products','inquiries','被咨询(可选) 1—N', 'M214,316 H224 V556 H214'),
 ('news_categories','news','分类归属 1—N', 'M328,72 V140'),
 ('jobs','applications','收到投递 1—N', 'M540,72 V140'),
]
REL_LABEL_POS = {
 ('categories','products'):(14,200),
 ('brands','products'):(122,258),
 ('products','product_specs'):(122,378),
 ('products','inquiries'):(228,438),
 ('news_categories','news'):(334,108),
 ('jobs','applications'):(546,108),
}

def er_svg():
    H = 700
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">',
             f'<style>{STYLE}</style>', ARROW,
             f'<text class="title" x="18" y="14">图 5-1　数据库 E-R 图（枢光 Hublit · 13 张表）</text>']
    for k in ENT: parts.append(er_box(k))
    for f,t,lab,path in REL:
        parts.append(f'<path class="edge" d="{path}" marker-end="url(#ah)"/>')
        lx,ly = REL_LABEL_POS[(f,t)]
        parts.append(f'<rect class="bg" x="{lx-2}" y="{ly-9}" width="78" height="12" rx="3"/>')
        parts.append(f'<text class="elabel" x="{lx+2}" y="{ly}">{lab}</text>')
    # legend
    ly0 = 628
    parts.append(f'<rect class="grpbox" x="18" y="{ly0}" width="644" height="58" rx="8"/>')
    parts.append(f'<text class="grptitle" x="28" y="{ly0+16}">图例</text>')
    parts.append(f'<rect x="28" y="{ly0+26}" width="12" height="10" rx="2" class="domA"/><text class="legend" x="44" y="{ly0+35}">产品域</text>')
    parts.append(f'<rect x="110" y="{ly0+26}" width="12" height="10" rx="2" class="domB"/><text class="legend" x="126" y="{ly0+35}">内容域</text>')
    parts.append(f'<rect x="196" y="{ly0+26}" width="12" height="10" rx="2" class="domC"/><text class="legend" x="212" y="{ly0+35}">招聘/系统域</text>')
    parts.append(f'<text class="legend" x="320" y="{ly0+27}">PK=主键　FK=外键　?=可空</text>')
    parts.append(f'<text class="legend" x="320" y="{ly0+42}">外键：products.category_id / brand_id · news.category_id · applications.job_id · inquiries.product_id(可选)</text>')
    parts.append('</svg>')
    return ''.join(parts)

# ---------------- 前台模块图 ----------------
def frontend_svg():
    H = 560
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">',
             f'<style>{STYLE}</style>', ARROW,
             f'<text class="title" x="18" y="14">图 2-2　前台系统模块图（企业官网 SPA）</text>']
    # outer container
    parts.append(f'<rect class="grpbox" x="18" y="24" width="470" height="500" rx="10"/>')
    parts.append(f'<text class="grptitle" x="30" y="42">前台官网 SPA　React 18 + Vite + Tailwind + TypeScript</text>')
    groups = [
      ('全局框架', 30, 52, [
        '顶部导航（5 项 + 二级下拉）','语言切换（中 / EN）','全站搜索浮层','页脚（版权 / 备案）']),
      ('内容展示', 30, 168, [
        '首页（Hero / 推荐）','产品中心（筛选 / 排序）','产品详情（规格 / 图集）','新案例展示','新闻（企业 / 行业）']),
      ('转化 / 留资', 30, 320, [
        '招聘入口（社招 / 校招）','职位详情 + 在线投递（简历上传）','联系我们（询盘表单）']),
      ('基础设施', 30, 430, [
        '路由 React Router','状态 Zustand','i18n react-i18next','API Client（axios）']),
    ]
    for title,gx,gy,items in groups:
        parts.append(f'<text class="layert" x="{gx}" y="{gy+14}">▸ {title}</text>')
        iy = gy + 30
        for it in items:
            parts.append(f'<rect class="chip" x="{gx}" y="{iy}" width="430" height="20" rx="5"/>')
            parts.append(f'<text class="chipt" x="{gx+8}" y="{iy+14}">{it}</text>')
            iy += 24
    # external backend
    parts.append(f'<rect class="extbox" x="510" y="250" width="152" height="80" rx="8"/>')
    parts.append(f'<text class="extt" x="586" y="276" text-anchor="middle">FastAPI 后端</text>')
    parts.append(f'<text class="extt" x="586" y="294" text-anchor="middle">/api/v1</text>')
    parts.append(f'<text class="extt" x="586" y="312" text-anchor="middle">HTTPS + JSON</text>')
    parts.append(f'<path class="edge" d="M488,290 H508" marker-end="url(#ah)"/>')
    parts.append(f'<text class="elabel" x="492" y="284">调用</text>')
    parts.append('</svg>')
    return ''.join(parts)

# ---------------- 后台模块图 ----------------
def backend_svg():
    H = 560
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">',
             f'<style>{STYLE}</style>', ARROW,
             f'<text class="title" x="18" y="14">图 2-3　后台系统模块图（管理系统）</text>']
    layers = [
      ('接口层（FastAPI Router）', 24, [
        ('公开 API  /api/v1', 'banners · categories · brands · products · news · cases · search · inquiries · jobs · applications · pages'),
        ('管理 API  /api/v1/admin（JWT 中间件预留）', 'categories · brands · products · news · cases · pages · banners · inquiries · jobs · applications · admins · upload')]),
      ('服务层（services）', 200, [
        ('业务逻辑', '校验 / 搜索聚合 / 文件落盘 / 双语字段解析 / 分页'),]),
      ('数据访问层（models · SQLAlchemy 2.0）', 320, [
        ('ORM 映射', '13 张表 ORM + 关系（FK）'),]),
      ('数据层', 440, [
        ('SQLite  hublit.db', 'uploads/ 静态资源（图片 + 简历，生产预留对象存储）'),]),
    ]
    for title,gy,subs in layers:
        parts.append(f'<rect class="layer" x="18" y="{gy}" width="644" height="64" rx="8"/>')
        parts.append(f'<text class="layert" x="30" y="{gy+18}">{title}</text>')
        iy = gy + 34
        for sub,desc in subs:
            parts.append(f'<rect class="chip" x="30" y="{iy}" width="618" height="20" rx="5"/>')
            parts.append(f'<text class="chipt" x="38" y="{iy+14}"><tspan font-weight="700">{sub}</tspan>　{desc}</text>')
            iy += 24
    # arrows between layers
    for gy in (88,208,328,448):
        parts.append(f'<path class="edge" d="M350,{gy} V{gy+8}" marker-end="url(#ah)"/>')
    parts.append('</svg>')
    return ''.join(parts)

for name,fn in [('er_枢光Hublit.svg', er_svg),
                ('arch_frontend.svg', frontend_svg),
                ('arch_backend.svg', backend_svg)]:
    p = os.path.join(OUT, name)
    with open(p, 'w', encoding='utf-8') as f:
        f.write(fn())
    print('written', name, os.path.getsize(p), 'bytes')
