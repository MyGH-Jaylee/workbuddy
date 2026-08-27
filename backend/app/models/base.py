"""ORM 基类与通用工具（M1 数据层）。

对应 DB 文档 §2 设计约定：
- 时间字段统一 UTC ISO-8601 字符串（与 db_init.sql 的 strftime('%Y-%m-%dT%H:%M:%SZ','now') 一致）。
- updated_at 由应用层维护（SQLite 无 ON UPDATE，DB §2.10），故用 onupdate=utcnow。
- 外键逐连接启用由 core/database.py 的 connect 事件统一设置 PRAGMA foreign_keys=ON（DB §2.9）。
"""
from datetime import datetime, timezone

from sqlalchemy.orm import DeclarativeBase


def utcnow() -> str:
    """返回 UTC ISO-8601 字符串，用作 created_at / updated_at 的默认值与更新值。"""
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


class Base(DeclarativeBase):
    """所有表的声明基类。"""
