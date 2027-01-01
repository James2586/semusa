// npm run build 뒤에 돌린다. 만들어진 페이지가 설계서 규칙을 지키는지 본다.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { NAME_TITLE_RE } from "../scripts/validate-data.mjs";

const DIST = new URL("../dist/", import.meta.url).pathname;
const has = existsSync(DIST);

function htmlFiles(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    // booklet/: 사이트 쪽이 아니라 나눠 주는 책자 한 권짜리 문서(public/booklet — 2026-12-13 운영자 「홈페이지에 올리기」, 약사용 약국 세무 책자, 같은 날 「올리기」 의사용 병의원 세무 책자, 2026-12-14 학원·음식점 책자)
    if (statSync(p).isDirectory()) return f === "_astro" || p === join(DIST, "booklet") ? [] : htmlFiles(p);
    return f.endsWith(".html") ? [p] : [];
  });
}

test("페이지 55개(색인 51 + 공지·개인정보·오프라인 + 404) — 강의 자료 목록 1 + 강의 7편(2026-12-30 클로드 웹과 앱·상담일지 프로그램) + 책 실습 파일 1(2026-12-31) + 비상장주식 모의 평가 안내 1(2027-01-01)", { skip: !has }, () => {
  assert.equal(htmlFiles(DIST).length, 55);
});

test("모든 페이지: lang=ko, 제목, 설명, canonical, h1 하나, 본문 건너뛰기", { skip: !has }, () => {
  for (const f of htmlFiles(DIST)) {
    const h = readFileSync(f, "utf8");
    assert.match(h, /<html lang="ko"/, f);
    assert.match(h, /<title>[^<]+<\/title>/, f);
    assert.match(h, /<meta name="description" content="[^"]+"/, f);
    assert.match(h, /<link rel="canonical" href="https:\/\/semusatax\.vercel\.app\//, f);
    assert.equal((h.match(/<h1[\s>]/g) || []).length, 1, `${f}: h1은 하나`);
    assert.match(h, /본문으로 건너뛰기/, f);
  }
});

test('대표 이름 앞·뒤에 "세무사"가 붙은 곳이 어느 페이지에도 없다(2026-10-28 운영자 — 이름과 떨어진 「세무사」는 괜찮음)', { skip: !has }, () => {
  for (const f of htmlFiles(DIST)) assert.doesNotMatch(readFileSync(f, "utf8"), NAME_TITLE_RE, f);
});

test('예전 이름 "세무법인 성수"가 어느 페이지·매니페스트·검색 목록에도 없다(2026-11-26 운영자 — 「하나 더 세무회계 사무소」로)', { skip: !has }, () => {
  for (const f of [...htmlFiles(DIST), join(DIST, "manifest.webmanifest"), join(DIST, "search.json"), join(DIST, "rss.xml")]) assert.ok(!readFileSync(f, "utf8").includes("세무법인 성수"), f);
});

test("공지·개인정보·404는 noindex이고 sitemap에 없다", { skip: !has }, () => {
  for (const p of ["notice.html", "privacy.html", "404.html"]) {
    assert.match(readFileSync(join(DIST, p), "utf8"), /<meta name="robots" content="noindex"/, p);
  }
  const sm = readFileSync(join(DIST, "sitemap-0.xml"), "utf8");
  assert.equal((sm.match(/<loc>/g) || []).length, 51);
  assert.ok(!/notice|privacy|404/.test(sm));
});

test("머리 메뉴에 강의 자료(큰 화면 「강의」, 휴대폰 메뉴 「강의 자료」) — 2026-12-30 운영자 「메뉴에 넣기」", { skip: !has }, () => {
  const h = readFileSync(join(DIST, "index.html"), "utf8");
  assert.match(h, /<a class="gnb-a" href="\/lectures"[^>]*>강의<\/a>/);
  assert.match(h, /<a href="\/lectures"[^>]*>강의 자료<\/a>/);
});

test("바깥 새 창 링크에는 rel=noopener", { skip: !has }, () => {
  for (const f of htmlFiles(DIST)) {
    for (const a of readFileSync(f, "utf8").match(/<a [^>]*target="_blank"[^>]*>/g) || []) {
      assert.match(a, /rel="noopener"/, `${f}: ${a}`);
    }
  }
});

test("계산기 상세 페이지에는 휴대폰 아래 막대가 없다", { skip: !has }, () => {
  assert.ok(!readFileSync(join(DIST, "calculators/gift.html"), "utf8").includes('class="bbar"'));
  assert.ok(readFileSync(join(DIST, "index.html"), "utf8").includes('class="bbar"'));
});

test("홈(시안 D): 기한 계산이 첫 화면, 구역 7개, 서비스·계산기 링크는 있는 페이지로, 책 33권·후기 2건·카카오톡 버튼", { skip: !has }, () => {
  const h = readFileSync(join(DIST, "index.html"), "utf8");
  for (const id of ["h-hero", "h-svc", "h-up", "h-books", "h-how", "h-faq", "h-loc"]) assert.match(h, new RegExp(`id="${id}"`), id);
  for (const m of h.matchAll(/href="\/services\/([a-z-]+)"/g)) assert.ok(existsSync(join(DIST, "services", `${m[1]}.html`)), m[1]);
  for (const m of h.matchAll(/href="\/calculators\/([a-z-]+)"/g)) assert.ok(existsSync(join(DIST, "calculators", `${m[1]}.html`)), m[1]);
  assert.match(h, /data-dlcalc/);
  assert.match(h, /책 33권/);
  assert.equal((h.match(/class="card rv"/g) || []).length, 2);
  assert.match(h, /class="btn btn-kakao"/);
  // 기한 계산 자료의 근거 조문이 화면 자료에 그대로 실린다
  const dl = JSON.parse(readFileSync(new URL("../src/data/deadlines.json", import.meta.url), "utf8"));
  for (const e of dl.events) assert.ok(h.includes(e.law), e.id);
});

test("서비스 페이지 기한 계산: calcEvents가 있는 서비스만, 그 일만", { skip: !has }, () => {
  const svcs = JSON.parse(readFileSync(new URL("../src/data/services.json", import.meta.url), "utf8")).services;
  for (const s of svcs) {
    const h = readFileSync(join(DIST, "services", `${s.slug}.html`), "utf8");
    assert.equal(h.includes("data-dlcalc"), !!s.calcEvents, s.slug);
  }
});

test("계산기 쪽: 계산 화면(iframe·제목 — 새 창으로만 여는 것은 iframe 없이 단추), 새 창 링크, 참고용 문구, 상담 버튼", { skip: !has }, () => {
  const calcs = JSON.parse(readFileSync(new URL("../src/data/calculators.json", import.meta.url), "utf8")).calculators;
  for (const c of calcs) {
    const h = readFileSync(join(DIST, "calculators", `${c.slug}.html`), "utf8");
    if (c.open === "window") {
      assert.doesNotMatch(h, /<iframe/, c.slug);
      assert.ok(h.includes(`href="${c.url.replace(/&/g, "&#38;")}" target="_blank" rel="noopener"`) || h.includes(`href="${c.url.replace(/&/g, "&amp;")}" target="_blank" rel="noopener"`) || h.includes(`href="${c.url}" target="_blank" rel="noopener"`), c.slug);
    } else {
    assert.match(h, new RegExp(`<iframe[^>]*src="${c.url.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}"`), c.slug);
    assert.match(h, /<iframe[^>]*title="[^"]+"/, c.slug);
    assert.match(h, /새 창에서 열기/, c.slug);
    }
    assert.match(h, /결과는 참고용입니다/, c.slug);
    assert.match(h, /이 결과로 상담하기/, c.slug);
    if (c.deadline) assert.ok(h.includes(c.deadline.law), `${c.slug}: 근거 조문`);
  }
});

test("영상: 누를 때만 받고(preload=none), 33권·22권 설명과 글로 보기가 붙는다", { skip: !has }, () => {
  for (const p of ["index.html", "about.html"]) {
    const h = readFileSync(join(DIST, p), "utf8");
    assert.match(h, /<video[^>]*preload="none"/, p);
    assert.ok(!/<video[^>]*autoplay/.test(h), p);
    assert.match(h, /저서 33권 중 22권을 검색합니다/, p);
    assert.match(h, /영상 내용 글로 보기/, p);
  }
});

test("5단계: '다음 단계에서 채웁니다' 자리가 남지 않고, 서비스 5페이지마다 기한과 근거 조문", { skip: !has }, () => {
  for (const f of htmlFiles(DIST)) assert.ok(!readFileSync(f, "utf8").includes("다음 단계에서 채웁니다"), f);
  const svcs = JSON.parse(readFileSync(new URL("../src/data/services.json", import.meta.url), "utf8")).services;
  for (const s of svcs) {
    const h = readFileSync(join(DIST, "services", `${s.slug}.html`), "utf8");
    assert.ok(s.deadlines.length > 0, s.slug);
    for (const d of s.deadlines) assert.ok(h.includes(d.law), `${s.slug}: ${d.law}`);
  }
});

test("책자(public/booklet): 대표 이름 앞·뒤 「세무사」 없음 · 예전 사무소 이름 없음 · 바깥 글꼴·스크립트 없음", { skip: !has }, () => {
  for (const name of ["pharmacy", "clinic", "academy", "restaurant", "youtuber", "vet", "rental", "retail", "nonprofit", "pro", "insurance", "ecommerce", "usedcar", "cafe", "kmed", "dental", "forwarding", "broker", "rebuild", "school", "freelancer", "corp", "stock", "travel", "publish", "liquor", "pharmwholesale", "lodging", "newhouse", "family", "stocktrust", "advance", "welfare", "dealer", "holding", "succession", "inherit", "gift", "heirhome", "mfg", "aesthetic", "cgt", "acq", "resident", "beauty"]) {
    const h = readFileSync(join(DIST, "booklet", `${name}.html`), "utf8");
    assert.doesNotMatch(h, NAME_TITLE_RE, name);
    assert.ok(!h.includes("세무법인 성수"), name);
    assert.match(h, /<html lang="ko"/);
    assert.ok(h.includes(`<link rel="canonical" href="https://semusatax.vercel.app/booklet/${name}">`), name);
    // 스크립트는 인쇄 막기(같은 사이트 /booklet/print-guard.js — 2026-12-20 운영자) 하나뿐, 바깥 글꼴·스크립트 없음
    assert.doesNotMatch(h.replace('<script src="/booklet/print-guard.js" defer></script>', ""), /<script|fonts\.googleapis/, name);
  }
});

test("마무리 띠: 404 말고 모든 페이지에 하나(홈도 — 2026-10-24 2차 개편 \"하나 더 물어보세요\" 통일), 불복 서비스는 기한 문구", { skip: !has }, () => {
  for (const f of htmlFiles(DIST)) {
    const h = readFileSync(f, "utf8");
    const n = (h.match(/class="closing /g) || []).length;
    const expect = /\/(404|offline)\.html$/.test(f) ? 0 : 1; // 오프라인 안내: 카카오톡은 인터넷이 있어야 열림
    assert.equal(n, expect, f);
  }
  assert.match(readFileSync(join(DIST, "services", "appeal.html"), "utf8"), /id="h-closing"[^>]*>기한이 있는 일입니다</);
  assert.match(readFileSync(join(DIST, "index.html"), "utf8"), /id="h-closing"[^>]*>하나 더 물어보세요</);
});

test("칼럼·책: 대표 글 + 카드(종류 칩·새 창 표시) + 거르기 단추, 영상 카드는 소개 페이지 영상으로", { skip: !has }, () => {
  const h = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.match(h, /class="feat/);
  assert.ok((h.match(/class="card-a"/g) || []).length >= 6);
  assert.match(h, /aria-pressed="true"[^>]*data-kind="전체"/);
  assert.match(h, /href="\/about#video-portfolio"/);
  // 칼럼·책의 「영상 보기」는 그 영상이 실제로 있는 쪽으로 간다(2026-10-28 stockval이 /about에 없어 눌러도 안 나왔음)
  const vids = JSON.parse(readFileSync(new URL("../src/data/videos.json", import.meta.url), "utf8")).videos;
  for (const v of vids) {
    const href = `${v.page ?? "/about"}#video-${v.id}`;
    assert.ok(h.includes(`href="${href}"`), `칼럼·책 영상 카드 링크 ${href} 없음`);
    const page = readFileSync(join(DIST, `${(v.page ?? "/about").slice(1)}.html`), "utf8");
    assert.ok(page.includes(`id="video-${v.id}"`), `${v.page ?? "/about"}에 영상 ${v.id} 없음 — 칼럼·책에서 눌러도 영상이 안 나옴`);
  }
  assert.match(readFileSync(join(DIST, "about.html"), "utf8"), /id="video-portfolio"/);
});

test("모든 페이지 바닥글과 전문가 소개에 통합검색 22로 가는 링크", { skip: !has }, () => {
  const url = JSON.parse(readFileSync(new URL("../src/data/site.json", import.meta.url), "utf8")).taxSearch.url;
  for (const f of htmlFiles(DIST)) assert.ok(readFileSync(f, "utf8").includes(`href="${url}"`), f);
  assert.match(readFileSync(join(DIST, "about.html"), "utf8"), /통합검색 22 열기/);
});

test("기한 달력(2026-10-24): 홈·서비스 계산 카드에서 이어지고, 자바스크립트 없이도 안내가 있다", { skip: !has }, () => {
  const h = readFileSync(join(DIST, "deadline.html"), "utf8");
  assert.match(h, /<noscript>[\s\S]*홈의 기한 계산/);
  assert.match(h, /data-ics/);
  assert.match(h, /data-dc-data/);
  for (const f of ["index.html", "services/inheritance-gift.html", "services/real-estate.html", "services/appeal.html"]) {
    assert.match(readFileSync(join(DIST, f), "utf8"), /href="\/deadline" data-cal/, f);
  }
});

test("올해 세금 달력(2026-10-24 3차): 12달 × 두 해, 근거 조문, 자바스크립트 없이도 달력이 보인다", { skip: !has }, () => {
  const h = readFileSync(join(DIST, "tax-calendar.html"), "utf8");
  assert.equal((h.match(/class="tc-mon"/g) || []).length, 24);
  assert.match(h, /국세기본법 제5조 제1항/);
  assert.match(readFileSync(join(DIST, "index.html"), "utf8"), /href="\/tax-calendar"/);
});

test("상황 길잡이: 상황마다 결과 묶음 · 법인 묶음 · 근거 조문 · 참고용 문구", { skip: !has }, () => {
  const html = readFileSync(join(DIST, "guide.html"), "utf8");
  const guide = JSON.parse(readFileSync("src/data/guide.json", "utf8"));
  for (const g of guide.situations) {
    assert.match(html, new RegExp(`data-panel="${g.id}"`), g.id);
    if (!g.services.includes("corporate")) assert.match(html, new RegExp(`data-panel="${g.id}-corp"`), `${g.id}-corp`);
  }
  assert.match(html, /근거 상속세 및 증여세법 제67조/);
  assert.match(html, /계산 결과는 참고용입니다/);
  assert.match(html, /보내는 것은 고른 상황과 날짜가 담긴 주소뿐입니다/);
  assert.match(html, /href="\/deadline\?e=inherit"/);
});

test("사이트 찾기: search.json · 머리글 찾기·글자 크게 · 질문 자리 id", { skip: !has }, () => {
  const j = JSON.parse(readFileSync(join(DIST, "search.json"), "utf8"));
  assert.ok(j.items.length > 40);
  assert.ok(j.items.some((i) => i.u.startsWith("/faq#q-")));
  const home = readFileSync(join(DIST, "index.html"), "utf8");
  assert.match(home, /id="sx"/);
  assert.match(home, /id="fsBtn"[^>]*aria-pressed="false"/);
  assert.match(home, /localStorage\.getItem\("fs"\)/);
  for (const i of j.items.filter((x) => x.u.startsWith("/faq#"))) assert.match(readFileSync(join(DIST, "faq.html"), "utf8"), new RegExp(`id="${i.u.slice(5)}"`));
});

test("상담 준비 꾸러미: 서비스마다 prepare 목록이 체크 칸으로 · 이 기기에만 안내", { skip: !has }, () => {
  const svc = JSON.parse(readFileSync("src/data/services.json", "utf8")).services;
  for (const sv of svc) {
    const h = readFileSync(join(DIST, `services/${sv.slug}.html`), "utf8");
    assert.match(h, new RegExp(`data-pk="${sv.slug}"`), sv.slug);
    for (const t of sv.prepare) assert.ok(h.includes(`value="${t.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"`), `${sv.slug}: ${t}`);
    assert.match(h, /챙긴 표시는 이 기기에만 남고/);
  }
});

test("용어 풀이: 용어마다 자리·원문·근거 조문 · 찾기 목록에 용어", { skip: !has }, () => {
  const h = readFileSync(join(DIST, "glossary.html"), "utf8");
  const g = JSON.parse(readFileSync("src/data/glossary.json", "utf8"));
  for (const t of g.terms) {
    assert.match(h, new RegExp(`id="g-${t.id}"`), t.id);
    assert.ok(h.includes(t.law.replace(/&/g, "&amp;")), t.law);
  }
  assert.match(h, /출처 법제처 국가법령정보/);
  const j = JSON.parse(readFileSync(join(DIST, "search.json"), "utf8"));
  assert.equal(j.items.filter((i) => i.k === "용어").length, g.terms.length);
});

test("오프라인: sw.js가 미리 저장하는 쪽이 실제로 있고, 모든 쪽이 등록 · 오프라인 안내는 색인 밖", { skip: !has }, () => {
  const sw = readFileSync(join(DIST, "sw.js"), "utf8");
  const pre = JSON.parse(sw.match(/const PRECACHE = (\[[^\]]+\])/)[1]);
  assert.deepEqual(pre, ["/deadline", "/tax-calendar", "/offline"]);
  for (const u of pre) assert.ok(existsSync(join(DIST, `${u.slice(1)}.html`)), u);
  assert.match(sw, /url\.origin !== location\.origin\) return/); // 다른 사이트(계산기·카카오)는 건드리지 않음
  assert.match(readFileSync(join(DIST, "about.html"), "utf8"), /serviceWorker\.register\("\/sw\.js"\)/);
  assert.doesNotMatch(readFileSync(join(DIST, "sitemap-0.xml"), "utf8"), /offline/);
  assert.match(readFileSync(join(DIST, "offline.html"), "utf8"), /name="robots" content="noindex"/);
});

test("주제 모아 보기: 주제마다 기한·용어·계산기·서비스 · 근거 조문 · 찾기 목록", { skip: !has }, () => {
  const T = JSON.parse(readFileSync("src/data/topics.json", "utf8")).topics;
  const dl = JSON.parse(readFileSync("src/data/deadlines.json", "utf8"));
  const g = JSON.parse(readFileSync("src/data/glossary.json", "utf8")).terms;
  for (const t of T) {
    const h = readFileSync(join(DIST, `topics/${t.slug}.html`), "utf8");
    for (const id of [...t.events, ...t.yearly]) { const e = [...dl.events, ...dl.yearly].find((x) => x.id === id); assert.ok(h.includes(e.law), `${t.slug}: ${e.law}`); }
    for (const id of t.glossary) assert.match(h, new RegExp(`href="/glossary#g-${id}"`), `${t.slug}: ${id}`);
    for (const c of t.calculators) assert.match(h, new RegExp(`href="/calculators/${c}"`), `${t.slug}: ${c}`);
    for (const s of t.services) assert.match(h, new RegExp(`href="/services/${s}"`), `${t.slug}: ${s}`);
    if (t.calculators.length) assert.match(h, /결과는 참고용입니다/);
  }
  const j = JSON.parse(readFileSync(join(DIST, "search.json"), "utf8"));
  assert.equal(j.items.filter((i) => i.k === "주제").length, T.length);
  assert.match(readFileSync(join(DIST, "topics.html"), "utf8"), /href="\/topics\/appeal"/);
});

test("상담 요청 글: 길잡이·기한 달력에 붙고, 이 기기 안에서만이라는 안내 · 저장소에 쓰지 않음", { skip: !has }, () => {
  for (const f of ["guide.html", "deadline.html"]) {
    const h = readFileSync(join(DIST, f), "utf8");
    assert.match(h, /data-cn-text/, f);
    assert.match(h, /이 글은 이 기기 안에서만 만들고, 사이트는 받거나 저장하지 않습니다/, f);
    assert.match(h, /href="mailto:[^"]+"[^>]*data-cn-mail/, `${f}: 이메일로 보내기`);
  }
  assert.doesNotMatch(readFileSync("src/components/ConsultNote.astro", "utf8"), /localStorage|sessionStorage|fetch\(/);
});

test("불복 절차: 흐름도(단계·기한 칩)·표·원문 접힘이 세무조사·불복 쪽에만, 자동 재생 없음", { skip: !has }, () => {
  const A = JSON.parse(readFileSync("src/data/appeal.json", "utf8"));
  const h = readFileSync(join(DIST, "services/appeal.html"), "utf8");
  for (const r of A.rows) { assert.match(h, new RegExp(`<th scope="row"[^>]*>${r.stage}</th>`), r.stage); assert.ok(h.includes(r.law), r.law); }
  for (const f of [...A.flow, ...A.refundFlow]) if (f.edge) assert.ok(h.includes(f.edge), f.edge);
  assert.equal((h.match(/<button[^>]*data-af-play/g) || []).length, 2, "불복 길·경정청구 길 흐름도 두 개");
  assert.match(h, /data-af-play/);
  assert.match(h, /법조문 원문 보기/);
  assert.doesNotMatch(readFileSync(join(DIST, "services/inheritance-gift.html"), "utf8"), /data-af-play|class="ap-t/);
  // 따라가기는 누를 때만 — 쪽을 열자마자 타이머를 걸지 않는다
  assert.doesNotMatch(readFileSync("src/components/AppealFlow.astro", "utf8").split("<script>")[1], /^\s*(setInterval|setTimeout)/m);
});

test("세금 생애 지도: 정거장마다 펼침 단추·내용(기한 근거·계산기·용어) · 첫 화면 맛보기 링크", { skip: !has }, () => {
  const L = JSON.parse(readFileSync("src/data/lifemap.json", "utf8"));
  const G = Object.fromEntries(JSON.parse(readFileSync("src/data/guide.json", "utf8")).situations.map((s) => [s.id, s]));
  const dl = JSON.parse(readFileSync("src/data/deadlines.json", "utf8"));
  const h = readFileSync(join(DIST, "life.html"), "utf8");
  for (const s of [...L.stops, ...L.anytime]) {
    assert.match(h, new RegExp(`id="lm-b-${s.id}"[^>]*aria-controls="lm-p-${s.id}"`), s.id);
    const g = G[s.guide];
    if (g.event) assert.ok(h.includes(dl.events.find((e) => e.id === g.event).law), `${s.id}: event law`);
    for (const y of g.yearly || []) assert.ok(h.includes(dl.yearly.find((e) => e.id === y).law), `${s.id}: ${y}`);
    for (const c of g.calculators) assert.match(h, new RegExp(`href="/calculators/${c}"`), `${s.id}: ${c}`);
    for (const t of s.glossary) assert.match(h, new RegExp(`href="/glossary#g-${t}"`), `${s.id}: ${t}`);
  }
  assert.equal((h.match(/class="lm-panel"[^>]*hidden/g) || []).length, L.stops.length + L.anytime.length - 1); // 처음엔 하나만 펼침
  const home = readFileSync(join(DIST, "index.html"), "utf8");
  for (const s of L.stops) assert.match(home, new RegExp(`href="/life#${s.id}"`));
});

test("세율·공제 한눈에: 고른 조문마다 원문 줄·표 칸이 그대로 · 출처 · 계산기·주제 쪽에서 잇기", { skip: !has }, () => {
  const R = JSON.parse(readFileSync("src/data/rates.json", "utf8"));
  const S = JSON.parse(readFileSync("docs/rates-sources.json", "utf8")).items;
  const h = readFileSync(join(DIST, "rates.html"), "utf8");
  const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  for (const sec of R.sections) {
    assert.match(h, new RegExp(`id="r-${sec.id}"`));
    for (const g of sec.groups) for (const it of g.items) {
      const a = S[it.src];
      assert.ok(h.includes(`법률 제${a.promulgationNo}호`), it.src);
      for (const c of sec.calculators) assert.match(readFileSync(join(DIST, `calculators/${c}.html`), "utf8"), new RegExp(`href="/rates#r-${sec.id}"`), `${c} → ${sec.id}`);
    }
  }
  for (const cell of ["과세표준의 100분의 10", "10억4천만원 + (30억원을 초과하는 금액의 100분의 50)", "3억8,406만원 + (10억원을 초과하는 금액의 45퍼센트)", "1억5천200만원+(94억원을 초과하는 금액의 1천분의 27)", "과세표준의 100분의 9"]) assert.ok(h.includes(esc(cell)), cell);
  assert.match(h, /https:\/\/www\.law\.go\.kr\/법령\/상속세및증여세법\/\(21065,20251001\)\/제26조/);
  assert.doesNotMatch(h, /┌|│|┘/); // 선 문자가 그대로 남지 않음
  assert.match(readFileSync(join(DIST, "topics/transfer.html"), "utf8"), /href="\/rates#r-transfer"/);
});

test("구조화 데이터: 모든 JSON-LD가 읽히고, 위치 표시가 있는 쪽엔 BreadcrumbList · 서비스·책·칼럼 · RSS", { skip: !has }, () => {
  for (const f of htmlFiles(DIST)) {
    const h = readFileSync(f, "utf8");
    const blocks = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    const types = blocks.flatMap((b) => (Array.isArray(b) ? b : [b])).map((b) => b["@type"]);
    assert.ok(types.includes("AccountingService"), f);
    if (/class="crumb"/.test(h)) {
      const bc = blocks.flat().find((b) => b["@type"] === "BreadcrumbList");
      assert.ok(bc, `${f}: BreadcrumbList`);
      assert.equal(bc.itemListElement[0].item, "https://semusatax.vercel.app/");
      bc.itemListElement.forEach((e, i) => { assert.equal(e.position, i + 1); assert.match(e.item, /^https:\/\/semusatax\.vercel\.app\//); });
    }
  }
  assert.match(readFileSync(join(DIST, "services/appeal.html"), "utf8"), /"@type":"Service"/);
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.match(col, /"@type":"Book"/);
  assert.match(col, /"@type":"Article"/);
  const rss = readFileSync(join(DIST, "rss.xml"), "utf8");
  const press = JSON.parse(readFileSync("src/data/press.json", "utf8")).articles;
  assert.equal((rss.match(/<item>/g) || []).length, press.length);
  assert.match(rss, /<pubDate>[A-Z][a-z]{2}, \d{2} [A-Z][a-z]{2} \d{4} 00:00:00 GMT<\/pubDate>/);
  assert.match(readFileSync(join(DIST, "index.html"), "utf8"), /rel="alternate" type="application\/rss\+xml"/);
});

test("이번 달 마감 띠: 모든 쪽에(머리글 바로 아래) · 기한은 deadlines.json yearly 이름 그대로 · 그리기 전 채우는 작은 스크립트", { skip: !has }, () => {
  const names = new Set(JSON.parse(readFileSync("src/data/deadlines.json", "utf8")).yearly.map((y) => y.name));
  for (const f of htmlFiles(DIST)) {
    const h = readFileSync(f, "utf8");
    const iH = h.indexOf("</header>"), iB = h.indexOf("data-mband hidden"), iM = h.indexOf("<main");
    assert.ok(iH > 0 && iH < iB && iB < iM, `${f}: 머리글 뒤·본문 앞`);
    const occ = JSON.parse(h.match(/data-mband-data>([^<]*)</)[1]);
    assert.ok(occ.length >= 12, f); // 매달 원천세만으로도 1년 12번
    for (const [iso, wd, name, known] of occ) { assert.match(iso, /^\d{4}-\d{2}-\d{2}$/); assert.match(wd, /^[월화수목금]$/, `${iso} ${wd}`); assert.ok(names.has(name), name); assert.ok(known === 0 || known === 1); }
  }
});

test("원문 기준일: 옮겨 둔 원문마다 법률 번호·받은 날 · 기한 근거 조문 · 감시 작업은 --check로 둘 다 대조", { skip: !has }, () => {
  const h = readFileSync(join(DIST, "sources.html"), "utf8");
  for (const f of ["docs/glossary-sources.json", "docs/rates-sources.json"]) for (const a of Object.values(JSON.parse(readFileSync(f, "utf8")).items)) {
    assert.ok(h.includes(`법률 제${a.promulgationNo}호`), `${a.law} ${a.article}`);
    assert.ok(h.includes(a.fetchedAt.split("-").map(Number).join(". ") + "."), a.fetchedAt);
  }
  for (const y of JSON.parse(readFileSync("src/data/deadlines.json", "utf8")).yearly) assert.ok(h.includes(y.law), y.law);
  const wf = readFileSync(".github/workflows/law-watch.yml", "utf8");
  assert.match(wf, /make-glossary-sources\.mjs tax-search\/tests\/fixtures --check/);
  assert.match(wf, /make-rates-sources\.mjs tax-search\/tests\/fixtures --check/);
  assert.match(wf, /make-faq-sources\.mjs tax-search\/tests\/fixtures --check/);
  assert.match(wf, /TAX_SEARCH_TOKEN/);
});

test("세율 쪽: 법제처 링크는 그 판으로 · 판 이름표는 원문 메타 · 빠진 항 알림 · 부칙은 같은 판", { skip: !has }, () => {
  const h = readFileSync(join(DIST, "rates.html"), "utf8");
  assert.match(h, /https:\/\/www\.law\.go\.kr\/법령\/법인세법\/\(21065,20251001\)\/제55조/);
  assert.match(h, /https:\/\/www\.law\.go\.kr\/법령\/법인세법\/\(21217,20251223\)\/제55조/);
  assert.match(h, /법률 제21217호\(2025\. 12\. 23\. 공포\) 판 — 지금 판/);
  assert.match(h, /법률 제21065호\(2025\. 10\. 1\. 공포\) 판</);
  assert.doesNotMatch(h, /20613/); // 바로 앞 판엔 그 판 세율의 적용례가 아닌 부칙을 붙이지 않음
  assert.match(h, /같은 조 ②은\(는\) 이 쪽에 옮기지 않았습니다/); // 상증법 §22②
  assert.doesNotMatch(h, /부칙\(법률 제\d+호, \d{8}\)/); // 날짜는 읽는 꼴로
});

test("첫 화면 가벼움(6차 A): 그려 둔 요소 1,000개 이하 · 자릿수 바퀴 칸은 쉬는 상태에 그리지 않음", { skip: !has }, () => {
  const h = readFileSync(join(DIST, "index.html"), "utf8").replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, "");
  const n = (h.match(/<[a-zA-Z][^>]*>/g) || []).length;
  assert.ok(n <= 1000, `첫 화면 요소 ${n}개`);
  // 「매년 돌아오는 날」은 쉬는 상태에서 숫자 글자만 — 바퀴(20칸)는 화면에 들어올 때 잠깐만 만든다
  const up = readFileSync(new URL("../src/components/UpcomingDeadlines.astro", import.meta.url), "utf8");
  assert.match(up, /dd\.textContent = label/);
  assert.match(up, /function spin\(\)/);
});

test("이 사이트가 일하는 방식(6차 B): 원칙·기한 계산 단계(근거 조문)·원문 수·측정값·둘러보기 · 바닥글·소개 쪽에서 잇기", { skip: !has }, () => {
  const h = readFileSync(join(DIST, "how.html"), "utf8");
  for (const s of ["법조문은 원문 그대로", "계산은 과정까지", "민법 제157조", "민법 제160조", "국세기본법 제5조 제1항", "상속세 및 증여세법 제68조", "Lighthouse", "3분 둘러보기", "/deadline?e=gift&amp;d=2026-11-10"]) assert.ok(h.includes(s), s);
  // 용어 풀이·세율·질문이 옮겨 둔 원문 — 같은 조문(같은 판)은 한 번만
  const all = ["glossary", "rates", "faq"].flatMap((k) => Object.values(JSON.parse(readFileSync(new URL(`../docs/${k}-sources.json`, import.meta.url), "utf8")).items));
  const n = new Set(all.map((a) => `${a.law}|${a.article}|${a.promulgationNo}`)).size;
  assert.ok(h.includes(`옮겨 둔 법조문 ${n}조문`), String(n));
  assert.match(readFileSync(join(DIST, "index.html"), "utf8"), /href="\/how"/);
  assert.match(readFileSync(join(DIST, "about.html"), "utf8"), /href="\/how"/);
});

test("부기(6차 C): 한 쪽에 한 마리 이하 · 장식(alt 빈칸) · 기한 달력·계산기·길잡이·세율·404에 · 오프라인은 「연결 안 됨」 그림을 쪽 안에", { skip: !has }, () => {
  for (const f of htmlFiles(DIST)) {
    const h = readFileSync(f, "utf8");
    const n = (h.match(/class="buki[ "]/g) || []).length;
    assert.ok(n <= 1, `${f}: 부기 ${n}마리`);
    for (const m of h.matchAll(/<img class="buki[^>]*>/g)) assert.match(m[0], /alt=""/, f);
  }
  for (const [p, pose] of [["deadline.html", "deadline"], ["calculators/index.html", "calculated"], ["guide.html", "found"], ["rates.html", "warning"], ["404.html", "default"]]) {
    const file = existsSync(join(DIST, p)) ? join(DIST, p) : join(DIST, p.replace("/index.html", ".html"));
    assert.match(readFileSync(file, "utf8"), new RegExp(`/img/buki/buki-${pose}-200\\.webp`), p);
  }
  const off = readFileSync(join(DIST, "offline.html"), "utf8");
  assert.match(off, /class="off-buki"[^>]*>\s*<svg/);
  assert.doesNotMatch(off, /\/img\/buki\/buki-offline\.svg/);
});

test("자주 묻는 질문 20개(6차 D): 근거 조문·원문 접힘 · 분야 칩 · 첫 화면은 분야마다 하나 · 질문 구조화 데이터 20개", { skip: !has }, () => {
  const h = readFileSync(join(DIST, "faq.html"), "utf8");
  assert.equal((h.match(/<details data-cat=/g) || []).length, 20);
  assert.ok((h.match(/법조문 원문 보기/g) || []).length >= 17);
  for (const c of ["상속", "증여", "양도", "취득·보유", "법인·기장", "불복"]) assert.match(h, new RegExp(`data-cat="${c}"`), c);
  const ld = [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) => [JSON.parse(m[1])].flat()).find((j) => j["@type"] === "FAQPage");
  assert.equal(ld.mainEntity.length, 20);
  const home = readFileSync(join(DIST, "index.html"), "utf8").split('id="h-faq"')[1].split("</section>")[0];
  assert.equal((home.match(/<details data-cat=/g) || []).length, 6);
});

test("오시는 길 카카오 지도: 숨긴 칸만 그려 두고 SDK는 보일 때 스크립트가 · 끌기·휠 잡지 않음 · 처리방침 안내", { skip: !has }, () => {
  for (const f of ["location.html", "index.html"]) {
    const h = readFileSync(join(DIST, f), "utf8");
    assert.match(h, /<div[^>]*data-kmap[^>]*hidden/, f);
    assert.doesNotMatch(h, /<script[^>]*src="https:\/\/dapi\.kakao\.com/, f); // 처음부터 받지 않음
    assert.match(h, /href="https:\/\/map\.kakao\.com\/[^"]*"/, f); // 지도 못 그려도 버튼은 남음
  }
  const src = readFileSync(new URL("../src/components/LocationBlock.astro", import.meta.url), "utf8");
  assert.match(src, /draggable: false/);
  assert.match(src, /scrollwheel: false/);
  assert.match(src, /IntersectionObserver/);
  assert.match(readFileSync(join(DIST, "privacy.html"), "utf8"), /카카오 지도/);
});

test("책자 정정(2026-12-14): 소기업 매출 기준이 중소기업기본법 시행령 별표3과 같다", { skip: !has }, () => {
  const read = (n) => readFileSync(join(DIST, "booklet", `${n}.html`), "utf8");
  assert.doesNotMatch(read("clinic"), /연 매출 10억 원 (이하|초과)/);
  assert.match(read("clinic"), /소기업\(보건업은 평균매출액 15억 원 이하\)/);
  assert.doesNotMatch(read("pharmacy"), /연 매출 50억 원 이하/);
  assert.match(read("pharmacy"), /연 매출 60억 원 이하 소기업이면/);
  assert.doesNotMatch(read("academy"), /30명 이하|연 매출 10억 원 (이하|초과)/);
  assert.match(read("academy"), /소기업\(교육서비스업은 평균매출액 15억 원 이하\)/);
  assert.match(read("restaurant"), /상시 근로자 100명 미만\(2026년 12월 31일까지는 50명 미만\)/);
});

test("유튜버 책자(2026-12-14): 칼럼 쪽 링크와 확인한 숫자", { skip: !has }, () => {
  const h = readFileSync(join(DIST, "booklet", "youtuber.html"), "utf8");
  assert.match(h, /940306\(1인 미디어 콘텐츠 창작자, 부가가치세 면세\)/);
  assert.match(h, /2024년 2월 29일/);
  assert.match(h, /0\.66%/);
  assert.ok(readFileSync(join(DIST, "columns.html"), "utf8").includes('href="/booklet/youtuber"'));
});

test("동물병원 책자(2026-12-14): 칼럼 쪽 링크와 확인한 숫자", { skip: !has }, () => {
  const h = readFileSync(join(DIST, "booklet", "vet.html"), "utf8");
  assert.match(h, /농림축산식품부 고시 제2025-92호, 2026년 1월 1일 시행/);
  assert.match(h, /창업중소기업 세액감면: 수의업은 대상이 아니다/);
  assert.match(h, /수의업, 국세청 업종코드 852000/);
  assert.ok(readFileSync(join(DIST, "columns.html"), "utf8").includes('href="/booklet/vet"'));
});

test("부동산임대 책자(2026-12-14): 칼럼 쪽 링크와 법령 원문에 맞춘 숫자", { skip: !has }, () => {
  const h = readFileSync(join(DIST, "booklet", "rental.html"), "utf8");
  assert.match(h, /연 3\.1%\(그 전에는 3\.5%\)/);
  assert.match(h, /공급가액의 0\.5%\(기한 뒤 1개월 안에 내면 0\.3%\)/);
  assert.match(h, /적수가 가장 큰 주택의 보증금부터 차례로 뺍니다/);
  assert.ok(readFileSync(join(DIST, "columns.html"), "utf8").includes('href="/booklet/rental"'));
});

test("도소매 책자(2026-12-14): 칼럼 쪽 링크와 법령에 맞춘 문장", { skip: !has }, () => {
  const h = readFileSync(join(DIST, "booklet", "retail.html"), "utf8");
  assert.match(h, /법률 제20614호/);
  assert.match(h, /직전 연도 통신판매 거래 횟수가 50회 미만이거나 부가가치세 간이과세자이면 신고하지 않아도 됩니다/);
  assert.match(h, /보수의 0\.9448%/);
  assert.ok(readFileSync(join(DIST, "columns.html"), "utf8").includes('href="/booklet/retail"'));
});

test("비영리법인 책자(2026-12-14): 칼럼 쪽 링크와 법령에 맞춘 문장", { skip: !has }, () => {
  const h = readFileSync(join(DIST, "booklet", "nonprofit.html"), "utf8");
  assert.match(h, /2026년 2월 27일 삭제/);
  assert.match(h, /2025년 1월 1일 이후 받는 기부금부터/);
  assert.match(h, /1일 10만분의 22/);
  assert.match(h, /원천징수한 달의 다음 달 10일/);
  assert.ok(readFileSync(join(DIST, "columns.html"), "utf8").includes('href="/booklet/nonprofit"'));
});

test("전문직·보험설계사 책자(2026-12-14 「왜 이 두개는 안 만드니」): 칼럼 쪽 링크와 법령에 맞춘 문장", { skip: !has }, () => {
  const pro = readFileSync(join(DIST, "booklet", "pro.html"), "utf8");
  assert.match(pro, /부가가치세법 시행령 제109조제2항제7호/);
  assert.match(pro, /10만 원 이상/);
  const ins = readFileSync(join(DIST, "booklet", "insurance.html"), "utf8");
  assert.match(ins, /656,800원/);
  assert.match(ins, /시행규칙 제64조제2호/);
  assert.match(ins, /2월부터 4월까지 받는 수당에서 나눠 원천징수/);
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes('href="/booklet/pro"') && col.includes('href="/booklet/insurance"'));
});

test("통신판매·중고차 책자(2026-12-14 「둘 다 진행해」): 칼럼 쪽 링크와 법령에 맞춘 문장", { skip: !has }, () => {
  const ec = readFileSync(join(DIST, "booklet", "ecommerce.html"), "utf8");
  assert.match(ec, /부가가치세법 기본통칙 15-28-7/);
  assert.match(ec, /국세청 고시\(제2026-19호\)/);
  const uc = readFileSync(join(DIST, "booklet", "usedcar.html"), "utf8");
  assert.match(uc, /사전-2025-법규부가-1259/);
  assert.match(uc, /지방세특례제한법 제68조제1항/);
  assert.match(uc, /2025년 12월 개정 법률 부칙 제27조/);
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes('href="/booklet/ecommerce"') && col.includes('href="/booklet/usedcar"'));
});

test("카페 책자(2026-12-16 「카페업종 책도 쓸 수 있니?」·「응」): 칼럼 쪽 링크와 현행 법령에 맞춘 문장", { skip: !has }, () => {
  const cf = readFileSync(join(DIST, "booklet", "cafe.html"), "utf8");
  assert.match(cf, /비알코올 음료점업/);
  assert.match(cf, /서면상속증여2017-204/);
  assert.match(cf, /조세특례제한법 제127조 제4항/);
  assert.match(cf, /1,238,532원/);
  assert.match(cf, /개인, 제조업 가운데 과자점업/); // 2026-12-28 「세 가지 넣기」: 빵 업종 공제율·이중 공제 주의·온라인 판매
  assert.match(cf, /849,056원/);
  assert.match(cf, /계산서와 카드전표가 둘 다 남지만, 공제는 한 번뿐입니다/);
  assert.match(cf, /원두와 구움과자를 온라인으로 팔 때/);
  assert.doesNotMatch(cf, /109분의 9는 2026년 12월 31일까지입니다/);
  assert.doesNotMatch(cf, /식당/);
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes('href="/booklet/cafe"'));
});

test("한의원 책자(2026-12-18 「그렇게 만들어」·「넣기」): 칼럼 쪽 링크와 현행 법령에 맞춘 문장", { skip: !has }, () => {
  const km = readFileSync(join(DIST, "booklet", "kmed.html"), "utf8");
  assert.match(km, /<link rel="canonical" href="https:\/\/semusatax\.vercel\.app\/booklet\/kmed">/);
  assert.match(km, /851212/);
  assert.match(km, /단순경비율\(한의사 사용 불가\)/);
  assert.match(km, /요양급여비용이 80% 이상이고, 원장의 그해 종합소득금액이 1억 원 이하/);
  assert.match(km, /중소기업 취업자 감면은 한의원 직원에게 안 됩니다/);
  assert.ok(km.includes("rotasun@naver.com") && !km.includes("sungtax@kakao.com"));
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes('href="/booklet/kmed"'));
});

test("치과 책자(2026-12-19 「치과 책자는 어떠니」·「만들어」): 칼럼 쪽 링크와 현행 법령에 맞춘 문장", { skip: !has }, () => {
  const dt = readFileSync(join(DIST, "booklet", "dental.html"), "utf8");
  assert.match(dt, /<link rel="canonical" href="https:\/\/semusatax\.vercel\.app\/booklet\/dental">/);
  assert.match(dt, /851211/);
  assert.match(dt, /치아미백, 라미네이트와 잇몸성형술/);
  assert.match(dt, /단순경비율\(치과의사 사용 불가\)/);
  assert.match(dt, /2023구합71163/);
  assert.match(dt, /중소기업 취업자 감면은 치과 직원에게 안 됩니다/);
  assert.doesNotMatch(dt.replace(/<svg[\s\S]*?<\/svg>/g, ""), /한약|탕전|851212/);
  assert.ok(dt.includes("rotasun@naver.com") && !dt.includes("sungtax@kakao.com"));
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes('href="/booklet/dental"'));
});

test("포워딩업 책자(2026-12-19 「포워딩업에 대한 책자는 어떠니」·「부가가치세 책으로」): 칼럼 쪽 링크와 현행 법령에 맞춘 문장", { skip: !has }, () => {
  const fw = readFileSync(join(DIST, "booklet", "forwarding.html"), "utf8");
  assert.match(fw, /<link rel="canonical" href="https:\/\/semusatax\.vercel\.app\/booklet\/forwarding">/);
  assert.match(fw, /630902/);
  assert.match(fw, /602309/);
  assert.match(fw, /시행령 제32조제2항제1호/);
  assert.match(fw, /다른 운송주선업자로부터/);
  assert.match(fw, /그해 매출로 보며, 운수 및 창고업의 기준은 100억 원 이하/);
  assert.ok(fw.includes("「알면 돈 버는 부가가치세 오늘부터 시작」 저자 · 이코노미조선 칼럼니스트"));
  assert.doesNotMatch(fw.replace(/<svg[\s\S]*?<\/svg>/g, ""), /치과|치아|원장님/);
  assert.ok(fw.includes("rotasun@naver.com") && !fw.includes("sungtax@kakao.com"));
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes('href="/booklet/forwarding"'));
});

test("공인중개사 책자(2026-12-20 「공인중개사 책자는 어떠니」·「만들어」): 칼럼 쪽 링크와 현행 법령에 맞춘 문장", { skip: !has }, () => {
  const br = readFileSync(join(DIST, "booklet", "broker.html"), "utf8");
  assert.match(br, /<link rel="canonical" href="https:\/\/semusatax\.vercel\.app\/booklet\/broker">/);
  assert.match(br, /702001/);
  assert.match(br, /별표 3의3/);
  assert.match(br, /국세청 고시 제2026-19호/);
  assert.match(br, /부가가치율은 40%/);
  assert.match(br, /시행령 제27조제3항제11호/);
  assert.ok(br.includes("「알아두면 돈이 되는 부동산 절세전략」 저자 · 이코노미조선 칼럼니스트"));
  assert.doesNotMatch(br.replace(/<svg[\s\S]*?<\/svg>/g, ""), /포워딩|치과|원장님/);
  assert.ok(br.includes("rotasun@naver.com") && !br.includes("sungtax@kakao.com"));
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes('href="/booklet/broker"'));
});

test("재건축·재개발 책자(2026-12-20 「재건축 책자는 어떠니」·「만들어」): 칼럼 쪽 링크와 현행 법령에 맞춘 문장", { skip: !has }, () => {
  const rb = readFileSync(join(DIST, "booklet", "rebuild.html"), "utf8");
  assert.match(rb, /<link rel="canonical" href="https:\/\/semusatax\.vercel\.app\/booklet\/rebuild">/);
  assert.match(rb, /소득세법 제89조제1항제4호/);
  assert.match(rb, /시행령 제156조의2제5항/);
  assert.match(rb, /지방세특례제한법 제74조제5항제3호/);
  assert.match(rb, /8천만 원 이하/);
  assert.match(rb, /조세특례제한법 제104조의7제3항/);
  assert.match(rb, /2026년 12월 22일 공포/); assert.doesNotMatch(rb, /국회 통과·공포 전/);
  assert.ok(rb.includes("「알면 돈 버는 양도소득세 절세전략」 저자 · 이코노미조선 칼럼니스트"));
  assert.doesNotMatch(rb.replace(/<svg[\s\S]*?<\/svg>/g, ""), /개업공인중개사|포워딩|원장님/);
  assert.ok(rb.includes("rotasun@naver.com") && !rb.includes("sungtax@kakao.com"));
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes('href="/booklet/rebuild"'));
});

test("학교법인 책자(2026-12-20 「학교법인 어떠니」·「만들어」): 칼럼 쪽 링크와 현행 법령에 맞춘 문장", { skip: !has }, () => {
  const sc = readFileSync(join(DIST, "booklet", "school.html"), "utf8");
  assert.match(sc, /<link rel="canonical" href="https:\/\/semusatax\.vercel\.app\/booklet\/school">/);
  assert.match(sc, /사립학교법 제29조제6항/);
  assert.match(sc, /조세특례제한법 제74조제1항제1호가목/);
  assert.match(sc, /법인세법 제24조제2항제1호라목1\)/);
  assert.match(sc, /지방세특례제한법 제41조제8항/);
  assert.match(sc, /법률 제22178호/); assert.doesNotMatch(sc, /공포 전/);
  assert.ok(sc.includes("「비영리법인 세금의 정석」 저자 · 이코노미조선 칼럼니스트"));
  assert.doesNotMatch(sc.replace(/<svg[\s\S]*?<\/svg>/g, ""), /조합원|개업공인중개사|포워딩|원장님/);
  assert.ok(sc.includes("rotasun@naver.com") && !sc.includes("sungtax@kakao.com"));
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes('href="/booklet/school"'));
});

test("프리랜서 책자(2026-12-20 「프리랜서 책자는 어떠니」·「만들기」): 칼럼 쪽 링크와 현행 법령에 맞춘 문장", { skip: !has }, () => {
  const fl = readFileSync(join(DIST, "booklet", "freelancer.html"), "utf8");
  assert.match(fl, /<link rel="canonical" href="https:\/\/semusatax\.vercel\.app\/booklet\/freelancer">/);
  assert.match(fl, /소득세법 제21조제1항제19호/);
  assert.match(fl, /근로기준법 제2조제1항제1호/);
  assert.match(fl, /부가가치세법 제26조제1항제15호/);
  assert.match(fl, /940926/);
  assert.match(fl, /2026년 12월 22일 공포/); assert.doesNotMatch(fl, /국회 통과·공포 전/);
  assert.ok(fl.includes("「알면 돈 버는 보험설계사 세금의 정석」 저자 · 이코노미조선 칼럼니스트"));
  assert.doesNotMatch(fl.replace(/<svg[\s\S]*?<\/svg>/g, ""), /조합원|개업공인중개사|포워딩|원장님|학교법인/);
  assert.ok(fl.includes("rotasun@naver.com") && !fl.includes("sungtax@kakao.com"));
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes('href="/booklet/freelancer"'));
});

test("법인 책자(2026-12-21 「법인컨설팅 책자는 어떠니」·「만들어」): 칼럼 쪽 링크와 현행 법령에 맞춘 문장", { skip: !has }, () => {
  const c = readFileSync(join(DIST, "booklet", "corp.html"), "utf8");
  assert.match(c, /<link rel="canonical" href="https:\/\/semusatax\.vercel\.app\/booklet\/corp">/);
  assert.ok(c.includes("「알면 돈 버는 법인컨설팅」 저자 · 이코노미조선 칼럼니스트"));
  assert.ok(c.includes("rotasun@naver.com") && !c.includes("sungtax@kakao.com"));
  assert.ok(c.includes("<span>세무회계</span>"));
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes('href="/booklet/corp"'));
});

test("책자 차례 쪽 번호(2026-12-14): 차례의 모든 줄에 쪽 번호가 있고 앞으로만 간다", { skip: !has }, () => {
  for (const name of ["vet", "rental", "retail", "nonprofit", "pro", "insurance", "ecommerce", "usedcar", "cafe", "kmed", "dental", "forwarding", "broker", "rebuild", "school", "freelancer", "corp", "stock", "travel", "publish", "liquor", "pharmwholesale", "lodging", "newhouse", "family", "stocktrust", "advance", "welfare", "dealer", "holding", "succession", "inherit", "gift", "heirhome", "mfg", "aesthetic", "cgt", "acq", "resident", "beauty"]) {
    const h = readFileSync(join(DIST, "booklet", `${name}.html`), "utf8");
    const toc = h.slice(h.indexOf('<nav class="toc"'), h.indexOf("</nav>", h.indexOf('<nav class="toc"')));
    const links = toc.match(/<a [^>]*href="#v?s\d+"[^>]*>.*?<\/a>/g) || [];
    assert.ok(links.length > 20, name);
    let last = 0;
    for (const a of links) {
      const m = a.match(/<b>(\d+)<\/b><\/a>$/);
      assert.ok(m, `${name}: ${a.slice(0, 80)}`);
      assert.ok(+m[1] >= last, `${name}: ${a.slice(0, 80)}`);
      last = +m[1];
    }
    assert.ok(!toc.includes("data-ref"), name);
  }
});

test("책자 저자 줄(2026-12-14): 그 업종 책 이름 + 저자, 공저자·다른 업종 책 이름 없음", { skip: !has }, () => {
  const want = { pharmacy: "알면 돈 버는 약국 세금의 정석", clinic: "병·의원 세무 관리", academy: "학원 세무 관리", restaurant: "알면 돈 버는 음식점 세금의 정석", youtuber: "크리에이터를 위한 유튜버 세무 관리", vet: "동물병원 세무 관리", rental: "알면 돈 버는 임대사업자 세금의 정석", retail: "알면 돈 버는 도소매업 세금의 정석", nonprofit: "비영리법인 세금의 정석", pro: "전문직 사업자 세무 관리", insurance: "알면 돈 버는 보험설계사 세금의 정석", ecommerce: "알면 돈 버는 도소매업 세금의 정석", usedcar: "알면 돈 버는 도소매업 세금의 정석", cafe: "알면 돈 버는 음식점 세금의 정석", kmed: "병·의원 세무 관리", dental: "병·의원 세무 관리", forwarding: "알면 돈 버는 부가가치세 오늘부터 시작", broker: "알아두면 돈이 되는 부동산 절세전략", rebuild: "알면 돈 버는 양도소득세 절세전략", school: "비영리법인 세금의 정석", freelancer: "알면 돈 버는 보험설계사 세금의 정석", corp: "알면 돈 버는 법인컨설팅", stock: "비상장주식과 영업권 평가실무", travel: "알면 돈 버는 부가가치세 오늘부터 시작", publish: "알면 돈 버는 부가가치세 오늘부터 시작", liquor: "알면 돈 버는 도소매업 세금의 정석", pharmwholesale: "알면 돈 버는 도소매업 세금의 정석", lodging: "알면 돈 버는 부가가치세 오늘부터 시작", newhouse: "알아두면 돈이 되는 부동산 절세전략", family: "알면 돈이 되는 특정법인 증여플랜", stocktrust: "알면 돈이 되는 주식명의신탁 정리실무", advance: "알아두면 돈이 되는 가지급금 정리실무", welfare: "알면 돈 버는 사내근로복지기금 세금의 정석", dealer: "알아두면 돈이 되는 부동산 절세전략", holding: "알아두면 돈이 되는 부동산 절세전략", succession: "알아두면 돈이 되는 가업승계 실무", inherit: "알면 돈 버는 상속세 및 증여세 절세전략", gift: "알면 돈 버는 상속세 및 증여세 절세전략", heirhome: "알아두면 돈이 되는 부동산 절세전략", mfg: "알아두면 돈이 되는 개인사업자 법인전환과 영업권 평가 실무", aesthetic: "병·의원 세무 관리", cgt: "알면 돈 버는 양도소득세 절세전략", acq: "알아두면 돈이 되는 부동산 절세전략", resident: "알면 돈 버는 양도소득세 절세전략", beauty: "알면 돈 버는 부가가치세 오늘부터 시작" };
  for (const [n, book] of Object.entries(want)) {
    const h = readFileSync(join(DIST, "booklet", `${n}.html`), "utf8");
    assert.doesNotMatch(h, /공저자/, n);
    assert.match(h, new RegExp(`「${book.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}」 저자 · 이코노미조선 칼럼니스트`), n);
    for (const [m, other] of Object.entries(want)) if (m !== n && other !== book) assert.ok(!h.includes(`「${other}」 저자`), `${n}에 ${m} 책`);
  }
});

test("홈 책 목록(2026-12-14): 학원 세무 관리 표지가 있다", () => {
  const home = JSON.parse(readFileSync(new URL("../src/data/home.json", import.meta.url), "utf8"));
  const b = home.books.find((x) => x.title === "학원 세무 관리");
  assert.ok(b, "학원 책");
  assert.ok(existsSync(new URL(`../public${b.cover}`, import.meta.url)), b.cover);
});

test("전문직 책자 제목(2026-12-16 「제목의 세무사 대신에 법무사」): 변호사·법무사·건축사", { skip: !has }, () => {
  const t = "변호사·법무사·건축사·감정평가사 등을 위한 전문직 사업자 세무 길잡이";
  const pro = readFileSync(join(DIST, "booklet", "pro.html"), "utf8");
  assert.ok(pro.includes(`<title>${t} |`) && pro.includes(`og:title" content="${t}"`), "title·og:title");
  assert.ok(pro.includes(`@top-right{content:"${t}"`), "인쇄 머리글");
  assert.ok(!pro.includes("변호사·세무사·건축사"), "예전 제목 없음");
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes(t) && !col.includes("변호사·세무사·건축사"), "칼럼 쪽 제목");
});

test("비상장주식 평가 책자(2026-12-21 「비상장주식평가 책자는 어떠니」·「만들어」): 칼럼 쪽 링크와 저자 줄", { skip: !has }, () => {
  const c = readFileSync(join(DIST, "booklet", "stock.html"), "utf8");
  assert.match(c, /<link rel="canonical" href="https:\/\/semusatax\.vercel\.app\/booklet\/stock">/);
  assert.ok(c.includes("「비상장주식과 영업권 평가실무」 저자 · 이코노미조선 칼럼니스트"));
  assert.ok(c.includes("rotasun@naver.com") && !c.includes("sungtax@kakao.com"));
  assert.ok(c.includes("<span>세무회계</span>"));
  assert.ok(!/<script|fonts\.googleapis/.test(c.replace('<script src="/booklet/print-guard.js" defer></script>', "")));
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes('href="/booklet/stock"'));
});

test("여행업 책자(2026-12-21 「여행업 책자 만들 수 있니」): 칼럼 쪽 링크와 저자 줄", { skip: !has }, () => {
  const c = readFileSync(join(DIST, "booklet", "travel.html"), "utf8");
  assert.match(c, /<link rel="canonical" href="https:\/\/semusatax\.vercel\.app\/booklet\/travel">/);
  assert.ok(c.includes("「알면 돈 버는 부가가치세 오늘부터 시작」 저자 · 이코노미조선 칼럼니스트"));
  assert.ok(c.includes("rotasun@naver.com") && !c.includes("sungtax@kakao.com"));
  assert.ok(!/포워딩|포워더/.test(c));
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes('href="/booklet/travel"'));
});

test("서적출판업 책자(2026-12-21 「서적출판업 책자도 가능하니」): 칼럼 쪽 링크와 저자 줄", { skip: !has }, () => {
  const c = readFileSync(join(DIST, "booklet", "publish.html"), "utf8");
  assert.match(c, /<link rel="canonical" href="https:\/\/semusatax\.vercel\.app\/booklet\/publish">/);
  assert.ok(c.includes("「알면 돈 버는 부가가치세 오늘부터 시작」 저자 · 이코노미조선 칼럼니스트"));
  assert.ok(c.includes("rotasun@naver.com") && !c.includes("sungtax@kakao.com"));
  assert.ok(!/여행업|여행사/.test(c));
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes('href="/booklet/publish"'));
});

test("주류 도소매업 책자(2026-12-21 「주류 도소매업 책자는 어떠니?」): 칼럼 쪽 링크와 저자 줄", { skip: !has }, () => {
  const c = readFileSync(join(DIST, "booklet", "liquor.html"), "utf8");
  assert.match(c, /<link rel="canonical" href="https:\/\/semusatax\.vercel\.app\/booklet\/liquor">/);
  assert.ok(c.includes("「알면 돈 버는 도소매업 세금의 정석」 저자 · 이코노미조선 칼럼니스트"));
  assert.ok(c.includes("rotasun@naver.com") && !c.includes("sungtax@kakao.com"));
  assert.ok(!/출판사|서적출판/.test(c));
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes('href="/booklet/liquor"'));
});

test("의약품 도매업 책자(2026-12-21 「의약품 도매업 책자」): 칼럼 쪽 링크와 저자 줄", { skip: !has }, () => {
  const c = readFileSync(join(DIST, "booklet", "pharmwholesale.html"), "utf8");
  assert.match(c, /<link rel="canonical" href="https:\/\/semusatax\.vercel\.app\/booklet\/pharmwholesale">/);
  assert.ok(c.includes("「알면 돈 버는 도소매업 세금의 정석」 저자 · 이코노미조선 칼럼니스트"));
  assert.ok(c.includes("rotasun@naver.com") && !c.includes("sungtax@kakao.com"));
  assert.ok(!/주류|출판사/.test(c));
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes('href="/booklet/pharmwholesale"'));
});

test("숙박업 책자(2026-12-21 「숙박업 책자」): 칼럼 쪽 링크와 저자 줄", { skip: !has }, () => {
  const c = readFileSync(join(DIST, "booklet", "lodging.html"), "utf8");
  assert.match(c, /<link rel="canonical" href="https:\/\/semusatax\.vercel\.app\/booklet\/lodging">/);
  assert.ok(c.includes("「알면 돈 버는 부가가치세 오늘부터 시작」 저자 · 이코노미조선 칼럼니스트"));
  assert.ok(c.includes("rotasun@naver.com") && !c.includes("sungtax@kakao.com"));
  assert.ok(!/의약품|주류|출판사/.test(c));
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes('href="/booklet/lodging"'));
});

test("주택신축판매업 책자(2026-12-21 「주택신축판매업 책자」): 칼럼 쪽 링크와 저자 줄", { skip: !has }, () => {
  const c = readFileSync(join(DIST, "booklet", "newhouse.html"), "utf8");
  assert.match(c, /<link rel="canonical" href="https:\/\/semusatax\.vercel\.app\/booklet\/newhouse">/);
  assert.ok(c.includes("「알아두면 돈이 되는 부동산 절세전략」 저자 · 이코노미조선 칼럼니스트"));
  assert.ok(c.includes("rotasun@naver.com") && !c.includes("sungtax@kakao.com"));
  assert.ok(!/숙박|의약품|주류|출판사/.test(c));
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes('href="/booklet/newhouse"'));
});

test("가족법인 책자(2026-12-21 「가족법인 책자는?」): 칼럼 쪽 링크와 저자 줄", { skip: !has }, () => {
  const c = readFileSync(join(DIST, "booklet", "family.html"), "utf8");
  assert.match(c, /<link rel="canonical" href="https:\/\/semusatax\.vercel\.app\/booklet\/family">/);
  assert.ok(c.includes("「알면 돈이 되는 특정법인 증여플랜」 저자 · 이코노미조선 칼럼니스트"));
  assert.ok(c.includes("rotasun@naver.com") && !c.includes("sungtax@kakao.com"));
  assert.ok(!/주택신축|숙박|의약품|주류/.test(c));
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes('href="/booklet/family"'));
});

test("특정법인 증여 계산 사례 책자(2026-12-22 「계산 사례 책자로 만들어」): 칼럼 쪽 링크(가족법인 다음)·저자 줄·인쇄 막기·차례", { skip: !has }, () => {
  const c = readFileSync(join(DIST, "booklet", "corpcase.html"), "utf8");
  assert.match(c, /<link rel="canonical" href="https:\/\/semusatax\.vercel\.app\/booklet\/corpcase">/);
  assert.ok(c.includes("<title>자녀의 법인으로 재산을 옮기려는 부모님을 위한 특정법인 증여 계산 사례 길잡이 |"));
  assert.ok(c.includes("「알면 돈이 되는 특정법인 증여플랜」 저자 · 이코노미조선 칼럼니스트"));
  assert.ok(c.includes("rotasun@naver.com") && !c.includes("sungtax@kakao.com"));
  assert.doesNotMatch(c, NAME_TITLE_RE);
  assert.ok(!c.includes("세무법인 성수") && !/공저자/.test(c));
  assert.ok(c.includes('id="pg-style"') && c.includes("https://semusatax.vercel.app/booklet/corpcase</p>"));
  assert.doesNotMatch(c.replace('<script src="/booklet/print-guard.js" defer></script>', ""), /<script|fonts\.googleapis/);
  const toc = c.slice(c.indexOf('<nav class="toc"'), c.indexOf("</nav>", c.indexOf('<nav class="toc"')));
  const links = toc.match(/<a [^>]*href="#v?s\d+"[^>]*>.*?<\/a>/g) || [];
  assert.ok(links.length >= 40);
  let last = 0;
  for (const a of links) {
    const m = a.match(/<b>(\d+)<\/b><\/a>$/); // 2026-12-23 미리보기에서 잰 A4 26쪽 기준
    assert.ok(m, a.slice(0, 80));
    assert.ok(+m[1] >= last, a.slice(0, 80));
    last = +m[1];
  }
  assert.ok(!toc.includes("data-ref"));
  for (const href of ["/calculators/corp-gift", "/calculators/corp-loan", "/calculators/corp-dividend"]) assert.ok(c.includes(href), href);
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes('href="/booklet/corpcase"'));
  assert.ok(col.indexOf('href="/booklet/family"') < col.indexOf('href="/booklet/corpcase"') && col.indexOf('href="/booklet/corpcase"') < col.indexOf('href="/booklet/stocktrust"'));
});

test("주식 명의신탁 책자(2026-12-21 Tasks 「주식명의신탁 책자」): 칼럼 쪽 링크와 저자 줄", { skip: !has }, () => {
  const c = readFileSync(join(DIST, "booklet", "stocktrust.html"), "utf8");
  assert.match(c, /<link rel="canonical" href="https:\/\/semusatax\.vercel\.app\/booklet\/stocktrust">/);
  assert.ok(c.includes("「알면 돈이 되는 주식명의신탁 정리실무」 저자 · 이코노미조선 칼럼니스트"));
  assert.ok(c.includes("rotasun@naver.com") && !c.includes("sungtax@kakao.com"));
  assert.ok(!/주택신축|숙박|의약품|주류|가족법인/.test(c));
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes('href="/booklet/stocktrust"'));
});

test("가지급금 정리 책자(2026-12-21 운영자 「가지급금정리 책자는 어떠니」): 칼럼 쪽 링크와 저자 줄", { skip: !has }, () => {
  const c = readFileSync(join(DIST, "booklet", "advance.html"), "utf8");
  assert.match(c, /<link rel="canonical" href="https:\/\/semusatax\.vercel\.app\/booklet\/advance">/);
  assert.ok(c.includes("「알아두면 돈이 되는 가지급금 정리실무」 저자 · 이코노미조선 칼럼니스트"));
  assert.ok(c.includes("rotasun@naver.com") && !c.includes("sungtax@kakao.com"));
  assert.ok(!/주택신축|숙박|의약품|주류|명의신탁/.test(c));
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes('href="/booklet/advance"'));
});

test("사내근로복지기금 책자(2026-12-21 운영자 「사내근로복지기금 책자」): 칼럼 쪽 링크와 저자 줄", { skip: !has }, () => {
  const c = readFileSync(join(DIST, "booklet", "welfare.html"), "utf8");
  assert.match(c, /<link rel="canonical" href="https:\/\/semusatax\.vercel\.app\/booklet\/welfare">/);
  assert.ok(c.includes("「알면 돈 버는 사내근로복지기금 세금의 정석」 저자 · 이코노미조선 칼럼니스트"));
  assert.ok(c.includes("rotasun@naver.com") && !c.includes("sungtax@kakao.com"));
  assert.ok(!/주택신축|숙박|의약품|주류|명의신탁|가지급금/.test(c));
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes('href="/booklet/welfare"'));
});

test("부동산 매매업 책자(2026-12-22 「부동산 매매업 책자 만들 수 있니」·「만들어」): 칼럼 쪽 링크와 저자 줄", { skip: !has }, () => {
  const c = readFileSync(join(DIST, "booklet", "dealer.html"), "utf8");
  assert.match(c, /<link rel="canonical" href="https:\/\/semusatax\.vercel\.app\/booklet\/dealer">/);
  assert.ok(c.includes("「알아두면 돈이 되는 부동산 절세전략」 저자 · 이코노미조선 칼럼니스트"));
  assert.ok(c.includes("rotasun@naver.com") && !c.includes("sungtax@kakao.com"));
  assert.ok(c.includes("<span>세무회계</span>"));
  assert.ok(!/fonts\.googleapis/.test(c));
  assert.deepEqual(c.match(/<script[^>]*>/g), ['<script src="/booklet/print-guard.js" defer>']);
  // 조정대상지역 표와 지도(운영자 「목록 넣어」·「지도도 추가해」, 2026-12-22): 지도 출처 표시(SGIS 공공누리 제1유형, vuski/admdongkor CC BY 4.0)를 지우지 말 것
  assert.ok(c.includes("경기 화성 동탄구, 용인 기흥구, 구리"));
  assert.ok(c.includes('aria-label="2026년 12월 기준 조정대상지역 지도'));
  assert.ok(c.includes("vuski/admdongkor(github.com/vuski/admdongkor, CC BY 4.0)"));
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes('href="/booklet/dealer"'));
});

test("보유세 책자(2026-12-22 「만들기」): 칼럼 쪽 링크(부동산 매매업 다음)와 저자 줄, 종부세법 2027년 숫자와 미정 표시", { skip: !has }, () => {
  const c = readFileSync(join(DIST, "booklet", "holding.html"), "utf8");
  assert.match(c, /<link rel="canonical" href="https:\/\/semusatax\.vercel\.app\/booklet\/holding">/);
  assert.ok(c.includes("<title>집과 땅을 가진 분을 위한 보유세 길잡이 |"));
  assert.ok(c.includes("「알아두면 돈이 되는 부동산 절세전략」 저자 · 이코노미조선 칼럼니스트"));
  assert.ok(c.includes("rotasun@naver.com") && !c.includes("sungtax@kakao.com"));
  assert.ok(c.includes("<span>세무회계</span>"));
  assert.ok(!/fonts\.googleapis/.test(c));
  assert.deepEqual(c.match(/<script[^>]*>/g), ['<script src="/booklet/print-guard.js" defer>']);
  // 종부세법 법률 제22153호(2026.12.22 공포, 2027.1.1 시행). 시행령이 없는 비율은 미정으로
  assert.ok(c.includes("2027년은 800만 원, 2028년부터는 600만 원"));
  assert.ok(c.includes("70% 이상(정확한 비율은 아직 미정)"));
  assert.ok(!/매매사업자를 위한/.test(c));
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes('href="/booklet/holding"'));
  assert.ok(col.indexOf('href="/booklet/dealer"') < col.indexOf('href="/booklet/holding"') && col.indexOf('href="/booklet/holding"') < col.indexOf('href="/booklet/succession"'));
});

test("가업승계 책자(2026-12-22 「가업승계」·「만들어」): 칼럼 쪽 링크와 저자 줄, 2027.7.1 개정 숫자", { skip: !has }, () => {
  const c = readFileSync(join(DIST, "booklet", "succession.html"), "utf8");
  assert.match(c, /<link rel="canonical" href="https:\/\/semusatax\.vercel\.app\/booklet\/succession">/);
  assert.ok(c.includes("「알아두면 돈이 되는 가업승계 실무」 저자 · 이코노미조선 칼럼니스트"));
  assert.ok(c.includes("rotasun@naver.com") && !c.includes("sungtax@kakao.com"));
  assert.ok(c.includes("<span>세무회계</span>"));
  assert.ok(!/fonts\.googleapis/.test(c));
  assert.deepEqual(c.match(/<script[^>]*>/g), ['<script src="/booklet/print-guard.js" defer>']);
  // 상증법 법률 제22150호·조특법 법률 제22152호(2026.12.22 공포, 가업 규정 2027.7.1 시행)
  assert.ok(c.includes("경영 연수 × 20억 원, 50년 이상은 1,000억 원"));
  assert.ok(c.includes("2027년 7월 1일부터"));
  assert.ok(!/부동산 매매업|매매사업자를 위한/.test(c));
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes('href="/booklet/succession"'));
});

test("제조업 책자(2026-12-22 「제조업 책자도 만들어」): 칼럼 쪽 링크와 저자 줄, 2027년 개정과 권역 지도 출처", { skip: !has }, () => {
  const c = readFileSync(join(DIST, "booklet", "mfg.html"), "utf8");
  assert.match(c, /<link rel="canonical" href="https:\/\/semusatax\.vercel\.app\/booklet\/mfg">/);
  assert.ok(c.includes("「알아두면 돈이 되는 개인사업자 법인전환과 영업권 평가 실무」 저자 · 이코노미조선 칼럼니스트"));
  assert.ok(c.includes("rotasun@naver.com") && !c.includes("sungtax@kakao.com"));
  assert.ok(c.includes("<span>세무회계</span>"));
  assert.ok(!/fonts\.googleapis/.test(c));
  assert.deepEqual(c.match(/<script[^>]*>/g), ['<script src="/booklet/print-guard.js" defer>']);
  // 조특법 법률 제22152호(2026.12.22 공포) 2027년 창업감면·국내생산세액공제, 지방우대 권역 고시
  assert.ok(c.includes("2027년에 생기는 국내생산세액공제"));
  assert.ok(c.includes("행정안전부고시 제2026-66호"));
  assert.ok(c.includes("CC BY 4.0"));
  assert.ok(!/가업승계 세무 길잡이|부동산 매매업 세무 길잡이/.test(c));
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes('href="/booklet/mfg"'));
});

test("피부과·성형외과 책자(2026-12-22 「한 권으로 만들기」): 칼럼 쪽 링크(치과 다음)와 저자 줄, 과세 기준과 끝난 환급 특례", { skip: !has }, () => {
  const c = readFileSync(join(DIST, "booklet", "aesthetic.html"), "utf8");
  assert.match(c, /<link rel="canonical" href="https:\/\/semusatax\.vercel\.app\/booklet\/aesthetic">/);
  assert.ok(c.includes("<title>피부과·성형외과 의사를 위한 미용의료 세무 길잡이 |"));
  assert.ok(c.includes("「병·의원 세무 관리」 저자 · 이코노미조선 칼럼니스트"));
  assert.ok(c.includes("rotasun@naver.com") && !c.includes("sungtax@kakao.com"));
  assert.ok(c.includes("<span>세무회계</span>"));
  assert.ok(!/fonts\.googleapis/.test(c));
  assert.deepEqual(c.match(/<script[^>]*>/g), ['<script src="/booklet/print-guard.js" defer>']);
  assert.ok(c.includes("건강보험 요양급여에서 빠지는 진료일 것"));
  assert.ok(c.includes("2025년 12월 31일 진료분으로 끝났습니다"));
  assert.ok(!/매매사업자를 위한|부동산 매매업 세무 길잡이/.test(c));
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes('href="/booklet/aesthetic"'));
  assert.ok(col.indexOf('href="/booklet/dental"') < col.indexOf('href="/booklet/aesthetic"') && col.indexOf('href="/booklet/aesthetic"') < col.indexOf('href="/booklet/forwarding"'));
});

test("증여세 책자(2026-12-22 「증여세 책자?」·「만들기」): 칼럼 쪽 링크(가업승계 다음)와 저자 줄, 가족 공제와 2027년 장애인 신탁 한도", { skip: !has }, () => {
  const c = readFileSync(join(DIST, "booklet", "gift.html"), "utf8");
  assert.match(c, /<link rel="canonical" href="https:\/\/semusatax\.vercel\.app\/booklet\/gift">/);
  assert.ok(c.includes("<title>자녀에게 미리 주려는 가족을 위한 증여세 길잡이 |"));
  assert.ok(c.includes("「알면 돈 버는 상속세 및 증여세 절세전략」 저자 · 이코노미조선 칼럼니스트"));
  assert.ok(c.includes("rotasun@naver.com") && !c.includes("sungtax@kakao.com"));
  assert.ok(c.includes("<span>세무회계</span>"));
  assert.ok(!/fonts\.googleapis/.test(c));
  assert.deepEqual(c.match(/<script[^>]*>/g), ['<script src="/booklet/print-guard.js" defer>']);
  assert.ok(c.includes("부모와 조부모는 한 묶음이라"));
  assert.ok(c.includes("2027년 1월 1일 이후에 증여하거나 신탁한 것부터는 한도가 10억 원"));
  assert.ok(!/매매사업자를 위한|부동산 매매업 세무 길잡이/.test(c));
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes('href="/booklet/gift"'));
  assert.ok(col.indexOf('href="/booklet/succession"') < col.indexOf('href="/booklet/gift"') && col.indexOf('href="/booklet/gift"') < col.indexOf('href="/booklet/mfg"'));
});

test("상속주택 책자(2026-12-22 「따로 한 권으로 만들기」): 칼럼 쪽 링크(가업승계 다음)와 저자 줄, 특례 요건과 미정 표시", { skip: !has }, () => {
  const c = readFileSync(join(DIST, "booklet", "heirhome.html"), "utf8");
  assert.match(c, /<link rel="canonical" href="https:\/\/semusatax\.vercel\.app\/booklet\/heirhome">/);
  assert.ok(c.includes("<title>집을 물려받은 가족을 위한 상속주택 세금 길잡이 |"));
  assert.ok(c.includes("「알아두면 돈이 되는 부동산 절세전략」 저자 · 이코노미조선 칼럼니스트"));
  assert.ok(c.includes("rotasun@naver.com") && !c.includes("sungtax@kakao.com"));
  assert.ok(c.includes("<span>세무회계</span>"));
  assert.ok(!/fonts\.googleapis/.test(c));
  assert.deepEqual(c.match(/<script[^>]*>/g), ['<script src="/booklet/print-guard.js" defer>']);
  // 종부령 §4의2②, 소득령 §155②, 아직 없는 시행령
  assert.ok(c.includes("내 지분이 40% 이하일 것"));
  assert.ok(c.includes("파는 기한은 없습니다"));
  assert.ok(c.includes("70% 이상(시행령 미정)"));
  assert.ok(c.includes("새 집을 산 날부터 2년") && !c.includes("새 집을 산 날부터 3년 안에 내 집을 팔면")); // 소득령 §155①1(2026.10.1 시행)
  assert.ok(c.includes("한 사람이라도 외국에 주소를 두면 9개월") && !c.includes("상속인 전원이 외국")); // 상증법 기본통칙 67-0…1(2024.3.15 개정)
  assert.ok(c.includes("6월 1일부터 15일 안에 시·군·구에 신고해야") && c.includes("정비구역에 있는 집은 이 예외를 쓸 수 없습니다")); // 지방세법 §120①2, 지방세령 §28의4⑥1
  assert.ok(!/부동산 매매업|매매사업자를 위한/.test(c));
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.indexOf('href="/booklet/succession"') < col.indexOf('href="/booklet/heirhome"') && col.includes('href="/booklet/heirhome"'));
});

test("양도세 책자(2026-12-22 「만들기」): 칼럼 쪽 링크와 저자 줄, 2027~2029년 개정과 지도 출처", { skip: !has }, () => {
  const c = readFileSync(join(DIST, "booklet", "cgt.html"), "utf8");
  assert.match(c, /<link rel="canonical" href="https:\/\/semusatax\.vercel\.app\/booklet\/cgt">/);
  assert.ok(c.includes("<title>집과 땅을 파는 분을 위한 양도소득세 길잡이 |"));
  assert.ok(c.includes("「알면 돈 버는 양도소득세 절세전략」 저자 · 이코노미조선 칼럼니스트"));
  assert.ok(c.includes("rotasun@naver.com") && !c.includes("sungtax@kakao.com"));
  assert.ok(c.includes("<span>세무회계</span>"));
  assert.ok(!/fonts\.googleapis/.test(c));
  assert.deepEqual(c.match(/<script[^>]*>/g), ['<script src="/booklet/print-guard.js" defer>']);
  // 소득세법 제22151호(2026.12.22 공포) — 4장 비교표, 중과 완화 대상은 시행령 전
  assert.ok(c.includes("보유 최고 20% + 거주 최고 60%"));
  assert.ok(c.includes("약 5억 7,194만 원"));
  assert.ok(c.includes("(확정 전)"));
  assert.ok(c.includes("CC BY 4.0"));
  assert.ok(!/부동산 매매업 세무 길잡이|매매사업자를 위한/.test(c));
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes('href="/booklet/cgt"'));
});

test("상속세 책자(2026-12-22 「상속세 책자?」·「상속세만으로 만들기」): 칼럼 쪽 링크(증여세 다음)와 저자 줄, 가족별 세금 표", { skip: !has }, () => {
  const c = readFileSync(join(DIST, "booklet", "inherit.html"), "utf8");
  assert.match(c, /<link rel="canonical" href="https:\/\/semusatax\.vercel\.app\/booklet\/inherit">/);
  assert.ok(c.includes("<title>상속을 준비하는 가족을 위한 상속세 길잡이 |"));
  assert.ok(c.includes("「알면 돈 버는 상속세 및 증여세 절세전략」 저자 · 이코노미조선 칼럼니스트"));
  assert.ok(c.includes("rotasun@naver.com") && !c.includes("sungtax@kakao.com"));
  assert.ok(c.includes("<span>세무회계</span>"));
  assert.ok(!/fonts\.googleapis/.test(c));
  assert.deepEqual(c.match(/<script[^>]*>/g), ['<script src="/booklet/print-guard.js" defer>']);
  assert.ok(c.includes("2억 3,280만 원") && c.includes("8,176만 원"));
  assert.ok(!/매매사업자를 위한|부동산 매매업 세무 길잡이/.test(c));
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes('href="/booklet/inherit"'));
  assert.ok(col.indexOf('href="/booklet/succession"') < col.indexOf('href="/booklet/inherit"') && col.indexOf('href="/booklet/inherit"') < col.indexOf('href="/booklet/mfg"'));
});

test("취득세 책자(2026-12-22 「취득세 책자 지금 만들기」): 칼럼 쪽 링크(제조업 다음)와 저자 줄, 2026-12-31 공포 개정 반영", { skip: !has }, () => {
  const c = readFileSync(join(DIST, "booklet", "acq.html"), "utf8");
  assert.match(c, /<link rel="canonical" href="https:\/\/semusatax\.vercel\.app\/booklet\/acq">/);
  assert.ok(c.includes("<title>집과 상가를 사는 분을 위한 취득세 길잡이 |"));
  assert.ok(c.includes("「알아두면 돈이 되는 부동산 절세전략」 저자 · 이코노미조선 칼럼니스트"));
  assert.ok(c.includes("rotasun@naver.com") && !c.includes("sungtax@kakao.com"));
  assert.ok(c.includes("<span>세무회계</span>"));
  assert.ok(!/fonts\.googleapis/.test(c));
  assert.deepEqual(c.match(/<script[^>]*>/g), ['<script src="/booklet/print-guard.js" defer>']);
  assert.ok(c.includes("6. 2027년부터 바뀐 것"));
  assert.ok(c.includes("법률 제22178호") && !c.includes("지금은 법이 아닙니다"));
  assert.ok(c.includes("부동산세제과-1670") && c.includes("이하인 집은 5년이 지나도 넣지 않습니다") && c.includes("이하는 계속 빠짐"));
  assert.ok(!/매매사업자를 위한|부동산 매매업 세무 길잡이/.test(c));
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes('href="/booklet/acq"'));
  assert.ok(col.indexOf('href="/booklet/mfg"') < col.indexOf('href="/booklet/acq"'));
});

test("거주자·비거주자 책자(2026-12-22 「만들어」): 칼럼 쪽 링크(양도세 다음)와 저자 줄, 새 183일 규칙과 국외전출세", { skip: !has }, () => {
  const c = readFileSync(join(DIST, "booklet", "resident.html"), "utf8");
  assert.match(c, /<link rel="canonical" href="https:\/\/semusatax\.vercel\.app\/booklet\/resident">/);
  assert.ok(c.includes("<title>해외를 오가는 가족을 위한 거주자·비거주자 세금 길잡이 |"));
  assert.ok(c.includes("「알면 돈 버는 양도소득세 절세전략」 저자 · 이코노미조선 칼럼니스트"));
  assert.ok(c.includes("rotasun@naver.com") && !c.includes("sungtax@kakao.com"));
  assert.ok(c.includes("<span>세무회계</span>"));
  assert.ok(!/fonts\.googleapis/.test(c));
  assert.deepEqual(c.match(/<script[^>]*>/g), ['<script src="/booklet/print-guard.js" defer>']);
  // 소득세법 시행령 §4③2호(두 해에 걸쳐 이어서 183일), §178의8②(국외주식 5억 원)
  assert.ok(c.includes("두 해에 걸쳐 계속해서 거소를 둔 기간이 183일 이상"));
  assert.ok(c.includes("9억 8,437만 5,000원") && c.includes("모두 합쳐 5억 원 이하이면 뺍니다"));
  assert.ok(!/매매사업자를 위한|부동산 매매업 세무 길잡이/.test(c));
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes('href="/booklet/resident"'));
  assert.ok(col.indexOf('href="/booklet/cgt"') < col.indexOf('href="/booklet/resident"'));
});

test("미용실·네일 책자(2026-12-22 운영자 「미용실·네일로 시작」): 칼럼 쪽 링크(거주자·비거주자 다음)와 저자 줄, 현금영수증·봉사료 예규", { skip: !has }, () => {
  const c = readFileSync(join(DIST, "booklet", "beauty.html"), "utf8");
  assert.match(c, /<link rel="canonical" href="https:\/\/semusatax\.vercel\.app\/booklet\/beauty">/);
  assert.ok(c.includes("<title>미용실·네일숍 원장님을 위한 미용실·네일 세무 길잡이 |"));
  assert.ok(c.includes("「알면 돈 버는 부가가치세 오늘부터 시작」 저자 · 이코노미조선 칼럼니스트"));
  assert.ok(c.includes("rotasun@naver.com") && !c.includes("sungtax@kakao.com"));
  assert.ok(c.includes("<span>세무회계</span>"));
  assert.ok(!/fonts\.googleapis/.test(c));
  assert.deepEqual(c.match(/<script[^>]*>/g), ['<script src="/booklet/print-guard.js" defer>']);
  // 소득세법 §162의3④(10만 원 이상 의무 발급), 시행령 §210의3⑬(5일 안 무기명), 예규 서면-2017-부가-2786(봉사료)·사전-2019-법령해석부가-0394(분리결제)
  assert.ok(c.includes("010-000-1234") && c.includes("제210조의3제13항"));
  assert.ok(c.includes("서면-2017-부가-2786") && c.includes("사전-2019-법령해석부가-0394"));
  assert.ok(c.includes("451만 8,636원") && c.includes("391만 2천 원"));
  assert.ok(!/거주자·비거주자 세금 길잡이|주택신축|명의신탁|가지급금/.test(c));
  const col = readFileSync(join(DIST, "columns.html"), "utf8");
  assert.ok(col.includes('href="/booklet/beauty"'));
  assert.ok(col.indexOf('href="/booklet/resident"') < col.indexOf('href="/booklet/beauty"'));
});

test("비상장주식 모의 평가(2027-01-01 운영자 「여기에도 추가해」): 첫 화면 한 줄·법인 서비스·상황 길잡이에서 안내 쪽으로, 안내 쪽은 새 창으로만", { skip: !has }, () => {
  for (const p of ["index.html", "calculators.html", "services/corporate.html", "guide.html", "topics/corporate.html"]) assert.ok(readFileSync(join(DIST, p), "utf8").includes('href="/calculators/unlisted-stock"'), p);
  assert.match(readFileSync(join(DIST, "index.html"), "utf8"), /class="hero-ask"[^>]*>[\s\S]{0,120}우리 회사 주식, 얼마일까요\?/);
  const h = readFileSync(join(DIST, "calculators/unlisted-stock.html"), "utf8");
  assert.match(h, /모의 평가 시작하기/); assert.match(h, /consult=1(&|&amp;|&#38;)calc=stockVal/); assert.doesNotMatch(h, /계산 화면은 안에서 위아래로/);
  assert.ok(!readFileSync(new URL("../vercel.json", import.meta.url), "utf8").match(/frame-src[^;]*tax-search-rho/), "틀로 열지 않으므로 frame-src에 넣지 않음");
});
