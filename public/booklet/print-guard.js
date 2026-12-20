// 책자 인쇄 막기(2026-12-20 운영자 「나만 pdf인쇄가 가능하게 할 수 있니」 → 「만들어」).
// 방문자가 브라우저 메뉴로 인쇄·PDF를 하면 책자 본문 대신 「인쇄할 수 없는 자료입니다」 한 장만 나온다
// (각 책자 <style id="pg-style">의 @media print — html에 pg-ok가 없으면 본문을 숨김, 자바스크립트가 없어도 막힘).
// 운영자 기기: 책자 주소 끝에 #print=열쇠 로 한 번 들어오면 이 기기(localStorage pgk)를 기억해 인쇄가 된다.
//   #print-off 로 들어오면 이 기기를 잊는다. # 뒤는 서버로 가지 않는다(방문 기록에서도 바로 지움).
// 열쇠 값은 저장소에 없다 — Vercel 환경변수 BOOKLET_PRINT_KEY를 빌드 뒤 scripts/booklet-print-key.mjs가
// PBKDF2로 바꿔 아래 KEY_HASH에 넣는다(scripts/lib/printKey.mjs와 SALT·ITER가 같아야 함 — tests/booklet-print-guard.test.mjs).
// 화면 캡처·사진·소스 보기는 막을 수 없다(브라우저에서 하는 확인이라 마음먹은 사람은 넘을 수 있음).
(() => {
  const KEY_HASH = "";
  const SALT = "semusa-booklet-print-v1";
  const ITER = 150000;
  const LS = "pgk";
  const root = document.documentElement;
  const enc = new TextEncoder();

  async function derive(key) {
    const base = await crypto.subtle.importKey("raw", enc.encode(key), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(SALT), iterations: ITER }, base, 256);
    return Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, "0")).join("");
  }

  async function matches(key) {
    if (!KEY_HASH || !key || !window.crypto || !crypto.subtle) return false;
    try {
      return (await derive(key)) === KEY_HASH;
    } catch {
      return false;
    }
  }

  function store() {
    try {
      return window.localStorage;
    } catch {
      return null;
    }
  }

  function note(msg) {
    const el = document.createElement("div");
    el.className = "pg-toast";
    el.setAttribute("role", "status");
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 6000);
  }

  function clearHash() {
    try {
      history.replaceState(null, "", location.pathname + location.search);
    } catch {
      location.hash = "";
    }
  }

  async function run() {
    const ls = store();
    const h = location.hash;
    if (h === "#print-off") {
      clearHash();
      if (ls) ls.removeItem(LS);
      root.classList.remove("pg-ok");
      note("이 기기의 책자 인쇄를 닫았습니다.");
      return;
    }
    if (h.startsWith("#print=")) {
      let key = "";
      try {
        key = decodeURIComponent(h.slice(7));
      } catch {
        key = h.slice(7);
      }
      clearHash();
      if (!KEY_HASH) {
        note("인쇄 열쇠가 아직 설정되지 않았습니다.");
        return;
      }
      if (await matches(key)) {
        if (ls) ls.setItem(LS, key);
        root.classList.add("pg-ok");
        note(ls ? "이 기기에서 책자 인쇄가 열렸습니다." : "이번 화면에서만 인쇄가 열렸습니다(이 브라우저는 기억을 못 합니다).");
      } else {
        note("인쇄 열쇠가 맞지 않습니다.");
      }
      return;
    }
    const saved = ls && ls.getItem(LS);
    if (!saved) return;
    if (await matches(saved)) root.classList.add("pg-ok");
    else if (KEY_HASH) ls.removeItem(LS); // 열쇠를 바꾸면 예전에 기억한 기기는 잊는다
  }

  run();
})();
