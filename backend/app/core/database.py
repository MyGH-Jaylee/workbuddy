"""数据库引擎与会话工厂（SQLAlchemy 2.0 异步 + aiosqlite，对应 DB §2）。

设计要点（人工审核请关注）：
- 异步引擎：配合 FastAPI 的 async 路由，DB IO 不阻塞事件循环；
- 会话工厂：每请求一个 AsyncSession，并设 expire_on_commit=False，避免提交后
  返回 ORM 对象时触发隐式懒加载而在异步上下文抛 MissingGreenlet（M2 分类树踩过此坑）；
- SQLite 外键：SQLite 默认不强制外键，需在每个连接执行 PRAGMA foreign_keys=ON，
  否则外键的级联/限制删除不生效（DB §2.9）。这里通过引擎 'connect' 事件统一启用，
  保证所有连接一致开启。
"""
from sqlalchemy import event
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

# 读取 database_url 等配置（配置定义见 core/config.py）
from app.core.config import settings

# 异步引擎：echo=False 关闭 SQL 日志；future=True 启用 SQLAlchemy 2.0 风格
engine = create_async_engine(settings.database_url, echo=False, future=True)
# 会话工厂：expire_on_commit=False —— 提交后对象仍可访问，避免异步下懒加载报错
AsyncSessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


@event.listens_for(engine.sync_engine, "connect")  # 监听底层同步引擎的“新连接”事件
def _enable_fk(dbapi_con, _):  # noqa: ANN001  # dbapi_con=DBAPI 连接对象；_=上下文(不用)
    """每个新连接启用外键约束（SQLite 必需，DB §2.9）。"""
    cur = dbapi_con.cursor()
    # 开启外键校验，使 ORM 的 ON DELETE CASCADE/RESTRICT 等约束真正生效
    cur.execute("PRAGMA foreign_keys=ON")
    cur.close()


async def get_db():
    """FastAPI 依赖：每个请求注入一个异步会话，请求结束自动关闭。"""
    # async with 确保会话在请求结束后关闭、释放连接
    async with AsyncSessionLocal() as session:
        yield session
