# GEO Evidence Studio ORCA

面向品牌和内容运营团队的 AI 回答监测工作台。导入确认过的品牌与问题，采集或导入原始回答，复核品牌提及、引用来源、风险和样本证据，再按问题组织文章草案。

[English](README.en.md) · [ORCA 设计](docs/ORCA.md) · [Orca 工作区](orca.yaml) · [上游项目](https://github.com/geniusdapeng-collab/geo-evidence-studio) · [Apache-2.0](LICENSE)

## 启动独立 Studio

使用 Node.js **≥24.0.0**。Studio 使用 Node 内置 SQLite。首次启动会建立表结构，页面以空状态打开。

```bash
git clone https://github.com/geniusdapeng-collab/geo-evidence-studio-orca.git
cd geo-evidence-studio-orca
node apps/geo-evidence-studio/cli.mjs serve
```

打开 http://127.0.0.1:4327。SQLite 默认位于 `var/geo-evidence-studio-orca/studio.sqlite`，可用 `GEO_STUDIO_DB` 或 `--db` 指定独立实例。监听默认在回环地址。HTTP API 若设置 `GEO_STUDIO_TOKEN`，请求须携带相应的 Bearer 令牌。

## 导入一个业务案例

创建一份 JSON，提供区分案例的 `id`、展示名 `name`、品牌正式名称 `brand.canonicalName` 和 1 到 1000 条确认过的 `queries`。每条问题需要唯一 `id` 与 `text`。可填写 `category`、`categoryLabel`、`priority`、`risk` 和 `product`。案例 ID 和问题 ID 使用小写字母、数字、连字符或下划线。自有域名、别名、竞品、风险词与事实来源均可配置。 [案例清单格式](docs/GEO-CASE-INPUT.md)

```bash
node apps/geo-evidence-studio/cli.mjs init --case /absolute/path/case.json
node apps/geo-evidence-studio/cli.mjs run --provider manual-import --file /absolute/path/answers.jsonl
node apps/geo-evidence-studio/cli.mjs report
```

回答文件每行有一个 JSON 对象，包含 `queryId` 和 `answer`。可补充 `model` 与实际 `citations`。同一案例清单可以重复导入。换品牌或修改已确认的问题版本时，使用另一数据库保留原证据归属。已配置真实模型和本次采集授权时，可选择 `deepseek` 或 `deepseek-search`。由操作者通过环境提供凭据。

使用 `articles` 生成审核草案。使用 `publish --article-id ID --channel local --approved-by NAME` 导出已确认草案与记录。配置客户发布通道后才使用对应接入方式。报告中的「未测量」表示样本或必要配置不足。工作区会保留样本、引用、证据摘要和发布回执。

## 独立回归夹具

测试代码保留已标记的历史案例。通过专用文件名显式装配后，才能运行测试采集。业务库接收实际回答。

```bash
node apps/geo-evidence-studio/cli.mjs init --fixture-case --db var/geo-fixture-local.sqlite
node apps/geo-evidence-studio/cli.mjs run --provider fixture --limit 100 --db var/geo-fixture-local.sqlite
pnpm geo:test
```

## 接入 WorkLoom 组合工作台

[工具桥](bundles/geo-growth/connectors/geo-evidence/executor.mjs) 使用 `GEO_EVIDENCE_STUDIO_URL=http://127.0.0.1:4327`。若 Studio 开启 API 令牌，桥接进程读取 `GEO_EVIDENCE_STUDIO_TOKEN`。

在仓库根安装依赖，复制 `.env.example`，设置独立的 `JWT_SECRET` 和 `PII_SALT`，启动 Compose 的 PostgreSQL 服务。首次迁移后开通真实管理员。

```bash
pnpm install --frozen-lockfile
cp .env.example .env
docker compose up -d postgres
pnpm db:migrate
read -rs WORKLOOM_ORCA_OWNER_PASSWORD
printf '\n'
WORKLOOM_ORCA_OWNER_PASSWORD="$WORKLOOM_ORCA_OWNER_PASSWORD" pnpm orca:owner evidence-team owner@example.com 'GEO 证据工作区'
unset WORKLOOM_ORCA_OWNER_PASSWORD
pnpm preview:all
```

PC 4560、员工移动 4561、客户 H5 4562、API 9660、PostgreSQL 6200。客户入口采用部署方签发的链接，配置 `SERVICE_C_WORKSPACE_ID`、`SERVICE_C_H5_ENTRY_SECRET` 与站点键 `geo-evidence-studio-orca`。源码桌面为 `pnpm app`，独立桌面安装包使用首次管理员开通。

组合工作台的视频模块提供内置角色陈卓（`chen-zhuo`），可在明确选用该功能时使用。资产和角色选择规则见 [角色库](docs/character-registry.md)。

## 源码和验证入口

- [Studio CLI](apps/geo-evidence-studio/cli.mjs) · [HTTP 和页面](apps/geo-evidence-studio/server.mjs) · [SQLite](apps/geo-evidence-studio/lib/store.mjs) · [采集与证据](apps/geo-evidence-studio/lib/service.mjs)
- [部署和验收说明](docs/REAL-DEVICE-TEST.md) · [WorkLoom 受控上下文](WORKLOOM_PRODUCT_CONTEXT.md) · [开发约定](AGENTS.md)

<!-- CAPABILITIES:BEGIN -->
<!-- 本区块由 scripts/generate-capabilities.mjs 自动生成（2026-12-08），请勿手改；重跑 pnpm capabilities 更新 -->

## 代码与资产速览（自动生成）

本导览检查 manifest、脚本和文件入口。目录可发现、实际可调用、结果已验证分别记录；缺少同提交独立运行证据时后两项为未验证。岗位、技能与管线数是声明资产数，不是生产实测通过数。

- 🖥 **三端应用入口**：PC 工作台 · 员工移动工作台 · 客户 H5 服务前台
- 📦 **行业包声明资产**：bundles/ai-video/ · bundles/geo-growth/ · bundles/hotel/
- 🧑‍💼 **岗位与交互入口**：数字员工中心（`/agents`） · 织伴数字人组件 · 语音与口型引擎
- 🖐 **电脑操作接口**：浏览器与桌面驱动接口 · HTTP / MCP 工位入口
- ⚙ **共享基础模块（目录存在性）**：围栏判定 · 技能分发组件 · 任务编排基础组件 · 夜班状态与调度 · 模型路由与用量记录 · 发布适配层（默认演练） 等 15 项
- 🎬 **内容生产专用入口**：视频工位 · 媒资与交付 · 白板与口播解释片
- ✅ **验证与维护命令**：环境安装脚本 · 主测试套件 · GEO 域套件 · 酒店域套件 · 发布门禁 · 五元事件验链 等 8 项
- 📚 **演示与说明资产**：静态演示原型 ×12 · 官网静态页面 · official 技能目录 ×9 · 历史能力导览 PPT · 模拟数据说明

本仓 manifest 共声明 **85 条岗位定义、94 项技能路径、11 条管线**；岗位按 `preset_key` 去重为 **81 个不同标识**。实际组合以主包与装配器为准。

完整来源与边界见 [自动导览](docs/capabilities.auto.md) 和 [机器清单](docs/capabilities.auto.json)；首次体验按下文“快速开始”准备隔离环境。
<!-- CAPABILITIES:END -->
