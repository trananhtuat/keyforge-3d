import * as THREE from 'three';
import { CASE_DIMS, HARDWARE_Y, KEY_PITCH, KEYBOARD_KEYS } from '../data/keyboardLayout';

/**
 * Creates a counter-clockwise rounded rectangle Shape centered at (0, 0).
 */
export function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);

  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  return shape;
}

/**
 * Creates a clockwise rounded rectangle Path (for punching holes in a Shape).
 */
export function createRoundedRectHole(
  cx: number,
  cy: number,
  width: number,
  height: number,
  radius: number
): THREE.Path {
  const path = new THREE.Path();
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);

  path.moveTo(cx - hw + r, cy - hh);
  path.quadraticCurveTo(cx - hw, cy - hh, cx - hw, cy - hh + r);
  path.lineTo(cx - hw, cy + hh - r);
  path.quadraticCurveTo(cx - hw, cy + hh, cx - hw + r, cy + hh);
  path.lineTo(cx + hw - r, cy + hh);
  path.quadraticCurveTo(cx + hw, cy + hh, cx + hw, cy + hh - r);
  path.lineTo(cx + hw, cy - hh + r);
  path.quadraticCurveTo(cx + hw, cy - hh, cx + hw - r, cy - hh);
  path.lineTo(cx - hw + r, cy - hh);

  return path;
}

/**
 * Builds the CNC machined outer bezel wall of the 65% bottom case with chamfered bevels.
 * Positioned so its bottom rests at CASE_DIMS.floorBottomY and top reaches CASE_DIMS.wallTopY.
 */
export function createCncCaseWallGeometry(): THREE.ExtrudeGeometry {
  const bevel = 0.04;
  const wallHeight = CASE_DIMS.wallTopY - CASE_DIMS.floorBottomY - bevel * 2;

  const outer = createRoundedRectShape(
    CASE_DIMS.outerWidth - bevel * 2,
    CASE_DIMS.outerDepth - bevel * 2,
    CASE_DIMS.cornerRadius
  );

  // Inner cavity hole (expanded slightly by bevel on inner edge compensation)
  const hole = createRoundedRectHole(
    0,
    0,
    CASE_DIMS.innerWidth + bevel * 2,
    CASE_DIMS.innerDepth + bevel * 2,
    CASE_DIMS.innerRadius
  );
  outer.holes.push(hole);

  const geom = new THREE.ExtrudeGeometry(outer, {
    depth: wallHeight,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 4,
    curveSegments: 16,
  });

  // Rotate from XY extrusion (+Z) to XZ footprint (+Y)
  geom.rotateX(-Math.PI / 2);
  geom.translate(0, CASE_DIMS.floorBottomY + bevel, 0);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds the solid CNC lower tray base of the 65% bottom case.
 */
export function createCncCaseFloorGeometry(): THREE.ExtrudeGeometry {
  const bevel = 0.03;
  const thickness = CASE_DIMS.floorTopY - CASE_DIMS.floorBottomY - bevel * 2;

  const baseShape = createRoundedRectShape(
    CASE_DIMS.outerWidth - 0.08,
    CASE_DIMS.outerDepth - 0.08,
    CASE_DIMS.cornerRadius
  );

  const geom = new THREE.ExtrudeGeometry(baseShape, {
    depth: Math.max(0.02, thickness),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 12,
  });

  geom.rotateX(-Math.PI / 2);
  geom.translate(0, CASE_DIMS.floorBottomY + bevel, 0);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds the brushed metal Switch Plate with 67 real 14mm x 14mm switch cutouts
 * and clearance around the 0.5u bottom-right CNC blocker.
 */
export function createSwitchPlateGeometry(): THREE.ExtrudeGeometry {
  const plateShape = createRoundedRectShape(15.98, 4.98, 0.07);

  // Punch 67 individual MX switch cutouts (note: rotateX(-PI/2) maps shape +Y -> world -Z)
  const cutoutSize = 0.725;
  for (const key of KEYBOARD_KEYS) {
    const hole = createRoundedRectHole(key.x, -key.z, cutoutSize, cutoutSize, 0.025);
    plateShape.holes.push(hole);
  }

  // Clearance hole for the 0.5u CNC case blocker
  const blockerHole = createRoundedRectHole(
    CASE_DIMS.blockerX,
    -CASE_DIMS.blockerZ,
    CASE_DIMS.blockerWidth + 0.04,
    0.94,
    0.03
  );
  plateShape.holes.push(blockerHole);

  const geom = new THREE.ExtrudeGeometry(plateShape, {
    depth: HARDWARE_Y.plateHeight,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 6,
  });

  geom.rotateX(-Math.PI / 2);
  geom.translate(0, HARDWARE_Y.plateBottomY, 0);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds a tapered MX switch translucent top housing geometry centered at X=0, Z=0, base at Y=0.
 */
export function createSwitchTopHousingGeometry(): THREE.BufferGeometry {
  const baseW = 0.73;
  const baseD = 0.73;
  const height = 0.28;
  const geom = new THREE.BoxGeometry(baseW, height, baseD, 2, 2, 2);
  const pos = geom.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = THREE.MathUtils.clamp((y + height / 2) / height, 0, 1); // 0 at base, 1 at top

    // Taper smoothly toward top collar
    const taper = 1 - t * 0.28;
    pos.setX(i, x * taper);
    pos.setZ(i, z * taper);
  }

  geom.translate(0, height / 2, 0);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Builds an authentic Cherry MX "+" cross stem geometry centered at X=0, Z=0, base at Y=0.
 */
export function createCrossStemGeometry(): THREE.ExtrudeGeometry {
  const armHalfLen = 0.115;
  const armHalfThick = 0.034;

  const shape = new THREE.Shape();
  shape.moveTo(-armHalfThick, -armHalfLen);
  shape.lineTo(armHalfThick, -armHalfLen);
  shape.lineTo(armHalfThick, -armHalfThick);
  shape.lineTo(armHalfLen, -armHalfThick);
  shape.lineTo(armHalfLen, armHalfThick);
  shape.lineTo(armHalfThick, armHalfThick);
  shape.lineTo(armHalfThick, armHalfLen);
  shape.lineTo(-armHalfThick, armHalfLen);
  shape.lineTo(-armHalfThick, armHalfThick);
  shape.lineTo(-armHalfLen, armHalfThick);
  shape.lineTo(-armHalfLen, -armHalfThick);
  shape.lineTo(-armHalfThick, -armHalfThick);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  });

  geom.rotateX(-Math.PI / 2);
  geom.computeVertexNormals();
  return geom;
}

const ROW_HEIGHTS = [0.47, 0.41, 0.38, 0.42, 0.43] as const;
const ROW_TILTS = [0.07, 0.025, 0.0, -0.035, -0.02] as const;

/**
 * Builds a sculpted Cherry/OEM-inspired PBT keycap geometry with:
 * - Constant wall-slant bevels (accurate across 1u through 6.25u)
 * - Softly rounded vertical edges & top rim highlight
 * - Subtle cylindrical finger scoop (or ergonomic convex top for 6.25u Spacebar)
 * - Native BoxGeometry 6-face material groups so group 2 (+Y) maps cleanly to the legend texture
 */
export function createSculptedKeycapGeometry(widthU: number, row: number): THREE.BufferGeometry {
  const baseW = widthU * KEY_PITCH - 0.068;
  const baseD = KEY_PITCH - 0.068;
  const height = ROW_HEIGHTS[row] ?? 0.41;
  const rowTilt = ROW_TILTS[row] ?? 0;
  const isSpacebar = widthU >= 6;

  // Constant physical inset per side so wide keys share the exact same bevel slope as 1u keys
  const topInsetX = 0.125;
  const topInsetZ = 0.135;

  const segX = Math.min(20, Math.max(8, Math.round(widthU * 6)));
  const geom = new THREE.BoxGeometry(baseW, height, baseD, segX, 6, 8);
  const pos = geom.attributes.position;

  const halfBaseW = baseW / 2;
  const halfBaseD = baseD / 2;
  const cornerRound = 0.055;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const t = THREE.MathUtils.clamp((y + height / 2) / height, 0, 1); // 0 at bottom skirt, 1 at top face
    const nx = x / halfBaseW; // -1..1
    const nz = z / halfBaseD; // -1..1

    // Smooth non-linear taper with crisp soft shoulder near top edge
    const taperEase = Math.pow(t, 0.92);
    const curHalfW = halfBaseW - topInsetX * taperEase;
    const curHalfD = halfBaseD - topInsetZ * taperEase;

    x = nx * curHalfW;
    z = nz * curHalfD;

    // Slight top-rim chamfer pull-in for specular highlights
    if (t > 0.88) {
      const lip = (t - 0.88) / 0.12;
      const chamfer = 0.018 * lip * lip;
      x *= 1 - chamfer / Math.max(curHalfW, 0.2);
      z *= 1 - chamfer / Math.max(curHalfD, 0.2);
    }

    // Softly round the 4 outer corners in XZ
    const dx = Math.max(0, Math.abs(x) - (curHalfW - cornerRound));
    const dz = Math.max(0, Math.abs(z) - (curHalfD - cornerRound));
    const cornerDist = Math.hypot(dx, dz);
    if (cornerDist > cornerRound) {
      const pull = cornerRound / cornerDist;
      x = Math.sign(x) * (curHalfW - cornerRound + dx * pull);
      z = Math.sign(z) * (curHalfD - cornerRound + dz * pull);
    }

    // Apply row sculpt slant and subtle finger scoop on upper profile
    const sculptLift = -nz * rowTilt * t;
    let dish = 0;

    if (t > 0.92) {
      const topWeight = (t - 0.92) / 0.08;
      if (isSpacebar) {
        // Gentle convex ergonomic arch along Z for spacebar
        dish = (1 - nz * nz) * 0.026 * topWeight;
      } else {
        // Cylindrical concave dish across X and subtle Z curvature
        const scoopX = (1 - nx * nx) * 0.024;
        const scoopZ = (1 - nz * nz) * 0.008;
        dish = -(scoopX + scoopZ) * topWeight;
      }
    }

    y = y + sculptLift + dish;

    pos.setXYZ(i, x, y, z);
  }

  geom.translate(0, height / 2, 0);
  geom.computeVertexNormals();
  return geom;
}
