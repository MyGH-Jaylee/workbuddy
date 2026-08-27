"""鉴权路由（本期实现登录鉴权，覆盖 PRD 原「无鉴权」）。

- POST /login：校验 admins 表 + bcrypt（verify_password），签发 JWT（DEV §8.4 / §14.1）。
- GET /me：返回当前管理员信息（依赖 get_current_admin 解析令牌）。
"""
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import get_current_admin
from app.core.security import create_access_token, verify_password
from app.models import Admin
from app.schemas.common import ok

router = APIRouter(prefix="/api/v1/admin", tags=["auth"])


class LoginIn(BaseModel):
    username: str
    password: str


@router.post("/login")
async def login(payload: LoginIn, db: AsyncSession = Depends(get_db)) -> dict:
    result = await db.execute(select(Admin).where(Admin.username == payload.username))
    admin = result.scalars().first()
    if admin is None or admin.status != 1 or not verify_password(payload.password, admin.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="用户名或密码错误")
    token = create_access_token(subject=admin.username, role=admin.role)
    return ok({"token": token, "role": admin.role, "username": admin.username})


@router.get("/me")
async def me(
    current: dict = Depends(get_current_admin),
    db: AsyncSession = Depends(get_db),
) -> dict:
    result = await db.execute(select(Admin).where(Admin.username == current["sub"]))
    admin = result.scalars().first()
    if admin is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="用户不存在")
    return ok(
        {
            "username": admin.username,
            "role": admin.role,
            "display_name": admin.display_name,
        }
    )
