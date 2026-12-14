import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import test from "node:test";

const root = resolve(import.meta.dirname, "..");
for (const target of ["macos", "windows", "electron-payload"]) {
  test(target + " runtime preserves the full chain's local post-processing imports", t => {
    const dir = mkdtempSync(join(tmpdir(), "post runtime 中文-"));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const script = readFileSync(join(root, "scripts", "pack-" + target + ".sh"), "utf8");
    const block = script.match(/# VIDEO_POST_RUNTIME_ASSETS:BEGIN\n([\s\S]+?)# VIDEO_POST_RUNTIME_ASSETS:END/u)?.[1];
    assert.ok(block);
    const copy = spawnSync("bash", ["-eu", "-c", block], { cwd: root, encoding: "utf8", env: { R: dir, PATH: process.env.PATH } });
    assert.equal(copy.status, 0, copy.stderr || copy.stdout);
    for (const asset of ["full-chain-film.mts", "compose-film.mts", "film-voice-artifact.ts",
      "lib/film-cover-burn.mts", "lib/film-review.mts", "lib/film-cover-subtitles.mjs"]) {
      const file = join("scripts", "tools", asset);
      assert.deepEqual(readFileSync(join(dir, file)), readFileSync(join(root, file)));
    }
  });
}
