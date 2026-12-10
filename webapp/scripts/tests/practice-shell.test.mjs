// Lệnh sed trong khối ```bash của các trang thực hành CKAD phải còn nguyên sau khi template literal của JS được hiểu:
// `\n` trong template literal thành xuống dòng thật (s/…/…/ bị cắt đôi, sed từ chối), `\[` thành `[` (địa chỉ
// /add: ["NET_RAW"]/ thành bracket expression, không khớp dòng nào). Test đọc chuỗi đã render (import module), không đọc
// mã nguồn, nên bắt đúng thứ người học thấy trên trang.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../js/data/practice/ckad");

// Mọi chuỗi trong một object (đệ quy), kèm đường dẫn để báo lỗi.
function* strings(o, at) {
  if (typeof o === "string") yield [at, o];
  else if (Array.isArray(o)) for (let i = 0; i < o.length; i++) yield* strings(o[i], `${at}[${i}]`);
  else if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) yield* strings(v, `${at}.${k}`);
}
// Các dòng lệnh trong khối ```bash / ```sh (bỏ dòng chú thích output `# …`).
function bashLines(md) {
  const out = [];
  for (const m of md.matchAll(/```(?:bash|sh)\n([\s\S]*?)```/g)) out.push(...m[1].split("\n"));
  return out;
}
// Lỗi của một dòng có `sed`: số nháy đơn lẻ (biểu thức bị xuống dòng cắt đôi), hay địa chỉ/regex chứa `["` không thoát.
export function sedProblems(line) {
  if (!/(^|[|;&(]\s*|\s)sed\s/.test(line) || /^\s*#/.test(line)) return [];
  const bad = [];
  const code = line.replace(/\s+#\s.*$/, ""); // bỏ chú thích cuối dòng
  if ((code.match(/'/g) || []).length % 2) bad.push("nháy đơn lẻ (biểu thức sed bị cắt xuống dòng?)");
  for (const m of code.matchAll(/'([^']*)'/g)) if (/(^|[^\\])\["/.test(m[1])) bad.push(`'${m[1]}': [" không thoát thành bracket expression`);
  return bad;
}

test("sedProblems bắt hai lỗi đã gặp ở d09 và để yên lệnh đúng", () => {
  assert.notDeepEqual(sedProblems("sed -i 's/runAsNonRoot: true/runAsNonRoot: true"), []);
  assert.notDeepEqual(sedProblems(`sed -i '/add: ["NET_RAW"]/d' cap-c.yaml`), []);
  assert.deepEqual(sedProblems(`sed -i '/add: \\["NET_RAW"\\]/d' cap-c.yaml   # chỉ drop ALL`), []);
  assert.deepEqual(sedProblems("sed -i 's/a: true/a: true\\n    b: 1/' x.yaml"), []);
  assert.deepEqual(sedProblems("sed -e 's/x/y/' f.yaml \\"), []);
});

test("lệnh sed trong khối bash của mọi buổi CKAD còn nguyên sau khi render", async () => {
  const bad = [];
  for (const f of readdirSync(dir).filter((n) => /^stage-\d+\.js$/.test(n)).sort()) {
    const { sessions } = await import(pathToFileURL(path.join(dir, f)).href);
    for (const s of sessions)
      for (const [at, str] of strings(s, `${f}:${s.id}`))
        for (const line of bashLines(str)) for (const p of sedProblems(line)) bad.push(`${at}: ${line.trim()} — ${p}`);
  }
  assert.deepEqual(bad, []);
});
