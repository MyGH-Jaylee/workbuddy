"""演示数据种子（开发期可视化验证用，非生产数据）。

- 幂等：仅当对应表为空时才插入；重复运行不会重复写入。
- 内容对齐 prototype-frontend-v2 的演示数据（产品/案例/新闻/职位），便于在 M3 前台直接预览。
- 生产环境由后台 CMS 录入，可随时用 delete 清空这些演示行。
"""
import asyncio
import json

from sqlalchemy import func, select

from app.core.database import AsyncSessionLocal
from app.models import Case, Job, News, Product, ProductSpec

PRODUCTS = [
    dict(category_id=1, brand_id=1, sku='X1P-5G', name_zh='枢光 X1 Pro 智能手机', name_en='Hublit X1 Pro Smartphone',
         model='X1P-5G', summary_zh='旗舰影像与长续航', summary_en='Flagship camera & long battery',
         description_zh='<p>枢光 X1 Pro 搭载旗舰影像系统与 5000mAh 长续航电池。</p>',
         description_en='<p>Hublit X1 Pro packs a flagship camera system and 5000mAh battery.</p>',
         price_ref=3999, is_recommend=1, status=1, gallery_json='[]',
         specs=[('屏幕','Screen','6.7" AMOLED','6.7" AMOLED'),('处理器','Processor','Hublit H1','Hublit H1'),('电池','Battery','5000mAh','5000mAh')]),
    dict(category_id=3, brand_id=1, sku='WS-2', name_zh='枢光 Watch S 智能手表', name_en='Hublit Watch S',
         model='WS-2', summary_zh='健康监测与多日续航', summary_en='Health tracking, multi-day',
         description_zh='<p>枢光 Watch S 支持心率/血氧监测，续航长达 14 天。</p>',
         description_en='<p>Hublit Watch S tracks heart rate/spO2 with up to 14-day battery.</p>',
         price_ref=1299, is_recommend=1, status=1, gallery_json='[]',
         specs=[('屏幕','Screen','1.43" AMOLED','1.43" AMOLED'),('续航','Battery','14 天','14 days'),('传感器','Sensor','心率/血氧','HR/SpO2')]),
    dict(category_id=5, brand_id=1, sku='B3', name_zh='枢光 Buds 3 真无线耳机', name_en='Hublit Buds 3 TWS',
         model='B3', summary_zh='主动降噪与低延迟', summary_en='ANC & low latency',
         description_zh='<p>枢光 Buds 3 支持 -42dB 主动降噪与低延迟游戏模式。</p>',
         description_en='<p>Hublit Buds 3 offers -42dB ANC and low-latency gaming mode.</p>',
         price_ref=499, is_recommend=1, status=1, gallery_json='[]',
         specs=[('降噪','ANC','-42dB','-42dB'),('续航','Battery','30h(盒)','30h(case)'),('蓝牙','Bluetooth','5.3','5.3')]),
    dict(category_id=1, brand_id=2, sku='UT-S9', name_zh='寰宇 Tab S9 高端平板', name_en='Universal Tab S9',
         model='UT-S9', summary_zh='代理 · 高端平板', summary_en='Partner · premium tablet',
         description_zh='<p>寰宇 Tab S9 高端平板，11 英寸屏幕。</p>',
         description_en='<p>Universal Tab S9 premium tablet with 11" display.</p>',
         price_ref=5299, is_recommend=0, status=1, gallery_json='[]',
         specs=[('屏幕','Screen','11"','11"'),('处理器','Processor','Snapdragon 8 Gen2','Snapdragon 8 Gen2'),('电池','Battery','8400mAh','8400mAh')]),
    dict(category_id=6, brand_id=2, sku='UMXK', name_zh='寰宇 无线背光键盘', name_en='Universal Wireless Keyboard',
         model='UMXK', summary_zh='代理 · 无线背光键盘', summary_en='Partner · wireless keyboard',
         description_zh='<p>寰宇 无线背光键盘，自动背光。</p>',
         description_en='<p>Universal wireless backlit keyboard with auto light.</p>',
         price_ref=799, is_recommend=0, status=1, gallery_json='[]',
         specs=[('连接','Connect','蓝牙/USB','BT/USB'),('背光','Backlight','自动','Auto'),('布局','Layout','全尺寸','Full')]),
    dict(category_id=8, brand_id=1, sku='R6', name_zh='枢光 Router AX6000', name_en='Hublit Router AX6000',
         model='R6', summary_zh='Wi-Fi 6 高速路由', summary_en='Wi-Fi 6 high-speed',
         description_zh='<p>枢光 Router AX6000 双频 Wi-Fi 6 高速路由。</p>',
         description_en='<p>Hublit Router AX6000 dual-band Wi-Fi 6 router.</p>',
         price_ref=699, is_recommend=1, status=1, gallery_json='[]',
         specs=[('速率','Speed','6000Mbps','6000Mbps'),('频段','Band','双频','Dual'),('端口','Port','2.5G','2.5G')]),
    dict(category_id=5, brand_id=2, sku='UXM5', name_zh='寰宇 旗舰降噪耳机', name_en='Universal Flagship ANC',
         model='UXM5', summary_zh='代理 · 旗舰降噪', summary_en='Partner · flagship ANC',
         description_zh='<p>寰宇 旗舰头戴式降噪耳机。</p>',
         description_en='<p>Universal flagship over-ear ANC headphones.</p>',
         price_ref=2499, is_recommend=0, status=1, gallery_json='[]',
         specs=[('降噪','ANC','行业领先','Class-leading'),('续航','Battery','30h','30h'),('蓝牙','Bluetooth','5.2','5.2')]),
    dict(category_id=4, brand_id=1, sku='SP1', name_zh='枢光 Smart Plug 智能插座', name_en='Hublit Smart Plug',
         model='SP1', summary_zh='远程控制与能耗统计', summary_en='Remote control & metering',
         description_zh='<p>枢光 Smart Plug 支持远程控制与能耗统计。</p>',
         description_en='<p>Hublit Smart Plug offers remote control & energy metering.</p>',
         price_ref=99, is_recommend=0, status=1, gallery_json='[]',
         specs=[('协议','Protocol','Wi-Fi','Wi-Fi'),('功率','Power','2500W','2500W'),('统计','Metering','能耗','Energy')]),
]

NEWS = [
    dict(category_id=1, title_zh='枢光发布 X1 Pro 旗舰手机', title_en='Hublit launches X1 Pro',
         summary_zh='全新影像系统与长续航。', summary_en='New imaging system & battery.',
         content_zh='<p>枢光正式发布 X1 Pro 旗舰手机，搭载全新影像系统与 5000mAh 长续航电池。</p>',
         content_en='<p>Hublit launched the X1 Pro with a new imaging system and 5000mAh battery.</p>',
         author='枢光公关', published_at='2026-08-20', status=1),
    dict(category_id=1, title_zh='枢光与生态伙伴达成合作', title_en='Hublit partners with ecosystem',
         summary_zh='共建 3C 服务平台。', summary_en='Building a 3C service platform.',
         content_zh='<p>枢光与多家生态伙伴达成合作，共建 3C 服务平台。</p>',
         content_en='<p>Hublit partnered with ecosystem players to build a 3C platform.</p>',
         author='枢光公关', published_at='2026-08-12', status=1),
    dict(category_id=2, title_zh='2026 智能穿戴市场趋势', title_en='2026 Wearables Trend',
         summary_zh='健康与连接成主线。', summary_en='Health & connectivity lead.',
         content_zh='<p>2026 年智能穿戴市场以健康与连接为主线条。</p>',
         content_en='<p>2026 wearables trend centers on health & connectivity.</p>',
         author='行业研究', published_at='2026-08-05', status=1),
    dict(category_id=2, title_zh='AIoT 网关标准化进展', title_en='AIoT Gateway Standard',
         summary_zh='互通协议加速落地。', summary_en='Interop protocols advancing.',
         content_zh='<p>AIoT 网关互通协议加速标准化落地。</p>',
         content_en='<p>AIoT gateway interop protocols are advancing.</p>',
         author='行业研究', published_at='2026-07-28', status=1),
]

CASES = [
    dict(category_id=8, title_zh='智能工厂组网方案', title_en='Smart Factory Network',
         summary_zh='为制造企业部署高可靠工业网络与边缘节点。', summary_en='Reliable industrial network & edge nodes.',
         content_zh='<p>为制造企业部署高可靠工业网络与边缘计算节点，提升产线效率。</p>',
         content_en='<p>Deployed reliable industrial network & edge nodes for manufacturers.</p>',
         tags=json.dumps(['制造','Manufacturing']), author='枢光方案', published_at='2026-08-18', status=1),
    dict(category_id=4, title_zh='零售连锁 IoT 改造', title_en='Retail IoT Upgrade',
         summary_zh='门店智能传感与统一设备管理平台。', summary_en='Store sensing & unified device mgmt.',
         content_zh='<p>为零售连锁提供门店智能传感与统一设备管理平台。</p>',
         content_en='<p>Store sensing & unified device management for retail chains.</p>',
         tags=json.dumps(['零售','Retail']), author='枢光方案', published_at='2026-08-10', status=1),
    dict(category_id=4, title_zh='园区智慧办公', title_en='Campus Smart Office',
         summary_zh='会议、门禁、能耗一体化智慧方案。', summary_en='Meeting, access & energy in one.',
         content_zh='<p>园区智慧办公方案整合会议、门禁与能耗管理。</p>',
         content_en='<p>Campus smart office integrates meeting, access & energy.</p>',
         tags=json.dumps(['办公','Office']), author='枢光方案', published_at='2026-08-02', status=1),
]

JOBS = [
    dict(type='social', title_zh='前端工程师', title_en='Frontend Engineer',
         department='研发部', location_zh='深圳', location_en='Shenzhen',
         description_zh='<p>负责官网与后台前端开发，熟悉 React。</p>',
         description_en='<p>Build frontend for site & admin, React.</p>', status=1, published_at='2026-08-15'),
    dict(type='social', title_zh='硬件测试工程师', title_en='Hardware Test Engineer',
         department='质量部', location_zh='东莞', location_en='Dongguan',
         description_zh='<p>负责 3C 产品硬件测试与品控。</p>',
         description_en='<p>Hardware testing & QC.</p>', status=1, published_at='2026-08-14'),
    dict(type='social', title_zh='海外销售经理', title_en='Overseas Sales Mgr',
         department='销售部', location_zh='上海', location_en='Shanghai',
         description_zh='<p>拓展海外代理与渠道。</p>',
         description_en='<p>Expand overseas channels.</p>', status=1, published_at='2026-08-12'),
    dict(type='campus', title_zh='2026 产品培训生', title_en='2026 Product Trainee',
         department='产品部', location_zh='深圳', location_en='Shenzhen',
         description_zh='<p>面向应届生的产品轮岗培养。</p>',
         description_en='<p>Rotational program for graduates.</p>', status=1, published_at='2026-08-10'),
    dict(type='campus', title_zh='嵌入式软件工程师', title_en='Embedded SW Engineer',
         department='研发部', location_zh='深圳', location_en='Shenzhen',
         description_zh='<p>firmware 开发与调试。</p>',
         description_en='<p>Firmware development & debug.</p>', status=1, published_at='2026-08-08'),
]


async def seed():
    async with AsyncSessionLocal() as db:
        async def cnt(model):
            return (await db.execute(select(func.count()).select_from(model))).scalar_one()

        if await cnt(Product) == 0:
            for p in PRODUCTS:
                specs = p.pop('specs')
                prod = Product(**p)
                prod.specs = [
                    ProductSpec(name_zh=s[0], name_en=s[1], value_zh=s[2], value_en=s[3]) for s in specs
                ]
                db.add(prod)
            print('products: inserted', len(PRODUCTS))

        if await cnt(News) == 0:
            for n in NEWS:
                db.add(News(**n))
            print('news: inserted', len(NEWS))

        if await cnt(Case) == 0:
            for c in CASES:
                db.add(Case(**c))
            print('cases: inserted', len(CASES))

        if await cnt(Job) == 0:
            for j in JOBS:
                db.add(Job(**j))
            print('jobs: inserted', len(JOBS))

        await db.commit()
    print('demo seed done.')


if __name__ == '__main__':
    asyncio.run(seed())
