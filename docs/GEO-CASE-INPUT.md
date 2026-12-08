# GEO 案例清单

使用客户确认的实际品牌资料和本轮问题。清单只在调用 `init --case FILE` 时写入该实例。

| 字段 | 规则 |
|---|---|
| `id`、`name` | 稳定案例 ID 与展示名称 |
| `brand.canonicalName` | 品牌正式名称，参与品牌提及统计 |
| `brand.aliases`、`brand.shortAlias`、`brand.shortAliasContextTerms` | 可选别名和短别名消歧上下文，使用已核对名称 |
| `brand.ownedDomains` | 可选官网和自有来源域名，如 `example.invalid`，填写域名 |
| `competitors`、`negativeDomains`、`positiveTerms`、`negativeTerms` | 可选竞品、来源和判定词列表 |
| `sourceNotes` | 用于文章草案的已提供事实来源或核对记录 |
| `queries` | 至多 1000 条，必填 `id` 和 `text`，可填 `category`、`categoryLabel`、`priority`、`risk`、`product` |

问题可指定 `P0`、`P1` 或 `P2`，整体默认 `P1`。风险标记使用 JSON 布尔值。案例 ID、问题 ID 和类别代码接受小写字母、数字、连字符和下划线。回答导入按已确认问题的 ID 对齐。问卷版本与 SQLite 实例绑定，因此换品牌或修改问题时使用独立数据库。

```json
{
  "id": "your-case-id",
  "name": "实际项目名称",
  "brand": { "canonicalName": "已确认的品牌名" },
  "queries": [
    { "id": "question-01", "text": "客户已经确认的问题原文" }
  ]
}
```
