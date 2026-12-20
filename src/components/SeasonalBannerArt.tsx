interface SeasonalBannerArtProps {
  month: number;
}

const MONTH_SCENE_TITLES: Record<number, string> = {
  1: 'Žiemos pušynas ir pilnatis',
  2: 'Buriniai laivai po mėnuliu',
  3: 'Tirpstantis ledas ir pavasario upė',
  4: 'Šviesos portalas ir žygeivis',
  5: 'Žydinčios kalvos ir ryto saulė',
  6: 'Joninių laužas prie ežero',
  7: 'Pajūrio tiltelis ir ramios bangos',
  8: 'Rugpjūčio krintančios žvaigždės',
  9: 'Kalnų trobelė su šilta šviesa',
  10: 'Rūko tiltas ir krintantys lapai',
  11: 'Švyturys virš lapkričio jūros',
  12: 'Šiaurinė žvaigždė virš viršūnės',
};

export function SeasonalBannerArt({ month }: SeasonalBannerArtProps) {
  const m = Math.max(1, Math.min(12, month));
  const glowId = `monthGlow-${m}`;
  const rayId = `monthRay-${m}`;

  return (
    <svg
      viewBox="0 0 440 132"
      className="w-full max-w-[440px] h-auto block select-none"
      role="img"
      aria-label={MONTH_SCENE_TITLES[m]}
    >
      <defs>
        <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.58" />
          <stop offset="52%" stopColor="var(--accent)" stopOpacity="0.14" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={rayId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.45" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* 1. SAUSIS – Žiemos pušynas, pilnatis ir švelniai krintančios snaigės */}
      {m === 1 && (
        <g>
          <circle cx="242" cy="40" r="38" fill={`url(#${glowId})`} className="animate-pulse-glow" />
          <circle cx="242" cy="40" r="10" fill="var(--accent)" />
          <circle cx="242" cy="40" r="5" fill="#ffffff" opacity="0.45" />
          <path d="M16 98 Q112 72 220 90 T424 94" fill="none" stroke="var(--wire-stroke-dim)" strokeWidth="0.9" />
          {[
            [62, 102, 46],
            [94, 104, 58],
            [128, 102, 38],
            [316, 102, 48],
            [350, 104, 60],
            [384, 102, 40],
          ].map(([cx, by, h], idx) => (
            <g key={idx} stroke="var(--wire-stroke)" fill="none" strokeWidth="0.95" opacity="0.78">
              <line x1={cx} y1={by} x2={cx} y2={by - h} />
              <path d={`M${cx - 15} ${by - h * 0.22} L${cx} ${by - h * 0.52} L${cx + 15} ${by - h * 0.22}`} />
              <path d={`M${cx - 12} ${by - h * 0.48} L${cx} ${by - h * 0.78} L${cx + 12} ${by - h * 0.48}`} />
              <path d={`M${cx - 8} ${by - h * 0.72} L${cx} ${by - h * 0.96} L${cx + 8} ${by - h * 0.72}`} />
            </g>
          ))}
          <path d="M214 128 Q232 108 242 98 Q252 108 270 128" fill="none" stroke="var(--accent)" strokeWidth="1" strokeDasharray="3 4" opacity="0.65" />
          <line x1="16" y1="104" x2="424" y2="104" stroke="var(--wire-stroke)" strokeWidth="1" opacity="0.6" />
          {[
            [82, 24, 0],
            [156, 32, 1.2],
            [204, 18, 2.4],
            [292, 22, 0.6],
            [338, 36, 1.8],
            [396, 20, 3.1],
            [118, 52, 2.0],
          ].map(([x, y, d], i) => (
            <circle key={i} cx={x} cy={y} r="1.4" fill="var(--text)" className="animate-snow-fall" style={{ animationDelay: `${d}s` }} />
          ))}
        </g>
      )}

      {/* 2. VASARIS – Buriniai laivai po žemu auksiniu mėnuliu ir kalvų siluetu (Daymark stilius) */}
      {m === 2 && (
        <g>
          {[[54, 24], [116, 16], [178, 30], [344, 20], [398, 32]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="1.2" fill="var(--text)" className="animate-star-twinkle" style={{ animationDelay: `${i * 0.6}s` }} />
          ))}
          <circle cx="288" cy="48" r="42" fill={`url(#${glowId})`} className="animate-pulse-glow" />
          <circle cx="288" cy="48" r="12" fill="var(--accent)" />
          {/* Tolimos kalvos */}
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              d={`M14 ${84 + i * 3} Q95 ${56 + i * 7} 186 ${78 + i * 3} T358 ${66 + i * 5} T428 ${84 + i * 2}`}
              fill="none"
              stroke="var(--wire-stroke)"
              strokeWidth="0.85"
              opacity={0.46 - i * 0.1}
            />
          ))}
          {/* Vandens linija ir bangos */}
          <line x1="14" y1="90" x2="426" y2="90" stroke="var(--wire-stroke)" strokeWidth="0.95" opacity="0.7" />
          {[0, 1, 2, 3].map((r) => (
            <path
              key={r}
              d={`M18 ${98 + r * 8} Q88 ${93 + r * 8} 158 ${98 + r * 8} T298 ${98 + r * 8} T422 ${98 + r * 8}`}
              fill="none"
              stroke="var(--wire-stroke)"
              strokeWidth="0.8"
              opacity={0.5 - r * 0.09}
              className="animate-wave-drift"
              style={{ animationDelay: `${r * 0.8}s` }}
            />
          ))}
          {/* Mėnulio atspindys vandenyje */}
          <line x1="274" y1="96" x2="302" y2="96" stroke="var(--accent)" strokeWidth="1.2" opacity="0.65" />
          <line x1="278" y1="104" x2="298" y2="104" stroke="var(--accent)" strokeWidth="1" opacity="0.45" />
          <line x1="283" y1="112" x2="293" y2="112" stroke="var(--accent)" strokeWidth="0.9" opacity="0.3" />
          {/* Du buriniai laivai */}
          <g transform="translate(132, 62)" className="animate-sail-bob">
            <path d="M0 28 L34 28 L29 33 L5 33 Z" fill="var(--wire-fill)" stroke="var(--wire-stroke)" strokeWidth="1.1" />
            <line x1="17" y1="28" x2="17" y2="2" stroke="var(--wire-stroke)" strokeWidth="1.1" />
            <path d="M17 4 L30 24 L17 24 Z" fill="var(--accent)" fillOpacity="0.16" stroke="var(--wire-stroke)" strokeWidth="1" />
            <path d="M15 9 L5 24 L15 24 Z" fill="none" stroke="var(--wire-stroke)" strokeWidth="0.9" />
          </g>
          <g transform="translate(216, 70) scale(0.72)" className="animate-sail-bob" style={{ animationDelay: '1.3s' }}>
            <path d="M0 28 L32 28 L27 33 L5 33 Z" fill="var(--wire-fill)" stroke="var(--wire-stroke)" strokeWidth="1.1" />
            <line x1="16" y1="28" x2="16" y2="3" stroke="var(--wire-stroke)" strokeWidth="1.1" />
            <path d="M16 5 L28 24 L16 24 Z" fill="none" stroke="var(--accent)" strokeWidth="1" opacity="0.85" />
          </g>
        </g>
      )}

      {/* 3. KOVAS – Tirpstantis upės vingis, grįžtantys paukščiai ir kylanti saulė */}
      {m === 3 && (
        <g>
          <circle cx="220" cy="56" r="44" fill={`url(#${glowId})`} className="animate-pulse-glow" />
          <path d="M204 72 A16 16 0 0 1 236 72" fill="var(--accent)" opacity="0.92" />
          <line x1="16" y1="72" x2="424" y2="72" stroke="var(--wire-stroke)" strokeWidth="0.9" opacity="0.65" />
          {/* Kylančios pavasario kalvos */}
          <path d="M16 72 Q96 42 178 72" fill="none" stroke="var(--wire-stroke)" strokeWidth="0.95" opacity="0.65" />
          <path d="M254 72 Q338 38 424 72" fill="none" stroke="var(--wire-stroke)" strokeWidth="0.95" opacity="0.65" />
          {/* Vingiuojanti upė link žiūrovo */}
          <path d="M214 72 Q196 90 228 102 T184 128" fill="none" stroke="var(--accent)" strokeWidth="1.35" opacity="0.82" />
          <path d="M226 72 Q212 90 248 102 T228 128" fill="none" stroke="var(--wire-stroke)" strokeWidth="1.1" opacity="0.72" />
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M24 ${88 + i * 14} Q110 ${82 + i * 12} 174 ${92 + i * 11}`} fill="none" stroke="var(--wire-stroke-dim)" strokeWidth="0.85" />
          ))}
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M264 ${90 + i * 14} Q342 ${82 + i * 12} 418 ${94 + i * 11}`} fill="none" stroke="var(--wire-stroke-dim)" strokeWidth="0.85" />
          ))}
          {/* Skrendantys paukščiai */}
          <g className="animate-float-slow" stroke="var(--text)" fill="none" strokeWidth="1.15" strokeLinecap="round">
            <path d="M124 34 Q130 28 136 34 Q142 28 148 34" />
            <path d="M154 24 Q159 19 164 24 Q169 19 174 24" opacity="0.75" />
            <path d="M294 30 Q299 25 304 30 Q309 25 314 30" opacity="0.8" />
          </g>
        </g>
      )}

      {/* 4. BALANDIS – Perspektyvinis šviesos portalas ir keliautojas (Daymark stilius) */}
      {m === 4 && (
        <g>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <rect
              key={i}
              x={100 + i * 16}
              y={10 + i * 7}
              width={240 - i * 32}
              height={110 - i * 10}
              fill="none"
              stroke="var(--wire-stroke)"
              strokeWidth={i === 6 ? 1.15 : 0.78}
              opacity={0.14 + i * 0.1}
            />
          ))}
          <circle cx="220" cy="50" r="36" fill={`url(#${glowId})`} className="animate-pulse-glow" />
          <circle cx="220" cy="50" r="8.5" fill="var(--accent)" />
          {[0, 1, 2, 3, 4, 5].map((r) => {
            const y = 80 + r * 8;
            return (
              <path
                key={r}
                d={`M18 ${y} Q82 ${y - 24 + r * 3} 152 ${y - 6} T220 ${y - 2} T290 ${y - 10} T422 ${y}`}
                fill="none"
                stroke="var(--wire-stroke)"
                strokeWidth="0.8"
                opacity={0.56 - r * 0.06}
              />
            );
          })}
          <path d="M196 130 L212 82 L228 82 L244 130 Z" fill="var(--accent)" opacity="0.11" />
          <g transform="translate(217, 77)" className="animate-float-slow">
            <circle cx="3" cy="2" r="2.2" fill="var(--text)" />
            <path d="M3 5 L2.5 11.5 L0.5 17 M2.5 11.5 L5 17" stroke="var(--text)" strokeWidth="1.5" fill="none" strokeLinecap="round" />
          </g>
        </g>
      )}

      {/* 5. GEGUŽĖ – Žydinčios kalvų bangos, ryto diskas ir švelnūs debesys */}
      {m === 5 && (
        <g>
          <circle cx="152" cy="40" r="42" fill={`url(#${glowId})`} className="animate-pulse-glow" />
          <circle cx="152" cy="40" r="10.5" fill="var(--accent)" />
          <circle cx="152" cy="40" r="20" fill="none" stroke="var(--accent)" strokeWidth="0.7" strokeDasharray="3 4" opacity="0.55" />
          <g className="animate-wave-drift" stroke="var(--wire-stroke)" fill="none" strokeWidth="0.9" opacity="0.55">
            <path d="M254 34 Q266 24 282 30 Q296 22 310 34 Z" />
            <path d="M332 46 Q342 38 354 43 Q364 37 374 46 Z" />
          </g>
          {[0, 1, 2, 3, 4, 5, 6].map((r) => (
            <path
              key={r}
              d={`M14 ${78 + r * 8} Q102 ${54 + r * 6} 214 ${78 + r * 7} T426 ${74 + r * 7}`}
              fill="none"
              stroke={r === 1 ? 'var(--accent)' : 'var(--wire-stroke)'}
              strokeWidth={r === 1 ? '1.1' : '0.82'}
              opacity={r === 1 ? 0.55 : 0.62 - r * 0.06}
            />
          ))}
        </g>
      )}

      {/* 6. BIRŽELIS – Joninių nakties laužas prie ežero ir atspindžiai */}
      {m === 6 && (
        <g>
          {[[48, 22], [108, 36], [176, 18], [268, 24], [340, 16], [398, 34]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="1.3" fill="var(--text)" className="animate-star-twinkle" style={{ animationDelay: `${i * 0.5}s` }} />
          ))}
          <path d="M16 84 Q120 58 220 76 T424 80" fill="none" stroke="var(--wire-stroke)" strokeWidth="0.9" opacity="0.5" />
          <line x1="16" y1="88" x2="424" y2="88" stroke="var(--wire-stroke)" strokeWidth="0.95" opacity="0.7" />
          {/* Laužas krante */}
          <circle cx="220" cy="70" r="38" fill={`url(#${glowId})`} className="animate-pulse-glow" />
          <g transform="translate(220, 86)">
            <line x1="-14" y1="2" x2="12" y2="-4" stroke="var(--wire-stroke)" strokeWidth="1.6" strokeLinecap="round" />
            <line x1="14" y1="2" x2="-12" y2="-4" stroke="var(--wire-stroke)" strokeWidth="1.6" strokeLinecap="round" />
            <g className="animate-campfire">
              <path d="M0 -28 Q11 -14 7 -2 Q0 2 -7 -2 Q-11 -14 0 -28 Z" fill="var(--accent)" opacity="0.88" />
              <path d="M0 -18 Q5 -10 3 -3 Q0 -1 -3 -3 Q-5 -10 0 -18 Z" fill="#ffffff" opacity="0.55" />
            </g>
          </g>
          {/* Atspindžiai ežere */}
          {[0, 1, 2].map((i) => (
            <line key={i} x1={204 + i * 5} y1={96 + i * 8} x2={236 - i * 5} y2={96 + i * 8} stroke="var(--accent)" strokeWidth="1.2" opacity={0.68 - i * 0.18} className="animate-wave-drift" />
          ))}
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M24 ${100 + i * 10} Q130 ${96 + i * 10} 220 ${100 + i * 10} T416 ${100 + i * 10}`} fill="none" stroke="var(--wire-stroke-dim)" strokeWidth="0.8" />
          ))}
        </g>
      )}

      {/* 7. LIEPA – Pajūrio tiltelis, auksinis saulėlydis ir ramios jūros bangos */}
      {m === 7 && (
        <g>
          <circle cx="220" cy="54" r="46" fill={`url(#${glowId})`} className="animate-pulse-glow" />
          <circle cx="220" cy="54" r="15" fill="var(--accent)" />
          <line x1="16" y1="74" x2="424" y2="74" stroke="var(--wire-stroke)" strokeWidth="1" opacity="0.7" />
          {/* Medinis pajūrio tiltelis dešinėje */}
          <g stroke="var(--wire-stroke)" fill="none" strokeWidth="1.05" opacity="0.82">
            <line x1="274" y1="80" x2="424" y2="80" />
            <line x1="274" y1="86" x2="424" y2="86" />
            {[286, 314, 342, 370, 398].map((x) => (
              <g key={x}>
                <line x1={x} y1="74" x2={x} y2="104" />
                <line x1={x} y1="74" x2={x + 14} y2="74" opacity="0.5" />
              </g>
            ))}
          </g>
          {/* Jūros bangos */}
          {[0, 1, 2, 3].map((i) => (
            <path
              key={i}
              d={`M18 ${86 + i * 10} Q108 ${80 + i * 10} 214 ${86 + i * 10} T422 ${86 + i * 10}`}
              fill="none"
              stroke={i === 0 ? 'var(--accent)' : 'var(--wire-stroke)'}
              strokeWidth="0.9"
              opacity={i === 0 ? 0.55 : 0.56 - i * 0.1}
              className="animate-wave-drift"
              style={{ animationDelay: `${i * 0.7}s` }}
            />
          ))}
        </g>
      )}

      {/* 8. RUGPJŪTIS – Perseidų žvaigždžių lietus virš naktinių kalnų */}
      {m === 8 && (
        <g>
          {[[44, 24], [96, 42], [156, 18], [218, 34], [282, 20], [346, 38], [404, 22], [130, 56], [312, 52]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 1.5 : 1.1} fill="var(--text)" className="animate-star-twinkle" style={{ animationDelay: `${i * 0.45}s` }} />
          ))}
          {/* Trys krintančios žvaigždės */}
          <line x1="176" y1="16" x2="210" y2="4" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" className="animate-shooting-star" />
          <line x1="334" y1="22" x2="368" y2="10" stroke="var(--accent)" strokeWidth="1.3" strokeLinecap="round" className="animate-shooting-star" style={{ animationDelay: '2.4s' }} />
          <line x1="256" y1="30" x2="284" y2="18" stroke="var(--text)" strokeWidth="1.1" strokeLinecap="round" className="animate-shooting-star" style={{ animationDelay: '4.6s' }} />
          {/* Pusmėnulis */}
          <circle cx="76" cy="36" r="24" fill={`url(#${glowId})`} className="animate-pulse-glow" />
          <path d="M80 26 A10 10 0 1 0 80 46 A7.5 7.5 0 1 1 80 26 Z" fill="var(--accent)" />
          {/* Tamsūs topografiniai kalnai apačioje */}
          {[0, 1, 2, 3, 4].map((r) => (
            <path
              key={r}
              d={`M12 ${96 + r * 7} L96 ${68 + r * 7} L172 ${90 + r * 6} L256 ${58 + r * 8} L342 ${86 + r * 6} L428 ${72 + r * 7}`}
              fill="none"
              stroke="var(--wire-stroke)"
              strokeWidth={r === 0 ? '1.15' : '0.8'}
              opacity={0.72 - r * 0.12}
            />
          ))}
        </g>
      )}

      {/* 9. RUGSĖJIS – Kalnų trobelė su auksiniu langu tarp rudens kalvų */}
      {m === 9 && (
        <g>
          <circle cx="152" cy="40" r="36" fill={`url(#${glowId})`} className="animate-pulse-glow" />
          <circle cx="152" cy="40" r="9" fill="var(--accent)" />
          {[0, 1, 2, 3, 4, 5].map((r) => (
            <path
              key={r}
              d={`M16 ${78 + r * 8} Q116 ${48 + r * 6} 222 ${76 + r * 6} T424 ${72 + r * 7}`}
              fill="none"
              stroke="var(--wire-stroke)"
              strokeWidth="0.85"
              opacity={0.64 - r * 0.08}
            />
          ))}
          <g transform="translate(278, 56)">
            <path d="M0 19 L20 2 L40 19 Z" fill="var(--wire-fill)" stroke="var(--wire-stroke)" strokeWidth="1.15" />
            <rect x="6" y="19" width="28" height="18" fill="var(--wire-fill)" stroke="var(--wire-stroke)" strokeWidth="1.15" />
            <rect x="15" y="24" width="10" height="8" fill="var(--accent)" opacity="0.95" />
            <path d="M29 6 Q33 0 30 -6" fill="none" stroke="var(--wire-stroke)" strokeWidth="0.9" opacity="0.65" className="animate-float-slow" />
          </g>
        </g>
      )}

      {/* 10. SPALIS – Rūko slėnis su arkiniu tiltu, žibintu ir krentančiais lapais */}
      {m === 10 && (
        <g>
          <circle cx="220" cy="54" r="34" fill={`url(#${glowId})`} className="animate-pulse-glow" />
          {/* Rūko juostos */}
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              d={`M22 ${48 + i * 16} Q130 ${40 + i * 15} 230 ${48 + i * 16} T418 ${46 + i * 16}`}
              fill="none"
              stroke="var(--wire-stroke-dim)"
              strokeWidth="1"
              className="animate-wave-drift"
              style={{ animationDelay: `${i * 1.1}s` }}
            />
          ))}
          {/* Arkinis tiltas */}
          <path d="M44 96 L396 96" stroke="var(--wire-stroke)" strokeWidth="1.2" />
          <path d="M96 96 Q158 58 220 96 Q282 58 344 96" fill="none" stroke="var(--wire-stroke)" strokeWidth="1.1" />
          <line x1="220" y1="68" x2="220" y2="96" stroke="var(--wire-stroke)" strokeWidth="1.1" />
          <circle cx="220" cy="64" r="3.5" fill="var(--accent)" />
          <line x1="20" y1="108" x2="420" y2="108" stroke="var(--wire-stroke)" strokeWidth="0.85" opacity="0.5" />
          {/* Krentantys lapai */}
          {[
            [92, 24, 0],
            [176, 18, 1.5],
            [274, 22, 2.8],
            [356, 26, 0.9],
          ].map(([x, y, d], i) => (
            <ellipse key={i} cx={x} cy={y} rx="3.2" ry="1.6" fill="var(--accent)" opacity="0.75" className="animate-leaf-drift" style={{ animationDelay: `${d}s` }} />
          ))}
        </g>
      )}

      {/* 11. LAPKRITIS – Švyturys ant uolos su besisukančiu spinduliu */}
      {m === 11 && (
        <g>
          {/* Švyturio spindulys */}
          <path d="M126 36 L422 14 L422 64 Z" fill={`url(#${rayId})`} className="animate-lighthouse" />
          <circle cx="126" cy="36" r="24" fill={`url(#${glowId})`} className="animate-pulse-glow" />
          {/* Uola ir švyturio bokštas */}
          <path d="M36 106 L86 84 L156 84 L194 106 Z" fill="var(--wire-fill)" stroke="var(--wire-stroke)" strokeWidth="1.1" />
          <path d="M114 84 L119 42 L133 42 L138 84 Z" fill="var(--wire-fill)" stroke="var(--wire-stroke)" strokeWidth="1.2" />
          <rect x="117" y="33" width="18" height="9" fill="var(--wire-fill)" stroke="var(--accent)" strokeWidth="1.1" />
          <path d="M115 33 L126 24 L137 33 Z" fill="var(--wire-fill)" stroke="var(--wire-stroke)" strokeWidth="1" />
          <circle cx="126" cy="37" r="3.4" fill="var(--accent)" />
          {/* Tamsios jūros bangos */}
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              d={`M16 ${104 + i * 9} Q116 ${98 + i * 9} 226 ${104 + i * 9} T424 ${104 + i * 9}`}
              fill="none"
              stroke="var(--wire-stroke)"
              strokeWidth="0.9"
              opacity={0.62 - i * 0.14}
              className="animate-wave-drift"
              style={{ animationDelay: `${i * 0.9}s` }}
            />
          ))}
        </g>
      )}

      {/* 12. GRUODIS – Šiaurinė žvaigždė virš kalnų viršūnės ir tylus sniegas */}
      {m === 12 && (
        <g>
          <circle cx="220" cy="34" r="42" fill={`url(#${glowId})`} className="animate-pulse-glow" />
          {/* 4 spindulių Šiaurinė žvaigždė */}
          <g transform="translate(220, 34)">
            <path d="M0 -15 L2.5 -2.5 L15 0 L2.5 2.5 L0 15 L-2.5 2.5 L-15 0 L-2.5 -2.5 Z" fill="var(--accent)" />
            <circle r="3.2" fill="#ffffff" opacity="0.7" />
          </g>
          <line x1="220" y1="48" x2="220" y2="74" stroke="var(--accent)" strokeWidth="1" strokeDasharray="2 3" opacity="0.6" />
          {/* Snieguotos viršūnės */}
          {[0, 1, 2, 3].map((r) => (
            <path
              key={r}
              d={`M16 ${112 + r * 5} L112 ${80 + r * 6} L168 ${94 + r * 5} L220 ${64 + r * 7} L276 ${94 + r * 5} L336 ${76 + r * 6} L424 ${112 + r * 5}`}
              fill="none"
              stroke={r === 0 ? 'var(--wire-stroke)' : 'var(--wire-stroke-dim)'}
              strokeWidth={r === 0 ? '1.2' : '0.85'}
            />
          ))}
          {[
            [68, 22, 0],
            [134, 34, 1.3],
            [182, 18, 2.5],
            [268, 24, 0.7],
            [324, 32, 1.9],
            [386, 20, 3.0],
          ].map(([x, y, d], i) => (
            <circle key={i} cx={x} cy={y} r="1.4" fill="var(--text)" className="animate-snow-fall" style={{ animationDelay: `${d}s` }} />
          ))}
        </g>
      )}
    </svg>
  );
}
