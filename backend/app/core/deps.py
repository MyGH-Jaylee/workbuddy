"""鉴权依赖（本期实现登录鉴权）。

get_current_admin：校验 Bearer 令牌，返回 {sub, role}；缺失/无效 → 401。
require_role(role)：角色拦截装饰，非指定角色 → 403（editor 不可访问用户权限）。
"""
from typing import Any

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError

from app.core.security import decode_access_token

bearer_scheme = HTTPBearer(auto_error=False)

CurrentAdmin = dict[str, Any]


async def get_current_admin(
    creds: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> CurrentAdmin:
    if creds is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="未登录或令牌缺失")
    try:
        payload = decode_access_token(creds.credentials)
    except JWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="无效或已过期的令牌")
    return {"sub": payload.get("sub"), "role": payload.get("role")}


def require_role(role: str):
    async def checker(admin: CurrentAdmin = Depends(get_current_admin)) -> CurrentAdmin:
        if admin.get("role") != role:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="权限不足")
        return admin

    return checker
