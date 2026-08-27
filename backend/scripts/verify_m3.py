import asyncio, json
import httpx

BASE = 'http://127.0.0.1:8000/api/v1'


async def main():
    async with httpx.AsyncClient(base_url=BASE, timeout=15) as c:
        checks = []

        def ok(name, cond, extra=''):
            checks.append((name, cond, extra))
            print(('PASS' if cond else 'FAIL'), name, extra)

        # 分类树
        r = await c.get('/categories', params={'lang': 'zh'})
        d = r.json()['data']
        ok('categories tree', isinstance(d, list) and len(d) == 8 and 'children' in d[0], f"roots={len(d)}")

        # 品牌
        r = await c.get('/brands', params={'lang': 'zh'})
        d = r.json()['data']
        ok('brands list', len(d) == 2 and 'is_self_owned' in d[0], f"n={len(d)}")

        # 产品分页
        r = await c.get('/products', params={'lang': 'zh', 'page': 1, 'page_size': 10})
        d = r.json()['data']
        ok('products page shape', set(['list', 'total', 'page', 'page_size']) <= set(d), f"total={d['total']}")
        pid = d['list'][0]['id']

        # 推荐产品
        r = await c.get('/products', params={'lang': 'zh', 'recommend': 1, 'page_size': 10})
        d = r.json()['data']
        ok('products recommend', d['total'] >= 1, f"rec={d['total']}")

        # 产品详情 + 规格
        r = await c.get(f'/products/{pid}', params={'lang': 'zh'})
        d = r.json()['data']
        ok('product detail+specs', 'specs' in d and 'gallery_json' in d and isinstance(d['specs'], list), f"specs={len(d['specs'])}")

        # 双语 en
        r = await c.get(f'/products/{pid}', params={'lang': 'en'})
        d = r.json()['data']
        ok('product i18n en', d['name'] != '枢光 X1 Pro 智能手机', f"name_en={d['name']}")

        # 新闻 corp (category_id=1)
        r = await c.get('/news', params={'lang': 'zh', 'category_id': 1})
        d = r.json()['data']
        ok('news corp', d['total'] >= 1, f"n={d['total']}")

        # 案例
        r = await c.get('/cases', params={'lang': 'zh'})
        d = r.json()['data']
        ok('cases list', d['total'] >= 1, f"n={d['total']}")

        # 职位 social
        r = await c.get('/jobs', params={'lang': 'zh', 'type': 'social'})
        d = r.json()['data']
        ok('jobs social', d['total'] >= 1, f"n={d['total']}")

        # 搜索
        r = await c.get('/search', params={'lang': 'zh', 'q': '枢光'})
        d = r.json()['data']
        ok('search 3 groups', set(['products', 'cases', 'news']) <= set(d), f"p={len(d['products'])} c={len(d['cases'])} n={len(d['news'])}")

        # 页面
        r = await c.get('/pages/about', params={'lang': 'zh'})
        d = r.json()['data']
        ok('page about', 'title' in d and 'content' in d, f"title={d.get('title')}")

        # 询盘提交闭环
        r = await c.post('/inquiries', json={'type': 'contact', 'name': '张三', 'phone': '13800138000', 'email': 'z@example.com', 'message': '咨询'})
        ok('inquiry submit', r.json().get('code') == 200 and 'id' in r.json()['data'], f"id={r.json()['data'].get('id')}")

        # 投递闭环：先取真实 job_id（避免硬编码失效），再构造 multipart 投递
        jr = await c.get('/jobs', params={'lang': 'zh', 'type': 'social'})
        real_job_id = jr.json()['data']['list'][0]['id']
        files = {'resume': ('cv.pdf', b'%PDF-1.4 fake', 'application/pdf')}
        data = {'job_id': real_job_id, 'name': '李四', 'phone': '13900139000', 'email': 'l@example.com', 'message': '应聘'}
        r = await c.post('/applications', data=data, files=files)
        ok('application submit', r.json().get('code') == 200 and 'id' in r.json()['data'], f"id={r.json()['data'].get('id')} job_id={real_job_id}")

        # 非法手机号询盘应 422（type 合法，仅 phone 非法）
        r = await c.post('/inquiries', json={'type': 'contact', 'name': 'x', 'phone': '123', 'email': 'a@b.com', 'message': 't'})
        ok('inquiry invalid phone -> 422', r.status_code == 422, f"status={r.status_code}")

        failed = [n for n, c, _ in checks if not c]
        print('\nSUMMARY:', 'ALL PASS' if not failed else f'{len(failed)} FAILED: {failed}')


asyncio.run(main())
