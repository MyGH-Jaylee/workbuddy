"""模型统一出口（M1 数据层）。

导入即注册所有表到 Base.metadata，供 init_db / 仓储层 / 路由使用。
"""
from app.models.base import Base, utcnow
from app.models.orm import (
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

__all__ = [
    "Base",
    "utcnow",
    "Category",
    "Brand",
    "Product",
    "ProductSpec",
    "NewsCategory",
    "News",
    "Case",
    "Job",
    "Application",
    "Inquiry",
    "Page",
    "Banner",
    "Admin",
]
