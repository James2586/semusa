// ⚖️ 법제처 법령 조회 길잡이 책자(2026-12-29 운영자 「이 내용을 바탕으로 우리 책자 만들 수 있니」).
// 다른 책자 PR과 dist.test.mjs의 긴 목록 줄을 함께 고치지 않으려고 따로 둔다.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { NAME_TITLE_RE } from "../scripts/validate-data.mjs";

const SRC = new URL("../public/booklet/lawlookup.html", import.meta.url);
const DIST = new URL("../dist/", import.meta.url);
const has = existsSync(DIST);

function check(h) {
  assert.match(h, /<html lang="ko"/);
  assert.ok(h.includes('<link rel="canonical" href="https://semusatax.vercel.app/booklet/lawlookup">'));
  assert.ok(h.includes("<title>세법 원문을 직접 찾는 분을 위한 법제처 법령 조회 길잡이 | "));
  assert.ok(h.includes("「알면 돈 버는 상속세 및 증여세 절세전략」 저자 · 이코노미조선 칼럼니스트"));
  assert.doesNotMatch(h, /공저자/);
  assert.doesNotMatch(h, NAME_TITLE_RE);
  assert.ok(!h.includes("세무법인 성수"));
  assert.ok(h.includes("rotasun@naver.com") && !h.includes("sungtax@kakao.com"));
  // 인쇄 막기 스크립트 하나뿐, 바깥 글꼴·스크립트 없음
  assert.doesNotMatch(h.replace('<script src="/booklet/print-guard.js" defer></script>', ""), /<script|fonts\.googleapis/);
  assert.ok(h.includes("<p>https://semusatax.vercel.app/booklet/lawlookup</p>"));
  // 틀로 쓴 주류 책자 글이 남지 않음
  assert.ok(!/주류|liquor|명의신탁|가지급금|사내근로복지기금/.test(h));
  // 법제처 안내 원문(2026-12-29): 커넥터 주소·API 191건·도구 43개(2027-01-01 직접 조회)
  assert.ok(h.includes("https://<wbr>www.law.go.kr/<wbr>lawmcp") && h.includes("191건") && h.includes("도구 43개"));
}

test("법령 조회 책자 원본(public/booklet/lawlookup.html)", () => check(readFileSync(SRC, "utf8")));

test("법령 조회 책자: 빌드 결과와 칼럼 쪽 링크", { skip: !has }, () => {
  check(readFileSync(new URL("booklet/lawlookup.html", DIST), "utf8"));
  const col = readFileSync(new URL("columns.html", DIST), "utf8");
  assert.ok(col.includes('href="/booklet/lawlookup"'));
  assert.ok(col.includes('id="h-booklet-lawlookup"'));
});

test("법령 조회 책자 차례: 모든 줄에 쪽 번호가 있고 앞으로만 간다", () => {
  const h = readFileSync(SRC, "utf8");
  const toc = h.slice(h.indexOf('<nav class="toc"'), h.indexOf("</nav>", h.indexOf('<nav class="toc"')));
  const links = toc.match(/<a [^>]*href="#v?s\d+"[^>]*>.*?<\/a>/g) || [];
  assert.ok(links.length > 20);
  let last = 0;
  for (const a of links) {
    const m = a.match(/<b>(\d+)<\/b><\/a>$/);
    assert.ok(m, a.slice(0, 80));
    assert.ok(+m[1] >= last, a.slice(0, 80));
    last = +m[1];
  }
  assert.ok(!toc.includes("data-ref"));
});
