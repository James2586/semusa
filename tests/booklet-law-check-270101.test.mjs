// 📚 책자 법 일치 정독 1차 15권(2027-01-01 운영자 「끝난 책자부터 먼저 수정하고 qa병합해」) — 법 원문과 다르던 문구가 되살아나지 않게.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const html = (k) => readFileSync(new URL(`../public/booklet/${k}.html`, import.meta.url), "utf8");
const BOOKS = ["academy", "aesthetic", "beauty", "butcher", "cafe", "clinic", "dental", "flower", "kmed", "pharmacy", "pharmwholesale", "petshop", "restaurant", "vet", "welfare"];

test("옛 기준 문구가 없다 — 퇴직금 벌칙·두루누리 이력·확인대상자만·1년 미만 계약·4,800만 원 해석", () => {
  for (const k of BOOKS) for (const w of ["3년 이하 징역 또는 3천만 원 이하 벌금", "최근 6개월", "대상자만 받는", "1년 미만 계약", "물리지 않는다는 해석"]) assert.ok(!html(k).includes(w), `${k} ${w}`);
});

test("지금 법 문구 — 퇴직급여법 제43조·두루누리 고시·성실사업자·장기요양 2027년", () => {
  for (const k of ["cafe", "dental", "kmed", "restaurant", "vet"]) for (const w of ["5년 이하 징역 또는 5천만 원 이하 벌금", "각 0.4997%"]) assert.ok(html(k).includes(w), `${k} ${w}`);
  for (const k of ["clinic", "pharmacy"]) for (const w of ["직전 1년 동안", "고용보험료의 60%(2026년까지는 80%)"]) assert.ok(html(k).includes(w), `${k} ${w}`);
  for (const k of ["academy", "clinic", "dental", "kmed", "pharmacy", "vet"]) assert.match(html(k), /성실사업자 요건을 모두|요건을 모두 갖춘 성실사업자/, k);
});

test("책자별 — 제2차 납세의무·주택보조금·도매상 친족·폐업 의원", () => {
  for (const k of ["dental", "kmed"]) assert.ok(html(k).includes("국세기본법 시행령 제22조"), k);
  for (const w of ["전세가액의 10%", "다른 중소기업이 세운 사내근로복지기금", "이 신고 대상이 아닙니다"]) assert.ok(html("welfare").includes(w), w);
  assert.ok(html("pharmwholesale").includes("이들이 지배하는 법인"));
  assert.ok(html("clinic").includes("소득세법 제78조제1항"));
  assert.ok(html("pharmacy").includes("절반인 2.0%만"));
});

test("피부과 면세 회신·간이과세 제외·정육점 기준경비율", () => {
  for (const k of ["aesthetic", "clinic"]) { assert.ok(!html(k).includes("딸기코 시술은 과세로"), k); assert.ok(!html(k).includes("딸기코 시술도 과세로"), k); }
  for (const k of ["butcher", "flower"]) assert.ok(html(k).includes("부가가치세법 시행령 제109조제2항제10호"), k);
  assert.ok(html("butcher").includes("절반인 1.9%만"));
  assert.ok(html("restaurant").includes("유흥주점업(단란주점 포함)은 의무발행업종"));
});

test("정독 2차 8권: 자기주식 의제배당·현금영수증 의무발행·포괄양수도·간이과세 배제", () => {
  for (const k of ["corp", "ecommerce", "kidscafe", "liquor", "retail", "unmanned", "usedcar", "youtuber"]) {
    const h = html(k);
    assert.ok(!h.includes("1년 미만 계약인 사람"), k);
    assert.ok(!h.includes("3년 이하 징역 또는 3천만 원"), k);
  }
  assert.ok(html("corp").includes("소각 목적이든 아니든"));
  assert.ok(html("corp").includes("상법 제341조의4"));
  assert.ok(!html("unmanned").includes("편의점과 셀프빨래방, 스터디카페는"));
  assert.ok(!html("retail").includes("업종을 바꾸면 포괄양수도가 아니라"));
  assert.ok(html("youtuber").includes("전자상거래 소매업은 의무발행업종"));
  for (const k of ["kidscafe", "unmanned"]) assert.ok(html(k).includes("국세청 고시 제2026-19호 별표 3"), k);
  assert.ok(!html("liquor").includes("사업자등록보다 면허가 먼저"));
  assert.ok(html("usedcar").includes("수입금액과 관계없이 사업을 시작한 날부터 60일"));
});

test("정독 3차: 대전·세종은 2권역(행안부고시 2026-66)·보험모집 연말정산·비영리 경비 예외", () => {
  const it = html("itstartup");
  assert.ok(!it.includes("대전은 1권역"));
  assert.ok(!it.includes("전체가 1권역"));
  assert.ok(it.includes("대전과 세종은 전체가 2권역"));
  assert.ok(it.includes("대전은 2권역이라 청년 100%, 그 밖은 50%"));
  assert.ok(html("mfg").includes("줄어든 그해 공제부터"));
  assert.ok(!html("insurance").includes("종료일까지 관할 세무서에 신청해서"));
  assert.ok(html("platform").includes("제33조제1항제15호"));
  assert.ok(html("nonprofit").includes("시행령 제80조제10항"));
});

test("정독 4차: 전문직·프리랜서·여행사·포워딩·출판사 — 간이과세 배제·소기업은 그해 매출·현금영수증·반품 조건부 판매", () => {
  const pro = html("pro");
  for (const w of ["행정사업은 간이과세가 가능", "간이과세가 가능합니다(1장 1절)", "미가입 기간 수입금액의 1%"]) assert.ok(!pro.includes(w), w);
  assert.ok(pro.includes("부가가치세법 시행령 제109조제2항제14호"));
  assert.ok(html("freelancer").includes("기준경비율을 절반만 인정받고"));
  for (const k of ["forwarding", "travel"]) {
    assert.ok(!html(k).includes("소기업은 주된 업종의 평균매출액등"), k);
    assert.ok(html(k).includes("조세특례제한법 시행령 제6조제4항"), k);
    assert.ok(html(k).includes("청년이 아니어도 2026년에 창업했고"), k);
  }
  assert.ok(html("travel").includes("여행사업은 현금영수증 의무발행 업종"));
  assert.ok(html("youtuber").includes("그해 매출 50억 원 이하라"));
  for (const k of ["academy", "clinic", "dental", "kmed"]) assert.ok(html(k).includes("평균매출액 15억 원 이하"), k);
  const pub = html("publish");
  assert.ok(pub.includes("10%(2027년부터 15%)"));
  assert.ok(pub.includes("법인세법 시행령 제68조제1항제1호 단서"));
  assert.equal(pub.split("8.8%(지급액 기준)").length, 2);
});

test("정독 4차: 비상장주식 — 2027년 자기주식 의제배당·소각 의무·가업상속 추징 100%·부동산 많은 회사 주식", () => {
  const s = html("stock");
  for (const w of ["단순 매매로 보면 양도소득세입니다", "기간에 따라 정한 비율만큼을 다시 과세"]) assert.ok(!s.includes(w), w);
  for (const w of ["소득세법 제17조제2항제1호의2", "상법 제341조의4", "상속세 및 증여세법 시행령 제15조제15항", "소득세법 제94조제1항제4호", "소득세법 제97조의2제1항", "65세 이전에 돌아가셨거나"]) assert.ok(s.includes(w), w);
});

test("정독 4차: 보유세 — 재산세 특례세율 2029년 연장·납부유예 소득 기준·법인 땅 5%, 특정법인 사례 합산", () => {
  const h = html("holding");
  for (const w of ["상임위원회", "재산세는 바뀐 법률이 없습니다", "2026년 12월 28일까지 성립한", "특례세율을 2027년에도 쓸지"]) assert.ok(!h.includes(w), w);
  for (const w of ["2029년 12월 31일까지 성립한 재산세에 적용", "226만 8천 원", "총급여가 8천만 원 이하", "2% 이상 5% 미만", "국토교통부장관에게 이의신청합니다"]) assert.ok(h.includes(w), w);
  assert.ok(html("corpcase").includes("아버지와 어머니는 한 사람으로 봅니다"));
});
