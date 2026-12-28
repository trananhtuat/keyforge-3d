import { Radio, Waves, Sparkles, Shield, Gem, ChevronDown } from 'lucide-react';
import { mechanicalSoundEngine } from '../../audio/mechanicalSoundEngine';
import {
  COLORWAYS,
  SWITCH_STEM_COLORS,
  type CaseMaterialId,
  type ColorwayId,
  type RgbModeId,
  type SwitchTypeId,
  useKeyboardStore,
} from '../../store/useKeyboardStore';

const COLORWAY_LIST: ColorwayId[] = ['cyber-emerald', 'steel-carbon', 'retro-90s'];

const CASE_MATERIALS: { id: CaseMaterialId; label: string; icon: typeof Shield }[] = [
  { id: 'aluminum', label: 'Aluminum', icon: Shield },
  { id: 'polycarbonate', label: 'Polycarbonate', icon: Gem },
];

const SWITCH_PROFILES: { id: SwitchTypeId; label: string }[] = [
  { id: 'thocky', label: 'Thocky' },
  { id: 'creamy', label: 'Creamy' },
  { id: 'clicky', label: 'Clicky' },
];

const RGB_MODES: { id: RgbModeId; label: string; icon: typeof Radio }[] = [
  { id: 'ripple', label: 'Ripple', icon: Radio },
  { id: 'wave', label: 'Wave', icon: Waves },
  { id: 'reactive', label: 'Reactive', icon: Sparkles },
];

interface CustomizationDockProps {
  onScrollToExploded: () => void;
}

/**
 * Compact floating Glassmorphism customization dock giving instant control over:
 * - 3 Keycap Colorways (Cyber Emerald, Steel Carbon, Retro 90s)
 * - 2 Case Materials (Anodized Aluminum, Frosted Polycarbonate RGB)
 * - 3 Switch Acoustic Profiles (Thocky, Creamy, Clicky)
 * - 3 RGB Lighting Modes (Ripple, Wave, Reactive)
 */
export function CustomizationDock({ onScrollToExploded }: CustomizationDockProps) {
  const colorway = useKeyboardStore((s) => s.colorway);
  const setColorway = useKeyboardStore((s) => s.setColorway);
  const caseMaterial = useKeyboardStore((s) => s.caseMaterial);
  const setCaseMaterial = useKeyboardStore((s) => s.setCaseMaterial);
  const switchType = useKeyboardStore((s) => s.switchType);
  const setSwitchType = useKeyboardStore((s) => s.setSwitchType);
  const rgbMode = useKeyboardStore((s) => s.rgbMode);
  const setRgbMode = useKeyboardStore((s) => s.setRgbMode);
  const isExplodedView = useKeyboardStore((s) => s.isExplodedView);

  const handleSelectSwitch = (
    e: React.MouseEvent<HTMLButtonElement>,
    profile: SwitchTypeId
  ) => {
    e.currentTarget.blur();
    setSwitchType(profile);
    if (useKeyboardStore.getState().soundEnabled) {
      mechanicalSoundEngine.playKeyDown(profile, { id: 'KeyG', width: 1 });
    }
  };

  return (
    <footer className="pointer-events-none fixed inset-x-0 bottom-4 z-30 flex flex-col items-center gap-2 px-3 sm:px-6">
      {/* Subtle Scroll Prompt (only in Hero Typing Mode) */}
      {!isExplodedView && (
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onScrollToExploded();
          }}
          className="pointer-events-auto group flex items-center gap-1.5 rounded-full border border-white/8 bg-[#0B0F17]/65 px-3 py-1 font-mono-tech text-[10px] tracking-[0.16em] text-slate-400 uppercase backdrop-blur-md transition-all hover:border-emerald-400/35 hover:text-emerald-300 cursor-pointer"
        >
          <span>Scroll down for 5-Layer Exploded View</span>
          <ChevronDown className="h-3 w-3 transition-transform group-hover:translate-y-0.5" />
        </button>
      )}

      {/* Compact Glassmorphism Customization Dock */}
      <div
        aria-label="Keyboard Customization Dock"
        className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-x-3 gap-y-1.5 rounded-2xl border border-white/10 bg-[#0B0F17]/84 px-3 py-2 backdrop-blur-md shadow-[0_12px_36px_rgba(0,0,0,0.55)] xl:rounded-full xl:px-4"
      >
        {/* 1. Keycap Colorway (3 Palettes) */}
        <div role="group" aria-label="Keycap Colorway" className="flex items-center gap-1">
          <span className="hidden pr-1 font-mono-tech text-[10px] font-medium tracking-[0.14em] text-slate-400 uppercase 2xl:inline">
            Keycaps
          </span>
          {COLORWAY_LIST.map((id) => {
            const palette = COLORWAYS[id];
            const active = colorway === id;
            return (
              <button
                key={id}
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setColorway(id);
                }}
                className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-white/14 text-white ring-1 ring-white/25'
                    : 'text-slate-300 hover:bg-white/6 hover:text-white'
                }`}
              >
                <span className="flex items-center overflow-hidden rounded-full ring-1 ring-white/20">
                  <span
                    className="h-2.5 w-2"
                    style={{ backgroundColor: palette.swatchPrimary }}
                  />
                  <span
                    className="h-2.5 w-2"
                    style={{ backgroundColor: palette.swatchAccent }}
                  />
                </span>
                <span>{palette.name}</span>
              </button>
            );
          })}
        </div>

        <span className="hidden h-4 w-px bg-white/10 lg:inline-block" />

        {/* 2. Case Material (Aluminum vs Frosted Polycarbonate) */}
        <div role="group" aria-label="Case Material" className="flex items-center gap-1">
          <span className="hidden pr-1 font-mono-tech text-[10px] font-medium tracking-[0.14em] text-slate-400 uppercase 2xl:inline">
            Case
          </span>
          {CASE_MATERIALS.map(({ id, label, icon: Icon }) => {
            const active = caseMaterial === id;
            return (
              <button
                key={id}
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setCaseMaterial(id);
                }}
                className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-indigo-500/20 text-indigo-200 ring-1 ring-indigo-400/45 shadow-[0_0_14px_rgba(99,102,241,0.22)]'
                    : 'text-slate-300 hover:bg-white/6 hover:text-white'
                }`}
              >
                <Icon className="h-3 w-3" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <span className="hidden h-4 w-px bg-white/10 lg:inline-block" />

        {/* 3. Switch Sound Profile */}
        <div role="group" aria-label="Switch Sound Profile" className="flex items-center gap-1">
          <span className="hidden pr-1 font-mono-tech text-[10px] font-medium tracking-[0.14em] text-slate-400 uppercase 2xl:inline">
            Switch
          </span>
          {SWITCH_PROFILES.map(({ id, label }) => {
            const active = switchType === id;
            return (
              <button
                key={id}
                type="button"
                onClick={(e) => handleSelectSwitch(e, id)}
                className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-white/14 text-white ring-1 ring-white/25'
                    : 'text-slate-300 hover:bg-white/6 hover:text-white'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor: SWITCH_STEM_COLORS[id],
                    boxShadow: active ? `0 0 8px ${SWITCH_STEM_COLORS[id]}` : 'none',
                  }}
                />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <span className="hidden h-4 w-px bg-white/10 lg:inline-block" />

        {/* 4. RGB Lighting Mode */}
        <div role="group" aria-label="RGB Lighting Mode" className="flex items-center gap-1">
          <span className="hidden pr-1 font-mono-tech text-[10px] font-medium tracking-[0.14em] text-slate-400 uppercase 2xl:inline">
            RGB
          </span>
          {RGB_MODES.map(({ id, label, icon: Icon }) => {
            const active = rgbMode === id;
            return (
              <button
                key={id}
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setRgbMode(id);
                }}
                className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/45 shadow-[0_0_14px_rgba(16,185,129,0.22)]'
                    : 'text-slate-300 hover:bg-white/6 hover:text-white'
                }`}
              >
                <Icon className="h-3 w-3" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </footer>
  );
}
