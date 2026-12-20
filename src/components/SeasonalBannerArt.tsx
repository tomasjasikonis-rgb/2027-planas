interface SeasonalBannerArtProps {
  month: number;
}

export function SeasonalBannerArt({ month }: SeasonalBannerArtProps) {
  const season =
    month === 12 || month <= 2 ? 'ziema' : month <= 5 ? 'pavasaris' : month <= 8 ? 'vasara' : 'ruduo';

  return (
    <svg viewBox="0 0 420 124" className="w-full max-w-[420px] h-auto block select-none" aria-hidden="true">
      <defs>
        <radialGradient id={`seasonGlow-${season}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.52" />
          <stop offset="55%" stopColor="var(--accent)" stopOpacity="0.12" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
        </radialGradient>
      </defs>

      {season === 'pavasaris' && (
        <g>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <rect key={i} x={96 + i * 16} y={10 + i * 7} width={228 - i * 32} height={102 - i * 10} fill="none" stroke="var(--wire-stroke)" strokeWidth={i === 6 ? 1.1 : 0.75} opacity={0.14 + i * 0.09} />
          ))}
          <circle cx="210" cy="48" r="34" fill={`url(#seasonGlow-${season})`} className="animate-pulse-glow" />
          <circle cx="210" cy="48" r="8" fill="var(--accent)" />
          {[0, 1, 2, 3, 4, 5].map((r) => {
            const y = 76 + r * 8;
            return <path key={r} d={`M18 ${y} Q75 ${y - 24 + r * 3} 145 ${y - 6} T210 ${y - 2} T280 ${y - 10} T402 ${y}`} fill="none" stroke="var(--wire-stroke)" strokeWidth="0.8" opacity={0.55 - r * 0.06} />;
          })}
          <path d="M188 122 L203 78 L217 78 L232 122 Z" fill="var(--accent)" opacity="0.1" />
          <g transform="translate(207, 74)" className="animate-float-slow">
            <circle cx="3" cy="2" r="2.2" fill="var(--text)" />
            <path d="M3 5 L2.5 11 L0.5 16 M2.5 11 L5 16" stroke="var(--text)" strokeWidth="1.5" fill="none" strokeLinecap="round" />
          </g>
        </g>
      )}

      {season === 'ziema' && (
        <g>
          <circle cx="240" cy="44" r="36" fill={`url(#seasonGlow-${season})`} className="animate-pulse-glow" />
          <circle cx="240" cy="44" r="9" fill="var(--accent)" />
          {[[68, 92, 42], [96, 92, 54], [128, 92, 36], [326, 92, 48], [358, 92, 38]].map(([cx, by, h], idx) => (
            <g key={idx} stroke="var(--wire-stroke)" fill="none" strokeWidth="0.95" opacity="0.72">
              <line x1={cx} y1={by} x2={cx} y2={by - h} />
              <path d={`M${cx - 14} ${by - h * 0.25} L${cx} ${by - h * 0.55} L${cx + 14} ${by - h * 0.25}`} />
              <path d={`M${cx - 11} ${by - h * 0.5} L${cx} ${by - h * 0.8} L${cx + 11} ${by - h * 0.5}`} />
            </g>
          ))}
          <line x1="20" y1="92" x2="400" y2="92" stroke="var(--wire-stroke)" strokeWidth="1" opacity="0.65" />
        </g>
      )}

      {season === 'vasara' && (
        <g>
          <circle cx="235" cy="46" r="40" fill={`url(#seasonGlow-${season})`} className="animate-pulse-glow" />
          <circle cx="235" cy="46" r="10" fill="var(--accent)" />
          <line x1="258" y1="78" x2="394" y2="78" stroke="var(--wire-stroke)" strokeWidth="1.1" />
          {[0, 1, 2, 3].map((i) => (
            <path key={i} d={`M22 ${86 + i * 9} Q115 ${80 + i * 9} 210 ${86 + i * 9} T398 ${86 + i * 9}`} fill="none" stroke="var(--wire-stroke)" strokeWidth="0.85" opacity={0.55 - i * 0.1} />
          ))}
        </g>
      )}

      {season === 'ruduo' && (
        <g>
          <circle cx="176" cy="38" r="34" fill={`url(#seasonGlow-${season})`} className="animate-pulse-glow" />
          <circle cx="176" cy="38" r="8.5" fill="var(--accent)" />
          {[0, 1, 2, 3, 4, 5].map((r) => (
            <path key={r} d={`M18 ${76 + r * 8} Q112 ${48 + r * 6} 212 ${74 + r * 6} T402 ${70 + r * 7}`} fill="none" stroke="var(--wire-stroke)" strokeWidth="0.85" opacity={0.62 - r * 0.07} />
          ))}
          <g transform="translate(274, 54)">
            <path d="M0 18 L18 2 L36 18 Z" fill="var(--wire-fill)" stroke="var(--wire-stroke)" strokeWidth="1.1" />
            <rect x="6" y="18" width="24" height="16" fill="var(--wire-fill)" stroke="var(--wire-stroke)" strokeWidth="1.1" />
            <rect x="14" y="23" width="8" height="7" fill="var(--accent)" opacity="0.9" />
          </g>
        </g>
      )}
    </svg>
  );
}
