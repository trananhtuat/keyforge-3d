import { create } from 'zustand';

export type ColorwayId = 'cyber-emerald' | 'steel-carbon' | 'retro-90s';
export type CaseMaterialId = 'aluminum' | 'polycarbonate';
export type SwitchTypeId = 'thocky' | 'creamy' | 'clicky';
export type RgbModeId = 'ripple' | 'wave' | 'reactive';
export type LayerId = 'keycaps' | 'switches' | 'plate' | 'pcb' | 'bottomCase';

export interface ColorwayPalette {
  name: string;
  swatchPrimary: string;
  swatchAccent: string;
  alphaBg: string;
  alphaLegend: string;
  modifierBg: string;
  modifierLegend: string;
  accentBg: string;
  accentLegend: string;
  ledPrimary: string;
  ledSecondary: string;
}

export const COLORWAYS: Record<ColorwayId, ColorwayPalette> = {
  'cyber-emerald': {
    name: 'Cyber Emerald',
    swatchPrimary: '#181C24',
    swatchAccent: '#10B981',
    alphaBg: '#181C24',
    alphaLegend: '#E5EDF5',
    modifierBg: '#11141C',
    modifierLegend: '#8C9BB0',
    accentBg: '#10B981',
    accentLegend: '#051510',
    ledPrimary: '#10B981',
    ledSecondary: '#6366F1',
  },
  'steel-carbon': {
    name: 'Steel Carbon',
    swatchPrimary: '#282D37',
    swatchAccent: '#F97316',
    alphaBg: '#272B34',
    alphaLegend: '#E2E8F0',
    modifierBg: '#181B22',
    modifierLegend: '#94A3B8',
    accentBg: '#F97316',
    accentLegend: '#1A0B03',
    ledPrimary: '#F97316',
    ledSecondary: '#FACC15',
  },
  'retro-90s': {
    name: 'Retro 90s',
    swatchPrimary: '#DFD9C9',
    swatchAccent: '#B91C1C',
    alphaBg: '#DFD9C9',
    alphaLegend: '#262930',
    modifierBg: '#9CA1A9',
    modifierLegend: '#1F232A',
    accentBg: '#B91C1C',
    accentLegend: '#F8FAFC',
    ledPrimary: '#F59E0B',
    ledSecondary: '#EF4444',
  },
};

export const SWITCH_STEM_COLORS: Record<SwitchTypeId, string> = {
  thocky: '#EF4444', // Red linear
  creamy: '#F59E0B', // Golden tactile
  clicky: '#38BDF8', // Cyan-blue clicky
};

export type LayerVisibility = Record<LayerId, boolean>;

const DEFAULT_LAYER_VISIBILITY: LayerVisibility = {
  keycaps: true,
  switches: true,
  plate: true,
  pcb: true,
  bottomCase: true,
};

interface KeyboardState {
  colorway: ColorwayId;
  caseMaterial: CaseMaterialId;
  switchType: SwitchTypeId;
  rgbMode: RgbModeId;
  soundEnabled: boolean;
  /** Discrete UI state updated only at scroll thresholds (continuous progress lives in keyboardRuntime) */
  isExplodedView: boolean;
  explodeStage: 0 | 1 | 2 | 3;
  layerVisibility: LayerVisibility;
  setColorway: (colorway: ColorwayId) => void;
  setCaseMaterial: (caseMaterial: CaseMaterialId) => void;
  setSwitchType: (switchType: SwitchTypeId) => void;
  setRgbMode: (rgbMode: RgbModeId) => void;
  setSoundEnabled: (enabled: boolean) => void;
  toggleSound: () => void;
  setScrollExplodeState: (isExplodedView: boolean, explodeStage: 0 | 1 | 2 | 3) => void;
  toggleLayerVisibility: (layer: LayerId) => void;
  showAllLayers: () => void;
}

export const useKeyboardStore = create<KeyboardState>((set) => ({
  colorway: 'cyber-emerald',
  caseMaterial: 'aluminum',
  switchType: 'thocky',
  rgbMode: 'ripple',
  soundEnabled: true,
  isExplodedView: false,
  explodeStage: 0,
  layerVisibility: { ...DEFAULT_LAYER_VISIBILITY },
  setColorway: (colorway) => set({ colorway }),
  setCaseMaterial: (caseMaterial) => set({ caseMaterial }),
  setSwitchType: (switchType) => set({ switchType }),
  setRgbMode: (rgbMode) => set({ rgbMode }),
  setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
  toggleSound: () => set((state) => ({ soundEnabled: !state.soundEnabled })),
  setScrollExplodeState: (isExplodedView, explodeStage) =>
    set((state) => {
      if (state.isExplodedView === isExplodedView && state.explodeStage === explodeStage) {
        return state;
      }
      return { isExplodedView, explodeStage };
    }),
  toggleLayerVisibility: (layer) =>
    set((state) => ({
      layerVisibility: {
        ...state.layerVisibility,
        [layer]: !state.layerVisibility[layer],
      },
    })),
  showAllLayers: () =>
    set({
      layerVisibility: { ...DEFAULT_LAYER_VISIBILITY },
    }),
}));
