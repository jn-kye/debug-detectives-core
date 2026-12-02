import type { DebugRoundConfig } from "../../engine/types";

export const round5: DebugRoundConfig = {
  roundNumber: 5,
  kind: "debug",
  title: "Boba Break — Branch Locator",
  subtitle: "Guided Case #05 — Fix the broken 'Open Now Only' filter",
  brief:
    "Clicking 'Open Now Only' does nothing. Walk through the 5 detective steps, test in the sandbox, and fix the mismatch.",
  echoesCategory: "Layout / Class Mismatch",
  maxSmallChangeLines: 3,
  starterCode: {
    html: `<div class="locator-page">
  <header class="locator-head">
    <h1 class="locator-title">Find a Boba Break</h1>
    <button class="filter-btn" id="openFilterBtn" type="button">Open Now Only</button>
  </header>

  <div class="branch-list" id="branchList">
    <article class="branch-card is-open">
      <h2>Katipunan Flagship</h2>
      <p>Open until 10:00 PM</p>
    </article>
    <article class="branch-card is-closed">
      <h2>Taft Kiosk</h2>
      <p>Closed for renovation</p>
    </article>
    <article class="branch-card is-open">
      <h2>BGC High Street</h2>
      <p>Open until 11:00 PM</p>
    </article>
  </div>
</div>`,
    css: `body { margin: 0; font-family: system-ui, sans-serif; background: #f7efe2; color: #2f1d12; padding: 24px 16px; }
.locator-page { max-width: 520px; margin: 0 auto; }
.locator-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; }
.locator-title { margin: 0; font-family: Georgia, serif; font-size: 1.45rem; }
.filter-btn {
  padding: 9px 14px; border-radius: 9px; border: 1px solid #3d5e34;
  background: #ffffff; color: #3d5e34; font-weight: 700; cursor: pointer;
}
.filter-btn.is-active { background: #3d5e34; color: #ffffff; }
.branch-list { display: flex; flex-direction: column; gap: 12px; }
.branch-card { background: #fffcf6; border: 1px solid #e5d6c1; border-radius: 12px; padding: 14px 16px; }
.branch-card h2 { margin: 0 0 4px; font-size: 1.05rem; }
.branch-card p { margin: 0; font-size: 0.88rem; color: #5f4432; }
.branch-list.show-open-only .branch-card.is-closed { display: none; }`,
    js: `const openFilterBtn = document.getElementById("openFilterBtn");
const branchList = document.getElementById("branchList");

openFilterBtn.addEventListener("click", () => {
  openFilterBtn.classList.toggle("is-active");
  branchList.classList.toggle("open-only");
});`,
  },
  checkpoints: {
    spot: {
      prompt: "Test the preview by clicking 'Open Now Only'. What happens?",
      options: [
        { id: "a", label: "The button turns green, but the 'Closed for renovation' branch stays visible" },
        { id: "b", label: "All 3 branches disappear at once" },
        { id: "c", label: "The page title disappears" },
      ],
      correctOptionId: "a",
    },
    clues: {
      prompt: "Where do CSS and JS coordinate to hide closed branches?",
      options: [
        { id: "a", label: "style.css (.show-open-only) and script.js (branchList.classList.toggle)" },
        { id: "b", label: "index.html <header> class name" },
        { id: "c", label: "style.css body background color" },
      ],
      correctOptionId: "a",
    },
    guess: {
      prompt: "Why does clicking the filter fail to hide the closed branch?",
      options: [
        { id: "a", label: "JS toggles 'open-only' while CSS waits for 'show-open-only'" },
        { id: "b", label: "The click listener is attached to the wrong button" },
        { id: "c", label: "There are no closed branches in index.html" },
      ],
      correctOptionId: "a",
    },
  },
  hints: [
    { level: 1, label: "Hint 1 (Nudge)", cost: 10, text: "The button itself highlights, so the click event IS firing. Check what class name it toggles on #branchList." },
    { level: 2, label: "Hint 2 (Clue)", cost: 20, text: "Compare the last line of style.css with branchList.classList.toggle(...) in script.js." },
    { level: 3, label: "Hint 3 (Near-Fix)", cost: 40, text: "Match the class names: either change 'open-only' in script.js to 'show-open-only', or update the CSS selector to match." },
  ],
  checks: [
    {
      id: "chk-initial-all",
      label: "All 3 branches are visible before filtering",
      isRegression: true,
      assertion: { type: "visible-count", selector: ".branch-card", expected: 3 },
    },
    {
      id: "chk-filter-open",
      label: "Clicking 'Open Now Only' hides the closed branch (2 open branches visible)",
      actions: [{ type: "click", selector: "#openFilterBtn" }],
      assertion: { type: "visible-count", selector: ".branch-card", expected: 2 },
    },
    {
      id: "chk-filter-toggle-back",
      label: "Clicking 'Open Now Only' a second time shows all 3 branches again",
      isRegression: true,
      actions: [
        { type: "click", selector: "#openFilterBtn" },
        { type: "click", selector: "#openFilterBtn" },
      ],
      assertion: { type: "visible-count", selector: ".branch-card", expected: 3 },
    },
  ],
};
