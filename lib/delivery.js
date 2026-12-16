import { money } from "./format";

// Mirrors restu_be/services/delivery.js feeFor(); the server's quote is what's charged.
export function deliveryFee(rules, subtotal, km) {
  if (subtotal < rules.smallOrderBelow) return rules.smallOrderFee;
  if (km == null || km <= rules.freeWithinKm) return 0;
  if (subtotal >= rules.bigOrderFrom) return rules.bigOrderFarFee;
  return rules.perExtraKm * Math.ceil(km - rules.freeWithinKm);
}

// One line for banners: "Free delivery within 5 km on orders from ₹199"
export const freeDeliveryLine = (rules) => `Free delivery within ${rules.freeWithinKm} km on orders from ${money(rules.smallOrderBelow)}`;

// The full rules, for the checkout and rewards pages.
export const deliveryRules = (rules) => [
  `Orders below ${money(rules.smallOrderBelow)}: ${money(rules.smallOrderFee)} delivery`,
  `Within ${rules.freeWithinKm} km: free`,
  `Beyond ${rules.freeWithinKm} km: ${money(rules.perExtraKm)} per extra km, or just ${money(rules.bigOrderFarFee)} on orders from ${money(rules.bigOrderFrom)}`,
  `We deliver up to ${rules.maxKm} km from the store`,
];

export const distanceLabel = (d) => (d?.km != null ? `${d.km} km${d.source === "estimate" ? " (approx.)" : ""}` : null);
