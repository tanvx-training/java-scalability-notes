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
