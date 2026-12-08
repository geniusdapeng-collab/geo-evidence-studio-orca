#!/bin/bash
set -euo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
db="${GEO_DEMO_DB:-$root/var/geo-fixture-local.sqlite}"
cli="$root/apps/geo-evidence-studio/cli.mjs"

node "$cli" init --root "$root" --fixture-case --db "$db"
node "$cli" run --root "$root" --provider fixture --limit 100 --concurrency 4 --db "$db"
node "$cli" articles --root "$root" --db "$db"
article_id="$(node --input-type=module - "$root" "$db" <<'JS'
import { pathToFileURL } from "node:url";
const [root, db] = process.argv.slice(2);
const { GeoStore } = await import(pathToFileURL(`${root}/apps/geo-evidence-studio/lib/store.mjs`));
const store = new GeoStore(db);
try {
  const article = store.listArticles(1)[0];
  if (!article) throw new Error("未生成夹具测试草案");
  process.stdout.write(article.id);
} finally {
  store.close();
}
JS
)"
node "$cli" publish --root "$root" --article-id "$article_id" --channel local --approved-by "fixture-operator" --db "$db"
node "$cli" export-queries --root "$root" --db "$db"
node "$cli" report --root "$root" --db "$db" --out "$root/outputs/geo-evidence-studio-orca/fixture-report"
node "$cli" serve --root "$root" --db "$db"
