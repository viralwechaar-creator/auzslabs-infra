(function () {
  const KEY = "june-cookie-notice-choice-v2";
  let choice = null;
  try { choice = localStorage.getItem(KEY); } catch (e) {}
  if (choice) return;

  window.setTimeout(() => {
    try { if (localStorage.getItem(KEY)) return; } catch (e) {}

    const banner = document.createElement("div");
    banner.className = "cookie-notice";
    banner.setAttribute("role", "region");
    banner.setAttribute("aria-label", "Cookie and storage notice");
    banner.innerHTML =
      '<div class="cookie-notice-head">' +
        '<svg class="cookie-notice-icon" aria-hidden="true" focusable="false"><use href="assets/coastal-icons.svg#shell"></use></svg>' +
        '<p>No tracking cookies here. <a href="privacy.html">Privacy policy</a></p>' +
      '</div>' +
      '<div class="cookie-notice-actions">' +
        '<button type="button" class="cookie-notice-deny">Deny</button>' +
        '<button type="button" class="cookie-notice-accept">Accept</button>' +
      '</div>';
    document.body.appendChild(banner);

    function dismiss(value) {
      try { localStorage.setItem(KEY, value); } catch (e) {}
      banner.classList.add("cookie-notice--hide");
      window.setTimeout(() => banner.remove(), 400);
    }
    banner.querySelector(".cookie-notice-accept").addEventListener("click", () => dismiss("accepted"));
    banner.querySelector(".cookie-notice-deny").addEventListener("click", () => dismiss("denied"));
  }, 3000);
})();
