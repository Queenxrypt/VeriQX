// VeriQX logo system (direction B, "Quad"), as SVG components.
//
// Two crossing strokes, the classical (secp256k1) and post-quantum (ML-DSA-87)
// signatures. Where they cross, the mark opens into a diamond, and the verified
// block sits inside it. Four plain rectangles and one diamond on a 32-unit grid:
// no masks, so it is crisp at 16 px and safe to repeat on a page.
//
// Variants: <LogoSymbol/>, <LogoPrimary/>, <LogoStacked/>, <AppIcon/>, and
// tone="mono" | "reversed" for monochrome and on-dark use.

/** Blades: stroke width 6.6, cut perpendicular to the stroke at the central diamond. */
const BLADES = [
  "7.533,2.867 15.433,10.767 10.767,15.433 2.867,7.533",
  "24.467,2.867 29.133,7.533 21.233,15.433 16.567,10.767",
  "2.867,24.467 10.767,16.567 15.433,21.233 7.533,29.133",
  "29.133,24.467 24.467,29.133 16.567,21.233 21.233,16.567",
];
/** The verified block, centred in the opening (gap to each blade: 2.2 units). */
const BLOCK = "16,13.3 18.7,16 16,18.7 13.3,16";

export type LogoTone = "brand" | "mono" | "reversed";

/** Colours per tone. "brand": ink blades + violet block. "mono": one colour. "reversed": for dark backgrounds. */
function colours(tone: LogoTone): { blade: string; block: string } {
  if (tone === "mono") return { blade: "currentColor", block: "currentColor" };
  if (tone === "reversed") return { blade: "var(--c-on-dark, #F5F4F1)", block: "var(--c-violet-on-dark, #B9A3F0)" };
  return { blade: "var(--c-text, #16151A)", block: "var(--c-violet, #5428A8)" };
}

export function LogoSymbol({
  size = 32,
  tone = "brand",
  title,
  className,
}: {
  size?: number | string;
  tone?: LogoTone;
  title?: string;
  className?: string;
}): JSX.Element {
  const c = colours(tone);
  return (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      className={className}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      focusable="false"
    >
      {BLADES.map((p) => (
        <polygon key={p} points={p} fill={c.blade} />
      ))}
      <polygon points={BLOCK} fill={c.block} />
    </svg>
  );
}

/** Plain wordmark, set in Inter Tight. */
export function Wordmark({ className = "" }: { className?: string }): JSX.Element {
  return <span className={`wordmark ${className}`}>VeriQX</span>;
}

/** Primary horizontal lockup. Scales with font-size. */
export function LogoPrimary({ tone = "brand", className = "" }: { tone?: LogoTone; className?: string }): JSX.Element {
  return (
    <span className={`logo logo-primary logo-${tone} ${className}`} role="img" aria-label="VeriQX">
      <LogoSymbol tone={tone} size="1.15em" className="logo-symbol" />
      <Wordmark />
    </span>
  );
}

/** Stacked lockup for square spaces. */
export function LogoStacked({ tone = "brand", className = "" }: { tone?: LogoTone; className?: string }): JSX.Element {
  return (
    <span className={`logo logo-stacked logo-${tone} ${className}`} role="img" aria-label="VeriQX">
      <LogoSymbol tone={tone} size="1.9em" className="logo-symbol" />
      <Wordmark />
    </span>
  );
}

/** App icon / favicon artwork: reversed symbol on a dark rounded tile. Same as public/favicon.svg. */
export function AppIcon({ size = 48, title = "VeriQX", className }: { size?: number; title?: string; className?: string }): JSX.Element {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} role="img" aria-label={title} className={className} focusable="false">
      <rect width="32" height="32" rx="7.5" fill="#15141A" />
      <g transform="translate(5 5) scale(0.6875)">
        {BLADES.map((p) => (
          <polygon key={p} points={p} fill="#F5F4F1" />
        ))}
        <polygon points={BLOCK} fill="#B9A3F0" />
      </g>
    </svg>
  );
}
