"""双语字段本地化工具（DEV §1.3）。

业务数据以 `_zh` / `_en` 后缀存储；公开接口按 `lang` 返回无后缀的本地化字段，
同时前端可读取 `_zh/_en` 原值做即时切换。

fallback 策略：目标语言字段为空时，回退到另一种语言，避免前端出现空白。
"""
from typing import Any


def loc(model: Any, zh_field: str, en_field: str, lang: str) -> Any:
    """从 ORM 模型取本地化字段值；目标语言为空则回退到另一语言。"""
    value = getattr(model, zh_field) if lang == "zh" else getattr(model, en_field)
    if value:
        return value
    fallback = getattr(model, en_field) if lang == "zh" else getattr(model, zh_field)
    return fallback
