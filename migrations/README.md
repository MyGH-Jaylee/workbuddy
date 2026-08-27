# 枢光（Hublit）3C 网站 · 数据库迁移脚本

本目录存放可版本化的数据库迁移脚本，由 `db_init.sql`（一次性全量脚本）拆分而来，便于团队协作与增量升级。

## 文件清单

| 文件 | 内容 | 依赖 |
| --- | --- | --- |
| `001_schema.sql` | 13 张表的 `CREATE TABLE`、索引、外键约束（建表 + 索引，不含数据） | 无 |
| `002_seed.sql` | 种子数据：8 个产品一级分类、2 个新闻分类、品牌示例、superadmin、3 个单页占位 | `001_schema.sql` |

> 完整建表 DDL、字段说明与数据字典见 `DB_枢光Hublit_3C网站.md` 与 `db_init.sql`；实体关系图见 `er_db_枢光Hublit.svg`。

## 执行顺序

SQLite（按编号顺序，先 schema 后 seed）：

```bash
sqlite3 hublit.db < migrations/001_schema.sql
sqlite3 hublit.db < migrations/002_seed.sql
```

或在 Python（FastAPI 启动时）中使用 `sqlite3` 模块依次 `executescript` 读取执行。

## 幂等与可重放

- `001_schema.sql`：所有 `CREATE TABLE` / `CREATE INDEX` 均带 `IF NOT EXISTS`，重复执行安全。
- `002_seed.sql`：所有 `INSERT` 使用 `INSERT OR IGNORE`，依赖唯一约束（slug / username / 品牌名 / 单页 slug）避免重复插入；重复执行不会报错。
- **注意**：迁移脚本**只增不改**已有数据。如需变更已有行（如改分类名），新增一个 `00x_*.sql` 用 `UPDATE` 处理，不要修改已发布的历史迁移。

## 新增迁移的约定

1. 命名：`NNN_动词_对象.sql`，序号递增（如 `003_add_coupon.sql`）。
2. 破坏性变更（DROP/ALTER 列）需提供回滚段落与说明，并评估数据丢失风险。
3. 每次新增迁移同步更新本 README 的「文件清单」与「执行顺序」。
4. 生产环境建议在事务中执行，并在执行前备份 `hublit.db`（及 `-wal` / `-shm`）。

## 方言提示

- SQLite 的 `JSON` 字段在本项目以 `TEXT` 存储（如 `gallery_json` / `tags`），应用层做序列化。
- 迁移至 PostgreSQL 时：`AUTOINCREMENT` → `SERIAL` / `GENERATED`，`TEXT` JSON → `JSONB`，`strftime(...)` 默认值改为 `now()`；可借助 Alembic 管理。

## 回滚

历史迁移已执行的**不建议回滚**。确需回滚时，按反向顺序对目标表执行 `DROP TABLE` / `DELETE`，并先备份数据。
