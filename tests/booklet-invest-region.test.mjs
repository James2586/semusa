// 📚 책자 8권 — 통합투자세액공제의 수도권 과밀억제권역 제한(조특법 §130)과 카페 책자 보강(2027-01-01 운영자 「카페 책자와 7권 모두 반영하고 qa병합해」).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const REGION = ["cafe", "beauty", "forwarding", "lodging", "pharmacy", "restaurant", "retail", "youtuber", "corp"];
const text = (k) => readFileSync(new URL(`../public/booklet/${k}.html`, import.meta.url), "utf8").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

test("통합투자세액공제 — 과밀억제권역에서 늘리는 투자가 빠진다고 적는다", () => {
  for (const k of REGION) {
    const t = text(k);
    assert.match(t, /조세특례제한법 제130조/, k);
    assert.match(t, /과밀억제권역에서는/.test(t) ? /늘리/ : /과밀억제권역에 있으면 설비를 새로 늘리는/, k);
  }
  // 예시·문답이 과밀억제권역 안에서도 되는 것처럼 읽히지 않게
  assert.ok(text("youtuber").includes("과밀억제권역 밖에서 활동하는 921505 크리에이터"));
  assert.ok(text("beauty").includes("의자 수를 늘리지 않고 새것으로 바꿀 때만"));
});

test("카페 책자 — 2년 유지, 2024·2025년 고용 증가분, 경정청구, 지역 이름", () => {
  const t = text("cafe");
  for (const w of ["2년 안에 팔거나 남에게 빌려주면", "제146조", "법률 제21223호 부칙 제34조", "1,450만 원(수도권 밖 1,550만 원)", "850만 원(수도권 밖 950만 원)", "제45조의2제1항", "2029년 5월 31일까지", "의정부·구리·하남·고양·수원·성남·안양·부천·광명·과천·의왕·군포시"]) assert.ok(t.includes(w), w);
});

test("창업감면과 통합고용세액공제 — 함께 못 받는 것은 2025년 이후 창업분(법률 제20617호 부칙 제2조)", () => {
  for (const k of ["cafe", "restaurant", "youtuber", "retail", "corp", "mfg"]) {
    const t = text(k);
    for (const w of ["2025년 이후 창업", "2024년 이전에 창업했다면", "법률 제20617호 부칙 제2조"]) assert.ok(t.includes(w), `${k} ${w}`);
  }
});
