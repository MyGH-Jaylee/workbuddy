"""泛型异步仓储基类（M1 数据层，DEV §8 仓储约定）。

提供对单张表的通用 CRUD 与分页查询，避免各路由重复样板。
- list / paginate 支持等值过滤（**filters）与排序（order_by）；
- create / update / delete 基于 ORM 模型，随会话自动提交；
- update 仅写入「非 None」字段（见下注），无法把字段显式置空——置空需路由层处理。

M2 路由通过 `Repository(Model, session)` 实例化复用。
"""
from typing import Any, Sequence, Type, TypeVar

from sqlalchemy import Select, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.base import Base

# 泛型类型变量，约束仓储只接受 ORM 模型子类
ModelType = TypeVar("ModelType", bound=Base)


class Repository:
    """针对单一 ORM 模型的通用异步仓储。"""

    def __init__(self, model: Type[ModelType], session: AsyncSession) -> None:
        self.model = model      # 绑定的 ORM 模型类
        self.session = session  # 当前请求的异步会话

    async def get(self, obj_id: int) -> ModelType | None:
        """按主键查询，未命中返回 None。"""
        # session.get 按主键直查，最简形式
        return await self.session.get(self.model, obj_id)

    async def list(
        self,
        *,
        limit: int = 50,
        offset: int = 0,
        order_by: Any | None = None,
        **filters: Any,
    ) -> Sequence[ModelType]:
        """等值过滤 + 排序 + 限量分页查询（轻量列表用，无总数）。"""
        stmt = select(self.model)
        # **filters 形如 category_id=1, status=1，逐个拼成等值条件
        for key, value in filters.items():
            stmt = stmt.where(getattr(self.model, key) == value)
        if order_by is not None:
            stmt = stmt.order_by(order_by)  # 排序字段，如 Category.sort_order
        stmt = stmt.limit(limit).offset(offset)  # 简单分页：跳过 offset 取 limit 条
        result = await self.session.execute(stmt)
        return result.scalars().all()

    async def paginate(
        self,
        *,
        page: int = 1,
        page_size: int = 10,
        order_by: Any | None = None,
        **filters: Any,
    ) -> tuple[Sequence[ModelType], int]:
        """返回 (当前页数据, 总数)，用于统一分页响应（DEV §6.2）。"""
        page = max(1, page)            # 页码至少为 1
        page_size = max(1, page_size)  # 每页至少 1 条
        stmt = select(self.model)
        # 同时构造计数语句，用于返回 total（分页响应需要）
        count_stmt: Select = select(func.count()).select_from(self.model)
        for key, value in filters.items():
            stmt = stmt.where(getattr(self.model, key) == value)
            count_stmt = count_stmt.where(getattr(self.model, key) == value)
        if order_by is not None:
            stmt = stmt.order_by(order_by)
        total = (await self.session.execute(count_stmt)).scalar_one()  # 满足条件的总数
        stmt = stmt.limit(page_size).offset((page - 1) * page_size)    # 计算偏移
        result = await self.session.execute(stmt)
        return result.scalars().all(), int(total)

    async def create(self, data: dict[str, Any]) -> ModelType:
        """插入一行（data 为字段字典），返回持久化模型。"""
        obj = self.model(**data)  # type: ignore[arg-type]  # 用字典展开构造模型实例
        self.session.add(obj)     # 加入会话
        await self.session.commit()      # 提交事务，落库
        await self.session.refresh(obj)  # 刷新以获取服务端生成的 id/默认值
        return obj

    async def update(self, obj_id: int, data: dict[str, Any]) -> ModelType | None:
        """按主键更新非空字段，返回更新后的模型；未命中返回 None。

        注意：此处跳过 value is None 的字段——即无法通过本方法把字段显式置空
        （设计上避免误把未传字段当置空）。若需置空，路由层应直接操作属性后提交。
        """
        obj = await self.session.get(self.model, obj_id)
        if obj is None:
            return None  # 主键不存在
        for key, value in data.items():
            if value is not None:       # 仅更新非空字段
                setattr(obj, key, value)
        await self.session.commit()
        await self.session.refresh(obj)
        return obj

    async def delete(self, obj_id: int) -> bool:
        """按主键删除，成功返回 True；未命中返回 False。"""
        obj = await self.session.get(self.model, obj_id)
        if obj is None:
            return False
        await self.session.delete(obj)  # 标记删除
        await self.session.commit()     # 提交后真正执行 DELETE
        return True
