"""简易内存限流（DEV §6.5 / §14.1 防刷）。

用于公开提交接口 /inquiries、/applications，按客户端 IP 限频，防止垃圾投递。
生产环境建议替换为 Redis + 网关层限流；本期仅做开发期基础防护。
"""
import time
from collections import defaultdict, deque

from fastapi import HTTPException, Request, status

# 每 IP 在窗口期内的请求计数
_LIMITS: dict[str, deque] = defaultdict(deque)
_WINDOW_SECONDS = 60
_MAX_PER_WINDOW = 20


async def rate_limit(request: Request) -> None:
    """对当前客户端 IP 限流；超限返回 429。"""
    ident = request.client.host if request.client else "unknown"
    now = time.time()
    dq = _LIMITS[ident]
    # 清理窗口外的旧记录
    while dq and dq[0] <= now - _WINDOW_SECONDS:
        dq.popleft()
    if len(dq) >= _MAX_PER_WINDOW:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="提交过于频繁，请稍后再试",
        )
    dq.append(now)
