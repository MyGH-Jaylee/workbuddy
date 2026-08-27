"""M4 后台管理系统冒烟脚本（httpx 异步客户端对真实 uvicorn 服务）。

覆盖：登录取 token / me / 分类 CRUD / 产品分页+筛选 / 品牌·新闻·案例·页面·轮播·职位·询盘·简历投递列表 /
询盘处理 / 简历投递处理 / 文件上传 / 管理员(superadmin) / editor 角色对 /admin/admins 403。
用例自清理（创建的分类与编辑器账号在结束时删除）。
"""
import asyncio

import httpx

BASE = "http://127.0.0.1:8000/api/v1"


async def main():
    async with httpx.AsyncClient(base_url=BASE, timeout=15) as c:
        checks = []

        def ok(name, cond, extra=""):
            checks.append((name, cond, extra))
            print(("PASS" if cond else "FAIL"), name, extra)

        # ---------- 登录 ----------
        r = await c.post("/admin/login", json={"username": "admin", "password": "admin"})
        login_ok = r.json().get("code") == 200 and "token" in r.json()["data"]
        ok("login + token", login_ok, f"role={r.json()['data'].get('role')}")
        token = r.json()["data"]["token"]
        H = {"Authorization": f"Bearer {token}"}

        # ---------- me ----------
        r = await c.get("/admin/me", headers=H)
        d = r.json()["data"]
        ok("me role", d["role"] == "superadmin", f"user={d['username']}")

        # ---------- 分类 CRUD ----------
        r = await c.get("/admin/categories", headers=H)
        ok("categories list", r.json()["code"] == 200 and isinstance(r.json()["data"], list), f"n={len(r.json()['data'])}")

        r = await c.post(
            "/admin/categories",
            headers=H,
            json={"slug": "m4-test-cat", "name_zh": "M4测试分类", "name_en": "M4 Test", "sort_order": 99, "is_active": 1},
        )
        cat_id = r.json()["data"]["id"]
        ok("category create", isinstance(cat_id, int), f"id={cat_id}")

        r = await c.put(f"/admin/categories/{cat_id}", headers=H, json={"name_zh": "M4测试分类改"})
        ok("category update", r.json()["data"]["name_zh"] == "M4测试分类改")

        # ---------- 产品分页 + 筛选 ----------
        r = await c.get("/admin/products", headers=H, params={"page": 1, "page_size": 2})
        d = r.json()["data"]
        ok("products paginated", set(["list", "total", "page", "page_size"]) <= set(d), f"total={d['total']} page={d['page']}")
        pid = d["list"][0]["id"] if d["list"] else None

        r = await c.get("/admin/products", headers=H, params={"keyword": "枢光"})
        ok("products keyword", r.json()["code"] == 200, f"n={len(r.json()['data']['list'])}")

        if pid:
            r = await c.get(f"/admin/products/{pid}", headers=H)
            d = r.json()["data"]
            ok("product detail+specs", "specs" in d, f"specs={len(d.get('specs', []))}")

        # ---------- 列表实体 ----------
        for ep, label in [
            ("brands", "brands list"),
            ("news", "news list"),
            ("cases", "cases list"),
            ("pages", "pages list"),
            ("banners", "banners list"),
            ("jobs", "jobs list"),
            ("inquiries", "inquiries list"),
            ("applications", "applications list"),
        ]:
            r = await c.get(f"/admin/{ep}", headers=H)
            ok(label, r.json()["code"] == 200 and isinstance(r.json()["data"], list), f"n={len(r.json()['data'])}")

        # ---------- 询盘处理 ----------
        r = await c.get("/admin/inquiries", headers=H, params={"status": 0})
        pending = r.json()["data"]
        if pending:
            iid = pending[0]["id"]
            r = await c.put(f"/admin/inquiries/{iid}", headers=H, json={"status": 1, "note": "M4 处理测试"})
            ok("inquiry handle", r.json()["data"]["status"] == 1, f"id={iid}")
        else:
            ok("inquiry handle (skip)", True, "无未处理询盘")

        # ---------- 简历投递处理 ----------
        r = await c.get("/admin/applications", headers=H, params={"status": 0})
        pend_app = r.json()["data"]
        if pend_app:
            aid = pend_app[0]["id"]
            r = await c.put(f"/admin/applications/{aid}", headers=H, json={"status": 1, "note": "M4 处理测试"})
            ok("application handle", r.json()["data"]["status"] == 1, f"id={aid}")
        else:
            ok("application handle (skip)", True, "无未处理投递")

        # ---------- 文件上传 ----------
        files = {"file": ("m4.png", b"\x89PNG\r\n\x1a\nfake-png-bytes", "image/png")}
        r = await c.post("/admin/upload", headers=H, files=files)
        ok("upload image", r.json().get("code") == 200 and "url" in r.json()["data"], f"url={r.json()['data'].get('url')}")

        # ---------- 管理员列表（superadmin） ----------
        r = await c.get("/admin/admins", headers=H)
        ok("admins list (superadmin)", r.json()["code"] == 200, f"n={len(r.json()['data'])}")

        # ---------- editor 角色拦截 ----------
        r = await c.post(
            "/admin/admins",
            headers=H,
            json={"username": "editor_m4", "display_name": "M4编辑", "role": "editor", "status": 1, "password": "editor123"},
        )
        eid = r.json().get("data", {}).get("id")
        ok("create editor", eid is not None, f"id={eid}")

        r = await c.post("/admin/login", json={"username": "editor_m4", "password": "editor123"})
        etoken = r.json()["data"]["token"] if r.json().get("code") == 200 else None
        ok("editor login", etoken is not None)
        EH = {"Authorization": f"Bearer {etoken}"}

        if etoken:
            r = await c.get("/admin/me", headers=EH)
            ok("editor me role", r.json()["data"]["role"] == "editor")
            r = await c.get("/admin/products", headers=EH)
            ok("editor access products", r.json().get("code") == 200, f"status={r.status_code}")
            r = await c.get("/admin/admins", headers=EH)
            ok("editor blocked /admin/admins", r.status_code == 403, f"status={r.status_code}")

        # ---------- 清理 ----------
        await c.delete(f"/admin/categories/{cat_id}", headers=H)
        if eid:
            await c.delete(f"/admin/admins/{eid}", headers=H)
        print("cleanup: done")

        failed = [n for n, c, _ in checks if not c]
        print("\nSUMMARY:", "ALL PASS" if not failed else f"{len(failed)} FAILED: {failed}")


asyncio.run(main())
