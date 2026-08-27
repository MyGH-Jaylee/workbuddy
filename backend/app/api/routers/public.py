"""公开接口路由（M2）。对应 PRD §8 / DEV §7。

所有响应包 {code, message, data}；业务数据按 ?lang=zh|en 返回本地化字段（DEV §1.3）。
公开提交（/inquiries、/applications）接入内存限流（DEV §6.5 / §14.1）。
"""
import json
import os
import re
import uuid

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, UploadFile
from sqlalchemy import desc, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import UPLOAD_DIR, settings
from app.core.database import get_db
from app.core.ratelimit import rate_limit
from app.models import (
    Application,
    Banner,
    Brand,
    Case,
    Category,
    Inquiry,
    Job,
    News,
    Page,
    Product,
)
from app.repositories import Repository
from app.schemas.common import ok, page_resp
from app.schemas.public import InquiryIn
from app.services.localize import loc
from app.services.serializers import (
    banner_to_public,
    brand_to_public,
    case_detail_to_public,
    case_to_public,
    category_to_public,
    job_detail_to_public,
    job_to_public,
    news_detail_to_public,
    news_to_public,
    product_detail_to_public,
    product_to_public,
)

router = APIRouter(prefix="/api/v1", tags=["public"])

_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
_PHONE_RE = re.compile(r"^1[3-9]\d{9}$")
_RESUME_EXT = (".pdf", ".doc", ".docx")


# ---------- 首页基础 ----------
@router.get("/banners")
async def list_banners(db: AsyncSession = Depends(get_db)):
    items = await Repository(Banner, db).list(is_active=1, order_by=Banner.sort_order)
    return ok([banner_to_public(b) for b in items])


@router.get("/categories")
async def list_categories(
    lang: str = Query("zh", pattern="^(zh|en)$"),
    db: AsyncSession = Depends(get_db),
):
    # 预加载 children 关系，避免异步会话下的隐式懒加载（MissingGreenlet）
    stmt = select(Category).options(selectinload(Category.children)).order_by(Category.sort_order)
    all_cats = (await db.execute(stmt)).scalars().all()
    roots = [c for c in all_cats if c.parent_id is None]
    return ok([category_to_public(c, lang) for c in roots])


@router.get("/brands")
async def list_brands(
    lang: str = Query("zh", pattern="^(zh|en)$"),
    db: AsyncSession = Depends(get_db),
):
    items = await Repository(Brand, db).list(order_by=Brand.id)
    return ok([brand_to_public(b, lang) for b in items])


# ---------- 产品 ----------
@router.get("/products")
async def list_products(
    category_id: int | None = None,
    brand_id: int | None = None,
    keyword: str | None = None,
    recommend: int | None = None,
    sort: str = Query("综合", pattern="^(综合|latest|price)$"),
    page: int = 1,
    page_size: int = Query(10, le=50),
    lang: str = Query("zh", pattern="^(zh|en)$"),
    db: AsyncSession = Depends(get_db),
):
    conds = [Product.status == 1]
    if category_id is not None:
        conds.append(Product.category_id == category_id)
    if brand_id is not None:
        conds.append(Product.brand_id == brand_id)
    if recommend is not None:
        conds.append(Product.is_recommend == recommend)
    if keyword:
        kw = f"%{keyword}%"
        conds.append(
            or_(
                Product.name_zh.like(kw),
                Product.name_en.like(kw),
                Product.model.like(kw),
                Product.sku.like(kw),
            )
        )
    stmt = select(Product).where(*conds).options(
        selectinload(Product.brand), selectinload(Product.category)
    )
    count_stmt = select(func.count()).select_from(Product).where(*conds)
    if sort == "latest":
        stmt = stmt.order_by(desc(Product.created_at))
    elif sort == "price":
        stmt = stmt.order_by(Product.price_ref.is_(None), Product.price_ref)
    else:
        stmt = stmt.order_by(desc(Product.is_recommend), Product.id)
    total = (await db.execute(count_stmt)).scalar_one()
    stmt = stmt.limit(page_size).offset((page - 1) * page_size)
    rows = (await db.execute(stmt)).scalars().all()
    return page_resp([product_to_public(p, lang) for p in rows], total, page, page_size)


@router.get("/products/{product_id}")
async def product_detail(
    product_id: int,
    lang: str = Query("zh", pattern="^(zh|en)$"),
    db: AsyncSession = Depends(get_db),
):
    stmt = (
        select(Product)
        .where(Product.id == product_id)
        .options(
            selectinload(Product.brand),
            selectinload(Product.category),
            selectinload(Product.specs),
        )
    )
    p = (await db.execute(stmt)).scalars().first()
    if p is None or p.status != 1:
        raise HTTPException(status_code=404, detail="产品不存在或已下架")
    return ok(product_detail_to_public(p, lang))


# ---------- 新闻 ----------
@router.get("/news")
async def list_news(
    category_id: int | None = None,
    keyword: str | None = None,
    page: int = 1,
    page_size: int = Query(10, le=50),
    lang: str = Query("zh", pattern="^(zh|en)$"),
    db: AsyncSession = Depends(get_db),
):
    conds = [News.status == 1]
    if category_id is not None:
        conds.append(News.category_id == category_id)
    if keyword:
        kw = f"%{keyword}%"
        conds.append(or_(News.title_zh.like(kw), News.title_en.like(kw)))
    stmt = select(News).where(*conds).order_by(desc(News.published_at))
    count_stmt = select(func.count()).select_from(News).where(*conds)
    total = (await db.execute(count_stmt)).scalar_one()
    stmt = stmt.limit(page_size).offset((page - 1) * page_size)
    rows = (await db.execute(stmt)).scalars().all()
    return page_resp([news_to_public(n, lang) for n in rows], total, page, page_size)


@router.get("/news/{news_id}")
async def news_detail(
    news_id: int,
    lang: str = Query("zh", pattern="^(zh|en)$"),
    db: AsyncSession = Depends(get_db),
):
    n = await Repository(News, db).get(news_id)
    if n is None or n.status != 1:
        raise HTTPException(status_code=404, detail="新闻不存在或已下架")
    return ok(news_detail_to_public(n, lang))


# ---------- 案例 ----------
@router.get("/cases")
async def list_cases(
    category_id: int | None = None,
    tag: str | None = None,
    keyword: str | None = None,
    page: int = 1,
    page_size: int = Query(10, le=50),
    lang: str = Query("zh", pattern="^(zh|en)$"),
    db: AsyncSession = Depends(get_db),
):
    conds = [Case.status == 1]
    if category_id is not None:
        conds.append(Case.category_id == category_id)
    if tag:
        conds.append(Case.tags.like(f"%{tag}%"))
    if keyword:
        kw = f"%{keyword}%"
        conds.append(or_(Case.title_zh.like(kw), Case.title_en.like(kw)))
    stmt = select(Case).where(*conds).order_by(desc(Case.published_at))
    count_stmt = select(func.count()).select_from(Case).where(*conds)
    total = (await db.execute(count_stmt)).scalar_one()
    stmt = stmt.limit(page_size).offset((page - 1) * page_size)
    rows = (await db.execute(stmt)).scalars().all()
    return page_resp([case_to_public(c, lang) for c in rows], total, page, page_size)


@router.get("/cases/{case_id}")
async def case_detail(
    case_id: int,
    lang: str = Query("zh", pattern="^(zh|en)$"),
    db: AsyncSession = Depends(get_db),
):
    c = await Repository(Case, db).get(case_id)
    if c is None or c.status != 1:
        raise HTTPException(status_code=404, detail="案例不存在或已下架")
    return ok(case_detail_to_public(c, lang))


# ---------- 招聘 ----------
@router.get("/jobs")
async def list_jobs(
    type: str | None = Query(None, pattern="^(social|campus)$"),
    keyword: str | None = None,
    page: int = 1,
    page_size: int = Query(10, le=50),
    lang: str = Query("zh", pattern="^(zh|en)$"),
    db: AsyncSession = Depends(get_db),
):
    conds = [Job.status == 1]
    if type:
        conds.append(Job.type == type)
    if keyword:
        kw = f"%{keyword}%"
        conds.append(or_(Job.title_zh.like(kw), Job.title_en.like(kw)))
    stmt = select(Job).where(*conds).order_by(desc(Job.published_at))
    count_stmt = select(func.count()).select_from(Job).where(*conds)
    total = (await db.execute(count_stmt)).scalar_one()
    stmt = stmt.limit(page_size).offset((page - 1) * page_size)
    rows = (await db.execute(stmt)).scalars().all()
    return page_resp([job_to_public(j, lang) for j in rows], total, page, page_size)


@router.get("/jobs/{job_id}")
async def job_detail(
    job_id: int,
    lang: str = Query("zh", pattern="^(zh|en)$"),
    db: AsyncSession = Depends(get_db),
):
    j = await Repository(Job, db).get(job_id)
    if j is None or j.status != 1:
        raise HTTPException(status_code=404, detail="职位不存在或已下架")
    return ok(job_detail_to_public(j, lang))


# ---------- 单页 CMS ----------
@router.get("/pages/{slug}")
async def get_page(
    slug: str,
    lang: str = Query("zh", pattern="^(zh|en)$"),
    db: AsyncSession = Depends(get_db),
):
    p = (await Repository(Page, db).list(slug=slug))
    page = p[0] if p else None
    if page is None:
        raise HTTPException(status_code=404, detail="页面不存在")
    return ok(
        {
            "slug": page.slug,
            "title": loc(page, "title_zh", "title_en", lang),
            "content": loc(page, "content_zh", "content_en", lang),
        }
    )


# ---------- 全站搜索 ----------
@router.get("/search")
async def search(
    q: str = Query(..., min_length=1),
    lang: str = Query("zh", pattern="^(zh|en)$"),
    db: AsyncSession = Depends(get_db),
):
    kw = f"%{q}%"
    p_stmt = (
        select(Product)
        .where(
            Product.status == 1,
            or_(
                Product.name_zh.like(kw),
                Product.name_en.like(kw),
                Product.model.like(kw),
                Product.summary_zh.like(kw),
                Product.summary_en.like(kw),
                Product.sku.like(kw),
            ),
        )
        .options(selectinload(Product.brand), selectinload(Product.category))
    )
    c_stmt = select(Case).where(
        Case.status == 1,
        or_(
            Case.title_zh.like(kw),
            Case.title_en.like(kw),
            Case.summary_zh.like(kw),
            Case.summary_en.like(kw),
            Case.tags.like(kw),
        ),
    )
    n_stmt = select(News).where(
        News.status == 1,
        or_(
            News.title_zh.like(kw),
            News.title_en.like(kw),
            News.summary_zh.like(kw),
            News.summary_en.like(kw),
        ),
    )
    limit = 5
    p_rows = (await db.execute(p_stmt.limit(limit))).scalars().all()
    c_rows = (await db.execute(c_stmt.limit(limit))).scalars().all()
    n_rows = (await db.execute(n_stmt.limit(limit))).scalars().all()
    return ok(
        {
            "products": [product_to_public(p, lang) for p in p_rows],
            "cases": [case_to_public(c, lang) for c in c_rows],
            "news": [news_to_public(n, lang) for n in n_rows],
        }
    )


# ---------- 公开提交：询盘 / 投递 ----------
@router.post("/inquiries")
async def create_inquiry(
    payload: InquiryIn,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    await rate_limit(request)
    obj = Inquiry(
        type=payload.type,
        name=payload.name,
        company=payload.company,
        phone=payload.phone,
        email=payload.email,
        product_id=payload.product_id,
        message=payload.message,
        status=0,
    )
    db.add(obj)
    await db.commit()
    await db.refresh(obj)
    return ok({"id": obj.id, "status": 0})


@router.post("/applications")
async def create_application(
    request: Request,
    job_id: int = Form(...),
    name: str = Form(...),
    phone: str = Form(...),
    email: str = Form(...),
    resume: UploadFile = File(...),
    message: str = Form(""),
    db: AsyncSession = Depends(get_db),
):
    await rate_limit(request)
    # 参数校验
    if not _PHONE_RE.match(phone or ""):
        raise HTTPException(status_code=422, detail="手机号格式不正确")
    if not _EMAIL_RE.match(email or ""):
        raise HTTPException(status_code=422, detail="邮箱格式不正确")
    job = await Repository(Job, db).get(job_id)
    if job is None:
        raise HTTPException(status_code=422, detail="职位不存在")

    content = await resume.read()
    if len(content) > settings.upload_resume_max_mb * 1024 * 1024:
        raise HTTPException(status_code=422, detail="简历文件过大（≤10MB）")
    ext = os.path.splitext(resume.filename or "")[1].lower()
    if ext not in _RESUME_EXT:
        raise HTTPException(status_code=422, detail="简历仅支持 pdf / doc / docx")

    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    filename = f"resume_{uuid.uuid4().hex}{ext}"
    (UPLOAD_DIR / filename).write_bytes(content)

    obj = Application(
        job_id=job_id,
        name=name,
        phone=phone,
        email=email,
        resume_url=f"/uploads/{filename}",
        resume_name=resume.filename,
        message=message,
        status=0,
    )
    db.add(obj)
    await db.commit()
    await db.refresh(obj)
    return ok({"id": obj.id, "status": 0})
