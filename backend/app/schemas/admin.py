"""后台管理请求体（DEV §8）。

- Create 模型为必填字段（对齐 openapi AdminProduct / AdminJob 等）；
- Update 模型全字段可选，支持部分更新（model_dump(exclude_unset=True) 仅更新传入字段）；
- 密码字段仅由服务端以 bcrypt 处理，不回传。
"""
from typing import Any

from pydantic import BaseModel, Field


# ---------- 分类 ----------
class CategoryIn(BaseModel):
    parent_id: int | None = None
    slug: str
    name_zh: str
    name_en: str
    sort_order: int = 0
    is_active: int = 1


class CategoryUpdate(CategoryIn):
    parent_id: int | None = None
    slug: str | None = None
    name_zh: str | None = None
    name_en: str | None = None
    sort_order: int | None = None
    is_active: int | None = None


# ---------- 品牌 ----------
class BrandIn(BaseModel):
    name_zh: str
    name_en: str
    logo_url: str | None = None
    is_self_owned: int = 1


class BrandUpdate(BrandIn):
    name_zh: str | None = None
    name_en: str | None = None
    logo_url: str | None = None
    is_self_owned: int | None = None


# ---------- 产品规格 ----------
class ProductSpecIn(BaseModel):
    name_zh: str
    name_en: str
    value_zh: str
    value_en: str


# ---------- 产品 ----------
class ProductIn(BaseModel):
    category_id: int
    brand_id: int
    sku: str | None = None
    name_zh: str
    name_en: str
    model: str | None = None
    summary_zh: str | None = None
    summary_en: str | None = None
    description_zh: str | None = None
    description_en: str | None = None
    cover_image: str | None = None
    gallery_json: Any | None = None  # list / dict -> 存 JSON 字符串
    price_ref: float | None = None
    is_recommend: int = 0
    status: int = 1
    specs: list[ProductSpecIn] = []


class ProductUpdate(ProductIn):
    category_id: int | None = None
    brand_id: int | None = None
    sku: str | None = None
    name_zh: str | None = None
    name_en: str | None = None
    model: str | None = None
    summary_zh: str | None = None
    summary_en: str | None = None
    description_zh: str | None = None
    description_en: str | None = None
    cover_image: str | None = None
    gallery_json: Any | None = None
    price_ref: float | None = None
    is_recommend: int | None = None
    status: int | None = None
    specs: list[ProductSpecIn] | None = None


# ---------- 新闻 ----------
class NewsIn(BaseModel):
    category_id: int
    title_zh: str
    title_en: str
    summary_zh: str | None = None
    summary_en: str | None = None
    content_zh: str | None = None
    content_en: str | None = None
    cover_image: str | None = None
    author: str | None = None
    status: int = 1


class NewsUpdate(NewsIn):
    category_id: int | None = None
    title_zh: str | None = None
    title_en: str | None = None
    summary_zh: str | None = None
    summary_en: str | None = None
    content_zh: str | None = None
    content_en: str | None = None
    cover_image: str | None = None
    author: str | None = None
    status: int | None = None


# ---------- 案例 ----------
class CaseIn(BaseModel):
    category_id: int | None = None
    title_zh: str
    title_en: str
    summary_zh: str | None = None
    summary_en: str | None = None
    content_zh: str | None = None
    content_en: str | None = None
    cover_image: str | None = None
    tags: list[str] = []
    author: str | None = None
    status: int = 1


class CaseUpdate(CaseIn):
    category_id: int | None = None
    title_zh: str | None = None
    title_en: str | None = None
    summary_zh: str | None = None
    summary_en: str | None = None
    content_zh: str | None = None
    content_en: str | None = None
    cover_image: str | None = None
    tags: list[str] | None = None
    author: str | None = None
    status: int | None = None


# ---------- 单页 CMS ----------
class PageIn(BaseModel):
    slug: str
    title_zh: str
    title_en: str
    content_zh: str | None = None
    content_en: str | None = None


class PageUpdate(PageIn):
    slug: str | None = None
    title_zh: str | None = None
    title_en: str | None = None
    content_zh: str | None = None
    content_en: str | None = None


# ---------- 轮播 ----------
class BannerIn(BaseModel):
    title: str | None = None
    image_url: str | None = None
    link_url: str | None = None
    sort_order: int = 0
    is_active: int = 1


class BannerUpdate(BannerIn):
    title: str | None = None
    image_url: str | None = None
    link_url: str | None = None
    sort_order: int | None = None
    is_active: int | None = None


# ---------- 职位 ----------
class JobIn(BaseModel):
    type: str = Field(pattern="^(social|campus)$")
    title_zh: str
    title_en: str
    department: str | None = None
    location_zh: str | None = None
    location_en: str | None = None
    description_zh: str | None = None
    description_en: str | None = None
    status: int = 1


class JobUpdate(JobIn):
    type: str | None = Field(default=None, pattern="^(social|campus)$")
    title_zh: str | None = None
    title_en: str | None = None
    department: str | None = None
    location_zh: str | None = None
    location_en: str | None = None
    description_zh: str | None = None
    description_en: str | None = None
    status: int | None = None


# ---------- 管理员 ----------
class AdminIn(BaseModel):
    username: str
    display_name: str | None = None
    role: str = Field(pattern="^(superadmin|editor)$", default="editor")
    status: int = 1
    password: str | None = None  # 新建必填；更新选填


class AdminUpdate(AdminIn):
    username: str | None = None
    display_name: str | None = None
    role: str | None = Field(default=None, pattern="^(superadmin|editor)$")
    status: int | None = None
    password: str | None = None


# ---------- 线索处理 ----------
class HandleIn(BaseModel):
    """询盘 / 简历投递 处理状态流转（DEV §8.3）。"""

    status: int = Field(ge=0, le=1)
    note: str | None = None
