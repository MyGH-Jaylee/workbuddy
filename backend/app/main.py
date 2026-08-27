"""枢光 Hublit 3C 网站 · FastAPI 应用入口（阶段 0 脚手架，业务路由在 M2 填充）。

职责（对应 DEV §6）：
1) 创建 FastAPI 实例并声明元信息（标题/版本，version 与 openapi.json 的 info.version 一致）；
2) 注册 CORS 中间件——开发期由 Vite proxy 反代，生产由 Nginx 反代或域名白名单（DEV §6.5）；
3) 挂载三个路由组：public（公开站点）/ admin（后台 CRUD，需 JWT）/ auth（登录鉴权）；
4) 暴露 /api/v1/health 健康检查，供运维与冒烟脚本验证服务存活；
5) 挂载 /uploads 静态目录，对外提供上传的图片/简历文件（DEV §6.4）。
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

# 三组路由（各自在 router 内部声明完整前缀：public=/api/v1；admin/auth=/api/v1/admin）
from app.api.routers import admin, auth, public
# 配置对象与上传目录（路径定义见 core/config.py）
from app.core.config import UPLOAD_DIR, settings

# 创建应用实例；version=0.2.0 与 openapi.json 的 info.version 一致（M5 已回写为 41 路径）
app = FastAPI(title="枢光 Hublit 3C 网站 API", version="0.2.0")

# ---- CORS 跨域 ----
# 开发期：前台(:5173)/后台(:5174) 与后端(:8000) 跨端口，需放行；
# 生产：改为正式域名白名单，避免任意来源调用（DEV §6.5）。
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,  # 默认放行本地 5173/5174
    allow_credentials=True,                # 允许带 Cookie/Authorization（JWT 走请求头）
    allow_methods=["*"],                   # 放行所有方法（GET/POST/PUT/DELETE 等）
    allow_headers=["*"],                   # 放行所有请求头（含 Authorization）
)

# ---- 路由挂载 ----
# 各 router 已在内部声明完整前缀，故此处不再传 prefix；
# admin 的写操作依赖 get_current_admin（JWT 校验），详见 core/deps.py
app.include_router(public.router)  # 公开站点接口（产品/新闻/案例/职位/搜索/询盘/投递）
app.include_router(admin.router)   # 后台 CRUD（需 JWT；/admin/admins 额外需 superadmin）
app.include_router(auth.router)    # 登录与 /admin/me（签发/解析 JWT）


@app.get("/api/v1/health", tags=["system"])
def health() -> dict:
    """健康检查：返回统一包 {code,message,data}，供运维与 verify 脚本探活。"""
    return {"code": 200, "message": "OK", "data": {"status": "up"}}


# ---- 静态资源：上传文件 ----
# 启动时确保目录存在（图片/简历落盘于此），再挂载为 /uploads（DEV §6.4）；
# 生产建议替换为对象存储 + 签名 URL（见验收报告 §6）
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")
