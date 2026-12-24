import test from "node:test";
import assert from "node:assert/strict";
import { renderMarkdown } from "../../js/lib/markdown.js";

test("danh sách đánh số bị khối code ngắt giữa chừng vẫn giữ số thứ tự", () => {
  const { html } = renderMarkdown("1. Một\n\n```bash\nls\n```\n\n2. Hai\n3. Ba\n");
  assert.match(html, /<ol><li>Một<\/li><\/ol>/);
  assert.match(html, /<ol start="2"><li>Hai<\/li><li>Ba<\/li><\/ol>/);
});

test("danh sách gạch đầu dòng không có start", () => {
  assert.equal(renderMarkdown("- a\n- b\n").html, "<ul><li>a</li><li>b</li></ul>");
});

test("khối code thụt lề trong mục danh sách: thành <pre>, giữ thụt lề tương đối, danh sách đếm tiếp", () => {
  const { html } = renderMarkdown("1. Một\n   ```yaml\n   a:\n     b: 1\n   ```\n2. Hai\n");
  assert.equal((html.match(/<pre/g) ?? []).length, 1);
  assert.doesNotMatch(html, /```/);
  const code = html.match(/<pre[\s\S]*?<\/pre>/)[0].replace(/<[^>]+>/g, "");
  assert.match(code, /a:\n  b: 1/);
  assert.match(html, /<ol start="2"><li>Hai/);
});

test("khối code mở ngay trên dòng số thứ tự nằm trong mục đó", () => {
  const { html } = renderMarkdown("1. ```java\n   a();\n   ```\n\n2. ```java\n   b();\n   ```\n");
  assert.equal((html.match(/<li>/g) ?? []).length, 2);
  assert.equal((html.match(/<pre/g) ?? []).length, 2);
  assert.doesNotMatch(html, /```/);
});
