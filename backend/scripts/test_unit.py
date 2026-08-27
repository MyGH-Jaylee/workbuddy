"""M5 单元测试（纯函数，无需 pytest 依赖；backend/ 下 `python scripts/test_unit.py`）。

覆盖：sanitize_html 白名单过滤、localize 双语回退、serializers._parse_json。
设计：用 SimpleNamespace 模拟 ORM 模型（免建库/免会话），直接断言纯函数行为。
退出码：全 PASS 返回 0；有失败返回 1（便于 CI 门禁）。
"""
import sys
from types import SimpleNamespace

sys.path.insert(0, ".")  # 使 `import app...` 可用（脚本从 backend/ 运行）

from app.core.sanitize import sanitize_html  # noqa: E402
from app.services.localize import loc  # noqa: E402
from app.services.serializers import _parse_json  # noqa: E402


def main():
    checks = []

    def ok(name, cond, extra=""):
        # 记录 (名称, 是否通过) 便于末尾汇总；即时打印便于人工排查
        checks.append((name, bool(cond)))
        print(("PASS" if cond else "FAIL"), name, extra)

    # ---------- sanitize_html：富文本白名单过滤（防 XSS）----------
    # script 标签及其内容应被整体剥离，安全标签保留
    out = sanitize_html('<p>hi</p><script>alert(1)</script><b>x</b>')
    ok("sanitize strips script", "<script>" not in out and "alert" not in out and "<b>x</b>" in out, out)

    # href 中的 javascript: 伪协议应被阻断（防点击执行）
    out = sanitize_html('<a href="javascript:alert(1)">x</a>')
    ok("sanitize blocks js url", "javascript:" not in out, out)

    # on* 事件属性应移除，但 data:image 的 src 应保留（合法内联图）
    out = sanitize_html('<img src="data:image/png;base64,xx" onerror="evil()">')
    ok("sanitize drops onerror", "onerror" not in out and "src=" in out, out)

    # 安全标签原样保留（不误杀正常富文本）
    out = sanitize_html('<p>ok</p>')
    ok("sanitize keeps safe tag", out == "<p>ok</p>", out)

    # 空值/None 返回空串（边界）
    ok("sanitize empty/None", sanitize_html(None) == "" and sanitize_html("") == "")

    # ---------- localize：双语字段选择与回退 ----------
    m = SimpleNamespace(name_zh="中", name_en="EN")
    ok("loc zh", loc(m, "name_zh", "name_en", "zh") == "中")  # 中文存在 → 取中文
    ok("loc en", loc(m, "name_zh", "name_en", "en") == "EN")  # 英文存在 → 取英文

    # 目标语言为空时回退到另一语言（避免前端空白）
    m_zh_empty = SimpleNamespace(name_zh="", name_en="EN")
    ok("loc zh fallback", loc(m_zh_empty, "name_zh", "name_en", "zh") == "EN")  # 中文空 → 取英文

    m_en_empty = SimpleNamespace(name_zh="中", name_en="")
    ok("loc en fallback", loc(m_en_empty, "name_zh", "name_en", "en") == "中")  # 英文空 → 取中文

    # ---------- _parse_json：DB JSON 列解析 ----------
    ok("parse_json valid list", _parse_json('["a","b"]') == ["a", "b"])  # 合法 JSON → 数组
    ok("parse_json invalid -> []", _parse_json("not-json") == [])  # 非法 → 默认空数组
    ok("parse_json none -> []", _parse_json(None) == [])  # None → 默认空数组
    ok("parse_json none -> default", _parse_json(None, {}) == {})  # 显式 default → 用 default

    # 汇总：有失败则退出码 1（CI 门禁据此拦截发布）
    failed = [n for n, c in checks if not c]
    print("\nSUMMARY:", "ALL PASS" if not failed else f"{len(failed)} FAILED: {failed}")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
