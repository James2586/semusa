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

test("정독 4차: 학교법인 감면 연장·전자기부금영수증, 숙박업 사업양도·간이과세, 법령 찾기 현행 판", () => {
  const s = html("school"), l = html("lodging"), w = html("lawlookup");
  for (const x of ["법률 제22178호", "다음 연도 1월 10일까지 발급", "하루 10만분의 22", "돈을 받고 빌려주는 부분은 재산세"]) assert.ok(s.includes(x), x);
  assert.ok(!s.includes("공포 전") && !s.includes("같은 항 제1호·제7호"));
  for (const x of ["업종을 바꾸거나 더해도 사업양도", "제109조제2항제9호·제10호", "기준경비율도 절반만", "본점이 수도권에 있으면", "신고가 등록으로 바뀝니다"]) assert.ok(l.includes(x), x);
  assert.ok(!l.includes("그대로 이어 하는지") && !w.includes("21065"));
});

test("정독 4차: 상속 취득세 9개월·회사가 산 주식은 배당·차명주식 신고 의무자·연부연납 신청 시기", () => {
  const h = html("heirhome"), i = html("inherit"), a = html("advance"), t = html("stocktrust"), s = html("succession");
  for (const x of ["본회의가 남아", "개정안이 국회에 있음", "취득세는 지금 법으로 6개월", "2027년분은 아직 미정"]) assert.ok(!h.includes(x), x);
  for (const x of ["2029년분까지 이어집니다", "2026년 7월 이후 사망분부터 9개월"]) assert.ok(h.includes(x), x);
  assert.ok(i.includes("2026년 7월 이후에 돌아가신 경우부터 9개월") && i.includes("기한이 지난 뒤에도 신고하지 않으면"));
  for (const x of ["제17조제2항제1호의2", "제341조의4", "2021.01.15."]) assert.ok(a.includes(x), x);
  assert.ok(!html("resident").includes("거주자가 상속받음"));
  for (const x of ["과세될 가능성을 높이는 사정", "실제 주인이 신고하고 내지만", "같은 조 제3항제1호"]) assert.ok(t.includes(x), x);
  for (const x of ["시행령 제67조제1항", "8월 2일까지입니다", "제17조제2항제1호의2"]) assert.ok(s.includes(x), x);
});

test("정독 4차: 기한 후 신고 1주일 75%·이월과세 5년 경과·증여 제척기간, 가족법인 지점·증여 취득세·종부세 2027년", () => {
  for (const k of ["gift", "inherit", "retail"]) assert.match(html(k), /1주일 안[^.]{0,20}75%/, k);
  const g = html("gift"), f = html("family");
  for (const x of ["2022년 12월 31일까지 받은 것은 5년", "빠뜨린 부분은 15년"]) assert.ok(g.includes(x), x);
  for (const x of ["대도시에 지점을 두거나", "2절의 중과가 적용되어 6.5%", "아버지와 어머니는 한 사람으로", "법인의 세율이 3.5%로 오르고"]) assert.ok(f.includes(x), x);
});

test("정독 4차: 신축판매업자 7년·지방소득세 중과 완화·매매업자 종부세 2027년", () => {
  const d = html("dealer"), n = html("newhouse"), c = html("cgt");
  for (const x of ["7년 안 판매(2021년 4월 27일 이후", "2027년 12월 31일까지 최초 유상취득", "주택분 종합부동산세(2026년분)", "4,887만 원", "비사업용 토지도 2028년 양도분부터"]) assert.ok(d.includes(x), x);
  assert.ok(!d.includes("5년 안 판매") && !n.includes("5년 안 판매") && !n.includes("산 날부터 5년 안"));
  for (const x of ["7년 안 판매를 지켜야", "직전 연도 수입금액으로 봅니다", "7년까지 빠집니다"]) assert.ok(n.includes(x), x);
  for (const x of ["두 채 0.5%포인트와 세 채 이상 1%포인트", "1주일 안에 신고하면 75%", "등록이 말소되는 날부터 1년까지"]) assert.ok(c.includes(x), x);
});

test("정독 4차: 취득세 2026-12-31 공포 개정·중개업·임대·재건축", () => {
  const a = html("acq"), b = html("broker"), r = html("rental"), e = html("rebuild");
  for (const x of ["국회 행정안전위원회", "아직 정해지지 않은 것", "연장이 정해지지 않았습니다", "지금은 대상이 아닙니다", "연장 미정"]) assert.ok(!a.includes(x), x);
  for (const x of ["2027년부터 바뀐 것", "12억 원을 넘으면서", "368제곱미터 초과", "40세 미만인 사람이 사는 집도 300만 원까지", "6개월 안에 처분", "2029년 말", "2027년 12월 31일까지 잔금을 치르거나"]) assert.ok(a.includes(x), x);
  for (const x of ["제2항제10호", "절반만 인정하므로", "4,800만 원 이상인 간편장부대상자"]) assert.ok(b.includes(x), x);
  for (const x of ["200만 원, 400만 원 공제를 받지 못합니다", "2018년 3월 31일까지", "권리와 의무를 통째로", "공제는 4억 원입니다"]) assert.ok(r.includes(x), x);
  for (const x of ["지방세법 제7조제16항", "부칙 제14조제2항", "9월 16일부터 9월 30일까지"]) assert.ok(e.includes(x), x);
  assert.ok(!e.includes("지방세법 제7조제8항"));
});

test("정독 마무리: 차입금 자기주식(2017두63337)·생활숙박 55109·사립학교 병원 기부금", () => {
  const a = html("advance");
  assert.ok(!a.includes("빌린 돈으로 대금을 냈다면 무효"));
  assert.ok(a.includes("빌린 돈으로 대금을 냈다는 이유만으로 무효가 되지는 않습니다"));
  assert.ok(html("lodging").includes("서면-2023-법인-4197"));
  assert.ok(html("school").includes("같은 호 마목5)"));
});

test("약국 보강·건강기능식품 판매업(2027-01-01 운영자 「응」)", () => {
  const p = html("pharmacy");
  for (const w of ["8. 외국인 손님과 면세판매장", "1회 100만 원 미만, 입국 후 합계 500만 원 이하", "1만 5천 원이 안 되는", "3개월 안에 나라 밖으로", "알리페이", "사업계획서에 적을 것", "12월 조제분은 그해 매출"]) assert.ok(p.includes(w), w);
  // 공단 원천징수 예: 1,000만 원 중 약값 750만 원 → 공단 700만 원의 25%에서만 3.3%(소득세법 시행규칙 제88조)
  const base = 7_000_000 * (1 - 7_500_000 / 10_000_000);
  const tax = base * 0.03 + base * 0.003;
  assert.equal(Math.round(tax), 57_750);
  for (const n of [Math.round(tax), 7_000_000 - Math.round(tax)]) assert.ok(p.includes(`${n.toLocaleString("en-US")}원`), String(n));
  // 온라인 판매까지 영업신고가 면제된다고 쓰지 않는다(건강기능식품법 제6조제2항 단서는 「약국에서 판매하는 경우」)
  assert.ok(!p.includes("약국은 건강기능식품판매업 영업신고를 따로 하지 않아도 됨"));
  assert.ok(p.includes("영업신고 면제는 약국에서 직접 팔 때만"));
  for (const k of ["clinic", "pharmacy"]) assert.ok(!html(k).includes("국민연금보험료의 80%"), k);
  for (const k of ["ecommerce", "retail"]) for (const w of ["건강기능식품일반판매업", "건강기능식품유통전문판매업", "해마다 받습니다", "5년 이하 징역"]) assert.ok(html(k).includes(w), `${k} ${w}`);
});

test("미용실 책자: 지방우대 권역 고시(행안부고시 2026-66)는 확정, 세법 시행령만 기다림", () => {
  const b = html("beauty").replace(/<[^>]+>/g, "");
  assert.doesNotMatch(b, /행정예고|고시가 확정된 뒤|고시 확정 전/);
  assert.match(b, /2026년 11월 3일 시행한 고시\(행정안전부고시 제2026-66호\)/);
  assert.match(b, /1권역 25%, 2권역 50%, 3권역 60%, 4권역 70%/); // 조특법 §6①2호가목(법률 2026.12.22)
  assert.match(b, /과밀억제권역은 1권역에 들어도 청년이 아니면 감면이 없습니다/);
});

test("정육점·꽃집·키즈카페·반려동물 책자: 지방우대 권역 고시는 확정, 세법 시행령만 기다림", () => {
  for (const k of ["butcher", "flower", "kidscafe", "petshop"]) {
    assert.ok(!html(k).includes("시행령과 고시가 확정된 뒤"), k);
    assert.ok(html(k).includes("행정안전부 고시(제2026-66호)는 2026년 11월 3일 시행되었지만, 세법에서 쓰는 권역은 시행령으로 정합니다"), k);
  }
});
