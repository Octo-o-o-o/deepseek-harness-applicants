import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// 从 site/assets/app.js 提取轻量 Markdown 渲染实现，保证测试与线上代码同步。
const app = readFileSync("site/assets/app.js", "utf8");
const start = app.indexOf("const MD_SAFE_URL");
const end = app.indexOf("function fmtNum(");
assert.ok(start > 0 && end > start, "markdown renderer not found in app.js");

const body = app.slice(start, end);
const escSrc = app.slice(app.indexOf("function esc("), app.indexOf("/* ---------- 轻量 Markdown"));
const factory = new Function(escSrc + "\n" + body + "\nreturn { mdInline, mdRender };");
const { mdInline, mdRender } = factory();

test("mdRender: headings", () => {
  assert.equal(mdRender("# 标题"), "<h1>标题</h1>");
  assert.equal(mdRender("## 子标题"), "<h2>子标题</h2>");
});

test("mdRender: paragraphs and line breaks", () => {
  assert.equal(mdRender("第一行\n第二行"), "<p>第一行<br>第二行</p>");
  const out = mdRender("段落一\n\n段落二");
  assert.ok(out.includes("<p>段落一</p>"));
  assert.ok(out.includes("<p>段落二</p>"));
});

test("mdRender: lists", () => {
  assert.equal(mdRender("- a\n- b"), "<ul><li>a</li><li>b</li></ul>");
  assert.equal(mdRender("1. a\n2. b"), "<ol><li>a</li><li>b</li></ol>");
});

test("mdRender: code fence", () => {
  const out = mdRender("```js\nconst a = 1;\n```");
  assert.ok(out.includes("<pre><code>const a = 1;</code></pre>"));
});

test("mdRender: blockquote", () => {
  assert.equal(mdRender("> 引用"), "<blockquote>引用</blockquote>");
});

test("mdRender: table", () => {
  const out = mdRender("| A | B |\n|---|---|\n| 1 | 2 |");
  assert.ok(out.includes("<table>"));
  assert.ok(out.includes("<th>A</th>"));
  assert.ok(out.includes("<td>1</td>"));
});

test("mdInline: inline styles", () => {
  assert.equal(mdInline("**粗** *斜* ~~删~~"), "<strong>粗</strong> <em>斜</em> <del>删</del>");
  assert.equal(mdInline("`code`"), "<code>code</code>");
});

test("mdInline: links", () => {
  const out = mdInline("[GitHub](https://github.com)");
  assert.equal(out, '<a href="https://github.com" target="_blank" rel="noopener">GitHub</a>');
  const auto = mdInline("看 https://example.com/x 这个");
  assert.ok(auto.includes('<a href="https://example.com/x"'));
});

test("mdInline: dangerous links are not emitted", () => {
  const out = mdInline("[x](javascript:alert(1))");
  assert.ok(!out.includes("javascript:"));
});

test("mdInline: XSS is escaped", () => {
  const out = mdInline("<script>alert(1)</script>");
  assert.ok(!out.includes("<script>"));
  assert.ok(out.includes("&lt;script&gt;"));
});

test("mdInline: no double-wrapping of rendered links", () => {
  const out = mdInline("[a](https://a.b) 和 https://a.b");
  assert.equal(out.match(/<a /g).length, 2, out);
});
