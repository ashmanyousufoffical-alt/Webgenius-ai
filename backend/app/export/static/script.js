// Mobile menu for the exported site. No external services, no tracking.
(function () {
  var button = document.querySelector("[data-wg-menu-button]");
  var panel = document.querySelector("[data-wg-menu-panel]");
  if (!button || !panel) return;
  var openIcon = button.querySelector("[data-wg-icon-open]");
  var closeIcon = button.querySelector("[data-wg-icon-close]");
  function setOpen(open) {
    panel.classList.toggle("hidden", !open);
    button.setAttribute("aria-expanded", open ? "true" : "false");
    button.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    if (openIcon) openIcon.classList.toggle("hidden", open);
    if (closeIcon) closeIcon.classList.toggle("hidden", !open);
  }
  button.addEventListener("click", function () {
    setOpen(button.getAttribute("aria-expanded") !== "true");
  });
  panel.addEventListener("click", function (e) {
    if (e.target && e.target.closest && e.target.closest("a")) setOpen(false);
  });
})();
