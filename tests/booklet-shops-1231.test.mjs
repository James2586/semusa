// 🌷 꽃집·🥩 정육점·반찬가게·🐶 반려동물 가게·🧸 키즈카페 책자와 통신판매업·무인매장·미용실·숙박업 책자 맞춤(2026-12-31 운영자 「홈페이지에 반영해」).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { NAME_TITLE_RE } from "../scripts/validate-data.mjs";

const DIST = new URL("../dist/", import.meta.url);
const has = existsSync(DIST);
const src = (k) => readFileSync(new URL(`../public/booklet/${k}.html`, import.meta.url), "utf8");
const RETAIL = "알면 돈 버는 도소매업 세금의 정석";
const NEW = {
  flower: { title: "꽃집·화원 사장님을 위한 꽃집 세무 길잡이", book: RETAIL, words: ["부가가치세과-218", "사전-2016-법령해석부가-0619"] },
  butcher: { title: "정육점·반찬가게 사장님을 위한 정육점·반찬가게 세무 길잡이", book: RETAIL, words: ["서면-2018-법령해석부가-3593", "102분의 2", "식육즉석판매가공업", "축산물 위생관리법 제26조제3항"] },
  petshop: { title: "용품점·애견미용 사장님을 위한 반려동물 가게 세무 길잡이", book: RETAIL, words: ["부가가치세과-3268", "제75조제3항"] },
  kidscafe: { title: "키즈카페 사장님을 위한 키즈카페 세무 길잡이", book: "알면 돈 버는 음식점 세금의 정석", words: ["서면-2025-법인-0391", "안전시설등 완비증명서", "부가46015-2161, 2000.9.5.", "110분의 100인 10,000원"] },
};

function check(k, h) {
  const n = NEW[k];
  assert.ok(h.includes(`<link rel="canonical" href="https://semusatax.vercel.app/booklet/${k}">`));
  assert.ok(h.includes(`<title>${n.title} | `), k);
  assert.ok(h.includes(`「${n.book}」 저자 · 이코노미조선 칼럼니스트`));
  assert.doesNotMatch(h, /공저자/);
  assert.doesNotMatch(h, NAME_TITLE_RE);
  assert.ok(!h.includes("세무법인 성수") && !h.includes("무인매장·편의점 세무 길잡이 |") && !h.includes("/booklet/unmanned"));
  assert.ok(h.includes("rotasun@naver.com") && !h.includes("sungtax@kakao.com"));
  assert.doesNotMatch(h.replace('<script src="/booklet/print-guard.js" defer></script>', ""), /<script|fonts\.googleapis/);
  for (const w of n.words) assert.ok(h.includes(w), w);
}

for (const k of Object.keys(NEW)) {
  test(`${k} 책자 원본`, () => check(k, src(k)));
  test(`${k} 책자: 빌드 결과와 칼럼 쪽 링크`, { skip: !has }, () => {
    check(k, readFileSync(new URL(`booklet/${k}.html`, DIST), "utf8"));
    const col = readFileSync(new URL("columns.html", DIST), "utf8");
    assert.ok(col.includes(`id="h-booklet-${k}"`) && col.includes(`href="/booklet/${k}"`));
  });
}

test("새로 넣거나 맞춘 책자 8권의 차례: 쪽 번호가 앞으로만 가고, 가리키는 제목이 있다", () => {
  for (const k of [...Object.keys(NEW), "ecommerce", "unmanned", "beauty", "lodging"]) {
    const h = src(k);
    const toc = h.slice(h.indexOf('<nav class="toc"'), h.indexOf("</nav>", h.indexOf('<nav class="toc"')));
    const links = toc.match(/<a [^>]*href="#v?s\d+"[^>]*>.*?<\/a>/g) || [];
    assert.ok(links.length > 20, k);
    let last = 0;
    for (const a of links) {
      const m = a.match(/<b>(\d+)<\/b><\/a>$/);
      assert.ok(m && +m[1] >= last, `${k} ${a.slice(0, 80)}`);
      last = +m[1];
      assert.ok(h.includes(`id="${a.match(/href="#([^"]+)"/)[1]}"`), `${k} ${a.slice(0, 60)}`);
    }
  }
});

test("소기업 매출 기준: 도소매업은 60억 원(중소기업기본법 시행령 별표 3)", () => {
  assert.ok(src("ecommerce").includes("매출 60억 원 이하인 소기업"));
  for (const k of ["flower", "butcher", "petshop", "unmanned"]) assert.ok(src(k).includes("매출 60억 원 이하 소기업"), k);
});
