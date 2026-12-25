import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { findProblems, hasInlineSourceMap, isAllowedPath } from "../../security/check-artifact.js";

test("normal website files are allowed", () => {
  for (const file of [
    "index.html", "404.html", "CNAME", ".nojekyll", "robots.txt", ".well-known/security.txt",
    "assets/index-abc.js", "assets/pdf.worker-abc.mjs", "assets/CV.pdf",
    "assets/images/a.PNG", "assets/images/projects/Frog_Video.mp4",
  ]) {
    assert.ok(isAllowedPath(file), file);
  }
});

test("sensitive or stray files are refused", () => {
  for (const file of [
    ".env", ".env.production", "assets/.env", ".git/config", ".git/a.js", ".DS_Store",
    "assets/index.js.map", "backup.sql", "dump.zip", "site.tar.gz", "server.log", "id_rsa",
    "cert.pem", "private.key", "config.json", "deploy.yml", "index.html.bak", "notes.txt", "index.php",
  ]) {
    assert.ok(!isAllowedPath(file), file);
  }
});

test("embedded source maps are detected, ordinary code is not", () => {
  assert.ok(hasInlineSourceMap("//# sourceMappingURL=data:application/json;base64,e30="));
  assert.ok(!hasInlineSourceMap('const key = "sourceMappingURL";'));
});

test("findProblems reports each bad file in a folder", (t) => {
  const folder = mkdtempSync(path.join(tmpdir(), "artifact-"));
  t.after(() => rmSync(folder, { recursive: true }));
  mkdirSync(path.join(folder, "assets"));
  writeFileSync(path.join(folder, "index.html"), "<html></html>");
  assert.deepEqual(findProblems(folder), []);

  writeFileSync(path.join(folder, "assets", ".env"), "EXAMPLE=1");
  writeFileSync(path.join(folder, "assets", "a.js"), "//# sourceMappingURL=data:application/json,{}");
  assert.equal(findProblems(folder).length, 2);
});
