"""统一响应包 {code, message, data} 与分页结构（DEV §1.2 / §6.2）。

接口实际返回 Python dict（经 ok/page_resp 构造），不依赖 Pydantic 模型，
避免运行期泛型下标报错。
"""
from typing import Any


def ok(data: Any = None, message: str = "OK") -> dict:
    """统一成功响应包 {code, message, data}（DEV §6.2）。"""
    return {"code": 200, "message": message, "data": data}


def page_resp(items: list, total: int, page: int, page_size: int) -> dict:
    """统一分页响应（DEV §6.2 / §6.3）。data 内结构 {list, total, page, page_size}。"""
    return {
        "code": 200,
        "message": "OK",
        "data": {"list": items, "total": total, "page": page, "page_size": page_size},
    }
