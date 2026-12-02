import type { SpotRoundConfig } from "../../engine/types";

export const round1: SpotRoundConfig = {
  roundNumber: 1,
  kind: "spot",
  title: "Boba Break — Menu Page",
  subtitle: "Spot 4 visual defects on the storefront menu",
  brief: "Use Spot Bug 🔍 to click each broken part of the menu and pick its category.",
  defaultInteraction: "spot",
  categories: ["Contrast", "Overlap", "Shape", "HTML Typo"],
  starterCode: {
    html: `<div class="menu-page">
  <header class="shop-header">
    <h1 class="shop-name">🧋 Boba Break</h1>
    <p class="shop-tagline">Handcrafted milk teas &amp; fresh boba, brewed daily.</p>
  </header>

  <main class="menu-grid">
    <article class="drink-card">
      <div class="drink-emoji emoji-classic">🧋</div>
      <h2 class="drink-name">Classic Pearl Milk Tea</h2>
      <p class="drink-price">₱95</p>
      <p class="drink-desc">Slow-brewed black tea with chewy tapioca pearls.</p>
      <button class="add-btn" type="button">Add to cart</button>
    </article>

    <article class="drink-card card-bestseller">
      <div class="drink-emoji emoji-brown-sugar">🍯</div>
      <h2 class="drink-name">Brown Sugar Milk Tea</h2>
      <p class="drink-price">₱115</p>
      <p class="drink-desc">Fresh milk swirled with roasted brown sugar syrup.</p>
      <button class="add-btn" type="button">Add to cart</button>
    </article>

    <article class="drink-card">
      <div class="drink-emoji emoji-strawberry">🍓</div>
      <h2 class="drink-name">Strawberry Milk Tea</h2>
      <p class="drink-price">₱110</p>
      <p class="drink-desc">Sweet berry puree layered over jasmine milk tea.</p>
      <button class="add-btn" type="button">Add to cart</button>
    </article>

    <article class="drink-card">
      <div class="drink-emoji emoji-taro">🍠</div>
      <h2 class="drink-name taro-title">Taro Mlik Tea</h2>
      <p class="drink-price">₱105</p>
      <p class="drink-desc">Velvety purple taro blended with sweet cream milk.</p>
      <button class="add-btn" type="button">Add to cart</button>
    </article>
  </main>
</div>`,
    css: `body {
  margin: 0;
  font-family: system-ui, sans-serif;
  background: #f7efe2;
  color: #2f1d12;
}
.menu-page { max-width: 720px; margin: 0 auto; padding: 24px 16px; }
.shop-header { text-align: center; margin-bottom: 20px; }
.shop-name { margin: 0 0 6px; font-family: Georgia, serif; }
.shop-tagline { margin: 0; color: #5f4432; }
.menu-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; }
.drink-card {
  display: flex; flex-direction: column; padding: 18px;
  background: #fffcf6; border: 1px solid #e5d6c1; border-radius: 14px;
}
.drink-emoji {
  width: 76px; height: 76px; border-radius: 50%; margin: 0 auto 14px;
  display: flex; align-items: center; justify-content: center; font-size: 2rem;
}
.emoji-classic { background: #f3dfc4; }
.emoji-brown-sugar { background: #f4dab0; }
.emoji-strawberry { background: #f9d8dc; width: 76px; height: 40px; }
.emoji-taro { background: #e6daf2; }
.drink-name { margin: 0 0 4px; font-family: Georgia, serif; font-size: 1.1rem; }
.drink-price { margin: 4px 0 8px; font-weight: 700; color: #3d5e34; }
.drink-desc { margin: 0 0 14px; font-size: 0.9rem; color: #5f4432; flex-grow: 1; }
.card-bestseller { border-color: #cda36f; background: #fdf6e9; }
.card-bestseller .drink-price { color: #8f4216; margin-top: -26px; }
.add-btn {
  width: 100%; padding: 10px; border: none; border-radius: 9px;
  background: #3d5e34; color: #3d5e34; font-weight: 600; cursor: pointer;
}`,
    js: "",
  },
  bugs: [
    {
      id: "r1-contrast",
      label: "Invisible 'Add to cart' button text",
      category: "Contrast",
      selectorHints: [".add-btn"],
      explanation: "The button text color (#3d5e34) matches its background color.",
    },
    {
      id: "r1-overlap",
      label: "Price overlaps 'Brown Sugar Milk Tea'",
      category: "Overlap",
      selectorHints: [".card-bestseller"],
      explanation: "Negative margin-top pulls ₱115 right on top of the drink title.",
    },
    {
      id: "r1-shape",
      label: "Squished Strawberry emoji circle",
      category: "Shape",
      selectorHints: [".emoji-strawberry"],
      explanation: "Mismatched width (76px) and height (40px) turns the circle into an oval.",
    },
    {
      id: "r1-typo",
      label: "'Taro Mlik Tea' spelling typo",
      category: "HTML Typo",
      selectorHints: [".taro-title"],
      textIncludes: "Mlik",
      explanation: "Two letters in 'Milk' are swapped inside the HTML heading.",
    },
  ],
};
