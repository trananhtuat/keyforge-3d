import * as THREE from 'three';
import { KEYBOARD_KEYS, TOTAL_ROWS, TOTAL_WIDTH_U } from '../data/keyboardLayout';

/**
 * Generates a high-resolution matte black FR4 PCB CanvasTexture
 * with copper/gold traces, hot-swap pads, SMD footprints, and silkscreen markings.
 */
export function createPcbTexture(): THREE.CanvasTexture {
  const width = 2048;
  const height = 640;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d')!;

  // Matte obsidian FR4 solder mask base
  ctx.fillStyle = '#0D1117';
  ctx.fillRect(0, 0, width, height);

  // Subtle fiberglass weave micro-grid
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.025)';
  ctx.lineWidth = 1;
  for (let x = 0; x < width; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Matrix routing traces (copper/gold under dark solder mask)
  ctx.strokeStyle = 'rgba(196, 154, 72, 0.34)';
  ctx.lineWidth = 2.2;

  for (let r = 0; r < TOTAL_ROWS; r++) {
    const rowY = ((r + 0.5) / TOTAL_ROWS) * height;
    ctx.beginPath();
    ctx.moveTo(28, rowY - 18);
    ctx.lineTo(width - 28, rowY - 18);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(28, rowY + 26);
    ctx.lineTo(width - 28, rowY + 26);
    ctx.stroke();
  }

  // Per-key hot-swap switch sockets, gold pads, diodes, and silkscreen outlines
  for (const key of KEYBOARD_KEYS) {
    const u = (key.x + TOTAL_WIDTH_U / 2) / TOTAL_WIDTH_U;
    const v = (key.z + TOTAL_ROWS / 2) / TOTAL_ROWS;
    const cx = u * width;
    const cy = v * height;

    // Diagonal column trace bus
    ctx.strokeStyle = 'rgba(212, 169, 89, 0.25)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy - 18);
    ctx.lineTo(cx - 10, cy - 30);
    ctx.lineTo(cx - 10, 20);
    ctx.stroke();

    // Switch footprint silkscreen outline
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.16)';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(cx - 40, cy - 40, 80, 80);

    // Center stem socket hole
    ctx.fillStyle = '#05070A';
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#C9A255';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Two stabilizing pin holes
    for (const dx of [-24, 24]) {
      ctx.fillStyle = '#05070A';
      ctx.beginPath();
      ctx.arc(cx + dx, cy, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Gold hot-swap contact pads (north-west and north-east)
    const pads = [
      [cx - 16, cy - 22],
      [cx + 14, cy - 16],
    ];
    for (const [px, py] of pads) {
      ctx.fillStyle = '#D9B15F';
      ctx.beginPath();
      ctx.arc(px, py, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0A0D12';
      ctx.beginPath();
      ctx.arc(px, py, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // South-facing SMD LED pad footprint
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(cx - 11, cy + 18, 22, 12);

    // Tiny SMD diode silkscreen
    ctx.fillStyle = '#B89046';
    ctx.fillRect(cx + 22, cy + 16, 10, 5);
  }

  // Technical silkscreen branding
  ctx.fillStyle = 'rgba(226, 232, 240, 0.38)';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText('KEYFORGE-65 REV 2.4 // HOT-SWAP RGB', 36, height - 22);
  ctx.fillText('FR4-TG170 · ENIG GOLD', width - 290, height - 22);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a subtle brushed anodized aluminum / brushed metal texture
 * used as roughness & bump detail on the switch plate and CNC chassis.
 */
export function createBrushedMetalTexture(): THREE.CanvasTexture {
  const width = 512;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, width, height);

  // Horizontal fine hairlines
  for (let y = 0; y < height; y++) {
    const tone = 112 + Math.floor(Math.sin(y * 1.7) * 10 + ((y * 7919) % 29));
    ctx.fillStyle = `rgb(${tone}, ${tone}, ${tone})`;
    ctx.fillRect(0, y, width, 1);
  }

  // Secondary micro-streaks
  for (let i = 0; i < 900; i++) {
    const x = (i * 197) % width;
    const y = (i * 313) % height;
    const len = 32 + ((i * 53) % 120);
    const alpha = 0.04 + ((i * 17) % 10) * 0.008;
    ctx.fillStyle = i % 2 === 0 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
    ctx.fillRect(x, y, len, 1);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 1);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates a crisp, high-DPI PBT keycap top legend texture.
 * Caller is responsible for caching and disposing when colorway changes or unmounts.
 */
export function createKeycapLegendTexture(
  label: string,
  subLabel: string | undefined,
  bgColor: string,
  legendColor: string,
  widthU: number
): THREE.CanvasTexture {
  const baseRes = 256;
  const width = Math.min(1024, Math.round(baseRes * Math.max(1, widthU)));
  const height = baseRes;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Solid PBT base color
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, width, height);

  // Subtle PBT micro-stipple texture for realistic matte sheen
  ctx.fillStyle = 'rgba(255, 255, 255, 0.018)';
  for (let i = 0; i < Math.round(280 * widthU); i++) {
    const px = (i * 97 + 13) % width;
    const py = (i * 61 + 29) % height;
    ctx.fillRect(px, py, 2, 2);
  }

  // Subtle concave inner dish shading on top face
  const grad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.48,
    height * 0.08,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.55
  );
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.09)');
  grad.addColorStop(0.75, 'rgba(0, 0, 0, 0)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0.05)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Draw crisp legends
  if (label) {
    ctx.fillStyle = legendColor;
    ctx.textBaseline = 'middle';

    if (subLabel) {
      // Dual legend (numbers & punctuation): subLabel upper-left, primary lower-left
      ctx.textAlign = 'left';
      ctx.font = '600 54px "Inter", sans-serif';
      ctx.fillText(subLabel, 48, 86);

      ctx.font = '600 62px "Inter", sans-serif';
      ctx.fillText(label, 48, 168);
    } else if (label.length === 1) {
      // Single character / arrow icon
      const isArrow = ['←', '↑', '↓', '→'].includes(label);
      ctx.textAlign = isArrow ? 'center' : 'left';
      ctx.font = isArrow ? '700 84px "Inter", sans-serif' : '600 78px "Inter", sans-serif';
      ctx.fillText(label, isArrow ? width * 0.5 : 48, isArrow ? height * 0.52 : 106);
    } else {
      // Modifier text (ESC, TAB, CAPS, SHIFT, ENTER, CTRL, ALT, etc.)
      ctx.textAlign = widthU > 1.2 ? 'left' : 'center';
      const fontSize = label.length >= 5 ? 44 : 48;
      ctx.font = `600 ${fontSize}px "JetBrains Mono", monospace`;
      const xPos = widthU > 1.2 ? 52 : width * 0.5;
      ctx.fillText(label, xPos, height * 0.52);
    }
  } else if (widthU >= 6) {
    // Spacebar subtle centered tactical bar accent
    ctx.fillStyle = legendColor;
    ctx.globalAlpha = 0.22;
    const barW = 110;
    const barH = 8;
    ctx.fillRect((width - barW) / 2, height * 0.5 - barH / 2, barW, barH);
    ctx.globalAlpha = 1;
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}
