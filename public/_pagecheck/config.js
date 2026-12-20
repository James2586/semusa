(function () {
  var FACES = ["400 16px \"Pretendard Variable\"", "700 16px \"Pretendard Variable\"", "700 16px \"Noto Serif KR\"", "900 16px \"Noto Serif KR\""];
  window.PagedConfig = {
    auto: true,
    before: function () {
      var text = document.body ? document.body.textContent : "";
      if (!document.fonts || !document.fonts.load) return Promise.resolve();
      return Promise.all(FACES.map(function (f) { return document.fonts.load(f, text).catch(function () { return null; }); }))
        .then(function () { return document.fonts.ready; }).catch(function () { return null; });
    },
    after: function (flow) {
      var n = (flow && flow.total) || document.querySelectorAll(".pagedjs_page").length;
      var out = [];
      document.querySelectorAll(".toc a").forEach(function (a) {
        var id = (a.getAttribute("href") || "").replace(/^#/, "");
        var t = id && document.getElementById(id);
        var pg = t && t.closest(".pagedjs_page");
        out.push(id + "=" + (pg ? pg.getAttribute("data-page-number") : "?"));
      });
      var fontsOk = ["400 16px \"Pretendard Variable\"", "900 16px \"Noto Serif KR\""].map(function (f) { return document.fonts.check(f, "가"); }).join(",");
      var pre = document.createElement("pre");
      pre.id = "pagecheck";
      pre.textContent = "PAGECHECK pages=" + n + " fonts=" + fontsOk + " " + out.join(" ");
      document.body.insertBefore(pre, document.body.firstChild);
      document.title = "PAGECHECK " + n;
    },
  };
})();
