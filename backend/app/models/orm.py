"""13 张表的 ORM 模型（M1 数据层）。

严格对齐 `db_init.sql`（DB 文档 §4 数据字典）：
字段名、类型、可空、默认值、唯一约束、索引均与 SQL DDL 保持一致。
- 自关联：categories.parent_id → categories.id（ON DELETE CASCADE）
- 级联删除：product_specs.product_id → products.id（ON DELETE CASCADE）
- 时间：created_at / updated_at / published_at / handled_at 均为 UTC 字符串
- updated_at 应用层维护：default=utcnow, onupdate=utcnow（DB §2.10）
- 集合关系用 lazy="selectin"，避免异步会话外的隐式懒加载；多对一默认懒加载，仓储显式加载。
"""
from sqlalchemy import Float, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, utcnow


# ---------- 分类（自关联） ----------
class Category(Base):
    __tablename__ = "categories"
    __table_args__ = (UniqueConstraint("slug", name="uq_categories_slug"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    parent_id: Mapped[int | None] = mapped_column(
        ForeignKey("categories.id", ondelete="CASCADE"), nullable=True, index=True
    )
    slug: Mapped[str] = mapped_column(String, nullable=False)
    name_zh: Mapped[str] = mapped_column(String, nullable=False)
    name_en: Mapped[str] = mapped_column(String, nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    is_active: Mapped[int] = mapped_column(Integer, nullable=False, default=1)

    children: Mapped[list["Category"]] = relationship(
        "Category", back_populates="parent", lazy="selectin", cascade="all, delete-orphan"
    )
    parent: Mapped["Category | None"] = relationship(
        "Category", back_populates="children", remote_side="Category.id"
    )


# ---------- 品牌 ----------
class Brand(Base):
    __tablename__ = "brands"
    __table_args__ = (UniqueConstraint("name_zh", "name_en", name="uq_brands_name"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    name_zh: Mapped[str] = mapped_column(String, nullable=False)
    name_en: Mapped[str] = mapped_column(String, nullable=False)
    logo_url: Mapped[str | None] = mapped_column(String, nullable=True)
    is_self_owned: Mapped[int] = mapped_column(Integer, nullable=False, default=1)

    products: Mapped[list["Product"]] = relationship(
        "Product", back_populates="brand", lazy="selectin"
    )


# ---------- 产品 ----------
class Product(Base):
    __tablename__ = "products"
    __table_args__ = (
        UniqueConstraint("sku", name="uq_products_sku"),
        # 下列索引与 db_init.sql 一致（sku 唯一索引已由上 UniqueConstraint 覆盖）
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    category_id: Mapped[int] = mapped_column(
        ForeignKey("categories.id"), nullable=False, index=True
    )
    brand_id: Mapped[int] = mapped_column(
        ForeignKey("brands.id"), nullable=False, index=True
    )
    sku: Mapped[str | None] = mapped_column(String, nullable=True)
    name_zh: Mapped[str] = mapped_column(String, nullable=False)
    name_en: Mapped[str] = mapped_column(String, nullable=False)
    model: Mapped[str | None] = mapped_column(String, nullable=True)
    summary_zh: Mapped[str | None] = mapped_column(Text, nullable=True)
    summary_en: Mapped[str | None] = mapped_column(Text, nullable=True)
    description_zh: Mapped[str | None] = mapped_column(Text, nullable=True)
    description_en: Mapped[str | None] = mapped_column(Text, nullable=True)
    cover_image: Mapped[str | None] = mapped_column(String, nullable=True)
    gallery_json: Mapped[str | None] = mapped_column(Text, nullable=True)  # JSON 数组
    price_ref: Mapped[float | None] = mapped_column(Float, nullable=True)
    is_recommend: Mapped[int] = mapped_column(Integer, nullable=False, default=0, index=True)
    status: Mapped[int] = mapped_column(Integer, nullable=False, default=0, index=True)  # 0=草稿 1=已发布
    created_at: Mapped[str] = mapped_column(String, nullable=False, default=utcnow)
    updated_at: Mapped[str] = mapped_column(String, nullable=False, default=utcnow, onupdate=utcnow)

    category: Mapped["Category"] = relationship("Category", lazy="selectin")
    brand: Mapped["Brand"] = relationship("Brand", back_populates="products", lazy="selectin")
    specs: Mapped[list["ProductSpec"]] = relationship(
        "ProductSpec", back_populates="product", lazy="selectin", cascade="all, delete-orphan"
    )


# ---------- 产品规格 ----------
class ProductSpec(Base):
    __tablename__ = "product_specs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    product_id: Mapped[int] = mapped_column(
        ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name_zh: Mapped[str] = mapped_column(String, nullable=False)
    name_en: Mapped[str] = mapped_column(String, nullable=False)
    value_zh: Mapped[str] = mapped_column(String, nullable=False)
    value_en: Mapped[str] = mapped_column(String, nullable=False)

    product: Mapped["Product"] = relationship("Product", back_populates="specs")


# ---------- 新闻分类 ----------
class NewsCategory(Base):
    __tablename__ = "news_categories"
    __table_args__ = (UniqueConstraint("slug", name="uq_news_cat_slug"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    slug: Mapped[str] = mapped_column(String, nullable=False)
    name_zh: Mapped[str] = mapped_column(String, nullable=False)
    name_en: Mapped[str] = mapped_column(String, nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    is_active: Mapped[int] = mapped_column(Integer, nullable=False, default=1)

    news: Mapped[list["News"]] = relationship(
        "News", back_populates="category", lazy="selectin"
    )


# ---------- 新闻 ----------
class News(Base):
    __tablename__ = "news"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    category_id: Mapped[int] = mapped_column(
        ForeignKey("news_categories.id"), nullable=False, index=True
    )
    title_zh: Mapped[str] = mapped_column(String, nullable=False)
    title_en: Mapped[str] = mapped_column(String, nullable=False)
    summary_zh: Mapped[str | None] = mapped_column(Text, nullable=True)
    summary_en: Mapped[str | None] = mapped_column(Text, nullable=True)
    content_zh: Mapped[str | None] = mapped_column(Text, nullable=True)
    content_en: Mapped[str | None] = mapped_column(Text, nullable=True)
    cover_image: Mapped[str | None] = mapped_column(String, nullable=True)
    author: Mapped[str | None] = mapped_column(String, nullable=True)
    published_at: Mapped[str | None] = mapped_column(String, nullable=True)
    status: Mapped[int] = mapped_column(Integer, nullable=False, default=0)  # 0=草稿 1=已发布

    category: Mapped["NewsCategory"] = relationship(
        "NewsCategory", back_populates="news", lazy="selectin"
    )


# ---------- 案例（原 solutions，对应"产品>新案例展示"） ----------
class Case(Base):
    __tablename__ = "cases"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    category_id: Mapped[int | None] = mapped_column(
        ForeignKey("categories.id"), nullable=True, index=True
    )
    title_zh: Mapped[str] = mapped_column(String, nullable=False)
    title_en: Mapped[str] = mapped_column(String, nullable=False)
    summary_zh: Mapped[str | None] = mapped_column(Text, nullable=True)
    summary_en: Mapped[str | None] = mapped_column(Text, nullable=True)
    content_zh: Mapped[str | None] = mapped_column(Text, nullable=True)
    content_en: Mapped[str | None] = mapped_column(Text, nullable=True)
    cover_image: Mapped[str | None] = mapped_column(String, nullable=True)
    tags: Mapped[str | None] = mapped_column(Text, nullable=True)  # JSON 数组
    author: Mapped[str | None] = mapped_column(String, nullable=True)
    published_at: Mapped[str | None] = mapped_column(String, nullable=True)
    status: Mapped[int] = mapped_column(Integer, nullable=False, default=0, index=True)  # 0=草稿 1=已发布

    category: Mapped["Category | None"] = relationship("Category", lazy="selectin")


# ---------- 职位 ----------
class Job(Base):
    __tablename__ = "jobs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    type: Mapped[str] = mapped_column(String, nullable=False)  # social / campus
    title_zh: Mapped[str] = mapped_column(String, nullable=False)
    title_en: Mapped[str] = mapped_column(String, nullable=False)
    department: Mapped[str | None] = mapped_column(String, nullable=True)
    location_zh: Mapped[str | None] = mapped_column(String, nullable=True)
    location_en: Mapped[str | None] = mapped_column(String, nullable=True)
    description_zh: Mapped[str | None] = mapped_column(Text, nullable=True)
    description_en: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[int] = mapped_column(Integer, nullable=False, default=0)  # 0=草稿 1=已发布 2=已下架
    published_at: Mapped[str | None] = mapped_column(String, nullable=True)
    created_at: Mapped[str] = mapped_column(String, nullable=False, default=utcnow)
    updated_at: Mapped[str] = mapped_column(String, nullable=False, default=utcnow, onupdate=utcnow)

    applications: Mapped[list["Application"]] = relationship(
        "Application", back_populates="job", lazy="selectin"
    )


# ---------- 简历投递 ----------
class Application(Base):
    __tablename__ = "applications"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    job_id: Mapped[int] = mapped_column(ForeignKey("jobs.id"), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String, nullable=False)
    phone: Mapped[str] = mapped_column(String, nullable=False)
    email: Mapped[str] = mapped_column(String, nullable=False)
    resume_url: Mapped[str | None] = mapped_column(String, nullable=True)
    resume_name: Mapped[str | None] = mapped_column(String, nullable=True)
    message: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[int] = mapped_column(Integer, nullable=False, default=0)  # 0=未处理 1=已处理
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[str] = mapped_column(String, nullable=False, default=utcnow)
    handled_at: Mapped[str | None] = mapped_column(String, nullable=True)

    job: Mapped["Job"] = relationship("Job", back_populates="applications", lazy="selectin")


# ---------- 询盘 ----------
class Inquiry(Base):
    __tablename__ = "inquiries"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    type: Mapped[str] = mapped_column(String, nullable=False)  # contact / franchise
    name: Mapped[str] = mapped_column(String, nullable=False)
    company: Mapped[str | None] = mapped_column(String, nullable=True)
    phone: Mapped[str] = mapped_column(String, nullable=False)
    email: Mapped[str] = mapped_column(String, nullable=False)
    product_id: Mapped[int | None] = mapped_column(
        ForeignKey("products.id"), nullable=True, index=True
    )
    message: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[int] = mapped_column(Integer, nullable=False, default=0, index=True)  # 0=未处理 1=已处理
    note: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[str] = mapped_column(String, nullable=False, default=utcnow)
    handled_at: Mapped[str | None] = mapped_column(String, nullable=True)

    product: Mapped["Product | None"] = relationship("Product", lazy="selectin")


# ---------- 单页 CMS ----------
class Page(Base):
    __tablename__ = "pages"
    __table_args__ = (UniqueConstraint("slug", name="uq_pages_slug"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    slug: Mapped[str] = mapped_column(String, nullable=False)  # about / brand / contact
    title_zh: Mapped[str] = mapped_column(String, nullable=False)
    title_en: Mapped[str] = mapped_column(String, nullable=False)
    content_zh: Mapped[str | None] = mapped_column(Text, nullable=True)
    content_en: Mapped[str | None] = mapped_column(Text, nullable=True)
    updated_at: Mapped[str] = mapped_column(String, nullable=False, default=utcnow, onupdate=utcnow)


# ---------- 首页轮播 ----------
class Banner(Base):
    __tablename__ = "banners"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    title: Mapped[str | None] = mapped_column(String, nullable=True)
    image_url: Mapped[str | None] = mapped_column(String, nullable=True)
    link_url: Mapped[str | None] = mapped_column(String, nullable=True)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    is_active: Mapped[int] = mapped_column(Integer, nullable=False, default=1, index=True)


# ---------- 后台管理员 ----------
class Admin(Base):
    __tablename__ = "admins"
    __table_args__ = (UniqueConstraint("username", name="uq_admins_username"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    username: Mapped[str] = mapped_column(String, nullable=False)
    password_hash: Mapped[str] = mapped_column(String, nullable=False)
    display_name: Mapped[str | None] = mapped_column(String, nullable=True)
    role: Mapped[str] = mapped_column(String, nullable=False, default="editor")  # superadmin / editor
    status: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    created_at: Mapped[str] = mapped_column(String, nullable=False, default=utcnow)
