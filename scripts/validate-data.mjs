// 빌드 전에 운영자가 고치는 파일(src/data/*.json, src/content/faq/*.md)을 검사한다.
// 틀린 곳이 있으면 파일 이름과 줄 번호를 한국어로 알려 주고 빌드를 멈춘다.
import { splitLawLine, pickParagraphs } from "../src/lib/lawTable.js";
import { faqQuotes, faqNumberGaps } from "../src/lib/faqSources.js";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

export function lineOf(text, index) {
  return text.slice(0, index).split("\n").length;
}

export function parseJsonFile(name, text) {
  try {
    return { data: JSON.parse(text) };
  } catch (e) {
    const m = /position (\d+)/.exec(e.message) || /column (\d+)/.exec(e.message);
    const lm = /line (\d+)/.exec(e.message);
    const line = lm ? Number(lm[1]) : m ? lineOf(text, Number(m[1])) : null;
    return { error: `${name}${line ? ` ${line}번째 줄 근처` : ""}: JSON 형식이 틀렸습니다 (쉼표·따옴표·괄호를 확인하세요).` };
  }
}

function findLine(text, needle) {
  const i = text.indexOf(needle);
  return i < 0 ? null : lineOf(text, i);
}

export function checkCalculators(text) {
  const errors = [];
  const { data, error } = parseJsonFile("calculators.json", text);
  if (error) return [error];
  const groups = new Set((data.groups || []).map((g) => g.id));
  if (!groups.size) errors.push("calculators.json: groups가 비었습니다.");
  const seen = new Set();
  (data.calculators || []).forEach((c, i) => {
    const at = `calculators.json ${findLine(text, `"slug": "${c.slug}"`) ?? "?"}번째 줄 (${i + 1}번째 계산기)`;
    for (const k of ["slug", "group", "name", "short", "url"]) {
      if (!c[k] || typeof c[k] !== "string" || !c[k].trim()) errors.push(`${at}: ${k}가 비었습니다.`);
    }
    if (c.slug && !/^[a-z0-9-]+$/.test(c.slug)) errors.push(`${at}: slug는 영어 소문자·숫자·-만 씁니다 ("${c.slug}").`);
    if (c.slug && seen.has(c.slug)) errors.push(`${at}: slug "${c.slug}"가 두 번 나옵니다.`);
    seen.add(c.slug);
    if (c.group && !groups.has(c.group)) errors.push(`${at}: group "${c.group}"는 groups에 없습니다.`);
    if (c.url && !/^https:\/\//.test(c.url)) errors.push(`${at}: url은 https://로 시작해야 합니다.`);
    for (const k of ["covers", "notCovered", "prepare"]) {
      if (c[k] !== undefined && !(Array.isArray(c[k]) && c[k].every((t) => typeof t === "string" && t.trim()))) errors.push(`${at}: ${k}는 글 목록(["…", "…"])이어야 합니다.`);
    }
    if (c.open !== undefined && c.open !== "window") errors.push(`${at}: open은 "window"(새 창으로만 열기)만 씁니다.`);
    if (c.deadline !== undefined && c.deadline !== null && !(c.deadline.text && c.deadline.law)) errors.push(`${at}: deadline에는 text와 law(근거 조문)가 둘 다 있어야 합니다.`);
  });
  if (!seen.size) errors.push("calculators.json: calculators가 비었습니다.");
  return errors;
}

export function checkServices(text, calcSlugs, eventIds = null, yearlyIds = null, root = ROOT) {
  const errors = [];
  const { data, error } = parseJsonFile("services.json", text);
  if (error) return [error];
  const seen = new Set();
  (data.services || []).forEach((s, i) => {
    const at = `services.json ${findLine(text, `"slug": "${s.slug}"`) ?? "?"}번째 줄 (${i + 1}번째 서비스)`;
    for (const k of ["slug", "name", "short"]) {
      if (!s[k] || typeof s[k] !== "string" || !s[k].trim()) errors.push(`${at}: ${k}가 비었습니다.`);
    }
    if (s.slug && seen.has(s.slug)) errors.push(`${at}: slug "${s.slug}"가 두 번 나옵니다.`);
    seen.add(s.slug);
    if (!(s.deadlines || []).length) errors.push(`${at}: deadlines(기한)가 비었습니다.`);
    for (const d of s.deadlines || []) if (!d.text || !d.law) errors.push(`${at}: 기한 "${d.title || "?"}"에 text와 law(근거 조문)가 둘 다 있어야 합니다.`);
    for (const k of ["forWho", "does", "prepare", "steps"]) if (!(s[k] || []).length) errors.push(`${at}: ${k}가 비었습니다.`);
    for (const c of s.calculators || []) {
      if (!calcSlugs.has(c)) errors.push(`${at}: 계산기 "${c}"는 calculators.json에 없습니다.`);
    }
    if (s.keyDeadlines !== undefined && !(Array.isArray(s.keyDeadlines) && s.keyDeadlines.every((k) => Array.isArray(k) && k.length === 2 && k.every((t) => typeof t === "string" && t.trim())))) errors.push(`${at}: keyDeadlines는 [["상속세", "말일부터 6개월"], …] 모양이어야 합니다.`);
    for (const e of s.calcEvents || []) if (eventIds && !eventIds.has(e)) errors.push(`${at}: calcEvents "${e}"는 deadlines.json events에 없습니다.`);
    // 2026-10-24 2차 개편: 매년 돌아오는 기한(법인·기장)·머리 장식 사진·그 분야 질문
    for (const y of s.yearly || []) if (yearlyIds && !yearlyIds.has(y)) errors.push(`${at}: yearly "${y}"는 deadlines.json yearly에 없습니다.`);
    if (s.photo !== undefined && !existsSync(join(root, "public/img/photos", `${s.photo}-1200.webp`)) && !existsSync(join(root, "public/img/photos", `${s.photo}-900.webp`))) errors.push(`${at}: photo "${s.photo}" 파일이 public/img/photos/에 없습니다.`);
  });
  return errors;
}

// 첫 화면·서비스 페이지 기한 계산(2026-10-24): 일마다 계산 규칙·근거 조문·"하나 더 확인할 것"과 그 근거가 다 있어야 한다.
export function checkDeadlines(text) {
  const errors = [];
  const { data, error } = parseJsonFile("deadlines.json", text);
  if (error) return [error];
  const seen = new Set();
  (data.events || []).forEach((e, i) => {
    const at = `deadlines.json ${findLine(text, `"id": "${e.id}"`) ?? "?"}번째 줄 (${i + 1}번째 일)`;
    for (const k of ["id", "chip", "dateLabel", "name", "why", "law"]) if (!e[k] || typeof e[k] !== "string") errors.push(`${at}: ${k}가 비었습니다.`);
    if (!(Number.isInteger(e.rule?.monthEnd) || Number.isInteger(e.rule?.days))) errors.push(`${at}: rule은 { "monthEnd": 개월 } 또는 { "days": 일 }이어야 합니다.`);
    if (!e.fact?.text || !e.fact?.law) errors.push(`${at}: fact(하나 더 확인할 것)에는 text와 law(근거 조문)가 둘 다 있어야 합니다.`);
    if (seen.has(e.id)) errors.push(`${at}: id "${e.id}"가 두 번 나옵니다.`);
    seen.add(e.id);
  });
  if (!seen.size) errors.push("deadlines.json: events가 비었습니다.");
  (data.yearly || []).forEach((y, i) => {
    if (!y.name || !y.when || !y.law) errors.push(`deadlines.json: yearly ${i + 1}번째에 name·when·law(근거 조문)가 다 있어야 합니다.`);
    if (!(y.rule?.monthDay || /^\d{2}-\d{2}$/.test(y.rule?.md || ""))) errors.push(`deadlines.json: yearly ${i + 1}번째 rule은 { "md": "MM-DD" } 또는 { "monthDay": 일 }이어야 합니다.`);
  });
  return errors;
}

export function checkHome(text, svcSlugs, root = ROOT) {
  const errors = [];
  const { data, error } = parseJsonFile("home.json", text);
  if (error) return [error];
  (data.situations || []).forEach((s, i) => {
    if (!s.text) errors.push(`home.json: ${i + 1}번째 상황의 text가 비었습니다.`);
    if (!svcSlugs.has(s.service)) errors.push(`home.json: ${i + 1}번째 상황의 service "${s.service}"는 services.json에 없습니다.`);
  });
  if (!(data.situations || []).length) errors.push("home.json: situations가 비었습니다.");
  if (!Number.isInteger(data.booksTotal) || data.booksTotal < 1) errors.push("home.json: booksTotal은 책 권수(숫자)여야 합니다.");
  (data.books || []).forEach((b, i) => {
    if (!b.title || !/^#[0-9A-Fa-f]{6}$/.test(b.color || "")) errors.push(`home.json: ${i + 1}번째 책에 title과 color("#RRGGBB")가 있어야 합니다.`);
    if (b.date !== undefined && !/^\d{4}-\d{2}$/.test(b.date)) errors.push(`home.json: ${i + 1}번째 책 date는 "YYYY-MM"이어야 합니다.`);
    // 표지 사진(선택): public/ 아래 실제 파일이어야 한다
    if (b.cover !== undefined && !(/^\/img\/books\/[a-z0-9-]+\.(webp|png|jpg)$/.test(b.cover) && existsSync(join(root, "public", b.cover)))) errors.push(`home.json: ${i + 1}번째 책 cover "${b.cover}" 파일이 public/img/books/에 없습니다.`);
  });
  for (const k of ["consult", "steps", "prepare"]) if (!(data[k] || []).length) errors.push(`home.json: ${k}가 비었습니다.`);
  // 경력 노선(2026-12-05 운영자 이력서 — 도이치은행은 이름 그대로, 그다음 은행은 「외국계 은행 B」로만): 연도는 4자리, 선 종류는 셋 중 하나, 연도는 앞에서 뒤로
  const LINES = new Set(["fin", "audit", "tax"]);
  let prev = "";
  (data.career || []).forEach((c, i) => {
    if (!c.org || !c.role || !LINES.has(c.line)) errors.push(`home.json: ${i + 1}번째 경력에 org·role과 line(fin·audit·tax)이 있어야 합니다.`);
    for (const k of ["from", "to"]) if (c[k] !== undefined && !/^\d{4}$/.test(c[k])) errors.push(`home.json: ${i + 1}번째 경력 ${k}는 "YYYY"여야 합니다.`);
    if (c.from && c.from < prev) errors.push(`home.json: ${i + 1}번째 경력이 앞 경력보다 이릅니다(연도 순서).`);
    if (c.from) prev = c.from;
    if (/스테이트\s*스트리트|State\s*Street/i.test(`${c.org} ${c.role}`)) errors.push(`home.json: ${i + 1}번째 경력에 은행 이름 — 「외국계 은행 B」로만 씁니다(운영자 결정).`);
  });
  if (data.careerYears !== undefined && !(Number.isInteger(data.careerYears) && data.careerYears > 0)) errors.push("home.json: careerYears는 금융기관 근무 연수(양의 정수)여야 합니다.");
  if (data.introPdf !== undefined && !(/^\/files\/[a-z0-9-]+\.pdf$/.test(data.introPdf) && existsSync(join(root, "public", data.introPdf)))) errors.push(`home.json: introPdf "${data.introPdf}" 파일이 public/files/에 없습니다.`);
  return errors;
}

// 지면 칼럼(2026-10-24): 기사 주소·날짜 모양, 주제 칸이 가리키는 서비스·계산기가 실제로 있는지
export function checkPress(text, svcSlugs, calcSlugs) {
  const errors = [];
  const { data, error } = parseJsonFile("press.json", text);
  if (error) return [error];
  (data.articles || []).forEach((a, i) => {
    const at = `press.json articles ${i + 1}번째`;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(a.date || "")) errors.push(`${at}: date는 "YYYY-MM-DD"이어야 합니다.`);
    if (!a.title || !/^https:\/\//.test(a.url || "")) errors.push(`${at}: title과 https 주소가 있어야 합니다.`);
    for (const s of a.services || []) if (!svcSlugs.has(s)) errors.push(`${at}: services "${s}"는 services.json에 없습니다.`);
    for (const c of a.calculators || []) if (!calcSlugs.has(c)) errors.push(`${at}: calculators "${c}"는 calculators.json에 없습니다.`);
  });
  return errors;
}

// 상황 길잡이(2026-10-24 3차): 상황마다 가리키는 기한·서비스·계산기가 실제로 있는지
export function checkGuide(text, svcSlugs, calcSlugs, eventIds, yearlyIds) {
  const errors = [];
  const { data, error } = parseJsonFile("guide.json", text);
  if (error) return [error];
  const all = [...(data.situations || []), ...(data.who || [])];
  all.forEach((g) => {
    const at = `guide.json "${g.id}"`;
    if (!g.id || !g.label) errors.push(`${at}: id와 label이 있어야 합니다.`);
    if (g.event && !eventIds.has(g.event)) errors.push(`${at}: event "${g.event}"는 deadlines.json events에 없습니다.`);
    for (const y of g.yearly || []) if (!yearlyIds.has(y)) errors.push(`${at}: yearly "${y}"는 deadlines.json yearly에 없습니다.`);
    for (const x of g.services || []) if (!svcSlugs.has(x)) errors.push(`${at}: services "${x}"는 services.json에 없습니다.`);
    for (const c of g.calculators || []) if (!calcSlugs.has(c)) errors.push(`${at}: calculators "${c}"는 calculators.json에 없습니다.`);
  });
  if (!(data.situations || []).length) errors.push("guide.json: situations가 비었습니다.");
  return errors;
}

// 용어 풀이(3차 C3): 인용은 docs/glossary-sources.json 원문을 글자 그대로, 풀이의 숫자는 인용에 있는 것만
export function checkGlossary(text, srcText) {
  const errors = [];
  const { data, error } = parseJsonFile("glossary.json", text);
  if (error) return [error];
  const src = JSON.parse(srcText).items || {};
  const ids = new Set();
  for (const t of data.terms || []) {
    const at = `glossary.json "${t.id}"`;
    if (ids.has(t.id)) errors.push(`${at}: id가 겹칩니다.`);
    ids.add(t.id);
    if (!t.term || !t.plain || !t.law || !t.quotes?.length) { errors.push(`${at}: term·plain·law·quotes가 있어야 합니다.`); continue; }
    for (const q of t.quotes) if (!src[q.src]?.lines?.some((l) => l.includes(q.text))) errors.push(`${at}: 인용이 원문(${q.src})에 글자 그대로 없습니다 — "${String(q.text).slice(0, 30)}…"`);
    const quoted = t.quotes.map((q) => q.text).join(" ");
    for (const n of String(t.plain).match(/\d[\d,]*(?:억|천만|만)?/g) || []) if (!quoted.includes(n)) errors.push(`${at}: 풀이의 숫자 "${n}"이(가) 인용 원문에 없습니다.`);
    if (!src[t.quotes[0].src] || !t.law.startsWith(src[t.quotes[0].src].law)) errors.push(`${at}: law(${t.law})가 원문 법 이름과 다릅니다.`);
  }
  return errors;
}

// 주제 모아 보기(4차 A1): 주제마다 가리키는 기한·용어·질문 분야·계산기·서비스·칼럼 주제·책이 실제로 있는지
export function checkTopics(text, ctx) {
  const errors = [];
  const { data, error } = parseJsonFile("topics.json", text);
  if (error) return [error];
  const KINDS = [["events", "eventIds", "deadlines.json events"], ["yearly", "yearlyIds", "deadlines.json yearly"], ["glossary", "glossaryIds", "glossary.json"],
    ["faq", "faqCats", "FAQ category"], ["calculators", "calcSlugs", "calculators.json"], ["services", "svcSlugs", "services.json"], ["press", "pressTopics", "press.json topic"], ["books", "bookTitles", "home.json books"]];
  const seen = new Set();
  for (const t of data.topics || []) {
    const at = `topics.json "${t.slug}"`;
    if (!/^[a-z][a-z-]*$/.test(t.slug || "") || !t.name || !t.lead) errors.push(`${at}: slug(영문 소문자)·name·lead가 있어야 합니다.`);
    if (seen.has(t.slug)) errors.push(`${at}: slug가 겹칩니다.`);
    seen.add(t.slug);
    for (const [k, set, label] of KINDS) for (const v of t[k] || []) if (!ctx[set].has(v)) errors.push(`${at}: ${k} "${v}"는 ${label}에 없습니다.`);
    if (!(t.events?.length || t.yearly?.length)) errors.push(`${at}: 기한(events 또는 yearly)이 하나는 있어야 합니다.`);
  }
  if ((data.topics || []).length < 1) errors.push("topics.json: topics가 비었습니다.");
  return errors;
}

// 세금 생애 지도(4차 D1): 정거장마다 상황 길잡이 상황·주제·용어 id가 실제로 있는지, id 겹침 없음
export function checkLifemap(text, { guideIds, topicSlugs, glossaryIds }) {
  const errors = [];
  const { data, error } = parseJsonFile("lifemap.json", text);
  if (error) return [error];
  const seen = new Set();
  for (const s of [...(data.stops || []), ...(data.anytime || [])]) {
    const at = `lifemap.json "${s.id}"`;
    if (!/^[a-z][a-z-]*$/.test(s.id || "") || !s.label) errors.push(`${at}: id(영문 소문자)·label이 있어야 합니다.`);
    if (seen.has(s.id)) errors.push(`${at}: id가 겹칩니다.`);
    seen.add(s.id);
    if (!guideIds.has(s.guide)) errors.push(`${at}: guide "${s.guide}"는 guide.json situations에 없습니다.`);
    if (s.topic && !topicSlugs.has(s.topic)) errors.push(`${at}: topic "${s.topic}"는 topics.json에 없습니다.`);
    for (const g of s.glossary || []) if (!glossaryIds.has(g)) errors.push(`${at}: glossary "${g}"는 glossary.json에 없습니다.`);
  }
  if ((data.stops || []).length < 3) errors.push("lifemap.json: stops가 셋 이상이어야 합니다.");
  return errors;
}

// 세율·공제 한눈에(5차 A1): 보일 조문이 원문 파일에 있고, 고른 항이 실제로 있고, 계산기·주제가 있는지
export function checkRates(text, srcText, { calcSlugs, topicSlugs }) {
  const errors = [];
  const { data, error } = parseJsonFile("rates.json", text);
  if (error) return [error];
  const src = JSON.parse(srcText).items || {};
  const seen = new Set();
  for (const s of data.sections || []) {
    const at = `rates.json "${s.id}"`;
    if (!/^[a-z][a-z-]*$/.test(s.id || "") || !s.name) errors.push(`${at}: id·name이 있어야 합니다.`);
    if (seen.has(s.id)) errors.push(`${at}: id가 겹칩니다.`);
    seen.add(s.id);
    if (s.topic && !topicSlugs.has(s.topic)) errors.push(`${at}: topic "${s.topic}"는 topics.json에 없습니다.`);
    for (const c of s.calculators || []) if (!calcSlugs.has(c)) errors.push(`${at}: calculators "${c}"는 calculators.json에 없습니다.`);
    for (const g of s.groups || []) {
      if (!g.label && !g.version) errors.push(`${at}: 무리마다 label 또는 version이 있어야 합니다.`);
      const first = src[g.items?.[0]?.src];
      for (const it of g.items || []) {
        const a = src[it.src];
        if (!a) { errors.push(`${at}: src "${it.src}"는 docs/rates-sources.json에 없습니다 — scripts/make-rates-sources.mjs`); continue; }
        for (const m of it.marks || []) if (!a.lines.some((l) => l.d === 1 && l.t.trim().startsWith(m))) errors.push(`${at}: ${it.src}에 "${m}"항이 없습니다.`);
        // 부칙은 같은 무리 조문의 판(법률 번호)과 같아야 한다 — 법이 바뀌어 조문만 새 판이 되면 옛 부칙이 붙어 남는 것을 막음
        if (/^부칙/.test(a.article) && first && a.promulgationNo !== first.promulgationNo) errors.push(`${at}: ${it.src}(법률 제${a.promulgationNo}호)가 조문 판(법률 제${first.promulgationNo}호)과 다릅니다.`);
        // 보일 줄에 풀지 못한 선 문자 표가 있으면 멈춤(계산식 그림으로 잘못 보이지 않게)
        for (const l of pickParagraphs(a.lines, it.marks)) if (splitLawLine(l.t).some((x) => x.type === "raw")) errors.push(`${at}: ${it.src}에 풀지 못한 표가 있습니다 — src/lib/lawTable.js`);
      }
    }
    if (/\d/.test(s.omitted || "") && /[0-9]+(%|퍼센트|분의|원)/.test(s.omitted)) errors.push(`${at}: omitted에 세율·금액을 적지 말 것(원문 링크로만).`);
  }
  return errors;
}

export function checkSite(text) {
  const errors = [];
  const { data, error } = parseJsonFile("site.json", text);
  if (error) return [error];
  for (const k of ["name", "rep", "repTitle", "siteUrl", "email", "kakaoUrl", "hours"]) {
    if (!data[k]) errors.push(`site.json: ${k}가 비었습니다.`);
  }
  if (!/^https:\/\//.test(data.taxSearch?.url || "")) errors.push("site.json: taxSearch.url(통합검색 22 주소)이 비었거나 https로 시작하지 않습니다.");
  return errors;
}

export function parseFrontmatter(text) {
  const m = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(text.replace(/\r\n/g, "\n"));
  if (!m) return null;
  const fm = {};
  for (const line of m[1].split("\n")) {
    const kv = /^([a-zA-Z]+):\s*(.*)$/.exec(line);
    if (kv) fm[kv[1]] = kv[2].trim();
  }
  return { fm, body: m[2].trim() };
}

export function checkFaq(name, text, srcItems = null) {
  const errors = [];
  const p = parseFrontmatter(text);
  if (!p) return [`faq/${name}: 맨 위 --- 사이 머리말이 없습니다.`];
  if (!p.fm.q) errors.push(`faq/${name}: q(질문)가 비었습니다.`);
  if (!p.fm.category) errors.push(`faq/${name}: category가 비었습니다.`);
  if (!p.fm.order || !/^\d+$/.test(p.fm.order)) errors.push(`faq/${name}: order는 숫자여야 합니다.`);
  if (!p.body) errors.push(`faq/${name}: 답 본문이 비었습니다.`);
  // 근거 원문(6차 D): src가 있으면 고른 줄이 있어야 하고, 답의 숫자는 그 원문에 있어야 한다. 순서 4 이후(6차에 더한 질문)는 src 필수.
  if (srcItems) {
    if (!p.fm.src && Number(p.fm.order) >= 4) errors.push(`faq/${name}: src(근거 원문)가 비었습니다 — docs/faq-sources.json 이름과 고를 항.`);
    if (p.fm.src) {
      if (!p.fm.law) errors.push(`faq/${name}: law(근거 조문)가 비었습니다.`);
      const quotes = faqQuotes(p.fm.src, srcItems);
      for (const q of quotes) {
        if (!q.src) errors.push(`faq/${name}: src "${q.id}"가 docs/faq-sources.json에 없습니다.`);
        else if (!q.lines.length) errors.push(`faq/${name}: src "${q.id}"에서 고른 줄이 없습니다.`);
        else if (!String(p.fm.law).includes(q.src.law)) errors.push(`faq/${name}: law에 원문 법 이름(${q.src.law})이 없습니다.`);
      }
      for (const n of faqNumberGaps(p.body, quotes)) errors.push(`faq/${name}: 답의 숫자 "${n}"이(가) 고른 원문에 없습니다.`);
    }
  }
  return errors;
}

// 운영자 결정(2026-10-24 → 2026-10-28 범위 정함): 대표 이름(성광호) 바로 앞·뒤에 "세무사"를 붙이지 않는다.
// 「세무사·회계사를 위한 프로그램」처럼 이름과 떨어진 「세무사」는 괜찮다(2026-10-28 운영자 「내 이름 앞과 뒤에만 안 쓰면 돼」).
export const REP_NAME = "성광호";
// 이름과 「세무사」 사이에 띄어쓰기·가운뎃점·HTML 태그만 있으면 붙인 것으로 본다
export const NAME_TITLE_RE = new RegExp(`${REP_NAME}(?:[\\s·,]|<[^>]*>)*세무사|세무사(?:[\\s·,]|<[^>]*>)*${REP_NAME}`);
// 불복 절차 한눈에 표(2026-10-25): 칸 글의 숫자는 고른 원문 줄에, law에는 원문 법 이름이 있어야 한다(자주 묻는 질문과 같은 대조)
export function checkAppeal(text, srcItems) {
  const errors = [];
  const { data, error } = parseJsonFile("appeal.json", text);
  if (error) return [error];
  if (!(data.rows || []).length) errors.push("appeal.json: rows가 비었습니다.");
  const one = (at, row, fields) => {
    for (const k of ["law", "src", ...fields]) if (!row[k]) errors.push(`appeal.json ${at}: ${k}가 비었습니다.`);
    if (!row.src) return;
    const quotes = faqQuotes(row.src, srcItems);
    for (const q of quotes) {
      if (!q.src) errors.push(`appeal.json ${at}: src "${q.id}"가 docs/faq-sources.json에 없습니다.`);
      else if (!q.lines.length) errors.push(`appeal.json ${at}: src "${q.id}"에서 고른 줄이 없습니다.`);
      else if (!String(row.law).includes(q.src.law)) errors.push(`appeal.json ${at}: law에 원문 법 이름(${q.src.law})이 없습니다.`);
    }
    for (const n of faqNumberGaps(fields.map((k) => row[k]).join(" "), quotes)) errors.push(`appeal.json ${at}: 숫자 "${n}"이(가) 고른 원문에 없습니다.`);
  };
  (data.rows || []).forEach((r, i) => one(`${i + 1}번째 줄(${r.stage || "?"})`, r, ["stage", "when", "file", "decide"]));
  if (data.note) one("note", data.note, ["text"]);
  // 흐름도: 화살표·결정·설명 글의 숫자도 그 단계 표 줄(row)의 원문에 — 사건 칸(row 없음)은 숫자를 쓰지 않는다
  const byStage = Object.fromEntries((data.rows || []).map((r) => [r.stage, r]));
  [["flow", data.flow], ["refundFlow", data.refundFlow]].forEach(([fk, list]) => (list || []).forEach((f, i) => {
    const at = `${fk} ${i + 1}번째(${[].concat(f.node || f.edge).join("·")})`;
    if (!f.say) errors.push(`appeal.json ${at}: say(따라가기 설명)가 비었습니다.`);
    const txt = [f.edge, f.decide, f.say].filter(Boolean).join(" ");
    if (!f.row) { if (/\d/.test(txt)) errors.push(`appeal.json ${at}: row 없는 칸에 숫자가 있습니다.`); return; }
    const row = byStage[f.row];
    if (!row) { errors.push(`appeal.json ${at}: row "${f.row}"가 rows에 없습니다.`); return; }
    const quotes = faqQuotes(row.src, srcItems);
    for (const n of faqNumberGaps(txt, quotes)) errors.push(`appeal.json ${at}: 숫자 "${n}"이(가) ${f.row} 원문에 없습니다.`);
  }));
  return errors;
}

export function checkTools(text, videosText) {
  const errors = [];
  const { data, error } = parseJsonFile("tools.json", text);
  if (error) return [error];
  let videos = [];
  try { videos = JSON.parse(videosText).videos || []; } catch { return ["videos.json을 읽지 못해 tools.json을 대조하지 못했습니다."]; }
  const lines = (id) => new Set((videos.find((v) => v.id === id) || {}).transcript || []);
  // 글은 운영자 영상 글 줄 그대로만(지어 쓰지 않게) — 원칙은 portfolio, 기능은 통합검색 22 영상
  const port = lines("portfolio");
  (data.principles || []).forEach((t) => { if (!port.has(t)) errors.push(`tools.json principles: "${t}" — portfolio 영상 글(videos.json)에 같은 줄이 없습니다.`); });
  const ts = data.taxSearch || {};
  if (!videos.some((v) => v.id === ts.video)) errors.push(`tools.json taxSearch.video: "${ts.video}" 영상이 videos.json에 없습니다.`);
  const tl = lines(ts.video);
  if (!(ts.features || []).length) errors.push("tools.json taxSearch.features가 비었습니다.");
  (ts.features || []).forEach((t) => { if (!tl.has(t)) errors.push(`tools.json taxSearch.features: "${t}" — ${ts.video} 영상 글(videos.json)에 같은 줄이 없습니다.`); });
  // 비상장주식 가치평가(2026-10-28 운영자) — 기능은 stockval 영상 줄 그대로
  if (data.stockVal) {
    const sv = data.stockVal;
    if (!videos.some((v) => v.id === sv.video)) errors.push(`tools.json stockVal.video: "${sv.video}" 영상이 videos.json에 없습니다.`);
    const sl = lines(sv.video);
    if (!(sv.features || []).length) errors.push("tools.json stockVal.features가 비었습니다.");
    (sv.features || []).forEach((t) => { if (!sl.has(t)) errors.push(`tools.json stockVal.features: "${t}" — ${sv.video} 영상 글(videos.json)에 같은 줄이 없습니다.`); });
  }
  return errors;
}

export function checkBannedWords(name, text) {
  const m = text.match(NAME_TITLE_RE);
  return m ? [`${name}: "${m[0]}" — 대표 이름 앞·뒤에 「세무사」를 붙이지 않습니다(운영자 결정). "세무전문가 성광호"로 바꾸세요.`] : [];
}

export function validateAll(root = ROOT) {
  const read = (p) => readFileSync(join(root, p), "utf8");
  const errors = [];
  const calcText = read("src/data/calculators.json");
  errors.push(...checkCalculators(calcText));
  let calcSlugs = new Set();
  try { calcSlugs = new Set(JSON.parse(calcText).calculators.map((c) => c.slug)); } catch {}
  const dlText = read("src/data/deadlines.json");
  errors.push(...checkDeadlines(dlText));
  let eventIds = new Set();
  let yearlyIds = new Set();
  try { eventIds = new Set(JSON.parse(dlText).events.map((e) => e.id)); yearlyIds = new Set(JSON.parse(dlText).yearly.map((e) => e.id)); } catch {}
  errors.push(...checkServices(read("src/data/services.json"), calcSlugs, eventIds, yearlyIds));
  errors.push(...checkSite(read("src/data/site.json")));
  let svcSlugs = new Set();
  try { svcSlugs = new Set(JSON.parse(read("src/data/services.json")).services.map((s) => s.slug)); } catch {}
  errors.push(...checkHome(read("src/data/home.json"), svcSlugs, root));
  errors.push(...checkPress(read("src/data/press.json"), svcSlugs, calcSlugs));
  errors.push(...checkGlossary(read("src/data/glossary.json"), read("docs/glossary-sources.json")));
  errors.push(...checkGuide(read("src/data/guide.json"), svcSlugs, calcSlugs, eventIds, yearlyIds));
  // 전문가 소개 「이런 일로 찾으십니다」(2026-12-05): 상황 길잡이(guide.json) 상황 id만 — 이름표는 그쪽 label 그대로
  try {
    const sitIds = new Set(JSON.parse(read("src/data/guide.json")).situations.map((g) => g.id));
    for (const id of JSON.parse(read("src/data/home.json")).aboutEntry || []) if (!sitIds.has(id)) errors.push(`home.json: aboutEntry "${id}"는 guide.json 상황에 없습니다.`);
  } catch {}
  {
    const ids = (f, pick) => { try { return new Set(pick(JSON.parse(read(f)))); } catch { return new Set(); } };
    const faqCats = new Set(readdirSync(join(root, "src/content/faq")).filter((f) => f.endsWith(".md"))
      .map((f) => (readFileSync(join(root, "src/content/faq", f), "utf8").match(/^category:\s*(.+)$/m) || [])[1]?.trim()).filter(Boolean));
    errors.push(...checkTopics(read("src/data/topics.json"), {
      svcSlugs, calcSlugs, eventIds, yearlyIds, faqCats,
      glossaryIds: ids("src/data/glossary.json", (d) => d.terms.map((t) => t.id)),
      pressTopics: ids("src/data/press.json", (d) => d.articles.map((a) => a.topic)),
      bookTitles: ids("src/data/home.json", (d) => d.books.map((b) => b.title)),
    }));
    errors.push(...checkRates(read("src/data/rates.json"), read("docs/rates-sources.json"), { calcSlugs, topicSlugs: ids("src/data/topics.json", (d) => d.topics.map((t) => t.slug)) }));
    errors.push(...checkLifemap(read("src/data/lifemap.json"), {
      guideIds: ids("src/data/guide.json", (d) => d.situations.map((s) => s.id)),
      topicSlugs: ids("src/data/topics.json", (d) => d.topics.map((t) => t.slug)),
      glossaryIds: ids("src/data/glossary.json", (d) => d.terms.map((t) => t.id)),
    }));
  }
  errors.push(...checkTools(read("src/data/tools.json"), read("src/data/videos.json")));
  for (const f of ["src/data/tools.json", "src/data/calculators.json", "src/data/services.json", "src/data/site.json", "src/data/home.json", "src/data/videos.json", "src/data/deadlines.json", "src/data/press.json", "src/data/guide.json", "src/data/glossary.json", "src/data/topics.json", "src/data/lifemap.json", "src/data/rates.json"]) {
    errors.push(...checkBannedWords(f, read(f)));
  }
  const faqDir = join(root, "src/content/faq");
  let faqSrc = {};
  try { faqSrc = JSON.parse(read("docs/faq-sources.json")).items || {}; } catch { errors.push("docs/faq-sources.json을 읽지 못했습니다(node scripts/make-faq-sources.mjs)."); }
  for (const f of readdirSync(faqDir).filter((f) => f.endsWith(".md"))) {
    const t = readFileSync(join(faqDir, f), "utf8");
    errors.push(...checkFaq(f, t, faqSrc), ...checkBannedWords(`faq/${f}`, t));
  }
  errors.push(...checkAppeal(read("src/data/appeal.json"), faqSrc), ...checkBannedWords("src/data/appeal.json", read("src/data/appeal.json")));
  return errors;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const errors = validateAll();
  if (errors.length) {
    console.error("\n자료 파일에 고칠 곳이 있어 빌드를 멈춥니다:\n");
    for (const e of errors) console.error(" - " + e);
    console.error("");
    process.exit(1);
  }
  console.log("자료 파일 검사 통과");
}
