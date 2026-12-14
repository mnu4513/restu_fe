// Mirrors the server's rules (services/loyalty.js) for previews in the UI.
// The server always has the final say at checkout.

export const pointsFor = (items, loyalty) => {
  const subtotal = items.reduce((s, i) => s + i.finalPrice * i.quantity, 0);
  if (!loyalty || subtotal < loyalty.earnAbove) return 0;
  const raw = items.reduce(
    (s, i) => s + (i.finalPrice * i.quantity * (i.category === "store" ? loyalty.earnPercent.store : loyalty.earnPercent.food)) / 100,
    0
  );
  return Math.floor(raw + 1e-9);
};

export const percentFor = (category, loyalty) =>
  loyalty ? (category === "store" ? loyalty.earnPercent.store : loyalty.earnPercent.food) : 0;

export const pointsLabel = (n) => `${n} point${n === 1 ? "" : "s"}`;
