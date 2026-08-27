"""JWT 与密码工具（本期实现登录鉴权，覆盖 PRD 原「无鉴权」）。"""
from datetime import datetime, timedelta, timezone

import bcrypt
from jose import jwt

from app.core.config import settings


def create_access_token(subject: str, role: str, expires_minutes: int | None = None) -> str:
    """签发访问令牌，payload 含 sub（用户名）与 role（superadmin/editor）。"""
    expire = datetime.now(timezone.utc) + timedelta(
        minutes=expires_minutes or settings.access_token_expire_minutes
    )
    payload = {"sub": subject, "role": role, "exp": expire}
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def decode_access_token(token: str) -> dict:
    """解码并校验令牌，失败抛 JWTError（由 deps 捕获为 401）。"""
    return jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])


def hash_password(password: str) -> str:
    """生成 bcrypt 哈希（DB §4.13 / DEV §8.4），用于种子与管理员改密。

    说明：环境安装 bcrypt 4.x/5.x 与 passlib 1.7.4 不兼容（passlib 内部探测触发
    72 字节限制告警），故直接使用 bcrypt 而非 passlib 封装。
    """
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def verify_password(password: str, password_hash: str) -> bool:
    """校验明文口令与 bcrypt 哈希是否匹配（M2 登录校验使用）。"""
    return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("utf-8"))
