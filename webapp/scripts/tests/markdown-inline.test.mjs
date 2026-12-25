import test from "node:test";
import assert from "node:assert/strict";
import { renderMarkdown } from "../../js/lib/markdown.js";

const html = (md) => { const r = renderMarkdown(md); return r.html ?? r; };

test("chữ nghiêng trong link và trong ngoặc kép", () => {
  assert.match(html("Đọc [*Business Insider*](https://x.y) nhé"), /<a [^>]+><em>Business Insider<\/em><\/a>/);
  assert.match(html("gọi là “*vibe check*”."), /“<em>vibe check<\/em>”/);
});

test("chữ nghiêng lồng trong chữ đậm, và đậm-nghiêng", () => {
  assert.match(html("**Cập nhật *app.js* ngay**"), /<strong>Cập nhật <em>app\.js<\/em> ngay<\/strong>/);
  assert.match(html("***ch4/app.js***"), /<strong><em>ch4\/app\.js<\/em><\/strong>/);
});

test("hai đoạn đậm dính liền, và biến nghiêng có chỉ số dưới", () => {
  assert.equal(html("**Hình 3-6****, biểu diễn**"), "<p><strong>Hình 3-6</strong><strong>, biểu diễn</strong></p>");
  assert.match(html("rank *r*₁ và *W*ʹ"), /<em>r<\/em>₁ và <em>W<\/em>ʹ/);
});

test("dấu sao không phải định dạng thì giữ nguyên", () => {
  for (const s of ["2 * 3 * 4", "tệp *.json và *.js", "a*b*c", "divider: ***"]) {
    assert.ok(!/<(em|strong)>/.test(html(s)), s);
  }
});
