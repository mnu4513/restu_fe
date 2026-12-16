export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000").replace(/\/$/, "");
export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "Restu";
export const IMG_BASE = process.env.NEXT_PUBLIC_IMG_URI || "";
export const RAZORPAY_KEY = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "";

// Fallbacks used until /api/meta answers.
export const DEFAULT_META = {
  appName: APP_NAME,
  pricing: {
    delivery: { freeWithinKm: 5, maxKm: 10, perExtraKm: 10, smallOrderBelow: 199, smallOrderFee: 25, bigOrderFrom: 299, bigOrderFarFee: 15 },
    minOrder: 99,
    taxPercent: 0,
  },
  loyalty: {
    earnAbove: 299,
    earnPercent: { food: 5, store: 3 },
    earnValidDays: 15,
    welcomeBonus: 30,
    welcomeValidDays: 7,
    maxRedeemPercent: 50,
  },
  cancelWindowMinutes: 2,
  categories: {
    food: {
      label: "Kitchen",
      subCategories: { starter: "Starters", main: "Mains", snack: "Snacks", dessert: "Desserts", sweet: "Sweets", beverage: "Beverages", other: "Other" },
    },
    store: {
      label: "Pantry & Store",
      subCategories: {
        grocery: "Grocery", household: "Household", personal_care: "Personal Care", grooming: "Grooming", stationery: "Stationery",
        toy: "Toys", clothing: "Clothing", footwear: "Footwear", electronics: "Electronics", other: "Other",
      },
    },
  },
};
