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

test("mdInline: bare image URL becomes img", () => {
  const out = mdInline("看 https://example.com/a.png 这个");
  assert.ok(out.includes('<img src="https://example.com/a.png"'), out);
  assert.ok(!out.includes("<a "), out);
});

test("mdInline: github user-attachments URL becomes img", () => {
  const out = mdInline("https://github.com/user-attachments/assets/abc123");
  assert.ok(out.includes('<img src="https://github.com/user-attachments/assets/abc123"'), out);
});

test("mdRender: github alert block renders label", () => {
  const out = mdRender("> [!NOTE]\n> 这是提示");
  assert.ok(out.includes("📌 提示"), out);
  assert.ok(out.includes("这是提示"), out);
});

test("mdInline: markdown image becomes img", () => {
  const out = mdInline("![截图](https://example.com/a.png)");
  assert.ok(out.includes('<img src="https://example.com/a.png" alt="截图" loading="lazy">'));
});

test("mdRender: html image is rendered", () => {
  const out = mdRender('<img src="https://example.com/a.png" alt="截图">');
  assert.ok(out.includes('<img src="https://example.com/a.png" alt="截图" loading="lazy">'), out);
});

test("mdRender: relative html image resolves to raw.githubusercontent", () => {
  const out = mdRender('<img src="docs/a.png" alt="图">', { repoUrl: "https://github.com/o/r", defaultBranch: "main" });
  assert.ok(out.includes('src="https://raw.githubusercontent.com/o/r/main/docs/a.png"'), out);
});

test("mdRender: relative markdown image resolves with ctx", () => {
  const out = mdRender("![图](./images/cover.svg)", { repoUrl: "https://github.com/o/r", defaultBranch: "main" });
  assert.ok(out.includes('src="https://raw.githubusercontent.com/o/r/main/images/cover.svg"'), out);
});

test("mdRender: relative link resolves to github blob", () => {
  const out = mdRender("[文档](docs/guide.md)", { repoUrl: "https://github.com/o/r", defaultBranch: "main" });
  assert.ok(out.includes('href="https://github.com/o/r/blob/main/docs/guide.md"'), out);
});

test("mdRender: relative path without ctx stays text", () => {
  const out = mdRender("![图](docs/a.png)");
  assert.ok(!out.includes("<img"), out);
  assert.ok(out.includes("图"), out);
});

test("mdRender: html link is rendered", () => {
  const out = mdRender('<a href="https://example.com">文档</a>');
  assert.ok(out.includes('<a href="https://example.com" target="_blank" rel="noopener">文档</a>'), out);
});

test("mdRender: unsafe html link keeps text only", () => {
  const out = mdRender('<a href="javascript:alert(1)">点我</a>');
  assert.ok(!out.includes("javascript:"));
  assert.ok(out.includes("点我"));
});

test("mdRender: unknown html tags are stripped", () => {
  const out = mdRender('<p align="center">居中文本</p>');
  assert.ok(out.includes("<p>居中文本</p>"), out);
});

test("mdRender: pre code block is preserved", () => {
  const out = mdRender("<pre><code>a < b</code></pre>");
  assert.ok(out.includes("<code>a &lt; b</code>"), out);
});

test("mdRender: html strong becomes strong", () => {
  const out = mdRender("<strong>重要</strong>");
  assert.ok(out.includes("<strong>重要</strong>"), out);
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
