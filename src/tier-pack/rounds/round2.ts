import type { SpotRoundConfig } from "../../engine/types";

export const round2: SpotRoundConfig = {
  roundNumber: 2,
  kind: "spot",
  title: "Boba Break — Order Form",
  subtitle: "Spot 4 visual defects on the drink customizer",
  brief: "Inspect the form carefully in Spot Bug 🔍 mode and tag all 4 issues.",
  defaultInteraction: "spot",
  categories: ["Contrast", "Overlap", "Shape", "HTML Typo"],
  starterCode: {
    html: `<div class="order-card">
  <h1 class="order-title">Custoimze Your Drink</h1>
  <p class="promo-note">Free pearls on orders over ₱150!</p>

  <form class="order-form">
    <div class="field">
      <label class="field-label" for="drinkSelect">Base Drink</label>
      <select id="drinkSelect">
        <option>Classic Pearl Milk Tea (₱95)</option>
        <option>Uji Matcha Latte (₱120)</option>
      </select>
    </div>

    <div class="sugar-row">
      <span class="size-badge">100%</span>
      <span class="sugar-text">Standard Sweetness</span>
    </div>

    <button class="submit-order-btn" type="button">Place Order · ₱95</button>
  </form>
</div>`,
    css: `body { margin: 0; font-family: system-ui, sans-serif; background: #f7efe2; color: #2f1d12; padding: 24px 16px; }
.order-card { max-width: 440px; margin: 0 auto; background: #fffcf6; border: 1px solid #e5d6c1; border-radius: 16px; padding: 24px; }
.order-title { margin: 0 0 8px; font-family: Georgia, serif; font-size: 1.5rem; }
.promo-note { margin: -24px 0 18px; color: #8f4216; font-weight: 600; font-size: 0.9rem; }
.order-form { display: flex; flex-direction: column; gap: 14px; }
.field { display: flex; flex-direction: column; gap: 6px; }
.field-label { font-size: 0.85rem; font-weight: 700; color: #fff8ed; }
.field select { padding: 10px; border: 1px solid #d4c3aa; border-radius: 9px; background: #ffffff; }
.sugar-row { display: flex; align-items: center; gap: 10px; }
.size-badge {
  width: 46px; height: 24px; border-radius: 50%; background: #d8e6cf; color: #2f1d12;
  display: inline-flex; align-items: center; justify-content: center; font-size: 0.78rem; font-weight: 700;
}
.submit-order-btn {
  padding: 11px; border: none; border-radius: 10px; background: #3d5e34; color: #ffffff;
  font-size: 0.95rem; font-weight: 700; cursor: pointer;
}`,
    js: "",
  },
  bugs: [
    {
      id: "r2-typo",
      label: "'Custoimze Your Drink' heading typo",
      category: "HTML Typo",
      selectorHints: [".order-title"],
      textIncludes: "Custoimze",
      explanation: "The word 'Customize' is misspelled in the HTML heading.",
    },
    {
      id: "r2-overlap",
      label: "Promo note overlaps heading",
      category: "Overlap",
      selectorHints: [".promo-note"],
      explanation: "Negative margin-top pulls the promo line onto the title.",
    },
    {
      id: "r2-contrast",
      label: "Faint 'Base Drink' field label",
      category: "Contrast",
      selectorHints: [".field-label"],
      explanation: "Light cream text (#fff8ed) blends into the white card.",
    },
    {
      id: "r2-shape",
      label: "Squished '100%' sweetness badge",
      category: "Shape",
      selectorHints: [".size-badge"],
      explanation: "Width 46px vs height 24px squishes the round badge.",
    },
  ],
};
