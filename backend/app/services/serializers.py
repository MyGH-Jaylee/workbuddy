"""ORM → 响应字典序列化（DEV §7 公开 / §8 后台）。

- 公开接口返回「无后缀本地化字段」（name/title/summary/content 等），由 localize 决定；
  其中 JSON 列（tags / gallery_json）经 `_parse_json` 解析为 Python 对象返回。
- 后台接口返回完整字段（含 `_zh/_en`），由 to_dict 通用转换；
  ⚠️ to_dict 返回的是**原始列值**——JSON 列仍是字符串，前端消费时需自行 parse
  （已踩坑：后台 Cases 的 tags 为字符串，前端按数组用会报错；详见 memory）。
"""
import json

from app.services.localize import loc


def _parse_json(field: str | None, default=None):
    """将 DB 中存储的 JSON 字符串解析为 Python 对象；解析失败返回 default。

    用于公开接口的 tags/gallery_json：DB 存 `'["a","b"]'`，此处解析为 `["a","b"]`。
    后台接口不经过此函数，故后台返回的 tags 仍是字符串（前端需 parse）。
    """
    if not field:
        # 空值：未显式传 default 时回退为空数组（多数 JSON 列语义为列表）
        return default if default is not None else []
    try:
        return json.loads(field)  # 字符串 → Python 对象
    except (json.JSONDecodeError, TypeError):
        return default if default is not None else []  # 解析失败回退，避免 500


def banner_to_public(b) -> dict:
    return {
        "id": b.id,
        "title": b.title,
        "image_url": b.image_url,
        "link_url": b.link_url,
        "sort_order": b.sort_order,
    }


def category_to_public(c, lang: str) -> dict:
    children = sorted(getattr(c, "children", []), key=lambda x: x.sort_order)
    return {
        "id": c.id,
        "name": loc(c, "name_zh", "name_en", lang),
        "slug": c.slug,
        "sort_order": c.sort_order,
        "children": [category_to_public(ch, lang) for ch in children],
    }


def brand_to_public(br, lang: str) -> dict:
    return {
        "id": br.id,
        "name": loc(br, "name_zh", "name_en", lang),
        "logo_url": br.logo_url,
        "is_self_owned": br.is_self_owned,
    }


def product_to_public(p, lang: str) -> dict:
    return {
        "id": p.id,
        "name": loc(p, "name_zh", "name_en", lang),
        "model": p.model,
        "summary": loc(p, "summary_zh", "summary_en", lang),
        "cover_image": p.cover_image,
        "price_ref": p.price_ref,
        "is_recommend": p.is_recommend,
        "status": p.status,
        "brand": {"id": p.brand.id, "name": loc(p.brand, "name_zh", "name_en", lang)}
        if p.brand
        else None,
        "category": {"id": p.category.id, "name": loc(p.category, "name_zh", "name_en", lang)}
        if p.category
        else None,
    }


def product_detail_to_public(p, lang: str) -> dict:
    d = product_to_public(p, lang)
    d.update(
        {
            "description": loc(p, "description_zh", "description_en", lang),
            "gallery_json": _parse_json(p.gallery_json),
            "specs": [
                {
                    "name": loc(s, "name_zh", "name_en", lang),
                    "value": loc(s, "value_zh", "value_en", lang),
                }
                for s in getattr(p, "specs", [])
            ],
        }
    )
    return d


def news_to_public(n, lang: str) -> dict:
    return {
        "id": n.id,
        "title": loc(n, "title_zh", "title_en", lang),
        "summary": loc(n, "summary_zh", "summary_en", lang),
        "cover_image": n.cover_image,
        "author": n.author,
        "published_at": n.published_at,
        "category_id": n.category_id,
    }


def news_detail_to_public(n, lang: str) -> dict:
    d = news_to_public(n, lang)
    d["content"] = loc(n, "content_zh", "content_en", lang)
    return d


def case_to_public(c, lang: str) -> dict:
    return {
        "id": c.id,
        "title": loc(c, "title_zh", "title_en", lang),
        "summary": loc(c, "summary_zh", "summary_en", lang),
        "cover_image": c.cover_image,
        "tags": _parse_json(c.tags),
        "author": c.author,
        "published_at": c.published_at,
        "category_id": c.category_id,
    }


def case_detail_to_public(c, lang: str) -> dict:
    d = case_to_public(c, lang)
    d["content"] = loc(c, "content_zh", "content_en", lang)
    return d


def job_to_public(j, lang: str) -> dict:
    return {
        "id": j.id,
        "type": j.type,
        "title": loc(j, "title_zh", "title_en", lang),
        "department": j.department,
        "location": loc(j, "location_zh", "location_en", lang),
        "status": j.status,
        "published_at": j.published_at,
    }


def job_detail_to_public(j, lang: str) -> dict:
    d = job_to_public(j, lang)
    d["description"] = loc(j, "description_zh", "description_en", lang)
    return d


def to_dict(obj, include_relations: list[str] | None = None) -> dict:
    """通用 ORM → 字典（后台详情/列表用）。

    ⚠️ 返回**原始列值**：含 `_zh/_en` 双语字段，且 JSON 列（tags/gallery_json）
    仍为字符串（不经 _parse_json）。前台/后台前端消费 JSON 列时需自行解析。
    include_relations 指定要展开的关系名；集合展开为列表，单值展开为字典。
    """
    # 取该表所有列的原始值（列名 → 属性值）
    d = {c.name: getattr(obj, c.name) for c in obj.__table__.columns}
    if include_relations:
        for rel in include_relations:
            val = getattr(obj, rel, None)  # 取关系属性（需已加载，否则异步下报 MissingGreenlet）
            if isinstance(val, list):
                d[rel] = [to_dict(x) for x in val]  # 一对多 → 列表
            elif val is not None:
                d[rel] = to_dict(val)  # 多对一 → 字典
    return d
