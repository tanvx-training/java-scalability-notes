#!/usr/bin/env node
// Sinh dữ liệu ngân hàng đề cho app từ tệp nguồn.
//
//   node webapp/scripts/build-bank.mjs           ghi js/data/bank/<cert>.js và index.js
//   node webapp/scripts/build-bank.mjs --check   chỉ kiểm, không ghi (mã thoát 1 nếu nguồn sai hoặc tệp sinh ra đã cũ)
//
// Nguồn: scripts/bank/<cert>/<năng lực>.md (định dạng ở đầu bank-lib.mjs). Sửa hay thêm câu = sửa tệp
// nguồn rồi chạy lại lệnh này; KHÔNG sửa tay js/data/bank/<cert>.js. check-data.mjs (B2) báo đỏ nếu lệch.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseBank, validateTasks, toRecord } from "./bank-lib.mjs";
import { BANK_CERTS } from "../js/data/bank/certs.js";
import { docs } from "../js/data/kubernetes/docs.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const SRC = path.join(HERE, "bank");
export const OUT = path.join(HERE, "..", "js", "data", "bank");

// Đọc và kiểm toàn bộ nguồn. Trả { files: { "<cert>.js" | "index.js": nội dung }, errors, counts }.
export function buildBank() {
  const errors = [];
  const files = {};
  const counts = {};
  const docIds = new Set(docs.map((d) => d.id));
  const seen = new Set();
  for (const cert of BANK_CERTS) {
    const dir = path.join(SRC, cert.id);
    const compIds = new Set(cert.exam.competencies.map((c) => c.id));
    const present = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(".md")) : [];
    for (const f of present) if (!compIds.has(f.slice(0, -3))) errors.push(`${cert.id}/${f}: không có năng lực này trong curriculum`);
    const records = [];
    counts[cert.id] = { total: 0, domains: Object.fromEntries(cert.exam.domains.map((d) => [d.id, 0])) };
    for (const comp of cert.exam.competencies) {
      const file = path.join(dir, `${comp.id}.md`);
      if (!fs.existsSync(file)) continue;
      const { tasks, errors: perr } = parseBank(fs.readFileSync(file, "utf8"));
      errors.push(...perr.map((e) => `${cert.id}/${comp.id}.md: ${e}`));
      errors.push(...validateTasks(tasks, { cert: cert.id, comp: comp.id, compIds, docIds }).map((e) => `${cert.id}/${comp.id}.md: ${e}`));
      for (const t of tasks) {
        if (seen.has(t.id)) errors.push(`${t.id}: id trùng`);
        seen.add(t.id);
        records.push(toRecord(t, comp.domain));
        counts[cert.id].total += 1;
        counts[cert.id].domains[comp.domain] += 1;
      }
    }
    files[`${cert.id}.js`] = [
      `// Ngân hàng đề ${cert.label} — TỆP SINH TỰ ĐỘNG từ scripts/bank/${cert.id}/*.md bằng scripts/build-bank.mjs.`,
      "// Không sửa tay: sửa tệp nguồn rồi chạy lại `node webapp/scripts/build-bank.mjs`.",
      "export const tasks = [",
      ...records.map((r) => `${JSON.stringify(r)},`),
      "];",
      "",
    ].join("\n");
  }
  files["index.js"] = [
    "// Ngân hàng đề — TỆP SINH TỰ ĐỘNG bằng scripts/build-bank.mjs (không sửa tay).",
    "// Dữ liệu từng kỳ thi nặng vài trăm KB nên chỉ nạp khi mở trang Ngân hàng đề của kỳ thi đó.",
    `export const BANK_COUNTS = ${JSON.stringify(counts)};`,
    "",
    "const LOADERS = {",
    ...BANK_CERTS.map((c) => `  ${JSON.stringify(c.id)}: () => import("./${c.id}.js"),`),
    "};",
    "",
    "// loadBank(cert) → Promise<mảng câu> (mảng rỗng nếu không có kỳ thi đó).",
    "export const loadBank = (cert) => (LOADERS[cert] ? LOADERS[cert]().then((m) => m.tasks) : Promise.resolve([]));",
    "",
  ].join("\n");
  return { files, errors, counts };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes("--check");
  const { files, errors, counts } = buildBank();
  if (errors.length) {
    console.error(errors.join("\n"));
    console.error(`\n✗ ${errors.length} lỗi trong nguồn ngân hàng đề`);
    process.exit(1);
  }
  let stale = 0;
  for (const [name, text] of Object.entries(files)) {
    const file = path.join(OUT, name);
    const cur = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
    if (cur === text) continue;
    stale += 1;
    if (!check) fs.writeFileSync(file, text);
  }
  const line = Object.entries(counts).map(([c, v]) => `${c} ${v.total}`).join(", ");
  if (check && stale) { console.error(`✗ ${stale} tệp trong js/data/bank/ đã cũ so với nguồn — chạy node webapp/scripts/build-bank.mjs`); process.exit(1); }
  console.log(`✓ ngân hàng đề: ${line}${check ? " (đã khớp nguồn)" : stale ? ` — ghi ${stale} tệp` : " — không đổi"}`);
}
