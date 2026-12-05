// 전문가 소개 쪽 경력 노선·연도 약력·자기소개서 PDF(2026-12-05 운영자 「응. 통일해서 병합해」)
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { checkHome } from "../scripts/validate-data.mjs";

const ROOT = new URL("../", import.meta.url).pathname;
const HOME = readFileSync(new URL("../src/data/home.json", import.meta.url), "utf8");
const home = JSON.parse(HOME);
const svc = new Set(JSON.parse(readFileSync(new URL("../src/data/services.json", import.meta.url), "utf8")).services.map((s) => s.slug));
const DIST = new URL("../dist/", import.meta.url).pathname;

test("경력 자료: 8곳 · 연도 순서 · 지금 하는 일은 맨 끝에 연도 없이", () => {
  assert.equal(home.career.length, 8);
  assert.deepEqual(checkHome(HOME, svc, ROOT), []);
  assert.equal(home.career.at(-1).from, undefined);
  assert.equal(home.career.at(-1).line, "tax");
});

test("은행 두 곳은 「외국계 은행 A·B」로만 — 실제 이름을 쓰면 자료 검사가 막는다", () => {
  assert.ok(home.career.some((c) => c.org === "외국계 은행 A 서울지점"));
  assert.ok(home.career.some((c) => c.org === "외국계 은행 B 서울지점"));
  const bad = JSON.parse(HOME);
  bad.career[5].org = "도이치은행 서울지점";
  assert.ok(checkHome(JSON.stringify(bad), svc, ROOT).some((e) => e.includes("외국계 은행 A·B")));
});

test("자기소개서 PDF가 public/files에 있고 없으면 자료 검사가 막는다", () => {
  assert.ok(existsSync(new URL(`../public${home.introPdf}`, import.meta.url)));
  const bad = JSON.parse(HOME);
  bad.introPdf = "/files/none.pdf";
  assert.ok(checkHome(JSON.stringify(bad), svc, ROOT).some((e) => e.includes("introPdf")));
});

test("만든 소개 쪽: 노선 8정류장·연도 약력·PDF 링크·은행 이름 없음", { skip: !existsSync(DIST) }, () => {
  const h = readFileSync(`${DIST}about.html`, "utf8");
  assert.match(h, /id="h-route"/);
  assert.equal((h.match(/class="rt-st /g) || []).length, 8);
  assert.match(h, /href="\/files\/self-intro\.pdf"/);
  assert.match(h, /1992–1994/);
  // 경력은 노선에만 — 연표에 같은 경력을 다시 적지 않는다(2026-12-05 운영자 「중복 아닌가」)
  assert.equal((h.match(/보람은행 신탁부/g) || []).length, 1);
  assert.doesNotMatch(h, /class="tl-job"/);
  assert.doesNotMatch(h, /도이치|스테이트스트리트|Deutsche|State Street/);
  assert.doesNotMatch(h, /연도를 확인한 것은 최근 책 출간뿐/);
  // 2026-12-05 운영자 「미국공인회계사라는 단어를 삭제해」 — 자격 표기는 USCPA만
  assert.doesNotMatch(h, /미국공인회계사/);
  assert.match(h, /USCPA\(워싱턴주\)/);
  // 같은 날 「세무사라는 단어 대신에 세무사 자격증이라고 변경해」
  assert.match(h, /세무사 자격증 · USCPA\(워싱턴주\)/);
});
