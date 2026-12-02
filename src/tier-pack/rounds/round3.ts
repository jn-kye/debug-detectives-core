import type { SpotRoundConfig } from "../../engine/types";

export const round3: SpotRoundConfig = {
  roundNumber: 3,
  kind: "spot",
  title: "Boba Break — Digital Receipt",
  subtitle: "Spot 4 visual defects on the customer receipt",
  brief: "Pin all 4 broken visual details on this receipt to unlock the coding rounds.",
  defaultInteraction: "spot",
  categories: ["Contrast", "Overlap", "Shape", "HTML Typo"],
  starterCode: {
    html: `<div class="receipt-card">
  <div class="receipt-head">
    <div class="stamp-circle">🧋</div>
    <h1 class="receipt-brand">Boba Break Receipt</h1>
    <p class="receipt-time">Order #408 · 2:15 PM</p>
  </div>

  <div class="receipt-line"><span>2× Brown Sugar Milk Tea</span><strong>₱230</strong></div>
  <div class="receipt-line"><span>1× Uji Matcha Latte</span><strong>₱120</strong></div>
  <div class="receipt-total">
    <span>Total Paid</span>
    <strong class="total-amount">₱350</strong>
  </div>

  <p class="receipt-note">Thnak you for sipping with us!</p>
</div>`,
    css: `body { margin: 0; font-family: system-ui, sans-serif; background: #f7efe2; color: #2f1d12; padding: 24px 16px; }
.receipt-card { max-width: 400px; margin: 0 auto; background: #fffcf6; border: 1px solid #e5d6c1; border-radius: 16px; padding: 24px; }
.receipt-head { text-align: center; border-bottom: 1px dashed #d4c3aa; padding-bottom: 14px; margin-bottom: 14px; }
.stamp-circle {
  width: 64px; height: 32px; border-radius: 50%; background: #f4dab0;
  margin: 0 auto 10px; display: flex; align-items: center; justify-content: center; font-size: 1.5rem;
}
.receipt-brand { margin: 0 0 6px; font-family: Georgia, serif; font-size: 1.35rem; }
.receipt-time { margin: -24px 0 0; font-size: 0.85rem; color: #5f4432; }
.receipt-line { display: flex; justify-content: space-between; padding: 6px 0; font-size: 0.94rem; }
.receipt-total {
  display: flex; justify-content: space-between; margin-top: 12px; padding-top: 12px;
  border-top: 2px solid #2f1d12; font-size: 1.1rem; font-weight: 700;
}
.total-amount { color: #faf6ef; }
.receipt-note { margin: 16px 0 0; text-align: center; font-size: 0.85rem; color: #5f4432; }`,
    js: "",
  },
  bugs: [
    {
      id: "r3-shape",
      label: "Squished receipt stamp circle",
      category: "Shape",
      selectorHints: [".stamp-circle"],
      explanation: "Width 64px and height 32px make the circle flat.",
    },
    {
      id: "r3-overlap",
      label: "Order timestamp overlaps brand title",
      category: "Overlap",
      selectorHints: [".receipt-time"],
      explanation: "Negative top margin pulls Order #408 onto the heading.",
    },
    {
      id: "r3-contrast",
      label: "Faint ₱350 total amount",
      category: "Contrast",
      selectorHints: [".total-amount"],
      explanation: "Near-white text (#faf6ef) is barely visible on the card.",
    },
    {
      id: "r3-typo",
      label: "'Thnak you' footer typo",
      category: "HTML Typo",
      selectorHints: [".receipt-note"],
      textIncludes: "Thnak",
      explanation: "Letters in 'Thank' are swapped in the HTML footer.",
    },
  ],
};
