// 🍰 디저트카페·📝 행정사/인허가 컨설팅·🪑 가구제조업 책자와 카페 책자 밀가루 고침(2027-01-01 운영자 「신규 책자는 택스 서치와 세무사 홈페이지에 추가해」).
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { NAME_TITLE_RE } from "../scripts/validate-data.mjs";

const DIST = new URL("../dist/", import.meta.url);
const has = existsSync(DIST);
const src = (k) => readFileSync(new URL(`../public/booklet/${k}.html`, import.meta.url), "utf8");
const NEW = {
  dessert: { title: "디저트카페 사장님을 위한 디저트카페 세무 길잡이", book: "알면 돈 버는 음식점 세금의 정석", words: ["조심 2023전7677", "사전-2025-법규소득-0343", "109분의 9", "28만 3,019원", "420만 6천 원 납부", "말린 과일(건포도 제외)"] },
  permit: { title: "행정사·컨설팅 대표님을 위한 인허가 업무 세무 길잡이", book: "전문직 사업자 세무 관리", words: ["행정사법 제2조", "서면-2022-소득-5349", "서울고등법원 2024누75026", "112만 9,500원", "각 업종에 따로 쓴 비용의 비율"] },
  furniture: { title: "가구공장·목공방 대표님을 위한 가구제조업 세무 길잡이", book: "알아두면 돈이 되는 개인사업자 법인전환과 영업권 평가 실무", words: ["국세청고시 제2024-25호", "국세청고시 제2026-39호", "43.2%", "67만 2천 원", "104만 2,200원", "나무로만 만든 침대는 목재가구라", "25% × 3"] },
};

function check(k, h) {
  const n = NEW[k];
  assert.ok(h.includes(`<link rel="canonical" href="https://semusatax.vercel.app/booklet/${k}">`));
  assert.ok(h.includes(`<title>${n.title} | `), k);
  assert.ok(h.includes(`「${n.book}」 저자 · 이코노미조선 칼럼니스트`));
  assert.doesNotMatch(h, /공저자|키즈카페|kidscafe|data-ref=/);
  assert.doesNotMatch(h, NAME_TITLE_RE);
  assert.ok(!h.includes("세무법인 성수"));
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
  test(`${k} 책자 차례: 쪽 번호가 앞으로만 가고, 가리키는 제목이 있다`, () => {
    const h = src(k);
    const toc = h.slice(h.indexOf('<nav class="toc"'), h.indexOf("</nav>", h.indexOf('<nav class="toc"')));
    const links = toc.match(/<a [^>]*href="#v?s\d+"[^>]*>.*?<\/a>/g) || [];
    assert.ok(links.length > 40, k);
    let last = 0;
    for (const a of links) {
      const m = a.match(/<b>(\d+)<\/b><\/a>$/);
      assert.ok(m && +m[1] >= last, `${k} ${a.slice(0, 80)}`);
      last = +m[1];
      assert.ok(h.includes(`id="${a.match(/href="#([^"]+)"/)[1]}"`), `${k} ${a.slice(0, 60)}`);
    }
  });
}

test("카페 책자: 밀가루는 면세 재료(부가가치세법 시행규칙 별표 1), 디저트를 굽는 가게는 디저트카페 책자로", () => {
  const h = src("cafe");
  assert.ok(h.includes("<td>달걀, 쌀, 밀가루, 생두(볶지 않은 커피콩)</td>\n<td>버터, 치즈, 설탕</td>"));
  assert.ok(h.includes("「디저트카페 세무 길잡이」"));
});
