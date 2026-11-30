// Runs before first paint to apply the saved/default theme without a flash.
(function () {
  try {
    var d = document.documentElement;
    var t = localStorage.getItem("theme") || d.getAttribute("data-default-theme") || "dark";
    if (t === "system") t = matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
    d.setAttribute("data-theme", t);
  } catch (e) {
    // storage blocked: keep the default theme
  }
})();
