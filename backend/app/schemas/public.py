"""公开接口请求体（DEV §7.4 / §7.5）。

询盘/投递为公开提交，采用手机号与邮箱正则校验（不引入 email-validator 依赖）。
"""
from pydantic import BaseModel, Field

_PHONE = r"^1[3-9]\d{9}$"
_EMAIL = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"


class InquiryIn(BaseModel):
    """提交询盘（联系我们 / 加盟）。对应 openapi InquiryCreate。"""

    type: str = Field(pattern="^(contact|franchise)$")
    name: str
    company: str | None = None
    phone: str = Field(pattern=_PHONE)
    email: str = Field(pattern=_EMAIL)
    product_id: int | None = None
    message: str
