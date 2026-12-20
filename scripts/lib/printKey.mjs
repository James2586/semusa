// 책자 인쇄 열쇠(public/booklet/print-guard.js와 같은 PBKDF2 — SALT·ITER를 바꾸면 양쪽 다).
import { pbkdf2Sync } from "node:crypto";

export const SALT = "semusa-booklet-print-v1";
export const ITER = 150000;

export function printKeyHash(key) {
  return pbkdf2Sync(Buffer.from(key, "utf8"), Buffer.from(SALT, "utf8"), ITER, 32, "sha256").toString("hex");
}

// 책자 한 권에 끼우는 것: 머리(</head> 앞) 스타일·스크립트, 몸(<body> 바로 뒤) 인쇄 안내 한 장.
export function guardHead() {
  return (
    '<style id="pg-style">' +
    ".pg-note,.pg-toast{display:none}" +
    ".pg-toast{display:block;position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:99;max-width:calc(100% - 32px);" +
    "background:#1E3A2A;color:#fff;padding:12px 18px;border-radius:10px;font-size:15px;line-height:1.5;box-shadow:0 4px 16px rgba(0,0,0,.25)}" +
    "@media print{" +
    "html:not(.pg-ok) body>*{display:none!important}" +
    "html:not(.pg-ok) body>.pg-note{display:block!important;padding:90mm 16mm 0;text-align:center;color:#1E3A2A;background:#fff}" +
    ".pg-note .pg-t{font-size:24pt;font-weight:700;margin:0 0 8mm}.pg-note p{font-size:12pt;margin:0 0 4mm}" +
    ".pg-toast{display:none!important}" +
    "}" +
    "</style>" +
    '<script src="/booklet/print-guard.js" defer></script>'
  );
}

export function guardNote(name) {
  return (
    '<div class="pg-note" aria-hidden="true">' +
    '<p class="pg-t">인쇄할 수 없는 자료입니다</p>' +
    "<p>이 책자는 홈페이지 화면에서만 읽을 수 있습니다.</p>" +
    `<p>https://semusatax.vercel.app/booklet/${name}</p>` +
    "<p>하나 더 세무회계</p>" +
    "</div>"
  );
}
