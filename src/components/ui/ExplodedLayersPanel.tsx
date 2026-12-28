import { Eye, EyeOff, ArrowUp, RotateCcw } from 'lucide-react';
import { type LayerId, useKeyboardStore } from '../../store/useKeyboardStore';

interface LayerMeta {
  id: LayerId;
  index: string;
  title: string;
  subtitle: string;
  accent: string;
}

const STAGE_LABELS: Record<1 | 2 | 3, { tag: string; headline: string; caption: string }> = {
  1: {
    tag: 'STAGE 01 / 03',
    headline: 'Chassis & Acoustic Base',
    caption: '6° ergonomic CNC shell paired with brass weight and Poron acoustic case foam.',
  },
  2: {
    tag: 'STAGE 02 / 03',
    headline: 'Hot-Swap PCB & Switch Matrix',
    caption: 'Matte FR4 circuit board with 67 south-facing SMD LEDs and brushed switch plate.',
  },
  3: {
    tag: 'STAGE 03 / 03',
    headline: 'Complete 5-Layer Architecture',
    caption: 'Toggle any hardware layer below or drag freely to inspect every internal detail.',
  },
};

interface ExplodedLayersPanelProps {
  onBackToTyping: () => void;
}

/**
 * Tidy HUD Callouts & Quick Layer Toggle panel shown during Scroll-Driven Exploded View.
 * Positioned along the right margin with an optional slim stage callout on the left
 * so the separated 5-layer 3D keyboard remains completely unobstructed in the center.
 */
export function ExplodedLayersPanel({ onBackToTyping }: ExplodedLayersPanelProps) {
  const isExplodedView = useKeyboardStore((s) => s.isExplodedView);
  const explodeStage = useKeyboardStore((s) => s.explodeStage);
  const caseMaterial = useKeyboardStore((s) => s.caseMaterial);
  const layerVisibility = useKeyboardStore((s) => s.layerVisibility);
  const toggleLayerVisibility = useKeyboardStore((s) => s.toggleLayerVisibility);
  const showAllLayers = useKeyboardStore((s) => s.showAllLayers);

  if (!isExplodedView) return null;

  const layers: LayerMeta[] = [
    {
      id: 'keycaps',
      index: '05',
      title: 'PBT Keycaps',
      subtitle: '67 Sculpted ANSI 65% Caps',
      accent: '#10B981',
    },
    {
      id: 'switches',
      index: '04',
      title: 'Custom Switches',
      subtitle: '67 Instanced MX Stems & Stabs',
      accent: '#EF4444',
    },
    {
      id: 'plate',
      index: '03',
      title: 'Acoustic Switch Plate',
      subtitle: 'Brushed Metal · 67 Cutouts',
      accent: '#CBD5E1',
    },
    {
      id: 'pcb',
      index: '02',
      title: 'Hot-Swap RGB PCB',
      subtitle: 'Matte FR4 · 67 SMD LEDs & Foam',
      accent: '#6366F1',
    },
    {
      id: 'bottomCase',
      index: '01',
      title: caseMaterial === 'polycarbonate' ? 'Frosted Polycarbonate Case' : 'CNC Aluminum Case',
      subtitle: '6° Ergonomic Frame & Brass Weight',
      accent: '#D4AF37',
    },
  ];

  const hiddenCount = layers.filter((l) => !layerVisibility[l.id]).length;
  const activeStage = explodeStage === 0 ? STAGE_LABELS[1] : STAGE_LABELS[explodeStage];

  return (
    <>
      {/* Left-Edge Compact Scroll Chapter Narrative */}
      <aside
        aria-label="Exploded View Stage"
        className="pointer-events-none fixed left-6 top-1/2 z-20 hidden w-[236px] -translate-y-1/2 flex-col gap-3 rounded-2xl border border-white/10 bg-[#0B0F17]/72 p-4 backdrop-blur-md lg:flex"
      >
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#10B981]" />
          <span className="font-mono-tech text-[10px] font-semibold tracking-[0.2em] text-emerald-300 uppercase">
            {activeStage.tag}
          </span>
        </div>

        <h2 className="text-sm font-semibold tracking-tight text-slate-100">
          {activeStage.headline}
        </h2>
        <p className="text-xs leading-relaxed text-slate-400">{activeStage.caption}</p>

        {/* Minimal 3-step vertical scroll progress dots */}
        <div className="mt-1 flex items-center gap-1.5">
          {([1, 2, 3] as const).map((step) => (
            <span
              key={step}
              className={`h-1 rounded-full transition-all duration-300 ${
                explodeStage >= step
                  ? 'w-7 bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.5)]'
                  : 'w-3 bg-white/15'
              }`}
            />
          ))}
        </div>
      </aside>

      {/* Right-Edge 5-Layer Callouts & Per-Layer Quick Toggle Panel */}
      <aside
        aria-label="5-Layer Hardware Controls"
        className="pointer-events-auto fixed right-4 top-1/2 z-20 flex w-[254px] -translate-y-1/2 flex-col gap-2 rounded-2xl border border-white/10 bg-[#0B0F17]/82 p-3.5 backdrop-blur-md shadow-[0_14px_40px_rgba(0,0,0,0.55)] sm:right-6 sm:w-[272px]"
      >
        <div className="flex items-center justify-between border-b border-white/8 pb-2">
          <span className="font-mono-tech text-[10px] font-semibold tracking-[0.18em] text-slate-300 uppercase">
            5-Layer Exploded HUD
          </span>
          {hiddenCount > 0 && (
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                showAllLayers();
              }}
              className="flex items-center gap-1 rounded-full bg-white/8 px-2 py-0.5 font-mono-tech text-[10px] text-emerald-300 transition-colors hover:bg-white/14 cursor-pointer"
            >
              <RotateCcw className="h-2.5 w-2.5" />
              <span>Show All</span>
            </button>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          {layers.map((layer) => {
            const isVisible = layerVisibility[layer.id];
            return (
              <div
                key={layer.id}
                className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 transition-all ${
                  isVisible
                    ? 'border-white/10 bg-white/[0.04]'
                    : 'border-white/5 bg-black/25 opacity-55'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="h-6 w-[3px] shrink-0 rounded-full transition-opacity"
                    style={{
                      backgroundColor: layer.accent,
                      opacity: isVisible ? 1 : 0.3,
                    }}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono-tech text-[10px] text-slate-500">
                        {layer.index}
                      </span>
                      <span className="truncate text-xs font-medium text-slate-100">
                        {layer.title}
                      </span>
                    </div>
                    <div className="truncate text-[10px] text-slate-400">
                      {layer.subtitle}
                    </div>
                  </div>
                </div>

                {/* Instant Quick Layer Visibility Toggle */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    toggleLayerVisibility(layer.id);
                  }}
                  aria-pressed={isVisible}
                  aria-label={`Toggle ${layer.title}`}
                  title={isVisible ? `Hide ${layer.title}` : `Show ${layer.title}`}
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-all cursor-pointer ${
                    isVisible
                      ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                      : 'border-white/10 bg-white/5 text-slate-500 hover:bg-white/10 hover:text-slate-300'
                  }`}
                >
                  {isVisible ? (
                    <Eye className="h-3.5 w-3.5" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onBackToTyping();
          }}
          className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3 py-2 text-xs font-medium text-emerald-200 transition-all hover:bg-emerald-500/25 cursor-pointer"
        >
          <ArrowUp className="h-3.5 w-3.5" />
          <span>Back to Typing Mode</span>
        </button>
      </aside>
    </>
  );
}
