import type { CodeBundle } from "../types";

function escapeClosingTag(raw: string, tag: string): string {
  const re = new RegExp(`</${tag}>`, "gi");
  return raw.replace(re, `<\\/${tag}>`);
}

export function buildPreviewSrcDoc(code: CodeBundle, initialSpotMode = false): string {
  const safeCss = escapeClosingTag(code.css, "style");
  const safeJs = escapeClosingTag(code.js, "script");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<style>${safeCss}</style>
<style id="dd-spot-style">
  html[data-dd-spot="true"], html[data-dd-spot="true"] * { cursor: zoom-in !important; }
  .dd-spot-hover { outline: 2px dashed #0f766e !important; outline-offset: 2px !important; }
</style>
</head>
<body>
${code.html}
<script>
(function () {
  var spotEnabled = ${initialSpotMode ? "true" : "false"};
  var lastHovered = null;

  function applySpotAttr() {
    if (spotEnabled) {
      document.documentElement.setAttribute("data-dd-spot", "true");
    } else {
      document.documentElement.removeAttribute("data-dd-spot");
      if (lastHovered) {
        lastHovered.classList.remove("dd-spot-hover");
        lastHovered = null;
      }
    }
  }
  applySpotAttr();

  function describeChain(target) {
    var chain = [];
    var cur = target;
    while (cur && cur.nodeType === 1 && cur !== document.documentElement && chain.length < 5) {
      chain.push({
        tag: cur.tagName.toLowerCase(),
        id: cur.id || "",
        classes: Array.from(cur.classList).filter(function (c) { return c !== "dd-spot-hover"; }),
        text: (cur.innerText || cur.textContent || "").trim().slice(0, 120)
      });
      cur = cur.parentElement;
    }
    return chain;
  }

  document.addEventListener("mouseover", function (event) {
    if (!spotEnabled) return;
    if (lastHovered && lastHovered !== event.target) {
      lastHovered.classList.remove("dd-spot-hover");
    }
    if (event.target && event.target.classList && event.target !== document.body && event.target !== document.documentElement) {
      event.target.classList.add("dd-spot-hover");
      lastHovered = event.target;
    }
  }, true);

  document.addEventListener("click", function (event) {
    if (!spotEnabled) return;
    event.preventDefault();
    event.stopPropagation();
    var target = event.target;
    if (!target || target === document.documentElement || target === document.body) return;
    var chain = describeChain(target);
    var label = (target.innerText || target.getAttribute("aria-label") || target.tagName).trim().slice(0, 48);
    window.parent.postMessage({ type: "dd-spot-click", chain: chain, label: label }, "*");
  }, true);

  function parseRgba(str) {
    var m = str && str.match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*([\\d.]+))?\\)/);
    if (!m) return { r: 255, g: 255, b: 255, a: 1 };
    return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] === undefined ? 1 : Number(m[4]) };
  }

  function effectiveBg(el) {
    var cur = el;
    while (cur && cur.nodeType === 1) {
      var c = parseRgba(getComputedStyle(cur).backgroundColor);
      if (c.a > 0.1) return c;
      cur = cur.parentElement;
    }
    return { r: 255, g: 255, b: 255, a: 1 };
  }

  function luminance(c) {
    var parts = [c.r, c.g, c.b].map(function (v) {
      var s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * parts[0] + 0.7152 * parts[1] + 0.0722 * parts[2];
  }

  function contrastRatio(fg, bg) {
    var l1 = luminance(fg);
    var l2 = luminance(bg);
    var lighter = Math.max(l1, l2);
    var darker = Math.min(l1, l2);
    return (lighter + 0.05) / (darker + 0.05);
  }

  function runAction(action) {
    return new Promise(function (resolve) {
      if (action.type === "wait") {
        setTimeout(resolve, action.ms || 150);
        return;
      }
      var el = action.selector ? document.querySelector(action.selector) : null;
      if (!el) { resolve(); return; }
      if (action.type === "click") {
        el.click();
      } else if (action.type === "fill") {
        el.value = action.value || "";
        el.dispatchEvent(new Event("input", { bubbles: true }));
      } else if (action.type === "select") {
        el.value = action.value || "";
        el.dispatchEvent(new Event("change", { bubbles: true }));
      } else if (action.type === "pressKey") {
        el.dispatchEvent(new KeyboardEvent("keydown", { key: action.key || "Enter", bubbles: true }));
      }
      resolve();
    });
  }

  function evaluateAssertion(assertion) {
    if (assertion.type === "text-equals") {
      var el = document.querySelector(assertion.selector);
      var txt = el ? (el.innerText || el.textContent || "").trim() : "(missing)";
      return { passed: Boolean(el) && txt === assertion.expected, detail: 'Got "' + txt + '"' };
    }
    if (assertion.type === "text-contains") {
      var el2 = document.querySelector(assertion.selector);
      var txt2 = el2 ? (el2.innerText || el2.textContent || "").trim() : "(missing)";
      return { passed: Boolean(el2) && txt2.indexOf(assertion.expected) !== -1, detail: 'Got "' + txt2 + '"' };
    }
    if (assertion.type === "contrast-min") {
      var el3 = document.querySelector(assertion.selector);
      if (!el3) return { passed: false, detail: "Element not found" };
      var fg = parseRgba(getComputedStyle(el3).color);
      var bg = effectiveBg(el3);
      var ratio = contrastRatio(fg, bg);
      return { passed: ratio >= assertion.minRatio, detail: "Contrast " + ratio.toFixed(2) + ":1 (need >= " + assertion.minRatio + ":1)" };
    }
    if (assertion.type === "no-overlap") {
      var a = document.querySelector(assertion.selectorA);
      var b = document.querySelector(assertion.selectorB);
      if (!a || !b) return { passed: false, detail: "Elements not found" };
      var r1 = a.getBoundingClientRect();
      var r2 = b.getBoundingClientRect();
      var overlaps = !(r1.right <= r2.left || r1.left >= r2.right || r1.bottom <= r2.top || r1.top >= r2.bottom);
      return { passed: !overlaps, detail: overlaps ? "Elements overlap" : "Clean separation" };
    }
    if (assertion.type === "box-square") {
      var el4 = document.querySelector(assertion.selector);
      if (!el4) return { passed: false, detail: "Element not found" };
      var box = el4.getBoundingClientRect();
      var tol = assertion.tolerancePx || 2;
      var ok = Math.abs(box.width - box.height) <= tol && box.width > 10;
      return { passed: ok, detail: Math.round(box.width) + "x" + Math.round(box.height) + "px" };
    }
    if (assertion.type === "element-count") {
      var count = document.querySelectorAll(assertion.selector).length;
      return { passed: count === assertion.expected, detail: "Found " + count + " (expected " + assertion.expected + ")" };
    }
    if (assertion.type === "visible-count") {
      var visCount = Array.from(document.querySelectorAll(assertion.selector)).filter(function (item) {
        return getComputedStyle(item).display !== "none" && getComputedStyle(item).visibility !== "hidden";
      }).length;
      return { passed: visCount === assertion.expected, detail: "Visible " + visCount + " (expected " + assertion.expected + ")" };
    }
    if (assertion.type === "has-class") {
      var el5 = document.querySelector(assertion.selector);
      if (!el5) return { passed: false, detail: "Element not found" };
      var has = el5.classList.contains(assertion.className);
      return { passed: has === assertion.expected, detail: "hasClass=" + has };
    }
    return { passed: false, detail: "Unknown assertion" };
  }

  window.addEventListener("message", function (event) {
    var msg = event.data;
    if (!msg) return;
    if (msg.type === "dd-set-spot-mode") {
      spotEnabled = Boolean(msg.enabled);
      applySpotAttr();
      return;
    }
    if (msg.type === "dd-run-checks") {
      var checks = msg.checks || [];
      var results = [];
      var chainPromise = Promise.resolve();
      checks.forEach(function (chk) {
        chainPromise = chainPromise.then(function () {
          var p = Promise.resolve();
          (chk.actions || []).forEach(function (act) {
            p = p.then(function () { return runAction(act); });
          });
          return p.then(function () {
            var res = evaluateAssertion(chk.assertion);
            results.push({ id: chk.id, label: chk.label, isRegression: Boolean(chk.isRegression), passed: res.passed, detail: res.detail });
          });
        });
      });
      chainPromise.then(function () {
        window.parent.postMessage({ type: "dd-check-results", runId: msg.runId, results: results }, "*");
      });
    }
  });
})();
</script>
<script>
try {
${safeJs}
} catch (err) {
  window.parent.postMessage({ type: "dd-runtime-error", message: String(err) }, "*");
}
</script>
</body>
</html>`;
}
