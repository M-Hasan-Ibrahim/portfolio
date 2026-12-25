import assert from "node:assert/strict";
import test from "node:test";
import { cspDirectives, serializeCsp } from "../../security/csp.js";
import { NOINDEX_TAG, buildNotFoundPage, injectCsp } from "../../security/vite-plugin-pages.js";

const html = '<!doctype html><html><head><meta charset="UTF-8" /><script src="/a.js"></script></head></html>';

test("policy denies by default and never allows inline or eval", () => {
  const policy = serializeCsp();
  assert.match(policy, /^default-src 'none';/);
  assert.doesNotMatch(policy, /unsafe-|\*|data:|https?:/);
});

test("policy locks down base and form targets", () => {
  assert.deepEqual(cspDirectives["base-uri"], ["'none'"]);
  assert.deepEqual(cspDirectives["form-action"], ["'none'"]);
});

test("policy has no directives that browsers ignore in a meta element", () => {
  for (const name of ["frame-ancestors", "report-uri", "report-to", "sandbox"]) {
    assert.ok(!(name in cspDirectives), name);
  }
});

test("CSP is placed before the first script", () => {
  const output = injectCsp(html, "default-src 'none'");
  assert.ok(output.indexOf("Content-Security-Policy") < output.indexOf("<script"));
  assert.ok(output.includes(`content="default-src 'none'"`));
});

test("a page without a charset fails the build instead of shipping without a CSP", () => {
  assert.throws(() => injectCsp("<html><head></head></html>"), /charset/);
});

test("404 page is the same document plus noindex", () => {
  const output = buildNotFoundPage(html);
  assert.ok(output.includes(NOINDEX_TAG));
  assert.equal(output.replace(`  ${NOINDEX_TAG}\n  `, ""), html);
  assert.throws(() => buildNotFoundPage("<html></html>"), /head/);
});
