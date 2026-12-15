import { useEffect, useRef } from "react";
import { MapPin } from "lucide-react";
import "leaflet/dist/leaflet.css";

// A map with a fixed pin in the middle: the customer drags the map until the pin sits
// on their door, the way delivery apps do it. Leaflet touches `window`, so it is loaded
// in an effect and this component renders nothing useful on the server.
//
// value: { lat, lng } the pin position. zoom: zoom to use when value moves from outside.
// fix: optional { lat, lng, accuracy } from the device, drawn as an accuracy circle.
// onMove({ lat, lng }) fires only when the customer moves the map.
export default function LocationPicker({ value, zoom = 17, fix, onMove, className = "" }) {
  const el = useRef(null);
  const mapRef = useRef(null);
  const leaflet = useRef(null);
  const circle = useRef(null);
  const latest = useRef({ value, zoom, onMove });
  const programmatic = useRef(false);

  useEffect(() => {
    latest.current = { value, zoom, onMove };
  });

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    let observer;
    import("leaflet").then((mod) => {
      if (cancelled || !el.current) return;
      const L = mod.default || mod;
      leaflet.current = L;
      const { value: v, zoom: z } = latest.current;
      const map = L.map(el.current, {
        center: [v.lat, v.lng],
        zoom: z,
        scrollWheelZoom: "center", // zooming never shifts the pin
        doubleClickZoom: "center",
        touchZoom: "center",
      });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
      }).addTo(map);
      // Leaflet grabs the wheel; only do that once the map has been clicked, so the page still scrolls.
      map.scrollWheelZoom.disable();
      map.on("focus click", () => map.scrollWheelZoom.enable());
      map.on("blur mouseout", () => map.scrollWheelZoom.disable());
      map.on("moveend", () => {
        if (programmatic.current) {
          programmatic.current = false;
          return;
        }
        const c = map.getCenter();
        latest.current.onMove?.({ lat: c.lat, lng: c.lng });
      });
      mapRef.current = map;
      // The form may sit in an animated sheet; re-measure whenever the box changes size.
      observer = new ResizeObserver(() => map.invalidateSize());
      observer.observe(el.current);
    });
    return () => {
      cancelled = true;
      observer?.disconnect();
      mapRef.current?.remove();
      mapRef.current = null;
      circle.current = null;
    };
  }, []);

  // Follow position changes that came from outside (GPS, search), not from dragging.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !value) return;
    const target = map.latLngToContainerPoint([value.lat, value.lng]);
    const here = map.latLngToContainerPoint(map.getCenter());
    if (target.distanceTo(here) < 1) return; // already there, e.g. the customer just dragged here
    programmatic.current = true;
    map.setView([value.lat, value.lng], zoom);
  }, [value?.lat, value?.lng, zoom]); // eslint-disable-line react-hooks/exhaustive-deps

  // Accuracy circle around the device fix.
  useEffect(() => {
    const map = mapRef.current;
    const L = leaflet.current;
    if (!map || !L) return;
    if (!fix) {
      circle.current?.remove();
      circle.current = null;
      return;
    }
    const style = { radius: fix.accuracy, color: "rgb(154,120,68)", weight: 1, fillOpacity: 0.12, interactive: false };
    if (circle.current) circle.current.setLatLng([fix.lat, fix.lng]).setRadius(fix.accuracy);
    else circle.current = L.circle([fix.lat, fix.lng], style).addTo(map);
  }, [fix?.lat, fix?.lng, fix?.accuracy]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={`relative isolate overflow-hidden rounded-xl border border-line ${className}`}>
      <div ref={el} className="h-64 w-full bg-surface sm:h-72" aria-label="Map: drag to place the pin on your door" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 z-[450] -translate-x-1/2 -translate-y-full drop-shadow-md">
        <MapPin className="h-9 w-9 fill-brass text-ink" strokeWidth={1.5} />
      </div>
      <div className="pointer-events-none absolute left-1/2 top-1/2 z-[440] h-1.5 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/30" />
    </div>
  );
}
