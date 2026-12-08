# GEO Evidence Studio ORCA

A local workspace for checking how AI answers mention a brand, cite sources, and describe risks. Configure a brand and approved questions, then import original answers or use an authorized collection provider. The dashboard links metrics to underlying samples and evidence.

[Chinese README](README.md) · [ORCA design](docs/ORCA.md) · [Upstream](https://github.com/geniusdapeng-collab/geo-evidence-studio) · [Apache-2.0](LICENSE)

## Start the Studio

Use Node.js 24 or later. The default SQLite database is empty on first start.

```bash
node apps/geo-evidence-studio/cli.mjs serve
```

Open http://127.0.0.1:4327. Import the approved [case configuration](docs/GEO-CASE-INPUT.md) and newline-delimited JSON answers when ready.

```bash
node apps/geo-evidence-studio/cli.mjs init --case /absolute/path/case.json
node apps/geo-evidence-studio/cli.mjs run --provider manual-import --file /absolute/path/answers.jsonl
node apps/geo-evidence-studio/cli.mjs report
```

Each answer has a `queryId` and `answer` and may include `model` and `citations`. Use a separate SQLite database for each case. The fixture case requires explicit setup in a separately named fixture database. See the Chinese README for WorkLoom integration, signed customer entry, and the verification commands.
