// Location helpers for the address form.
// Geocoding uses OpenStreetMap's Nominatim (free, no key). Its usage policy allows
// at most 1 request a second and no search-as-you-type, so callers debounce and only
// search on an explicit button press. https://operations.osmfoundation.org/policies/nominatim/
const NOMINATIM = "https://nominatim.openstreetmap.org";
const LETTERS = /^[a-zA-Z][a-zA-Z .-]+$/; // same rule the API applies to city and state

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const okName = (s) => (s && LETTERS.test(s) ? s : "");

async function nominatim(path, params, signal) {
  const qs = new URLSearchParams({ format: "jsonv2", "accept-language": "en", ...params });
  const res = await fetch(`${NOMINATIM}/${path}?${qs}`, { signal });
  if (!res.ok) throw new Error(`Geocoder answered ${res.status}`);
  return res.json();
}

/**
 * Watch the device position for a few seconds and keep the most accurate fix.
 * The first fix a browser gives is often a coarse Wi-Fi or IP guess; GPS settles later.
 * Resolves with { lat, lng, accuracy } (accuracy in metres). onUpdate fires on every
 * better fix so the map can follow along. Abort the signal to stop early.
 */
export function bestPosition({ maxWait = 12000, target = 25, onUpdate, signal } = {}) {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return reject(Object.assign(new Error("unsupported"), { code: 0 }));
    let best = null;
    let lastErr = null;
    let done = false;
    let watchId = null;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (watchId !== null) navigator.geolocation.clearWatch(watchId);
      signal?.removeEventListener("abort", finish);
      if (best) resolve(best);
      else reject(lastErr || Object.assign(new Error("timeout"), { code: 3 }));
    };
    const timer = setTimeout(finish, maxWait);
    signal?.addEventListener("abort", finish);
    watchId = navigator.geolocation.watchPosition(
      (p) => {
        const fix = { lat: p.coords.latitude, lng: p.coords.longitude, accuracy: Math.round(p.coords.accuracy) };
        if (!best || fix.accuracy < best.accuracy) {
          best = fix;
          if (!done) onUpdate?.(fix);
        }
        if (fix.accuracy <= target) finish();
      },
      (err) => {
        lastErr = err;
        if (err.code === 1) finish(); // permission denied: no point waiting
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: maxWait }
    );
  });
}

/** Turn a point into address parts. Every field may be empty. */
export async function reverseGeocode({ lat, lng }, signal) {
  const d = await nominatim("reverse", { lat, lon: lng, zoom: 18, addressdetails: 1 }, signal);
  const a = d?.address || {};
  const parts = [a.house_number, a.building || a.amenity, a.road, a.neighbourhood || a.quarter, a.suburb || a.city_district];
  const line = [...new Set(parts.filter(Boolean))].join(", ");
  const city = okName(a.city || a.town || a.village || a.municipality || a.county || a.state_district);
  const pin = String(a.postcode || "").replace(/\s/g, "");
  return {
    line,
    city,
    state: okName(a.state),
    pincode: /^[1-9][0-9]{5}$/.test(pin) ? pin : "",
    label: d?.display_name || "",
  };
}

/**
 * Find typed address details on the map: tries the full address first, then the
 * locality, then just the pincode. Resolves with { lat, lng, zoom, precise } or null.
 */
export async function searchAddress(form, signal) {
  const join = (...xs) => xs.map((x) => String(x || "").trim()).filter(Boolean).join(", ");
  const tries = [
    { params: { q: join(form.addressLine, form.city, form.state, form.pincode) }, zoom: 18, precise: true },
    { params: { q: join(form.landmark, form.city, form.pincode) }, zoom: 17, precise: true, skip: !form.landmark },
    { params: { postalcode: form.pincode, country: "India" }, zoom: 15, precise: false, skip: !/^[1-9][0-9]{5}$/.test(form.pincode || "") },
    { params: { q: join(form.city, form.state) }, zoom: 13, precise: false, skip: !form.city },
  ].filter((t) => !t.skip && Object.values(t.params).every(Boolean));

  for (let i = 0; i < tries.length; i++) {
    if (i > 0) await sleep(1100); // stay within Nominatim's 1 request a second
    const { params, zoom, precise } = tries[i];
    const hits = await nominatim("search", { ...params, countrycodes: "in", limit: 1 }, signal);
    if (hits?.[0]) return { lat: Number(hits[0].lat), lng: Number(hits[0].lon), zoom, precise };
  }
  return null;
}
