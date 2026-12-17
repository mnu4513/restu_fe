import { ean13Modules, isGuardModule } from "@/lib/barcode";

// An EAN-13 barcode as crisp SVG, digits underneath, ready to print at any size.
// Quiet zones (11 modules left, 7 right) are part of the drawing so scanners lock on.
const QUIET_LEFT = 11;

// barHeight is in modules (one module = the thinnest bar); width scales with the SVG.
export default function Ean13({ code, className, style, barHeight = 56 }) {
  const modules = ean13Modules(code);
  if (!modules) return null;
  const BAR_H = barHeight;
  const GUARD_H = barHeight + 5;
  const H = barHeight + 14;

  const bars = [];
  for (let i = 0; i < modules.length; i++) {
    if (modules[i] !== "1") continue;
    let w = 1;
    while (modules[i + w] === "1" && isGuardModule(i + w) === isGuardModule(i)) w++;
    bars.push(<rect key={i} x={QUIET_LEFT + i} y={0} width={w} height={isGuardModule(i) ? GUARD_H : BAR_H} />);
    i += w - 1;
  }

  const digit = (ch, x) => (
    <text key={x} x={x} y={H - 1.5} textAnchor="middle" fontSize={9} fontFamily="ui-monospace, Menlo, monospace">
      {ch}
    </text>
  );
  const digits = [digit(code[0], 5)];
  for (let i = 0; i < 6; i++) digits.push(digit(code[1 + i], QUIET_LEFT + 3 + 7 * i + 3.5));
  for (let i = 0; i < 6; i++) digits.push(digit(code[7 + i], QUIET_LEFT + 50 + 7 * i + 3.5));

  return (
    <svg viewBox={`0 0 113 ${H}`} className={className} style={style} role="img" aria-label={`Barcode ${code}`} shapeRendering="crispEdges" fill="#000">
      <rect x="0" y="0" width="113" height={H} fill="#fff" />
      {bars}
      {digits}
    </svg>
  );
}
