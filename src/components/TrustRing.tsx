/** Animated circular trust score. */
export function TrustRing({ score, verdict, size = 148 }: { score: number; verdict: "authentic" | "caution" | "warning" | "tampered"; size?: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const color = verdict === "authentic" ? "#5f9b7a" : verdict === "caution" ? "#d9ad45" : "#ef4444";
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} className="shrink-0" role="img" aria-label={`Trust score ${score} out of 100`}>
      <circle cx="60" cy="60" r={r} fill="none" stroke="rgb(255 255 255 / 0.12)" strokeWidth="9" />
      <circle
        cx="60"
        cy="60"
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="9"
        strokeLinecap="round"
        strokeDasharray={c}
        transform="rotate(-90 60 60)"
        className="animate-draw"
        style={{ ["--dash" as string]: c, ["--dash-to" as string]: c * (1 - score / 100), strokeDashoffset: c * (1 - score / 100) }}
      />
      <text x="60" y="58" textAnchor="middle" className="fill-white font-display" fontSize="34" fontWeight="600">
        {score}
      </text>
      <text x="60" y="78" textAnchor="middle" fill="rgb(255 255 255 / 0.6)" fontSize="10" letterSpacing="2">
        TRUST
      </text>
    </svg>
  );
}
