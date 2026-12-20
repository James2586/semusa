// 2026-12-20 운영자 「모든 책자에서 사무소라는 글자를 삭제」 — 책자 표지 로고·선물 쪽·맺음 줄은 「하나 더 세무회계」.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
test("책자 쪽: 표지 로고·선물 쪽·맺음 줄에 「세무회계 사무소」 없음", () => {
  const dir = new URL("../public/booklet/", import.meta.url);
  const files = readdirSync(dir).filter((f) => f.endsWith(".html"));
  assert.ok(files.length >= 21);
  for (const f of files) {
    const s = readFileSync(new URL(f, dir), "utf8");
    assert.ok(s.includes("<span>세무회계</span>"), f);
    assert.ok(!s.includes("<span>세무회계 사무소</span>"), f);
    assert.ok(!s.includes("하나 더 세무회계 사무소 · "), f);
  }
});
