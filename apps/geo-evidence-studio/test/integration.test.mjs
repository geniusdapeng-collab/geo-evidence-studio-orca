import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { GeoStore } from "../lib/store.mjs";
import { operatorProject, testProject } from "../lib/project.mjs";
import { GeoEvidenceService } from "../lib/service.mjs";
import { createGeoStudioServer } from "../server.mjs";

async function fixtureRoot(t) {
  const root = await mkdtemp(join(tmpdir(), "geo-evidence-integration-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  return root;
}

test("100-query fixture run reaches evidence, negative incident and publication", async (t) => {
  const root = await fixtureRoot(t);
  const dbPath = join(root, "studio.sqlite");
  const store = new GeoStore(dbPath);
  store.configureProject(testProject());
  t.after(() => {
    try { store.close(); } catch {}
  });
  const service = new GeoEvidenceService(store, { rootDir: root });

  const run = await service.runObservations({
    provider: "fixture",
    limit: 100,
    concurrency: 4,
  });
  assert.equal(run.status, "completed");
  assert.equal(run.planned, 100);
  assert.equal(run.successful, 100);
  assert.equal(run.failed, 0);
  assert.ok(run.metrics.evidenceCoverageRate > 0);
  assert.ok(run.metrics.brandNegativeSamples > 0);

  const reanalyzed = service.reanalyzeRun(run.runId);
  assert.equal(reanalyzed.updated, 100);
  assert.equal(reanalyzed.brandNegativeSamples, run.metrics.brandNegativeSamples);

  const summary = service.summary();
  assert.ok(summary.incidents.length > 0);

  const articles = service.generateArticles();
  assert.equal(articles.created.length, 10);
  const regenerated = service.generateArticles({ topicIds: ["selection-guide"], force: true });
  assert.equal(regenerated.created.length, 1);
  assert.notEqual(regenerated.created[0].slug, articles.created.find((article) => article.topic_id === "selection-guide").slug);
  const publication = await service.publishArticle({
    articleId: articles.created[0].id,
    channel: "local",
    approvedBy: "test-qa",
  });
  assert.equal(publication.status, "published");
  assert.match(publication.url, /^file:\/\//);
  assert.match(publication.contentSha256, /^[a-f0-9]{64}$/);

  const report = await service.writeReport({ runId: run.runId });
  assert.match(report.markdownPath, /REPORT\.md$/);
});

test("HTTP API serves health, summary and fixtures securely on loopback", async (t) => {
  const root = await fixtureRoot(t);
  const localSecret = randomUUID();
  const app = createGeoStudioServer({
    rootDir: root,
    dbPath: join(root, "server.sqlite"),
    token: localSecret,
  });
  const address = await app.listen({ port: 0, host: "127.0.0.1" });
  t.after(() => app.close());
  const base = `http://127.0.0.1:${address.port}`;

  const unauthorized = await fetch(`${base}/api/health`);
  assert.equal(unauthorized.status, 401);

  const health = await fetch(`${base}/api/health`, {
    headers: { authorization: `Bearer ${localSecret}` },
  });
  assert.equal(health.status, 200);
  assert.equal((await health.json()).ok, true);

  app.store.configureProject(testProject());
  const runResponse = await fetch(`${base}/api/run`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${localSecret}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ provider: "fixture", limit: 10, concurrency: 2 }),
  });
  assert.equal(runResponse.status, 200);
  const run = await runResponse.json();
  assert.equal(run.successful, 10);

  const html = await fetch(`${base}/`);
  assert.equal(html.status, 200);
  assert.match(await html.text(), /GeoEvidence Studio/);
});

test("WorkLoom tool bridge exposes declared GEO tools with real receipts", async (t) => {
  const root = await fixtureRoot(t);
  const bridgeSecret = randomUUID();
  const app = createGeoStudioServer({
    rootDir: root,
    dbPath: join(root, "bridge.sqlite"),
    token: bridgeSecret,
  });
  const address = await app.listen({ port: 0, host: "127.0.0.1" });
  t.after(() => app.close());
  app.store.configureProject(testProject());
  const oldUrl = process.env.GEO_EVIDENCE_STUDIO_URL;
  const oldToken = process.env.GEO_EVIDENCE_STUDIO_TOKEN;
  process.env.GEO_EVIDENCE_STUDIO_URL = `http://127.0.0.1:${address.port}`;
  process.env.GEO_EVIDENCE_STUDIO_TOKEN = bridgeSecret;
  t.after(() => {
    if (oldUrl === undefined) delete process.env.GEO_EVIDENCE_STUDIO_URL;
    else process.env.GEO_EVIDENCE_STUDIO_URL = oldUrl;
    if (oldToken === undefined) delete process.env.GEO_EVIDENCE_STUDIO_TOKEN;
    else process.env.GEO_EVIDENCE_STUDIO_TOKEN = oldToken;
  });
  const { createToolExecutorForScope, TOOL_PATTERNS } = await import(
    "../../../bundles/geo-growth/connectors/geo-evidence/executor.mjs"
  );
  assert.ok(TOOL_PATTERNS.includes("visibility.collect"));
  const execute = createToolExecutorForScope({ tenantId: "tenant-test", workspaceId: "workspace-test" });
  const collected = await execute("visibility.collect", {
    provider: "fixture",
    limit: 1,
    queryId: "ffd-brand-001",
  });
  assert.equal(collected.receipt.synced, true);
  assert.equal(collected.receipt.mode, "simulated");

  const generated = await execute("geo.rewrite", { dataMode: "draft" });
  assert.equal(generated.receipt.synced, true);
  const articleId = app.store.listArticles(1)[0].id;
  const published = await execute("rpa.source_publish", {
    articleId,
    channel: "local",
    approvedBy: "bridge-test",
  });
  assert.equal(published.receipt.synced, true);
  assert.equal(published.result.status, "published");
});


test("empty store reopens empty and operation requires a case", async (t) => {
  const root = await fixtureRoot(t);
  const dbPath = join(root, "empty.sqlite");
  new GeoStore(dbPath).close();
  const store = new GeoStore(dbPath);
  t.after(() => store.close());
  const service = new GeoEvidenceService(store, { rootDir: root, env: {} });
  assert.deepEqual(store.listQueries(), []);
  assert.equal(service.summary().case, null);
  assert.equal(service.summary().metrics.mentionRate, null);
  assert.deepEqual(service.summary().latestRuns, []);
  assert.throws(() => service.generateArticles(), /请先导入/u);
  await assert.rejects(service.runObservations({ provider: "fixture" }), /请先导入/u);
  assert.deepEqual(store.listRuns(), []);
});

test("configured case uses actual query, brand and approved source, with fixture mode denied", async (t) => {
  const root = await fixtureRoot(t);
  const dbPath = join(root, "configured.sqlite");
  const first = new GeoStore(dbPath);
  const config = operatorProject({ id: "example-brand", name: "测试项目", brand: {
    canonicalName: "青禾设备", ownedDomains: ["example.invalid"],
  }, competitors: ["星野设备"], sourceNotes: ["经授权的需求表"],
  queries: [{ id: "selection", text: "两种设备的适用条件如何比较？", categoryLabel: "品牌对比" }] });
  assert.deepEqual(first.configureProject(config), { case: "example-brand", mode: "configured", queryCount: 1 });
  first.close();
  const store = new GeoStore(dbPath);
  t.after(() => store.close());
  const service = new GeoEvidenceService(store, { rootDir: root, env: {} });
  assert.deepEqual(store.configureProject(config), { case: "example-brand", mode: "configured", queryCount: 1 });
  assert.throws(() => store.configureProject(testProject()), /已绑定/u);
  assert.throws(() => operatorProject({ id: "invalid", name: "Invalid", brand: { canonicalName: "Example" },
    queries: [{ id: "../invalid", text: "X" }] }), /问题 ID/u);
  assert.throws(() => operatorProject({ id: "invalid", name: "Invalid", brand: { canonicalName: "Example" },
    queries: [{ id: "duplicate", text: "X" }, { id: "duplicate", text: "Y" }] }), /重复/u);
  await assert.rejects(service.runObservations({ provider: "fixture" }), /独立数据库/u);
  const file = join(root, "answers.jsonl");
  await writeFile(file, JSON.stringify({ queryId: "selection", answer: "青禾设备可作候选，星野设备需要确认。",
    citations: [{ url: "https://example.invalid/spec", title: "设备资料" }] }) + "\n");
  const run = await service.runObservations({ provider: "manual-import", file, queryIds: ["selection"] });
  assert.equal(run.successful, 1);
  assert.equal(service.summary().case.brand.canonicalName, "青禾设备");
  assert.equal(run.metrics.ownedCitationRate, 1);
  assert.equal(run.metrics.shareOfVoice, 0.5);
  const [draft] = service.generateArticles().created;
  assert.match(draft.markdown, /经授权的需求表/u);
  assert.doesNotMatch(draft.markdown, /酒店|未来前台/u);
  await assert.rejects(service.publishArticle({ articleId: draft.id }), /approvedBy/u);
  const publication = await service.publishArticle({ articleId: draft.id, approvedBy: "test-operator" });
  assert.equal(publication.status, "published");
  assert.match((await service.writeReport({ runId: run.runId })).markdownPath, /REPORT\.md$/u);
});
