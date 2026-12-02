import type { DebugRoundConfig } from "../../engine/types";

export const round4: DebugRoundConfig = {
  roundNumber: 4,
  kind: "debug",
  title: "Boba Loyalty Card",
  subtitle: "Guided Case #04 — Fix the invisible reward claim button",
  brief:
    "Participants spotted contrast bugs in Rounds 1–3. Now debug why the 'Claim Free Boba' button looks blank, using the 5-step detective framework.",
  echoesCategory: "Contrast",
  maxSmallChangeLines: 3,
  starterCode: {
    html: `<div class="loyalty-card">
  <h1 class="card-title">Boba Break Rewards</h1>
  <p class="card-sub">8 of 8 stamps collected — your free drink is ready!</p>

  <div class="stamps-grid">
    <span class="stamp-dot">🧋</span>
    <span class="stamp-dot">🧋</span>
    <span class="stamp-dot">🧋</span>
    <span class="stamp-dot">🧋</span>
    <span class="stamp-dot">🧋</span>
    <span class="stamp-dot">🧋</span>
    <span class="stamp-dot">🧋</span>
    <span class="stamp-dot">🧋</span>
  </div>

  <button class="claim-btn" id="claimBtn" type="button">Claim Free Boba</button>
  <p class="claim-status" id="claimStatus"></p>
</div>`,
    css: `body { margin: 0; font-family: system-ui, sans-serif; background: #f7efe2; color: #2f1d12; padding: 24px 16px; }
.loyalty-card {
  max-width: 420px; margin: 0 auto; background: #fffcf6;
  border: 1px solid #e5d6c1; border-radius: 16px; padding: 24px; text-align: center;
}
.card-title { margin: 0 0 6px; font-family: Georgia, serif; font-size: 1.5rem; }
.card-sub { margin: 0 0 18px; color: #5f4432; font-size: 0.92rem; }
.stamps-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 20px; }
.stamp-dot {
  height: 46px; border-radius: 12px; background: #f4dab0;
  display: flex; align-items: center; justify-content: center; font-size: 1.3rem;
}
.claim-btn {
  width: 100%; padding: 12px 16px; border: none; border-radius: 10px;
  background-color: #3d5e34; color: #3d5e34;
  font-size: 0.98rem; font-weight: 700; cursor: pointer;
}
.claim-status { margin: 10px 0 0; font-weight: 700; color: #3d5e34; min-height: 1.4em; }`,
    js: `const claimBtn = document.getElementById("claimBtn");
const claimStatus = document.getElementById("claimStatus");

claimBtn.addEventListener("click", () => {
  claimStatus.textContent = "Voucher code: BOBA-FREE-88!";
});`,
  },
  checkpoints: {
    spot: {
      prompt: "Look at the Loyalty Card preview. What symptom do you observe?",
      options: [
        { id: "a", label: "Only 4 stamp dots appear instead of 8" },
        { id: "b", label: "The green 'Claim Free Boba' button looks completely blank" },
        { id: "c", label: "The card title overlaps the subtitle" },
      ],
      correctOptionId: "b",
    },
    clues: {
      prompt: "Which file and CSS rule controls the appearance of that button?",
      options: [
        { id: "a", label: "style.css → .claim-btn" },
        { id: "b", label: "index.html → .stamps-grid" },
        { id: "c", label: "script.js → claimBtn click listener" },
      ],
      correctOptionId: "a",
    },
    guess: {
      prompt: "Why is the button text invisible?",
      options: [
        { id: "a", label: "The text inside <button> was deleted in HTML" },
        { id: "b", label: "Its CSS color matches its background-color (#3d5e34)" },
        { id: "c", label: "display: none hides the button" },
      ],
      correctOptionId: "b",
    },
  },
  hints: [
    { level: 1, label: "Hint 1 (Nudge)", cost: 10, text: "The button label 'Claim Free Boba' is actually in the HTML—check why it blends in." },
    { level: 2, label: "Hint 2 (Clue)", cost: 20, text: "Open style.css and compare background-color and color inside .claim-btn." },
    { level: 3, label: "Hint 3 (Near-Fix)", cost: 40, text: "Change color: #3d5e34; on .claim-btn to a high-contrast light color like #ffffff." },
  ],
  checks: [
    {
      id: "chk-btn-contrast",
      label: "'Claim Free Boba' button text has readable WCAG AA contrast (>= 4.5:1)",
      assertion: { type: "contrast-min", selector: "#claimBtn", minRatio: 4.5 },
    },
    {
      id: "chk-title-regression",
      label: "Card title still reads 'Boba Break Rewards'",
      isRegression: true,
      assertion: { type: "text-equals", selector: ".card-title", expected: "Boba Break Rewards" },
    },
    {
      id: "chk-stamps-regression",
      label: "All 8 stamp dots still render",
      isRegression: true,
      assertion: { type: "element-count", selector: ".stamp-dot", expected: 8 },
    },
    {
      id: "chk-click-regression",
      label: "Clicking the button still reveals the voucher code",
      isRegression: true,
      actions: [{ type: "click", selector: "#claimBtn" }],
      assertion: { type: "text-contains", selector: "#claimStatus", expected: "BOBA-FREE-88" },
    },
  ],
};
