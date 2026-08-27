"""后台管理接口路由（M2，需 JWT）。对应 PRD §8 / DEV §8。

- 所有接口依赖 get_current_admin（DEV §6.1 / §14.1）；
- /admin/admins 额外依赖 require_role("superadmin")（editor 不可访问，DEV §8.4）；
- 富文本字段经白名单过滤（sanitize_html，DEV §14.1）；
- 产品规格随产品全量替换（DEV §8.1）；管理员密码以 bcrypt 哈希（DEV §8.4）。
"""
import json
import os
import uuid

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from sqlalchemy import func, select
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import UPLOAD_DIR, settings
from app.core.database import get_db
from app.core.deps import get_current_admin, require_role
from app.core.sanitize import sanitize_html
from app.core.security import hash_password
from app.models import (
    Admin,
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
    ProductSpec,
)
from app.models.base import utcnow
from app.repositories import Repository
from app.schemas.admin import (
    AdminIn,
    AdminUpdate,
    BannerIn,
    BannerUpdate,
    BrandIn,
    BrandUpdate,
    CaseIn,
    CaseUpdate,
    CategoryIn,
    CategoryUpdate,
    HandleIn,
    JobIn,
    JobUpdate,
    NewsIn,
    NewsUpdate,
    PageIn,
    PageUpdate,
    ProductIn,
    ProductUpdate,
)
from app.schemas.common import ok, page_resp
from app.services.serializers import to_dict

router = APIRouter(prefix="/api/v1/admin", tags=["admin"])

# 富文本字段（写入前做白名单过滤）
_HTML_FIELDS = ("description_zh", "description_en", "summary_zh", "summary_en", "content_zh", "content_en")


def _sanitize(data: dict) -> dict:
    for f in _HTML_FIELDS:
        if data.get(f):
            data[f] = sanitize_html(data[f])
    return data


def _json_store(value):
    """list/dict -> JSON 字符串；字符串原样；None 返回 None。"""
    if value is None:
        return None
    if isinstance(value, (list, dict)):
        return json.dumps(value, ensure_ascii=False)
    return value


def _admin_safe(obj) -> dict:
    d = to_dict(obj)
    d.pop("password_hash", None)
    return d


# ===================== 分类 =====================
@router.get("/categories")
async def list_categories(db: AsyncSession = Depends(get_db)):
    items = await Repository(Category, db).list(order_by=Category.sort_order)
    return ok([to_dict(c) for c in items])


@router.post("/categories")
async def create_category(
    payload: CategoryIn,
    _: dict = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    obj = await Repository(Category, db).create(payload.model_dump())
    return ok(to_dict(obj))


@router.get("/categories/{cat_id}")
async def get_category(cat_id: int, _: dict = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    obj = await Repository(Category, db).get(cat_id)
    if obj is None:
        raise HTTPException(status_code=404, detail="分类不存在")
    return ok(to_dict(obj))


@router.put("/categories/{cat_id}")
async def update_category(
    cat_id: int,
    payload: CategoryUpdate,
    _: dict = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    obj = await Repository(Category, db).update(cat_id, payload.model_dump(exclude_unset=True))
    if obj is None:
        raise HTTPException(status_code=404, detail="分类不存在")
    return ok(to_dict(obj))


@router.delete("/categories/{cat_id}")
async def delete_category(cat_id: int, _: dict = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    if not await Repository(Category, db).delete(cat_id):
        raise HTTPException(status_code=404, detail="分类不存在")
    return ok({"id": cat_id})


# ===================== 品牌 =====================
@router.get("/brands")
async def list_brands(db: AsyncSession = Depends(get_db)):
    items = await Repository(Brand, db).list(order_by=Brand.id)
    return ok([to_dict(b) for b in items])


@router.post("/brands")
async def create_brand(payload: BrandIn, _: dict = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    obj = await Repository(Brand, db).create(payload.model_dump())
    return ok(to_dict(obj))


@router.get("/brands/{brand_id}")
async def get_brand(brand_id: int, _: dict = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    obj = await Repository(Brand, db).get(brand_id)
    if obj is None:
        raise HTTPException(status_code=404, detail="品牌不存在")
    return ok(to_dict(obj))


@router.put("/brands/{brand_id}")
async def update_brand(brand_id: int, payload: BrandUpdate, _: dict = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    obj = await Repository(Brand, db).update(brand_id, payload.model_dump(exclude_unset=True))
    if obj is None:
        raise HTTPException(status_code=404, detail="品牌不存在")
    return ok(to_dict(obj))


@router.delete("/brands/{brand_id}")
async def delete_brand(brand_id: int, _: dict = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    if not await Repository(Brand, db).delete(brand_id):
        raise HTTPException(status_code=404, detail="品牌不存在")
    return ok({"id": brand_id})


# ===================== 产品（含规格） =====================
@router.get("/products")
async def list_products(
    category_id: int | None = None,
    brand_id: int | None = None,
    status: int | None = None,
    keyword: str | None = None,
    page: int = 1,
    page_size: int = Query(10, le=50),
    db: AsyncSession = Depends(get_db),
):
    conds = []
    if category_id is not None:
        conds.append(Product.category_id == category_id)
    if brand_id is not None:
        conds.append(Product.brand_id == brand_id)
    if status is not None:
        conds.append(Product.status == status)
    if keyword:
        kw = f"%{keyword}%"
        from sqlalchemy import or_

        conds.append(or_(Product.name_zh.like(kw), Product.name_en.like(kw), Product.sku.like(kw)))
    stmt = select(Product).where(*conds).options(
        selectinload(Product.brand), selectinload(Product.category)
    )
    count_stmt = select(func.count()).select_from(Product).where(*conds)
    total = (await db.execute(count_stmt)).scalar_one()
    stmt = stmt.limit(page_size).offset((page - 1) * page_size)
    rows = (await db.execute(stmt)).scalars().all()
    return page_resp([to_dict(p, include_relations=["brand", "category"]) for p in rows], total, page, page_size)


@router.post("/products")
async def create_product(payload: ProductIn, _: dict = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    data = payload.model_dump(exclude={"specs"})
    _sanitize(data)
    data["gallery_json"] = _json_store(data.get("gallery_json"))
    obj = await Repository(Product, db).create(data)
    for sp in payload.specs:
        db.add(ProductSpec(product_id=obj.id, **sp.model_dump()))
    await db.commit()
    await db.refresh(obj)
    return ok(to_dict(obj, include_relations=["brand", "category", "specs"]))


@router.get("/products/{product_id}")
async def get_product(product_id: int, _: dict = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    stmt = (
        select(Product)
        .where(Product.id == product_id)
        .options(selectinload(Product.brand), selectinload(Product.category), selectinload(Product.specs))
    )
    obj = (await db.execute(stmt)).scalars().first()
    if obj is None:
        raise HTTPException(status_code=404, detail="产品不存在")
    return ok(to_dict(obj, include_relations=["brand", "category", "specs"]))


@router.put("/products/{product_id}")
async def update_product(product_id: int, payload: ProductUpdate, _: dict = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    repo = Repository(Product, db)
    obj = await repo.update(product_id, payload.model_dump(exclude={"specs"}, exclude_unset=True))
    if obj is None:
        raise HTTPException(status_code=404, detail="产品不存在")
    # 仅对模型实际拥有的 HTML 字段做白名单过滤（Product 无 content_zh/en）
    _sanitize({k: getattr(obj, k) for k in _HTML_FIELDS if getattr(obj, k, None) is not None})
    for f in _HTML_FIELDS:
        v = getattr(obj, f, None)
        if v:
            setattr(obj, f, sanitize_html(v))
    if payload.gallery_json is not None:
        obj.gallery_json = _json_store(payload.gallery_json)
    # 规格全量替换
    existing = (await db.execute(select(ProductSpec).where(ProductSpec.product_id == product_id))).scalars().all()
    for s in existing:
        await db.delete(s)
    if payload.specs is not None:
        for sp in payload.specs:
            db.add(ProductSpec(product_id=product_id, **sp.model_dump()))
    await db.commit()
    await db.refresh(obj)
    return ok(to_dict(obj, include_relations=["brand", "category", "specs"]))


@router.delete("/products/{product_id}")
async def delete_product(product_id: int, _: dict = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    if not await Repository(Product, db).delete(product_id):
        raise HTTPException(status_code=404, detail="产品不存在")
    return ok({"id": product_id})


# ===================== 新闻 =====================
@router.get("/news")
async def list_news(db: AsyncSession = Depends(get_db)):
    items = await Repository(News, db).list(order_by=News.published_at)
    return ok([to_dict(n) for n in items])


@router.post("/news")
async def create_news(payload: NewsIn, _: dict = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    obj = await Repository(News, db).create(_sanitize(payload.model_dump()))
    return ok(to_dict(obj))


@router.get("/news/{news_id}")
async def get_news(news_id: int, _: dict = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    obj = await Repository(News, db).get(news_id)
    if obj is None:
        raise HTTPException(status_code=404, detail="新闻不存在")
    return ok(to_dict(obj))


@router.put("/news/{news_id}")
async def update_news(news_id: int, payload: NewsUpdate, _: dict = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    data = _sanitize(payload.model_dump(exclude_unset=True))
    obj = await Repository(News, db).update(news_id, data)
    if obj is None:
        raise HTTPException(status_code=404, detail="新闻不存在")
    return ok(to_dict(obj))


@router.delete("/news/{news_id}")
async def delete_news(news_id: int, _: dict = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    if not await Repository(News, db).delete(news_id):
        raise HTTPException(status_code=404, detail="新闻不存在")
    return ok({"id": news_id})


# ===================== 案例 =====================
@router.get("/cases")
async def list_cases(db: AsyncSession = Depends(get_db)):
    items = await Repository(Case, db).list(order_by=Case.published_at)
    return ok([to_dict(c) for c in items])


@router.post("/cases")
async def create_case(payload: CaseIn, _: dict = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    data = payload.model_dump(exclude={"tags"})
    _sanitize(data)
    data["tags"] = _json_store(payload.tags)
    obj = await Repository(Case, db).create(data)
    return ok(to_dict(obj))


@router.get("/cases/{case_id}")
async def get_case(case_id: int, _: dict = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    obj = await Repository(Case, db).get(case_id)
    if obj is None:
        raise HTTPException(status_code=404, detail="案例不存在")
    return ok(to_dict(obj))


@router.put("/cases/{case_id}")
async def update_case(case_id: int, payload: CaseUpdate, _: dict = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    data = payload.model_dump(exclude={"tags"}, exclude_unset=True)
    _sanitize(data)
    if payload.tags is not None:
        data["tags"] = _json_store(payload.tags)
    obj = await Repository(Case, db).update(case_id, data)
    if obj is None:
        raise HTTPException(status_code=404, detail="案例不存在")
    return ok(to_dict(obj))


@router.delete("/cases/{case_id}")
async def delete_case(case_id: int, _: dict = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    if not await Repository(Case, db).delete(case_id):
        raise HTTPException(status_code=404, detail="案例不存在")
    return ok({"id": case_id})


# ===================== 单页 CMS =====================
@router.get("/pages")
async def list_pages(db: AsyncSession = Depends(get_db)):
    items = await Repository(Page, db).list(order_by=Page.id)
    return ok([to_dict(p) for p in items])


@router.post("/pages")
async def create_page(payload: PageIn, _: dict = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    obj = await Repository(Page, db).create(_sanitize(payload.model_dump()))
    return ok(to_dict(obj))


@router.get("/pages/{page_id}")
async def get_page(page_id: int, _: dict = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    obj = await Repository(Page, db).get(page_id)
    if obj is None:
        raise HTTPException(status_code=404, detail="页面不存在")
    return ok(to_dict(obj))


@router.put("/pages/{page_id}")
async def update_page(page_id: int, payload: PageUpdate, _: dict = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    obj = await Repository(Page, db).update(page_id, _sanitize(payload.model_dump(exclude_unset=True)))
    if obj is None:
        raise HTTPException(status_code=404, detail="页面不存在")
    return ok(to_dict(obj))


@router.delete("/pages/{page_id}")
async def delete_page(page_id: int, _: dict = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    if not await Repository(Page, db).delete(page_id):
        raise HTTPException(status_code=404, detail="页面不存在")
    return ok({"id": page_id})


# ===================== 轮播 =====================
@router.get("/banners")
async def list_banners(db: AsyncSession = Depends(get_db)):
    items = await Repository(Banner, db).list(order_by=Banner.sort_order)
    return ok([to_dict(b) for b in items])


@router.post("/banners")
async def create_banner(payload: BannerIn, _: dict = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    obj = await Repository(Banner, db).create(payload.model_dump())
    return ok(to_dict(obj))


@router.get("/banners/{banner_id}")
async def get_banner(banner_id: int, _: dict = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    obj = await Repository(Banner, db).get(banner_id)
    if obj is None:
        raise HTTPException(status_code=404, detail="轮播不存在")
    return ok(to_dict(obj))


@router.put("/banners/{banner_id}")
async def update_banner(banner_id: int, payload: BannerUpdate, _: dict = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    obj = await Repository(Banner, db).update(banner_id, payload.model_dump(exclude_unset=True))
    if obj is None:
        raise HTTPException(status_code=404, detail="轮播不存在")
    return ok(to_dict(obj))


@router.delete("/banners/{banner_id}")
async def delete_banner(banner_id: int, _: dict = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    if not await Repository(Banner, db).delete(banner_id):
        raise HTTPException(status_code=404, detail="轮播不存在")
    return ok({"id": banner_id})


# ===================== 职位 =====================
@router.get("/jobs")
async def list_jobs(db: AsyncSession = Depends(get_db)):
    items = await Repository(Job, db).list(order_by=Job.published_at)
    return ok([to_dict(j) for j in items])


@router.post("/jobs")
async def create_job(payload: JobIn, _: dict = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    obj = await Repository(Job, db).create(_sanitize(payload.model_dump()))
    return ok(to_dict(obj))


@router.get("/jobs/{job_id}")
async def get_job(job_id: int, _: dict = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    obj = await Repository(Job, db).get(job_id)
    if obj is None:
        raise HTTPException(status_code=404, detail="职位不存在")
    return ok(to_dict(obj))


@router.put("/jobs/{job_id}")
async def update_job(job_id: int, payload: JobUpdate, _: dict = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    obj = await Repository(Job, db).update(job_id, _sanitize(payload.model_dump(exclude_unset=True)))
    if obj is None:
        raise HTTPException(status_code=404, detail="职位不存在")
    return ok(to_dict(obj))


@router.delete("/jobs/{job_id}")
async def delete_job(job_id: int, _: dict = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    if not await Repository(Job, db).delete(job_id):
        raise HTTPException(status_code=404, detail="职位不存在")
    return ok({"id": job_id})


# ===================== 询盘（处理） =====================
@router.get("/inquiries")
async def list_inquiries(
    status: int | None = None,
    type: str | None = Query(None, pattern="^(contact|franchise)$"),
    db: AsyncSession = Depends(get_db),
):
    conds = []
    if status is not None:
        conds.append(Inquiry.status == status)
    if type:
        conds.append(Inquiry.type == type)
    stmt = select(Inquiry).where(*conds).order_by(Inquiry.created_at.desc())
    items = (await db.execute(stmt)).scalars().all()
    return ok([to_dict(i) for i in items])


@router.get("/inquiries/{inquiry_id}")
async def get_inquiry(inquiry_id: int, _: dict = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    obj = await Repository(Inquiry, db).get(inquiry_id)
    if obj is None:
        raise HTTPException(status_code=404, detail="询盘不存在")
    return ok(to_dict(obj))


@router.put("/inquiries/{inquiry_id}")
async def handle_inquiry(inquiry_id: int, payload: HandleIn, _: dict = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    data = payload.model_dump(exclude_unset=True)
    if data.get("status") == 1:
        data["handled_at"] = utcnow()
    obj = await Repository(Inquiry, db).update(inquiry_id, data)
    if obj is None:
        raise HTTPException(status_code=404, detail="询盘不存在")
    return ok(to_dict(obj))


# ===================== 简历投递（处理） =====================
@router.get("/applications")
async def list_applications(
    status: int | None = None,
    job_id: int | None = None,
    db: AsyncSession = Depends(get_db),
):
    conds = []
    if status is not None:
        conds.append(Application.status == status)
    if job_id is not None:
        conds.append(Application.job_id == job_id)
    stmt = select(Application).where(*conds).order_by(Application.created_at.desc())
    items = (await db.execute(stmt)).scalars().all()
    return ok([to_dict(a) for a in items])


@router.get("/applications/{application_id}")
async def get_application(application_id: int, _: dict = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    obj = await Repository(Application, db).get(application_id)
    if obj is None:
        raise HTTPException(status_code=404, detail="投递不存在")
    return ok(to_dict(obj))


@router.put("/applications/{application_id}")
async def handle_application(application_id: int, payload: HandleIn, _: dict = Depends(get_current_admin), db: AsyncSession = Depends(get_db)):
    data = payload.model_dump(exclude_unset=True)
    if data.get("status") == 1:
        data["handled_at"] = utcnow()
    obj = await Repository(Application, db).update(application_id, data)
    if obj is None:
        raise HTTPException(status_code=404, detail="投递不存在")
    return ok(to_dict(obj))


# ===================== 管理员（仅 superadmin） =====================
@router.get("/admins")
async def list_admins(_: dict = Depends(require_role("superadmin")), db: AsyncSession = Depends(get_db)):
    items = await Repository(Admin, db).list(order_by=Admin.id)
    return ok([_admin_safe(a) for a in items])


@router.post("/admins")
async def create_admin(payload: AdminIn, _: dict = Depends(require_role("superadmin")), db: AsyncSession = Depends(get_db)):
    if not payload.password:
        raise HTTPException(status_code=422, detail="新建管理员必须设置密码")
    data = payload.model_dump(exclude={"password"})
    data["password_hash"] = hash_password(payload.password)
    obj = await Repository(Admin, db).create(data)
    return ok(_admin_safe(obj))


@router.get("/admins/{admin_id}")
async def get_admin(admin_id: int, _: dict = Depends(require_role("superadmin")), db: AsyncSession = Depends(get_db)):
    obj = await Repository(Admin, db).get(admin_id)
    if obj is None:
        raise HTTPException(status_code=404, detail="管理员不存在")
    return ok(_admin_safe(obj))


@router.put("/admins/{admin_id}")
async def update_admin(admin_id: int, payload: AdminUpdate, _: dict = Depends(require_role("superadmin")), db: AsyncSession = Depends(get_db)):
    data = payload.model_dump(exclude={"password"}, exclude_unset=True)
    if payload.password:
        data["password_hash"] = hash_password(payload.password)
    obj = await Repository(Admin, db).update(admin_id, data)
    if obj is None:
        raise HTTPException(status_code=404, detail="管理员不存在")
    return ok(_admin_safe(obj))


@router.delete("/admins/{admin_id}")
async def delete_admin(admin_id: int, _: dict = Depends(require_role("superadmin")), db: AsyncSession = Depends(get_db)):
    if not await Repository(Admin, db).delete(admin_id):
        raise HTTPException(status_code=404, detail="管理员不存在")
    return ok({"id": admin_id})


# ===================== 文件上传 =====================
@router.post("/upload")
async def upload_file(
    file: UploadFile = File(...),
    _: dict = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
):
    content = await file.read()
    max_bytes = settings.upload_image_max_mb * 1024 * 1024
    if len(content) > max_bytes:
        raise HTTPException(status_code=422, detail=f"图片过大（≤{settings.upload_image_max_mb}MB）")
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in (".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg"):
        raise HTTPException(status_code=422, detail="仅支持图片格式（png/jpg/gif/webp/svg）")
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    filename = f"img_{uuid.uuid4().hex}{ext}"
    (UPLOAD_DIR / filename).write_bytes(content)
    return ok({"url": f"/uploads/{filename}"})
