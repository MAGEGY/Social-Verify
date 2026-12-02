const GRADE_COLORS: Record<string, string> = {
  high: '#10b981',
  medium: '#f59e0b',
  low: '#fb923c',
  none: '#64748b',
};

export function ScoreRing({ score, grade, size = 128 }: { score: number; grade: string; size?: number }) {
  const color = GRADE_COLORS[grade] ?? '#64748b';
  const r = 52;
  const c = 2 * Math.PI * r;
  const off = c * (1 - Math.min(100, Math.max(0, score)) / 100);
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className="shrink-0">
      <circle cx="60" cy="60" r={r} fill="none" stroke="#1e293b" strokeWidth="10" />
      <circle
        cx="60"
        cy="60"
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={off}
        transform="rotate(-90 60 60)"
      />
      <text x="60" y="60" textAnchor="middle" fontSize="30" fontWeight="700" fill="#e2e8f0">
        {score}
      </text>
      <text x="60" y="80" textAnchor="middle" fontSize="11" fill="#64748b">
        / 100
      </text>
    </svg>
  );
}
