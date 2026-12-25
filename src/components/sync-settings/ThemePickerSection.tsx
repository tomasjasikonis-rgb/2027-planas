import { Check, Moon, Palette, Sun } from 'lucide-react';
import { ColorMode, ThemeId } from '../../types';
import { THEMES } from '../../lib/storage';

interface ThemePickerSectionProps {
  theme: ThemeId;
  onSelectTheme: (t: ThemeId) => void;
  colorMode: ColorMode;
  onChangeColorMode: (m: ColorMode) => void;
}

export function ThemePickerSection({
  theme,
  onSelectTheme,
  colorMode,
  onChangeColorMode,
}: ThemePickerSectionProps) {
  return (
    <section className="space-y-3.5 pt-4 border-t" style={{ borderColor: 'var(--border)' }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold uppercase tracking-wider flex items-center gap-2" style={{ color: 'var(--accent)' }}>
          <Palette className="w-4 h-4" />
          3. Spalvinė tema (10 paletių)
        </h3>
        <div className="inline-flex rounded-xl p-0.5 border gap-0.5" style={{ backgroundColor: 'var(--surface-soft)', borderColor: 'var(--border)' }}>
          <button
            type="button"
            onClick={() => onChangeColorMode('dark')}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
            style={{
              backgroundColor: colorMode === 'dark' ? 'var(--accent)' : 'transparent',
              color: colorMode === 'dark' ? 'var(--accent-contrast)' : 'var(--text-muted)',
            }}
          >
            <Moon className="w-3 h-3" />
            Naktis
          </button>
          <button
            type="button"
            onClick={() => onChangeColorMode('light')}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors"
            style={{
              backgroundColor: colorMode === 'light' ? 'var(--accent)' : 'transparent',
              color: colorMode === 'light' ? 'var(--accent-contrast)' : 'var(--text-muted)',
            }}
          >
            <Sun className="w-3 h-3" />
            Diena
          </button>
        </div>
      </div>

      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
        Kiekviena iš 10 temų turi savo unikalų <strong>Nakties</strong> ir <strong>Dienos</strong> režimą.
      </p>

      <div className="grid grid-cols-2 gap-2.5">
        {THEMES.map((t) => {
          const active = theme === t.id;
          const preview = colorMode === 'dark' ? t.darkPreview : t.lightPreview;
          const swatches = colorMode === 'dark' ? t.darkSwatches : t.lightSwatches;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onSelectTheme(t.id)}
              className="group p-2.5 rounded-2xl border text-left transition-all duration-200 cursor-pointer hover:-translate-y-0.5"
              style={{
                backgroundColor: active ? 'var(--accent-soft)' : 'var(--surface-soft)',
                borderColor: active ? 'var(--accent)' : 'var(--border)',
                boxShadow: active ? '0 0 0 1px var(--accent)' : 'none',
              }}
            >
              <div
                className="h-8 rounded-xl mb-2 px-2 flex items-center justify-between border"
                style={{
                  background: preview,
                  borderColor: colorMode === 'dark' ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.12)',
                }}
              >
                <div className="flex items-center gap-1.5">
                  <span className="h-3 w-7 rounded-md block shadow-sm" style={{ backgroundColor: swatches[1] }} />
                  <span className="h-3 w-7 rounded-md block shadow-sm" style={{ backgroundColor: swatches[2] }} />
                </div>
                {active && (
                  <span
                    className="w-4.5 h-4.5 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: swatches[1], color: colorMode === 'dark' ? '#09101c' : '#ffffff' }}
                  >
                    <Check className="w-2.5 h-2.5" />
                  </span>
                )}
              </div>
              <p className="font-semibold text-xs sm:text-sm leading-tight truncate">{t.name}</p>
              <p className="text-[10.5px] mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
                {t.description}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
