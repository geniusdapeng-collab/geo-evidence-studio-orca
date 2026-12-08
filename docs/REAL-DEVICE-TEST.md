# 本地验收入口

用 `pnpm geo:test` 验证新库、独立夹具、真实输入、证据计算、文章审批和工具桥。用 `pnpm geo:studio` 打开空库，分别检查桌面和移动布局、问题和文稿列表、未知指标与首启提示。

配置业务案例后，导入至少一条已获得许可的本地回答，核对问题 ID、原文、样本来源和 SHA-256。验证重复配置、不同案例冲突、夹具拒绝、空回答拒绝。公开发布需单独授权，回归用本地导出。

WorkLoom 的组合工作台使用 README 中的独立 PostgreSQL 与三端入口。原始试点验收和样本口径见上游，不随本实例装载。 [上游历史验收](https://github.com/geniusdapeng-collab/geo-evidence-studio/blob/main/docs/REAL-DEVICE-TEST.md)
