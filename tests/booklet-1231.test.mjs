// 🏪 무인매장·편의점, 💻 IT 스타트업 책자와 택스서치 책자 18권 맞춤(2026-12-31 운영자 「홈페이지(semusa)의 책자 사본 … 수정병합해」).
// 다른 책자 PR과 dist.test.mjs의 긴 목록 줄을 함께 고치지 않으려고 따로 둔다.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { NAME_TITLE_RE } from "../scripts/validate-data.mjs";

const DIST = new URL("../dist/", import.meta.url);
const has = existsSync(DIST);
const src = (k) => readFileSync(new URL(`../public/booklet/${k}.html`, import.meta.url), "utf8");
const NEW = {
  unmanned: { title: "무인매장·편의점 사장님을 위한 무인매장·편의점 세무 길잡이", book: "알면 돈 버는 도소매업 세금의 정석", after: "retail", words: ["522071", "제28조제5항", "4,028만 원", "사장님께"] },
  itstartup: { title: "앱·소프트웨어 대표님을 위한 IT 스타트업 세무 길잡이", book: "알면 돈 버는 법인컨설팅", after: "corp", words: ["스톡옵션", "2.2%", "대표님께"] },
};

function check(k, h) {
  const n = NEW[k];
  assert.match(h, /<html lang="ko"/);
  assert.ok(h.includes(`<link rel="canonical" href="https://semusatax.vercel.app/booklet/${k}">`));
  assert.ok(h.includes(`<title>${n.title} | `), k);
  assert.ok(h.includes(`「${n.book}」 저자 · 이코노미조선 칼럼니스트`));
  assert.doesNotMatch(h, /공저자/);
  assert.doesNotMatch(h, NAME_TITLE_RE);
  assert.ok(!h.includes("세무법인 성수"));
  assert.ok(h.includes("rotasun@naver.com") && !h.includes("sungtax@kakao.com"));
  // 인쇄 막기 스크립트 하나뿐, 바깥 글꼴·스크립트 없음
  assert.doesNotMatch(h.replace('<script src="/booklet/print-guard.js" defer></script>', ""), /<script|fonts\.googleapis/);
  assert.ok(!h.includes("플랫폼 종사자 세무 길잡이 |") && !h.includes("/booklet/platform"));
  for (const w of n.words) assert.ok(h.includes(w), w);
}

for (const k of Object.keys(NEW)) {
  test(`${k} 책자 원본`, () => check(k, src(k)));
  test(`${k} 책자: 빌드 결과와 칼럼 쪽 링크`, { skip: !has }, () => {
    check(k, readFileSync(new URL(`booklet/${k}.html`, DIST), "utf8"));
    const col = readFileSync(new URL("columns.html", DIST), "utf8");
    assert.ok(col.includes(`id="h-booklet-${k}"`));
    assert.ok(col.indexOf(`href="/booklet/${NEW[k].after}"`) < col.indexOf(`href="/booklet/${k}"`));
  });
}

const CHANGED = ["academy", "broker", "cafe", "clinic", "corp", "dental", "ecommerce", "forwarding", "kmed", "mfg", "pharmacy", "publish", "rental", "restaurant", "retail", "travel", "vet", "youtuber", "unmanned", "itstartup"];
test("고친 책자 차례: 줄마다 쪽 번호가 있고 앞으로만 가며, 가리키는 제목이 있다", () => {
  for (const k of CHANGED) {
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
    assert.ok(!h.includes("data-ref"), k);
  }
});

test("통합투자세액공제 2027년 권역별 비율이 책자 11권에 있다(조특법 §24①·부칙 §44)", () => {
  for (const k of ["academy", "cafe", "clinic", "corp", "dental", "kmed", "pharmacy", "restaurant", "retail", "vet", "youtuber"]) assert.ok(src(k).includes("1권역 10%, 2권역 11%, 3권역 13%, 4권역 15%"), k);
  assert.ok(!src("restaurant").includes("109분의 9는 2026년 12월 31일까지입니다"));
});

// 2026-12-31 운영자 「50권 모두 고치고 qa병합해」: 휴대폰 차례에서 그림(.tart)이 안내 글과 겹쳤다. 새 책자도 이 줄이 있어야 한다(인쇄 규칙보다 앞).
test("책자마다 차례 안내 글이 그림과 겹치지 않는다(휴대폰은 그림 아래로, 넓은 화면은 그림 왼쪽까지)", () => {
  const files = readdirSync(new URL("../public/booklet/", import.meta.url)).filter((f) => f.endsWith(".html"));
  assert.ok(files.length >= 50);
  for (const f of files) {
    const h = src(f.replace(/\.html$/, ""));
    const i = h.indexOf(".toc .th p{margin-top:18px}}@media screen and (min-width:601px){.toc .th p{padding-right:166px}}");
    assert.ok(i > h.indexOf("@media(max-width:600px){") && i < h.indexOf("@media print{"), f);
  }
});

// 2026-12-31 운영자 「포워딩업 책자 표지도 고치고」: 제목 낱말이 긴 책은 900~1100px 창에서 표지가 가로로 넘쳤다 — 그 폭에서 제목 글자를 줄인다.
test("제목 낱말이 긴 책자 4권은 좁은 PC 창에서 표지 제목을 줄인다", () => {
  for (const k of ["forwarding", "broker", "welfare", "newhouse"]) {
    const h = src(k);
    const i = h.indexOf(".cv h1{font-size:clamp(34px,4vw,52px)}}");
    assert.ok(i > h.indexOf("@media (min-width:900px){") && i < h.indexOf("@media print{"), k);
  }
});
