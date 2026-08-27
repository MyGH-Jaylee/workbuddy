"""应用配置（pydantic-settings）。环境变量前缀 HUBIT_。"""
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

# backend/ 目录（config.py 位于 backend/app/core/，上溯三级到 backend）
BACKEND_DIR = Path(__file__).resolve().parents[2]
# 上传目录（图片 / 简历），与 main.py 挂载的 /uploads 静态目录一致（DEV §6.4）
UPLOAD_DIR = BACKEND_DIR / "uploads"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="HUBIT_")

    app_name: str = "枢光 Hublit 3C 网站"
    # SQLite（本期）；切换 PostgreSQL 改此 URL（DB §8）。
    # 使用绝对路径，确保 uvicorn / init_db / 测试无论从哪个目录运行都指向同一库文件。
    database_url: str = f"sqlite+aiosqlite:///{(BACKEND_DIR / 'hublit.db').as_posix()}"
    # 开发期前端地址；生产改为正式域名（DEV §6.5）
    cors_origins: list[str] = ["http://localhost:5173", "http://localhost:5174"]
    # JWT（本期实现登录鉴权，覆盖 PRD 原「无鉴权」）
    jwt_secret: str = "CHANGE_ME_IN_PROD"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 8
    # 上传限制（DEV §6.4）
    upload_image_max_mb: int = 5
    upload_resume_max_mb: int = 10


settings = Settings()
