import { useId } from "react";

/** METZ stencil wordmark — heavy serif letters split by a horizontal cut, matching the brand mark. */
export default function Logo({ height = 22, color = "currentColor", className = "" }: { height?: number; color?: string; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <span className={`metz-logo ${className}`} style={{ height, color }} aria-label="METZ">
      <svg viewBox="0 0 320 100" role="img" aria-hidden="true">
        <defs>
          <mask id={`m${id}`} maskUnits="userSpaceOnUse">
            <rect width="320" height="100" fill="#fff" />
            <rect x="0" y="35.5" width="320" height="13.5" fill="#000" />
          </mask>
        </defs>
        <text
          x="160"
          y="88"
          textAnchor="middle"
          textLength="314"
          lengthAdjust="spacingAndGlyphs"
          mask={`url(#m${id})`}
          fill={color}
          style={{ fontFamily: "Fraunces, 'Playfair Display', Georgia, serif", fontWeight: 900, fontSize: 112, letterSpacing: "-2px" }}
        >
          METZ
        </text>
      </svg>
    </span>
  );
}
