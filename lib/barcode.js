// Barcode helpers shared by the scanner, the item editor and the label sheet.
// Mirrors restu_be/services/barcode.js.

export function checkDigit(body) {
  let sum = 0;
  String(body)
    .split("")
    .reverse()
    .forEach((d, i) => (sum += Number(d) * (i % 2 === 0 ? 3 : 1)));
  return String((10 - (sum % 10)) % 10);
}

export const isGtin = (code) => /^(\d{8}|\d{12}|\d{13}|\d{14})$/.test(code) && checkDigit(code.slice(0, -1)) === code.slice(-1);

// A UPC-A (12 digits) is stored as the matching EAN-13 (leading 0), like the server does.
export function normalizeBarcode(raw) {
  const code = String(raw ?? "").replace(/\s+/g, "").trim();
  if (/^\d{12}$/.test(code) && isGtin(code)) return `0${code}`;
  return code;
}

export const isEan13 = (code) => /^\d{13}$/.test(code || "") && isGtin(code);

// The store's own codes for loose goods start with 21 (see the backend).
export const isStoreCode = (code) => isEan13(code) && code.startsWith("21");

// EAN-13 as 95 modules ("1" = bar). Left digits use L or G codes by the first digit.
const L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
const G = L.map((c) => c.split("").map((b) => (b === "1" ? "0" : "1")).reverse().join(""));
const R = L.map((c) => c.split("").map((b) => (b === "1" ? "0" : "1")).join(""));
const PARITY = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];

export function ean13Modules(code) {
  if (!isEan13(code)) return null;
  const d = code.split("").map(Number);
  const parity = PARITY[d[0]];
  let left = "";
  for (let i = 1; i <= 6; i++) left += (parity[i - 1] === "L" ? L : G)[d[i]];
  let right = "";
  for (let i = 7; i <= 12; i++) right += R[d[i]];
  return "101" + left + "01010" + right + "101";
}

// Guard bars (start, middle, end) run longer than the digit bars.
export const isGuardModule = (i) => i < 3 || (i >= 45 && i < 50) || i >= 92;
