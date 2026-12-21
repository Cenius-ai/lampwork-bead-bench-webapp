/**
 * Progressive enhancement only. Every form and link works without this file:
 * the script adds a password reveal, a confirm step before destructive posts,
 * and a submit guard that stops a double click from writing twice.
 */
(function () {
  "use strict";

  function initPasswordToggles() {
    var toggles = document.querySelectorAll("[data-toggle-password]");
    Array.prototype.forEach.call(toggles, function (toggle) {
      var target = document.getElementById("field-" + toggle.getAttribute("data-toggle-password"));
      if (!target) return;
      toggle.hidden = false;
      toggle.addEventListener("click", function () {
        var revealed = target.getAttribute("type") === "text";
        target.setAttribute("type", revealed ? "password" : "text");
        toggle.setAttribute("aria-pressed", revealed ? "false" : "true");
        toggle.textContent = revealed ? "Show password" : "Hide password";
      });
    });
  }

  function initConfirmations() {
    var forms = document.querySelectorAll("form[data-confirm]");
    Array.prototype.forEach.call(forms, function (form) {
      form.addEventListener("submit", function (event) {
        var message = form.getAttribute("data-confirm") || "Delete this record?";
        if (!window.confirm(message)) {
          event.preventDefault();
        }
      });
    });
  }

  function initSubmitGuards() {
    var forms = document.querySelectorAll("form[data-guard]");
    Array.prototype.forEach.call(forms, function (form) {
      form.addEventListener("submit", function (event) {
        if (form.getAttribute("data-submitting") === "1") {
          event.preventDefault();
          return;
        }
        form.setAttribute("data-submitting", "1");
        var button = form.querySelector("button[type=submit]");
        if (!button) return;
        button.disabled = true;
        button.setAttribute("aria-busy", "true");
        var busyLabel = button.getAttribute("data-busy-label");
        if (busyLabel) button.textContent = busyLabel;
        window.setTimeout(function () {
          form.removeAttribute("data-submitting");
          button.disabled = false;
          button.removeAttribute("aria-busy");
        }, 8000);
      });
    });
  }

  initPasswordToggles();
  initConfirmations();
  initSubmitGuards();
})();
