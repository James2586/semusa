// 2027-01-01 음식점·미용업 블로그 글 대조로 고친 세 책자(음식점·카페·미용실).
//   ① 2026.8.31 구청에서 영업신고와 사업자등록을 함께 신청(개인만, 법인·유흥·단란 제외) — 국세청 보도자료 2026.9.4.
//   ② 2026.9.4부터 영업신고증 사본을 내지 않음(세무서 직접 신청 포함) — 같은 보도자료
//   ③ 사업용 계좌 미신고·현금영수증가맹점 미가입이면 그 해 창업감면 배제(조특법 §128④1·2, 2027 개정 뒤에도 유지)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = (k) => readFileSync(new URL(`../public/booklet/${k}.html`, import.meta.url), "utf8");

for (const k of ["restaurant", "cafe", "beauty"]) {
  const h = html(k);
  test(`${k} — 구청 원스톱 신청과 영업신고증 사본 생략`, () => {
    assert.match(h, /2026년 8월 31일부터[^<]*사업자등록 신청서도 함께 낼 수 있습니다/);
    assert.match(h, /2026년 9월 4일부터[^<]*사본[^<]*내지 않아도/);
    assert.match(h, /국세청 보도자료, 2026\.9\.4\./);
    assert.doesNotMatch(h, /영업신고증 사본을 함께 냅니다/);
    assert.doesNotMatch(h, /사업자등록 신청서, 영업신고증 사본, 임대차계약서 사본/);
    assert.doesNotMatch(h, /<li>영업신고증 사본\(1장 1절\)<\/li>/);
  });
  test(`${k} — 사업용 계좌·현금영수증 가맹 안 하면 그 해 창업감면 배제(§128④)`, () => {
    assert.match(h, /창업중소기업 세액감면을 받지 못합니다\. 정당한 사유가 있으면 예외입니다\(조세특례제한법 제128조제4항/);
    assert.match(h, /현금영수증가맹점에 가입하지 않은 해에는 감면을 받지 못합니다/);
  });
}

test("음식점·카페 — 법인과 유흥·단란주점은 원스톱 대상이 아님", () => {
  for (const k of ["restaurant", "cafe"]) assert.match(html(k), /법인과 유흥주점·단란주점은 이 방법을 쓸 수 없으니/);
  assert.match(html("beauty"), /법인은 세무서나 홈택스에 따로 신청합니다/);
});
