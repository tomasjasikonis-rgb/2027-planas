import { useMemo } from 'react';
import { QuarterCamp } from '../types';

interface TopographicMountainProps {
  camps: [QuarterCamp, QuarterCamp, QuarterCamp, QuarterCamp];
  selectedQuarter: 1 | 2 | 3 | 4;
  onSelectQuarter: (q: 1 | 2 | 3 | 4) => void;
  overallProgress: number;
  accentVar: string;
}

function getCampPct(camp: QuarterCamp): number {
  if (camp.milestones.length === 0) return 0;
  return Math.round((camp.milestones.filter((m) => m.done).length / camp.milestones.length) * 100);
}

function mountainProfile(x: number, layerT: number): number {
  const g1 = Math.exp(-Math.pow((x - 175) / 88, 2)) * 66;
  const g2 = Math.exp(-Math.pow((x - 355) / 102, 2)) * 88;
  const g3 = Math.exp(-Math.pow((x - 535) / 96, 2)) * 116;
  const gSummit = Math.exp(-Math.pow((x - 720) / 118, 2)) * 168;
  const gRight = Math.exp(-Math.pow((x - 890) / 92, 2)) * 96;
  const ripple = Math.sin(x * 0.042 + layerT * 5.2) * 5.5 + Math.cos(x * 0.095 - layerT * 3.8) * 2.4;
  const heightScale = 1 - layerT * 0.42;
  const baseLine = 228 + layerT * 74;
  return baseLine - (g1 + g2 + g3 + gSummit + gRight + ripple) * heightScale;
}

function sampleTrailPoint(t: number): { x: number; y: number } {
  const x = 128 + (720 - 128) * t;
  const base = mountainProfile(x, 0.28);
  return { x, y: base - Math.sin(t * Math.PI) * 10 };
}

export function TopographicMountain({
  camps,
  selectedQuarter,
  onSelectQuarter,
  overallProgress,
  accentVar,
}: TopographicMountainProps) {
  const contourPaths = useMemo(() => {
    const layers = 26;
    const width = 960;
    const step = 12;
    const result: { d: string; fillD: string; opacity: number; strokeWidth: number }[] = [];
    for (let i = 0; i < layers; i++) {
      const layerT = i / (layers - 1);
      const pts: string[] = [];
      for (let x = 0; x <= width; x += step) {
        pts.push(`${x === 0 ? 'M' : 'L'}${x},${mountainProfile(x, layerT).toFixed(1)}`);
      }
      const lineD = pts.join(' ');
      result.push({
        d: lineD,
        fillD: `${lineD} L${width},320 L0,320 Z`,
        opacity: 0.24 + Math.sin(layerT * Math.PI * 0.85) * 0.52,
        strokeWidth: i === 0 || i === 7 || i === layers - 1 ? 1.15 : 0.8,
      });
    }
    return result;
  }, []);

  const { fullTrailD, progressTrailD, hikerPos, campPoints } = useMemo(() => {
    const samples = 64;
    const allPts = Array.from({ length: samples + 1 }, (_, i) => sampleTrailPoint(i / samples));
    const fullD = allPts.map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    const clamped = Math.max(0.03, Math.min(1, overallProgress / 100));
    const endIdx = Math.max(1, Math.round(clamped * samples));
    const progPts = allPts.slice(0, endIdx + 1);
    const exactEnd = sampleTrailPoint(clamped);
    progPts[progPts.length - 1] = exactEnd;
    const progD = progPts.map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
    return {
      fullTrailD: fullD,
      progressTrailD: progD,
      hikerPos: exactEnd,
      campPoints: [0.18, 0.43, 0.68, 0.9].map((t) => sampleTrailPoint(t)),
    };
  }, [overallProgress]);

  const summitPt = useMemo(() => sampleTrailPoint(1), []);
  const stars = [
    [62, 34, 1.3, 0],
    [138, 62, 1.0, 0.7],
    [214, 28, 1.5, 1.4],
    [292, 74, 0.9, 2.1],
    [364, 42, 1.2, 0.4],
    [442, 22, 1.6, 1.9],
    [508, 66, 1.1, 2.8],
    [584, 30, 1.0, 1.1],
    [646, 52, 1.3, 2.5],
    [826, 36, 1.5, 0.9],
    [888, 68, 1.1, 1.7],
    [926, 26, 1.4, 3.0],
    [176, 18, 0.9, 2.3],
    [784, 20, 1.1, 0.2],
  ];

  return (
    <div className="relative w-full overflow-hidden">
      <svg viewBox="0 0 960 306" className="w-full h-auto block select-none" role="img" aria-label="Topografinis 2027 metų kalnas">
        <defs>
          <radialGradient id="beaconHalo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={accentVar} stopOpacity="0.62" />
            <stop offset="45%" stopColor={accentVar} stopOpacity="0.2" />
            <stop offset="100%" stopColor={accentVar} stopOpacity="0" />
          </radialGradient>
          <filter id="trailGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3.4" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <linearGradient id="beaconRay" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accentVar} stopOpacity="0.88" />
            <stop offset="100%" stopColor={accentVar} stopOpacity="0.05" />
          </linearGradient>
        </defs>

        {/* Subtiliai mirgančios žvaigždės */}
        {stars.map(([sx, sy, sr, delay], idx) => (
          <circle
            key={idx}
            cx={sx}
            cy={sy}
            r={sr}
            fill="var(--text)"
            className="animate-star-twinkle"
            style={{ animationDelay: `${delay}s`, animationDuration: `${3.2 + (idx % 4) * 0.7}s` }}
          />
        ))}

        {/* Krintanti žvaigždė kairėje viršuje */}
        <line
          x1="286"
          y1="26"
          x2="316"
          y2="12"
          stroke="var(--accent)"
          strokeWidth="1.2"
          strokeLinecap="round"
          className="animate-shooting-star"
          style={{ animationDelay: '2.5s' }}
        />

        {/* Dangaus orbitos lankai */}
        <g opacity="0.68">
          <circle cx={summitPt.x} cy={summitPt.y + 118} r="192" fill="none" stroke="var(--wire-stroke-dim)" strokeWidth="1" strokeDasharray="2.5 5.5" />
          <circle cx={summitPt.x} cy={summitPt.y + 118} r="164" fill="none" stroke="var(--wire-stroke)" strokeWidth="0.9" opacity="0.45" />
          <circle cx={summitPt.x} cy={summitPt.y + 118} r="128" fill="none" stroke="var(--wire-stroke-dim)" strokeWidth="0.85" />
        </g>

        {/* Viršūnės švyturys / saulė */}
        <g>
          <circle cx={summitPt.x} cy={46} r="68" fill="url(#beaconHalo)" className="animate-pulse-glow" />
          <line x1={summitPt.x} y1={56} x2={summitPt.x} y2={summitPt.y + 4} stroke="url(#beaconRay)" strokeWidth="1.25" />
          <circle cx={summitPt.x} cy={46} r="10.5" fill={accentVar} />
          <circle cx={summitPt.x} cy={46} r="5.5" fill="#ffffff" opacity="0.52" />
        </g>

        {/* Topografiniai kontūrai */}
        {contourPaths.map((layer, idx) => (
          <g key={idx}>
            <path d={layer.fillD} fill="var(--wire-fill)" />
            <path d={layer.d} fill="none" stroke="var(--wire-stroke)" strokeWidth={layer.strokeWidth} opacity={layer.opacity} />
          </g>
        ))}

        {/* Takas ir pažymėtas progresas */}
        <path d={fullTrailD} fill="none" stroke="var(--text)" strokeWidth="1.5" strokeDasharray="3 5.5" opacity="0.45" strokeLinecap="round" />
        <path d={progressTrailD} fill="none" stroke={accentVar} strokeWidth="2.9" strokeLinecap="round" filter="url(#trailGlow)" />

        {/* 4 ketvirčių stovyklos */}
        {camps.map((camp, i) => {
          const pt = campPoints[i];
          const pct = getCampPct(camp);
          const isSelected = selectedQuarter === camp.quarter;
          return (
            <g
              key={camp.quarter}
              transform={`translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`}
              onClick={() => onSelectQuarter(camp.quarter)}
              className="cursor-pointer group"
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectQuarter(camp.quarter);
                }
              }}
            >
              {isSelected && <circle r="21" fill={accentVar} opacity="0.24" className="animate-pulse-glow" />}
              <circle
                r={isSelected ? '13.5' : '12'}
                fill="var(--surface)"
                stroke={isSelected ? accentVar : 'var(--border-strong)'}
                strokeWidth={isSelected ? '2.3' : '1.3'}
                style={{ transition: 'all 220ms ease' }}
              />
              <text y="3.5" textAnchor="middle" fill={isSelected ? accentVar : 'var(--text)'} fontSize="9.5" fontWeight="700">
                {['I', 'II', 'III', 'IV'][i]}
              </text>
              <g transform="translate(0, 26)">
                <rect x="-35" y="-9" width="70" height="18" rx="5" fill="var(--surface)" fillOpacity="0.94" stroke={isSelected ? accentVar : 'var(--border)'} strokeWidth="1" />
                <text y="3" textAnchor="middle" fill={isSelected ? accentVar : 'var(--text-muted)'} fontSize="8.8" fontWeight="600">
                  {['I ketv.', 'II ketv.', 'III ketv.', 'IV ketv.'][i]} · {pct}%
                </text>
              </g>
            </g>
          );
        })}

        {/* Gyvai kylantis žygeivis su progreso ženkleliu */}
        <g
          transform={`translate(${hikerPos.x.toFixed(1)}, ${(hikerPos.y - 6).toFixed(1)})`}
          style={{ transition: 'transform 700ms cubic-bezier(0.22, 1, 0.36, 1)' }}
        >
          <circle cx="0" cy="6" r="11" fill={accentVar} opacity="0.28" className="animate-pulse-glow" />
          <circle cx="0" cy="6" r="3.2" fill={accentVar} />
          <g transform="translate(-7, -21)" className="animate-float-slow" fill="none" stroke="var(--text)" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="8" cy="4" r="2.6" fill="var(--text)" stroke="none" />
            <rect x="3" y="7.5" width="3.5" height="6.2" rx="1.2" fill={accentVar} stroke="none" />
            <path d="M8 7.5 L7.2 14.5 L4.2 21 M7.2 14.5 L11.4 20.5" strokeWidth="2.1" />
            <path d="M8.4 9.5 L12.5 13" strokeWidth="1.8" />
            <line x1="12.8" y1="10.5" x2="14.5" y2="22" stroke={accentVar} strokeWidth="1.4" />
          </g>
          <g transform="translate(-44, -20)">
            <rect x="-23" y="-10" width="46" height="20" rx="6" fill="var(--surface)" stroke={accentVar} strokeWidth="1.25" />
            <text y="3.5" textAnchor="middle" fill={accentVar} fontSize="10" fontWeight="700">{overallProgress}%</text>
          </g>
        </g>
      </svg>
    </div>
  );
}
