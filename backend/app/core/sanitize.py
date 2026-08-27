"""富文本安全过滤（白名单，DEV §14.1 防 XSS）。

生产环境强烈建议改用 bleach / nh3 等专业库；本期提供无外部依赖的基础白名单：
- 仅保留安全标签与有限属性；
- 剥离 <script>/<style>/<iframe> 等及其内容；
- 移除所有 on* 事件属性；
- 链接/图片 URL 仅允许 http(s)/相对路径/data:image，阻断 javascript: 伪协议。
"""
from html.parser import HTMLParser

_ALLOWED_TAGS = {
    "p", "br", "strong", "em", "u", "b", "i", "h1", "h2", "h3", "h4",
    "ul", "ol", "li", "a", "img", "blockquote", "span", "div", "section",
    "table", "thead", "tbody", "tr", "td", "th", "hr",
}
_SELF_CLOSE = {"br", "img", "hr"}
_DROP_TAGS = {"script", "style", "iframe", "object", "embed"}
# 按标签允许的属性白名单
_SAFE_ATTRS = {"a": {"href"}, "img": {"src", "alt", "title"}}


def _safe_url(url: str) -> bool:
    u = (url or "").strip().lower()
    return u.startswith(("http://", "https://", "/", "#", "data:image/"))


class _Sanitizer(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.out: list[str] = []
        self._drop_depth = 0

    def handle_starttag(self, tag: str, attrs: list) -> None:
        if self._drop_depth:
            return
        if tag in _DROP_TAGS:
            self._drop_depth += 1
            return
        if tag not in _ALLOWED_TAGS:
            return
        safe: list[str] = []
        allowed = _SAFE_ATTRS.get(tag, set())
        for k, v in attrs:
            kl = k.lower()
            if kl.startswith("on"):  # 事件属性一律移除
                continue
            if kl in allowed:
                if (kl in ("href", "src")) and not _safe_url(v or ""):
                    continue
                safe.append(f'{k}="{v}"' if v is not None else k)
        attr_str = (" " + " ".join(safe)) if safe else ""
        if tag in _SELF_CLOSE:
            self.out.append(f"<{tag}{attr_str}>")
        else:
            self.out.append(f"<{tag}{attr_str}>")

    def handle_endtag(self, tag: str) -> None:
        if self._drop_depth:
            if tag in _DROP_TAGS:
                self._drop_depth -= 1
            return
        if tag not in _ALLOWED_TAGS or tag in _SELF_CLOSE:
            return
        self.out.append(f"</{tag}>")

    def handle_data(self, data: str) -> None:
        if not self._drop_depth:
            self.out.append(data)


def sanitize_html(html: str | None) -> str:
    """对富文本做白名单过滤；空值返回空串。"""
    if not html:
        return ""
    parser = _Sanitizer()
    parser.feed(html)
    return "".join(parser.out)
