export type KeyRole = 'alpha' | 'modifier' | 'accent';

export interface KeySpec {
  id: string;
  label: string;
  subLabel?: string;
  row: number;
  width: number;
  /** Center X coordinate in board units (centered at 0) */
  x: number;
  /** Center Z coordinate in board units (centered at 0) */
  z: number;
  role: KeyRole;
  stabilizer?: boolean;
  /** Optional width of a CNC blocker immediately following this key */
  gapAfter?: number;
}

interface RawKeyDef {
  id: string;
  label: string;
  subLabel?: string;
  width?: number;
  role?: KeyRole;
  stabilizer?: boolean;
  gapAfter?: number;
}

/**
 * Standard 65% ANSI physical metrics (1.0 unit = 19.05mm key pitch).
 * Total key matrix: 16.0u wide x 5.0u deep (67 keys + 0.5u CNC blocker).
 */
export const KEY_PITCH = 1.0;
export const TOTAL_WIDTH_U = 16.0;
export const TOTAL_ROWS = 5;
export const BOARD_TILT_RAD = (6 * Math.PI) / 180;

export const CASE_DIMS = {
  outerWidth: 16.64,
  outerDepth: 5.64,
  innerWidth: 16.08,
  innerDepth: 5.08,
  cornerRadius: 0.24,
  innerRadius: 0.08,
  floorBottomY: -0.34,
  floorTopY: -0.18,
  wallTopY: 0.44,
  /** 0.5u CNC aluminum blocker between Fn and Left Arrow */
  blockerX: 4.75,
  blockerZ: 2.0,
  blockerWidth: 0.48,
  blockerDepth: 1.04,
} as const;

export const HARDWARE_Y = {
  foamCenterY: -0.145,
  foamHeight: 0.05,
  pcbCenterY: -0.075,
  pcbHeight: 0.085,
  ledCenterY: -0.015,
  plateBottomY: 0.14,
  plateHeight: 0.08,
  switchBaseY: 0.22,
  keycapBaseY: 0.43,
} as const;

/** Target vertical offsets (Y) for the 5 layers in Exploded View (kept cleanly above the studio floor) */
export const EXPLODE_OFFSETS = {
  bottomCase: 0.0,
  pcb: 1.05,
  plate: 2.05,
  switches: 3.1,
  keycaps: 4.35,
} as const;

const RAW_ROWS: RawKeyDef[][] = [
  // Row 0 — 15 keys (16u)
  [
    { id: 'Escape', label: 'ESC', role: 'accent' },
    { id: 'Digit1', label: '1', subLabel: '!' },
    { id: 'Digit2', label: '2', subLabel: '@' },
    { id: 'Digit3', label: '3', subLabel: '#' },
    { id: 'Digit4', label: '4', subLabel: '$' },
    { id: 'Digit5', label: '5', subLabel: '%' },
    { id: 'Digit6', label: '6', subLabel: '^' },
    { id: 'Digit7', label: '7', subLabel: '&' },
    { id: 'Digit8', label: '8', subLabel: '*' },
    { id: 'Digit9', label: '9', subLabel: '(' },
    { id: 'Digit0', label: '0', subLabel: ')' },
    { id: 'Minus', label: '-', subLabel: '_' },
    { id: 'Equal', label: '=', subLabel: '+' },
    { id: 'Backspace', label: 'BKSP', width: 2, role: 'modifier', stabilizer: true },
    { id: 'Delete', label: 'DEL', role: 'modifier' },
  ],
  // Row 1 — 15 keys (16u)
  [
    { id: 'Tab', label: 'TAB', width: 1.5, role: 'modifier' },
    { id: 'KeyQ', label: 'Q' },
    { id: 'KeyW', label: 'W' },
    { id: 'KeyE', label: 'E' },
    { id: 'KeyR', label: 'R' },
    { id: 'KeyT', label: 'T' },
    { id: 'KeyY', label: 'Y' },
    { id: 'KeyU', label: 'U' },
    { id: 'KeyI', label: 'I' },
    { id: 'KeyO', label: 'O' },
    { id: 'KeyP', label: 'P' },
    { id: 'BracketLeft', label: '[', subLabel: '{' },
    { id: 'BracketRight', label: ']', subLabel: '}' },
    { id: 'Backslash', label: '\\', subLabel: '|', width: 1.5, role: 'modifier' },
    { id: 'PageUp', label: 'PGUP', role: 'modifier' },
  ],
  // Row 2 — 14 keys (16u)
  [
    { id: 'CapsLock', label: 'CAPS', width: 1.75, role: 'modifier' },
    { id: 'KeyA', label: 'A' },
    { id: 'KeyS', label: 'S' },
    { id: 'KeyD', label: 'D' },
    { id: 'KeyF', label: 'F' },
    { id: 'KeyG', label: 'G' },
    { id: 'KeyH', label: 'H' },
    { id: 'KeyJ', label: 'J' },
    { id: 'KeyK', label: 'K' },
    { id: 'KeyL', label: 'L' },
    { id: 'Semicolon', label: ';', subLabel: ':' },
    { id: 'Quote', label: "'", subLabel: '"' },
    { id: 'Enter', label: 'ENTER', width: 2.25, role: 'accent', stabilizer: true },
    { id: 'PageDown', label: 'PGDN', role: 'modifier' },
  ],
  // Row 3 — 14 keys (16u)
  [
    { id: 'ShiftLeft', label: 'SHIFT', width: 2.25, role: 'modifier', stabilizer: true },
    { id: 'KeyZ', label: 'Z' },
    { id: 'KeyX', label: 'X' },
    { id: 'KeyC', label: 'C' },
    { id: 'KeyV', label: 'V' },
    { id: 'KeyB', label: 'B' },
    { id: 'KeyN', label: 'N' },
    { id: 'KeyM', label: 'M' },
    { id: 'Comma', label: ',', subLabel: '<' },
    { id: 'Period', label: '.', subLabel: '>' },
    { id: 'Slash', label: '/', subLabel: '?' },
    { id: 'ShiftRight', label: 'SHIFT', width: 1.75, role: 'modifier' },
    { id: 'ArrowUp', label: '↑', role: 'accent' },
    { id: 'End', label: 'END', role: 'modifier' },
  ],
  // Row 4 — 9 keys + 0.5u CNC blocker (16u)
  [
    { id: 'ControlLeft', label: 'CTRL', width: 1.25, role: 'modifier' },
    { id: 'MetaLeft', label: 'WIN', width: 1.25, role: 'modifier' },
    { id: 'AltLeft', label: 'ALT', width: 1.25, role: 'modifier' },
    { id: 'Space', label: '', width: 6.25, role: 'alpha', stabilizer: true },
    { id: 'AltRight', label: 'ALT', width: 1.25, role: 'modifier' },
    { id: 'Fn', label: 'FN', width: 1.25, role: 'modifier', gapAfter: 0.5 },
    { id: 'ArrowLeft', label: '←', role: 'accent' },
    { id: 'ArrowDown', label: '↓', role: 'accent' },
    { id: 'ArrowRight', label: '→', role: 'accent' },
  ],
];

function buildKeyboardLayout(): KeySpec[] {
  const keys: KeySpec[] = [];

  RAW_ROWS.forEach((rowKeys, rowIndex) => {
    let cursorX = 0;
    const z = (rowIndex + 0.5 - TOTAL_ROWS / 2) * KEY_PITCH;

    for (const def of rowKeys) {
      const width = def.width ?? 1;
      const x = (cursorX + width / 2 - TOTAL_WIDTH_U / 2) * KEY_PITCH;

      keys.push({
        id: def.id,
        label: def.label,
        subLabel: def.subLabel,
        row: rowIndex,
        width,
        x,
        z,
        role: def.role ?? 'alpha',
        stabilizer: def.stabilizer,
        gapAfter: def.gapAfter,
      });

      cursorX += width + (def.gapAfter ?? 0);
    }
  });

  return keys;
}

export const KEYBOARD_KEYS: KeySpec[] = buildKeyboardLayout();
export const KEY_COUNT = KEYBOARD_KEYS.length; // 67 keys
