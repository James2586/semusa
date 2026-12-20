// 빌드 뒤: Vercel 환경변수 BOOKLET_PRINT_KEY(운영자가 정한 인쇄 열쇠)를 PBKDF2로 바꿔 dist/booklet/print-guard.js에 넣는다.
// 열쇠 값은 저장소·빌드 기록에 남기지 않는다. 없으면 모든 기기에서 책자 인쇄가 막힌 채로 둔다(빌드는 멈추지 않음).
import { readFileSync, writeFileSync } from "node:fs";
import { printKeyHash } from "./lib/printKey.mjs";

const file = new URL("../dist/booklet/print-guard.js", import.meta.url);
const s = readFileSync(file, "utf8");
const marker = 'const KEY_HASH = "";';
if (!s.includes(marker)) throw new Error("print-guard.js에 KEY_HASH 자리가 없음");
const key = (process.env.BOOKLET_PRINT_KEY || "").trim();
if (!key) {
  console.log("책자 인쇄 열쇠(BOOKLET_PRINT_KEY) 없음 — 모든 기기에서 책자 인쇄가 막힙니다.");
} else {
  writeFileSync(file, s.replace(marker, `const KEY_HASH = "${printKeyHash(key)}";`));
  console.log("책자 인쇄 열쇠를 넣었습니다.");
}
