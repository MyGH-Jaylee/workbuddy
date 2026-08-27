"""录入若干演示轮播图（POST /admin/banners，image_url 留空 → 前端渐变占位）。幂等：按标题跳过已存在。"""
import asyncio

import httpx

BASE = "http://127.0.0.1:8000/api/v1"

BANNERS = [
    {"title": "新品发布 · 枢光 X1 Pro 智能手机", "link_url": "/products/2", "sort_order": 1, "is_active": 1},
    {"title": "寰宇科技 · 代理品牌专区", "link_url": "/products", "sort_order": 2, "is_active": 1},
    {"title": "智慧办公 · 解决方案案例", "link_url": "/cases", "sort_order": 3, "is_active": 1},
    {"title": "诚聘英才 · 加入枢光", "link_url": "/recruit", "sort_order": 4, "is_active": 1},
]


async def main():
    async with httpx.AsyncClient(base_url=BASE, timeout=15) as c:
        r = await c.post("/admin/login", json={"username": "admin", "password": "admin"})
        token = r.json()["data"]["token"]
        H = {"Authorization": f"Bearer {token}"}

        r = await c.get("/admin/banners", headers=H)
        existing = {b.get("title") for b in r.json()["data"]}

        added = 0
        for b in BANNERS:
            if b["title"] in existing:
                print("skip (exists):", b["title"])
                continue
            rr = await c.post("/admin/banners", headers=H, json=b)
            ok = rr.json().get("code") == 200
            bid = rr.json().get("data", {}).get("id")
            print(("add" if ok else "FAIL"), b["title"], f"id={bid}")
            added += 1

        r = await c.get("/admin/banners", headers=H)
        print(f"\ndone: added={added}, total={len(r.json()['data'])}")


asyncio.run(main())
