// 2026-12-20 운영자 「나만 pdf인쇄가 가능하게 할 수 있니」 → 「만들어」: 책자는 방문자가 인쇄하면 안내 한 장만.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { webcrypto } from "node:crypto";
import { ITER, SALT, guardHead, printKeyHash } from "../scripts/lib/printKey.mjs";

const dir = new URL("../public/booklet/", import.meta.url);
const guard = readFileSync(new URL("print-guard.js", dir), "utf8");

test("책자마다 인쇄 막기(스타일·스크립트·안내 한 장)가 한 번씩 — 새 책자는 node scripts/booklet-print-guard.mjs", () => {
  const files = readdirSync(dir).filter((f) => f.endsWith(".html"));
  assert.ok(files.length >= 23);
  for (const f of files) {
    const s = readFileSync(new URL(f, dir), "utf8");
    assert.equal(s.split(guardHead()).length, 2, f);
    assert.ok(s.indexOf(guardHead()) < s.indexOf("</head>"), f);
    assert.equal(s.split('<div class="pg-note" aria-hidden="true">').length, 2, f);
    assert.ok(s.includes(`<p>https://semusatax.vercel.app/booklet/${f.replace(/\.html$/, "")}</p>`), f);
    assert.ok(s.indexOf('<div class="pg-note"') > s.indexOf("<body>"), f);
  }
});

test("인쇄 막기 기본값은 막힘: 저장소의 print-guard.js에는 열쇠가 없다", () => {
  assert.ok(guard.includes('const KEY_HASH = "";'));
  assert.ok(guardHead().includes("html:not(.pg-ok) body>*{display:none!important}"));
});

test("print-guard.js의 SALT·ITER가 빌드 스크립트(scripts/lib/printKey.mjs)와 같고, 브라우저 계산과 결과가 같다", async () => {
  assert.ok(guard.includes(`const SALT = "${SALT}";`));
  assert.ok(guard.includes(`const ITER = ${ITER};`));
  const key = "시험 열쇠 test-123";
  const enc = new TextEncoder();
  const base = await webcrypto.subtle.importKey("raw", enc.encode(key), "PBKDF2", false, ["deriveBits"]);
  const bits = await webcrypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(SALT), iterations: ITER }, base, 256);
  assert.equal(Buffer.from(bits).toString("hex"), printKeyHash(key));
});

const DIST = new URL("../dist/booklet/print-guard.js", import.meta.url);
test("빌드 뒤 dist의 print-guard.js: 열쇠가 있으면 그 지문, 없으면 빈 값(열쇠 글자는 남지 않음)", { skip: !existsSync(DIST) }, () => {
  const s = readFileSync(DIST, "utf8");
  const key = (process.env.BOOKLET_PRINT_KEY || "").trim();
  if (key) {
    assert.ok(s.includes(`const KEY_HASH = "${printKeyHash(key)}";`));
    assert.ok(!s.includes(key));
  } else assert.ok(s.includes('const KEY_HASH = "";'));
});
