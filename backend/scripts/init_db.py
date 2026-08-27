"""数据库初始化脚本（M1 数据层）。

职责：
1. 若库尚未建表，则执行 `backend/db/db_init.sql`（权威 DDL + 静态种子，严格对齐 DB 文档）。
2. 为 admin 写入真实 bcrypt 哈希（替换 db_init.sql 中的 REPLACE_WITH_BCRYPT_HASH 占位符），
   开发期默认口令 admin/admin（生产务必改密，DEV §8.4 / DB §4.13）。幂等：仅当占位符/为空时更新。
3. 用 SQLAlchemy 异步会话逐表计数，验证 ORM 模型与已建库结构对齐。

运行：从任意目录 `python backend/scripts/init_db.py [--reset]`
（database_url 已为 backend/hublit.db 的绝对路径，与引擎一致）
"""
import argparse
import asyncio
import sys
from pathlib import Path

import aiosqlite
from sqlalchemy import func, select

# 将 backend/ 加入 sys.path，使 `import app` 可用
BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from app.core.database import AsyncSessionLocal, engine  # noqa: E402
from app.core.security import hash_password  # noqa: E402
from app.models import (  # noqa: E402
    Admin,
    Application,
    Banner,
    Brand,
    Case,
    Category,
    Inquiry,
    Job,
    News,
    NewsCategory,
    Page,
    Product,
    ProductSpec,
)

DB_SQL = BACKEND_DIR / "db" / "db_init.sql"
# 与引擎指向同一文件（绝对路径）
DB_PATH = engine.url.database
ALL_MODELS = (
    Category, Brand, Product, ProductSpec, NewsCategory, News,
    Case, Job, Application, Inquiry, Page, Banner, Admin,
)


async def ensure_schema(conn: aiosqlite.Connection) -> bool:
    """缺表则执行 db_init.sql；返回 True 表示本次新建了表。"""
    cur = await conn.execute(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='categories'"
    )
    if await cur.fetchone():
        return False
    sql = DB_SQL.read_text(encoding="utf-8")
    await conn.executescript(sql)
    await conn.commit()
    return True


async def ensure_admin_hash(conn: aiosqlite.Connection) -> None:
    """为 admin 写入开发期 bcrypt 哈希（仅当仍为占位符时）。"""
    pwd_hash = hash_password("admin")
    await conn.execute(
        "UPDATE admins SET password_hash = ? WHERE username = 'admin' "
        "AND (password_hash IS NULL OR password_hash = 'REPLACE_WITH_BCRYPT_HASH')",
        (pwd_hash,),
    )
    await conn.commit()


async def verify_counts() -> dict[str, int]:
    """逐表计数，验证 ORM 模型可加载且库结构对齐。"""
    async with AsyncSessionLocal() as session:
        out: dict[str, int] = {}
        for model in ALL_MODELS:
            total = (await session.execute(select(func.count()).select_from(model))).scalar_one()
            out[model.__tablename__] = int(total)
    return out


async def main(reset: bool) -> None:
    if reset and Path(DB_PATH).exists():
        for suffix in ("", "-wal", "-shm"):
            p = Path(str(DB_PATH) + suffix)
            if p.exists():
                p.unlink()
        print(f"[reset] 已删除 {DB_PATH}")

    async with aiosqlite.connect(DB_PATH) as conn:
        created = await ensure_schema(conn)
        await ensure_admin_hash(conn)
        print("[schema] 已新建表" if created else "[schema] 表已存在，跳过 DDL 执行")

        cur = await conn.execute(
            "SELECT username, role, substr(password_hash, 1, 7) FROM admins"
        )
        for row in await cur.fetchall():
            print(f"  admin: {row[0]} | role={row[1]} | hash={row[2]}...（bcrypt 已写入）")

    counts = await verify_counts()
    print("[verify] 各表行数：")
    for name, n in counts.items():
        print(f"  {name:16s} {n}")

    # 关闭引擎释放连接（避免 WAL 文件残留告警）
    await engine.dispose()
    print(f"[done] 数据库就绪：{DB_PATH}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="枢光 Hublit 数据库初始化")
    parser.add_argument("--reset", action="store_true", help="删除现有库后重建")
    args = parser.parse_args()
    asyncio.run(main(args.reset))
