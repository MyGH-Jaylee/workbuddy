"""M2 端到端冒烟测试（同步，针对真实运行的 uvicorn 服务）。

通过 BASE_URL 环境变量指定服务地址（默认 http://127.0.0.1:8011）。
用例覆盖 health/login/公开列表/详情/搜索/投递/后台 CRUD/鉴权/校验/上传/双语。
运行：PYTHONPATH=. python scripts/smoke_m2.py
"""
import io
import os
import sys

import httpx

BASE_URL = os.environ.get("BASE_URL", "http://127.0.0.1:8011").rstrip("/")
BASE = "/api/v1"
failures = []
passed = 0


def check(name: str, cond: bool, detail: str = ""):
    global passed
    if cond:
        passed += 1
        print(f"  PASS  {name}")
    else:
        failures.append(name)
        print(f"  FAIL  {name}  :: {detail}")


def run():
    with httpx.Client(base_url=BASE_URL, timeout=20) as c:

        # 1) health
        r = c.get(f"{BASE}/health")
        check("health", r.status_code == 200 and r.json()["data"]["status"] == "up", r.text)

        # 2) login 正确
        r = c.post(f"{BASE}/admin/login", json={"username": "admin", "password": "admin"})
        check("login ok", r.status_code == 200 and "token" in r.json().get("data", {}), r.text)
        token = r.json()["data"]["token"]
        headers = {"Authorization": f"Bearer {token}"}

        # 3) login 错误口令
        r = c.post(f"{BASE}/admin/login", json={"username": "admin", "password": "wrong"})
        check("login wrong pwd -> 401", r.status_code == 401, r.text)

        # 4) me 带 token
        r = c.get(f"{BASE}/admin/me", headers=headers)
        check("me with token", r.status_code == 200 and r.json()["data"]["role"] == "superadmin", r.text)

        # 5) me 无 token
        r = c.get(f"{BASE}/admin/me")
        check("me no token -> 401", r.status_code == 401, r.text)

        # 6) 公开列表
        for path in ["/banners", "/categories", "/brands", "/products", "/news", "/cases", "/jobs"]:
            r = c.get(f"{BASE}{path}")
            check(f"public list {path}", r.status_code == 200 and r.json()["code"] == 200, r.text)

        # 7) categories 含 8 种子（均为顶级分类，接口只返回 root）
        r = c.get(f"{BASE}/categories")
        cats = r.json()["data"]
        check("categories seed=8", isinstance(cats, list) and len(cats) == 8, f"got {len(cats) if isinstance(cats, list) else type(cats)}")

        # 8) 产品详情不存在 -> 404
        r = c.get(f"{BASE}/products/999999")
        check("product detail 404", r.status_code == 404, r.text)

        # 9) 搜索（返回 {products, cases, news}；种子无内容时为空列表属正常）
        r = c.get(f"{BASE}/search", params={"q": "测试"})
        d = r.json()["data"]
        check("search", r.status_code == 200
              and isinstance(d, dict) and "products" in d and "cases" in d and "news" in d, r.text)

        # 10) inquiry 合法
        r = c.post(f"{BASE}/inquiries", json={
            "type": "contact", "name": "张三", "phone": "13800138000",
            "email": "zhang@example.com", "message": "咨询合作"})
        check("inquiry create", r.status_code == 200 and r.json()["code"] == 200, r.text)

        # 11) inquiry 非法手机号 -> 422
        r = c.post(f"{BASE}/inquiries", json={
            "type": "contact", "name": "李四", "phone": "123",
            "email": "li@example.com", "message": "x"})
        check("inquiry bad phone -> 422", r.status_code == 422, r.text)

        # 12) 先建一个职位（种子 jobs 为空），供投递用例使用
        r = c.post(f"{BASE}/admin/jobs", headers=headers, json={
            "type": "social", "title_zh": "测试岗位", "title_en": "Test Job",
            "department": "研发", "status": 1})
        check("admin create job", r.status_code == 200 and r.json()["code"] == 200, r.text)
        job_id = r.json()["data"]["id"]

        # 13) application 带简历文件（字段名 resume 对应 File(...)；仅允许 pdf/doc/docx）
        files = {"resume": ("resume.pdf", io.BytesIO(b"%PDF-1.4 fake resume content"), "application/pdf")}
        data = {"job_id": job_id, "name": "王五", "phone": "13900139000",
                "email": "wang@example.com", "message": "应聘"}
        r = c.post(f"{BASE}/applications", files=files, data=data)
        check("application create", r.status_code == 200 and r.json()["code"] == 200, r.text)

        # 13) 后台创建分类（slug 必填）
        r = c.post(f"{BASE}/admin/categories", headers=headers, json={
            "name_zh": "测试分类", "name_en": "Test Cat", "slug": "test-cat", "sort_order": 99})
        check("admin create category", r.status_code == 200 and r.json()["code"] == 200, r.text)
        cat_id = r.json()["data"]["id"]

        # 14) 后台创建品牌
        r = c.post(f"{BASE}/admin/brands", headers=headers, json={
            "name_zh": "测试品牌", "name_en": "TestBrand", "sort_order": 1})
        check("admin create brand", r.status_code == 200, r.text)
        brand_id = r.json()["data"]["id"]

        # 15) 后台创建产品（含规格）
        r = c.post(f"{BASE}/admin/products", headers=headers, json={
            "category_id": cat_id, "brand_id": brand_id, "name_zh": "测试产品",
            "name_en": "Test Product", "model": "TP-1", "status": 1,
            "price_ref": 1999.0,
            "specs": [{"name_zh": "尺寸", "name_en": "Size",
                       "value_zh": "10cm", "value_en": "10cm"}]})
        check("admin create product", r.status_code == 200 and r.json()["code"] == 200, r.text)
        prod_id = r.json()["data"]["id"]

        # 16) 公开产品详情可查刚建产品（公开接口返回本地化 name，非 name_zh）
        r = c.get(f"{BASE}/products/{prod_id}")
        check("product detail public", r.status_code == 200
              and r.json()["data"]["name"] == "测试产品", r.text)
        # 16b) 双语：?lang=en 返回英文名
        r = c.get(f"{BASE}/products/{prod_id}", params={"lang": "en"})
        check("product detail lang=en", r.status_code == 200
              and r.json()["data"]["name"] == "Test Product", r.text)

        # 17) 产品详情含规格
        r = c.get(f"{BASE}/products/{prod_id}")
        specs = r.json()["data"].get("specs", [])
        check("product has specs", isinstance(specs, list) and len(specs) >= 1, r.text)

        # 18) 后台更新产品
        r = c.put(f"{BASE}/admin/products/{prod_id}", headers=headers, json={"price_ref": 2999.0})
        check("admin update product", r.status_code == 200
              and r.json()["data"]["price_ref"] == 2999.0, r.text)

        # 19) 后台删除产品
        r = c.delete(f"{BASE}/admin/products/{prod_id}", headers=headers)
        check("admin delete product", r.status_code == 200 and r.json()["code"] == 200, r.text)

        # 20) 后台列表 inquiries（返回 ok([...]) 列表结构）
        r = c.get(f"{BASE}/admin/inquiries", headers=headers)
        items = r.json()["data"]
        check("admin list inquiries", r.status_code == 200
              and isinstance(items, list) and len(items) >= 1, r.text)

        # 21) 后台处理 inquiry 状态
        inq_id = items[0]["id"]
        r = c.put(f"{BASE}/admin/inquiries/{inq_id}", headers=headers,
                  json={"status": 1, "note": "已联系"})
        check("admin handle inquiry", r.status_code == 200
              and r.json()["data"]["status"] == 1, r.text)

        # 22) editor 角色不可创建 admin
        r = c.post(f"{BASE}/admin/admins", headers=headers, json={
            "username": "editor1", "password": "editor123", "role": "editor"})
        check("admin create editor", r.status_code == 200, r.text)
        r = c.post(f"{BASE}/admin/login", json={"username": "editor1", "password": "editor123"})
        etoken = r.json()["data"]["token"]
        eheaders = {"Authorization": f"Bearer {etoken}"}
        r = c.post(f"{BASE}/admin/admins", headers=eheaders, json={
            "username": "editor2", "password": "x123456", "role": "editor"})
        check("editor create admin -> 403", r.status_code == 403, r.text)

        # 23) 上传图片
        files = {"file": ("a.png", io.BytesIO(b"\x89PNG\r\n\x1a\n fake"), "image/png")}
        r = c.post(f"{BASE}/admin/upload", headers=headers, files=files)
        check("admin upload", r.status_code == 200
              and "url" in r.json().get("data", {}), r.text)

        # 24) 双语字段：?lang=en
        r = c.get(f"{BASE}/categories", params={"lang": "en"})
        check("bilingual lang=en", r.status_code == 200, r.text)

        # 清理：删除测试期间创建的孤立资源，保证可重复运行
        try:
            if "cat_id" in dir() and cat_id:
                c.delete(f"{BASE}/admin/categories/{cat_id}", headers=headers)
            if "brand_id" in dir() and brand_id:
                c.delete(f"{BASE}/admin/brands/{brand_id}", headers=headers)
            if "job_id" in dir() and job_id:
                c.delete(f"{BASE}/admin/jobs/{job_id}", headers=headers)
            # editor1 账号清理（按用户名定位；admins 列表返回 ok([...]) 数组）
            lst = c.get(f"{BASE}/admin/admins", headers=headers).json()["data"]
            for a in lst:
                if a["username"] == "editor1":
                    c.delete(f"{BASE}/admin/admins/{a['id']}", headers=headers)
                    break
        except Exception as e:  # noqa: BLE001
            print(f"  WARN  cleanup error: {e}")

    print(f"\nTOTAL PASSED={passed}  FAILURES={len(failures)}")
    if failures:
        print("FAILED:", failures)
        sys.exit(1)
    print("ALL SMOKE TESTS PASSED")


if __name__ == "__main__":
    run()
