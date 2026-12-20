// 책자(public/booklet/*.html)마다 인쇄 막기(print-guard.js)를 끼운다 — 새 책자를 넣으면 한 번 돌린다.
// node scripts/booklet-print-guard.mjs  (이미 끼운 책자는 건너뜀, tests/booklet-print-guard.test.mjs가 빠진 책자를 막음)
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { guardHead, guardNote } from "./lib/printKey.mjs";

const dir = new URL("../public/booklet/", import.meta.url);
let n = 0;
for (const f of readdirSync(dir).filter((x) => x.endsWith(".html"))) {
  const p = new URL(f, dir);
  let s = readFileSync(p, "utf8");
  if (s.includes('id="pg-style"')) continue;
  if (s.split("</head>").length !== 2 || s.split("\n<body>\n").length !== 2) throw new Error(`${f}: </head>·<body> 자리를 못 찾음`);
  s = s.replace("</head>", `${guardHead()}\n</head>`).replace("\n<body>\n", `\n<body>\n${guardNote(f.replace(/\.html$/, ""))}\n`);
  writeFileSync(p, s);
  n++;
}
console.log(`책자 인쇄 막기: ${n}권에 끼움`);
