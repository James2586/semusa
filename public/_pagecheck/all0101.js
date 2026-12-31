(function () {
  var list = ["restaurant","cafe","beauty"];
  var jobs = [];
  list.forEach(function (k) { jobs.push("p0101/new/" + k); jobs.push("p0101/main/" + k); });
  var out = document.getElementById("out");
  var lines = [];
  function next(i) {
    if (i >= jobs.length) { out.textContent = "ALLDONE\n" + lines.join("\n"); document.title = "ALLDONE"; return; }
    var f = document.createElement("iframe");
    f.style.width = "1100px"; f.style.height = "900px";
    f.src = "/_pagecheck/" + jobs[i] + ".html";
    var t0 = Date.now();
    document.body.appendChild(f);
    var timer = setInterval(function () {
      var pre = null;
      try { pre = f.contentDocument && f.contentDocument.getElementById("pagecheck"); } catch (e) {}
      if (pre || Date.now() - t0 > 90000) {
        clearInterval(timer);
        lines.push(jobs[i] + " " + (pre ? pre.textContent : "TIMEOUT"));
        out.textContent = "RUNNING " + (i + 1) + "/" + jobs.length;
        f.remove();
        next(i + 1);
      }
    }, 500);
  }
  next(0);
})();
