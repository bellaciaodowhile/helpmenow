import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { SCROLLY_STAGES, WristbandColor } from '../data/helpMeNowData';
import { loadMonochromeIsotipo } from '../utils/isotipoAsset';

export interface AnchorProjection {
  x: number;
  y: number;
  visible: boolean;
}

interface PersistentWristband3DProps {
  selectedColor: WristbandColor;
  activeStageIndex: number;
  inScrollyZone: boolean;
  onScrollStateChange: (state: {
    globalProgress: number;
    scrollyStage: number;
    inScrollyZone: boolean;
    anchor: AnchorProjection;
  }) => void;
}

interface KeyframePose {
  t: number;
  posX: number;
  posY: number;
  posZ: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  scale: number;
  camZ: number;
  camY: number;
  fold: number; // 0.0 = flat open strap, 1.0 = closed wearable loop
  shieldAlpha: number;
}

/**
 * Continuous scroll keyframes across the entire page (0.0 -> 1.0).
 * Starts completely OPEN & FLAT in the Hero (fold: 0.0), smoothly curls
 * CLOSED across the 4 scrollytelling stages (fold: 0.18 -> 0.58 -> 0.96 -> 1.0),
 * and remains closed & continuously visible through the footer.
 */
const GLOBAL_KEYFRAMES: KeyframePose[] = [
  // 0.00 - Hero: Open flat wristband centered cleanly beneath Hero copy
  {
    t: 0.0,
    posX: 0.0,
    posY: -0.96,
    posZ: 0.0,
    rotX: 0.14,
    rotY: 0.0,
    rotZ: 0.0,
    scale: 0.6,
    camZ: 5.15,
    camY: 0.2,
    fold: 0.0,
    shieldAlpha: 0.0,
  },
  // 0.07 - Scrolly Stage 1: QR & Emblem front view (begins gentle curve)
  {
    t: 0.07,
    posX: 0.0,
    posY: 0.08,
    posZ: 0.25,
    rotX: 0.16,
    rotY: -0.1,
    rotZ: 0.0,
    scale: 0.88,
    camZ: 4.5,
    camY: 0.24,
    fold: 0.22,
    shieldAlpha: 0.0,
  },
  // 0.14 - Scrolly Stage 2: Silicona médica IP68 (curling half-closed + lateral turn showing holes & profile)
  {
    t: 0.14,
    posX: 0.0,
    posY: 0.08,
    posZ: 0.15,
    rotX: 0.2,
    rotY: -0.98,
    rotZ: 0.04,
    scale: 0.96,
    camZ: 4.35,
    camY: 0.36,
    fold: 0.62,
    shieldAlpha: 0.0,
  },
  // 0.21 - Scrolly Stage 3: Broche metálico & pasador (fully closes & turns to rear clasp)
  {
    t: 0.21,
    posX: 0.0,
    posY: 0.08,
    posZ: 0.18,
    rotX: 0.18,
    rotY: -2.75,
    rotZ: 0.02,
    scale: 1.04,
    camZ: 4.25,
    camY: 0.36,
    fold: 1.0,
    shieldAlpha: 0.0,
  },
  // 0.28 - Scrolly Stage 4: Escudo digital 24/7 (closed loop orbiting back to front with halo)
  {
    t: 0.28,
    posX: 0.0,
    posY: 0.08,
    posZ: 0.05,
    rotX: 0.22,
    rotY: -5.95,
    rotZ: -0.04,
    scale: 0.94,
    camZ: 4.6,
    camY: 0.44,
    fold: 1.0,
    shieldAlpha: 1.0,
  },
  // 0.33 - Rescue Simulator (#ficha-rescate) start
  {
    t: 0.33,
    posX: -1.92,
    posY: -0.45,
    posZ: -0.5,
    rotX: 0.25,
    rotY: -6.12,
    rotZ: 0.07,
    scale: 0.62,
    camZ: 5.15,
    camY: 0.35,
    fold: 1.0,
    shieldAlpha: 0.2,
  },
  // 0.49 - Rescue Simulator (#ficha-rescate) end
  {
    t: 0.49,
    posX: -1.92,
    posY: -0.35,
    posZ: -0.45,
    rotX: 0.22,
    rotY: -6.75,
    rotZ: 0.04,
    scale: 0.64,
    camZ: 5.1,
    camY: 0.35,
    fold: 1.0,
    shieldAlpha: 0.35,
  },
  // 0.59 - Care Profiles (#perfiles)
  {
    t: 0.59,
    posX: 1.85,
    posY: 0.18,
    posZ: -0.35,
    rotX: 0.22,
    rotY: -7.75,
    rotZ: -0.08,
    scale: 0.72,
    camZ: 5.05,
    camY: 0.35,
    fold: 1.0,
    shieldAlpha: 0.18,
  },
  // 0.71 - Security Protocols (#seguridad)
  {
    t: 0.71,
    posX: -1.8,
    posY: -0.1,
    posZ: -0.35,
    rotX: 0.24,
    rotY: -9.35,
    rotZ: 0.05,
    scale: 0.7,
    camZ: 5.0,
    camY: 0.38,
    fold: 1.0,
    shieldAlpha: 0.9,
  },
  // 0.80 - Activation Steps (#activacion)
  {
    t: 0.8,
    posX: 1.78,
    posY: 0.35,
    posZ: -0.4,
    rotX: 0.18,
    rotY: -10.8,
    rotZ: -0.06,
    scale: 0.68,
    camZ: 5.0,
    camY: 0.3,
    fold: 1.0,
    shieldAlpha: 0.3,
  },
  // 0.89 - Pricing & Hardware (#planes)
  {
    t: 0.89,
    posX: 1.62,
    posY: 0.18,
    posZ: -0.1,
    rotX: 0.24,
    rotY: -12.35,
    rotZ: -0.04,
    scale: 0.78,
    camZ: 4.85,
    camY: 0.35,
    fold: 1.0,
    shieldAlpha: 0.2,
  },
  // 1.00 - FAQ & Footer end
  {
    t: 1.0,
    posX: 1.48,
    posY: -0.05,
    posZ: 0.0,
    rotX: 0.2,
    rotY: -12.88,
    rotZ: -0.05,
    scale: 0.8,
    camZ: 4.85,
    camY: 0.32,
    fold: 1.0,
    shieldAlpha: 0.65,
  },
];

// Strap geometric constants
const STRAP_LENGTH = 6.6;
const HALF_LEN = STRAP_LENGTH / 2;
const STRAP_SEGMENTS = 136;
const PROFILE_STEPS = 20;
const RIBBON_SEGMENTS = 120;
const RIBBON_ROWS = 4;

// Zero-GC reusable objects
const _projVec = new THREE.Vector3();
const _interpolatedPose: KeyframePose = { ...GLOBAL_KEYFRAMES[0] };
const _frameOut = { px: 0, pz: 0, nx: 0, nz: 1, tx: 1, tz: 0, hw: 0.25, ht: 0.068 };

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Evaluates position, normal, tangent, half-width, and half-thickness at arc-length s
 * for any foldProgress in [0, 1] (0 = flat straight band, 1 = closed wearable oval loop).
 */
function evalStrapFrame(s: number, fold: number, out: typeof _frameOut) {
  const f = Math.max(0, Math.min(1, fold));
  const fSmooth = f * f * (3 - 2 * f);

  // Contour width: wide flat-topped ergonomic center pad + rounded tapered tips
  const bulge = 0.155 * Math.exp(-Math.pow(s / 0.92, 4));
  const endDist = HALF_LEN - Math.abs(s);
  const tipRound = endDist < 0.24 ? Math.sqrt(Math.max(0.06, endDist / 0.24)) : 1.0;
  out.hw = (0.245 + bulge) * tipRound;
  out.ht = (0.062 + bulge * 0.08) * (endDist < 0.12 ? 0.85 : 1.0);

  // Curvature k goes smoothly from 0 (flat) -> ~1.135 (closed ring with ~20% overlap)
  const k = fSmooth * 1.135;
  const ovalZ = 1 - 0.3 * fSmooth; // slightly oval wrist proportions when closed

  let px: number;
  let pz: number;
  let angle: number;

  if (k < 0.0005) {
    px = s;
    pz = 0;
    angle = 0;
  } else {
    const theta = k * s;
    px = Math.sin(theta) / k;
    pz = ((Math.cos(theta) - 1) / k) * ovalZ + fSmooth * 0.62;
    angle = theta;
  }

  // Tangent & outward normal
  let tx = Math.cos(angle);
  let tz = -Math.sin(angle) * ovalZ;
  const tLen = Math.hypot(tx, tz) || 1;
  tx /= tLen;
  tz /= tLen;
  const nx = -tz;
  const nz = tx;

  // Smooth inner tuck on the right strap tail (s > 1.35) so it slides cleanly inside
  // the keeper loop and behind the left sizing holes without self-intersecting!
  const tuck = fSmooth * 0.145 * smoothstep(1.25, 2.85, s);
  px -= nx * tuck;
  pz -= nz * tuck;

  out.px = px;
  out.pz = pz;
  out.nx = nx;
  out.nz = nz;
  out.tx = tx;
  out.tz = tz;
}

function updateStrapGeometries(
  fold: number,
  strapPosAttr: THREE.BufferAttribute,
  strapGeo: THREE.BufferGeometry,
  ribbonPosAttr: THREE.BufferAttribute,
  ribbonGeo: THREE.BufferGeometry
) {
  const strapArr = strapPosAttr.array as Float32Array;
  const stride = PROFILE_STEPS + 1;

  for (let i = 0; i <= STRAP_SEGMENTS; i++) {
    const u = i / STRAP_SEGMENTS;
    const s = -HALF_LEN + u * STRAP_LENGTH;
    evalStrapFrame(s, fold, _frameOut);

    const { px, pz, nx, nz, hw, ht } = _frameOut;

    for (let j = 0; j <= PROFILE_STEPS; j++) {
      const v = j / PROFILE_STEPS;
      const phi = v * Math.PI * 2;
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);

      const radial = Math.sign(cosP) * Math.pow(Math.abs(cosP), 0.52) * ht;
      const y = Math.sign(sinP) * Math.pow(Math.abs(sinP), 0.52) * hw;

      const idx = (i * stride + j) * 3;
      strapArr[idx] = px + nx * radial;
      strapArr[idx + 1] = y;
      strapArr[idx + 2] = pz + nz * radial;
    }
  }
  strapPosAttr.needsUpdate = true;
  strapGeo.computeVertexNormals();

  // Outer graphic ribbon hugging the flat outer front face cleanly
  const ribArr = ribbonPosAttr.array as Float32Array;
  const ribStride = RIBBON_ROWS + 1;
  const ribSpan = STRAP_LENGTH - 0.34;
  const ribStart = -ribSpan / 2;

  for (let i = 0; i <= RIBBON_SEGMENTS; i++) {
    const u = i / RIBBON_SEGMENTS;
    const s = ribStart + u * ribSpan;
    evalStrapFrame(s, fold, _frameOut);

    const { px, pz, nx, nz, hw, ht } = _frameOut;
    const offset = ht + 0.004;

    for (let j = 0; j <= RIBBON_ROWS; j++) {
      const v = j / RIBBON_ROWS;
      const y = (v - 0.5) * (hw * 1.66);

      const idx = (i * ribStride + j) * 3;
      ribArr[idx] = px + nx * offset;
      ribArr[idx + 1] = y;
      ribArr[idx + 2] = pz + nz * offset;
    }
  }
  ribbonPosAttr.needsUpdate = true;
  ribbonGeo.computeVertexNormals();
}

function sampleKeyframes(progress: number, out: KeyframePose) {
  const p = THREE.MathUtils.clamp(progress, 0, 1);
  let i = 0;
  while (i < GLOBAL_KEYFRAMES.length - 2 && p > GLOBAL_KEYFRAMES[i + 1].t) {
    i++;
  }
  const a = GLOBAL_KEYFRAMES[i];
  const b = GLOBAL_KEYFRAMES[i + 1];
  const span = Math.max(0.0001, b.t - a.t);
  const rawU = THREE.MathUtils.clamp((p - a.t) / span, 0, 1);
  const u = rawU * rawU * (3 - 2 * rawU);

  out.t = p;
  out.posX = THREE.MathUtils.lerp(a.posX, b.posX, u);
  out.posY = THREE.MathUtils.lerp(a.posY, b.posY, u);
  out.posZ = THREE.MathUtils.lerp(a.posZ, b.posZ, u);
  out.rotX = THREE.MathUtils.lerp(a.rotX, b.rotX, u);
  out.rotY = THREE.MathUtils.lerp(a.rotY, b.rotY, u);
  out.rotZ = THREE.MathUtils.lerp(a.rotZ, b.rotZ, u);
  out.scale = THREE.MathUtils.lerp(a.scale, b.scale, u);
  out.camZ = THREE.MathUtils.lerp(a.camZ, b.camZ, u);
  out.camY = THREE.MathUtils.lerp(a.camY, b.camY, u);
  out.fold = THREE.MathUtils.lerp(a.fold, b.fold, u);
  out.shieldAlpha = THREE.MathUtils.lerp(a.shieldAlpha, b.shieldAlpha, u);
}

/**
 * Generates crisp transparent artwork mapped along the front face of the strap:
 * - Left arm: bold "SOS · ID" wordmark
 * - Center bulge (u = 0.50): centered 1:1 square QR code with monochrome isotipo in its center
 * - Right arm: bold "HelpMeNow" wordmark
 */
function createStrapGraphicTexture(lightInk: boolean): THREE.CanvasTexture {
  // 3840 x 408 matches the physical 9.41:1 ribbon aspect at center so QR is a true 1:1 square
  const width = 3840;
  const height = 408;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(canvas);

  ctx.clearRect(0, 0, width, height);

  const primaryInk = lightInk ? '#FFFFFF' : '#1E2530';
  const secondaryInk = lightInk ? '#CBD5E1' : '#475569';
  const cy = height / 2;

  // Left arm wordmark ("SOS · ID") positioned clearly to the right of the sizing holes
  ctx.fillStyle = secondaryInk;
  ctx.font = '800 78px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SOS · ID', width * 0.345, cy + 2);

  // Dead-center (u = 0.50 -> s = 0): Exact 1:1 Square High-Contrast QR Code
  const modules = 21;
  const qrSize = 294;
  const centerX = width * 0.5;
  const qrX = centerX - qrSize / 2;
  const qrY = cy - qrSize / 2;
  const cell = qrSize / modules;

  const isFinder = (r: number, c: number) =>
    (r < 7 && c < 7) ||
    (r < 7 && c >= modules - 7) ||
    (r >= modules - 7 && c < 7);

  const drawFinder = (sr: number, sc: number) => {
    const x = qrX + sc * cell;
    const y = qrY + sr * cell;
    ctx.fillStyle = primaryInk;
    ctx.fillRect(x, y, 7 * cell, 7 * cell);
    ctx.clearRect(x + cell, y + cell, 5 * cell, 5 * cell);
    ctx.fillStyle = primaryInk;
    ctx.fillRect(x + 2 * cell, y + 2 * cell, 3 * cell, 3 * cell);
  };

  drawFinder(0, 0);
  drawFinder(0, modules - 7);
  drawFinder(modules - 7, 0);

  let seed = 8817;
  const nextBit = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return (seed >>> 16) % 2 === 0;
  };

  // Clear center circular pocket inside the QR code for the monochrome isotipo
  const centerClearRadius = 4.6;
  ctx.fillStyle = primaryInk;
  for (let r = 0; r < modules; r++) {
    for (let c = 0; c < modules; c++) {
      if (isFinder(r, c)) continue;
      // Quiet separator around 7x7 finders
      if (
        (r === 7 && c <= 7) ||
        (c === 7 && r <= 7) ||
        (r === 7 && c >= modules - 8) ||
        (c === modules - 8 && r <= 7) ||
        (r === modules - 8 && c <= 7) ||
        (c === 7 && r >= modules - 8)
      ) {
        continue;
      }
      // Leave clean circular window at exact center of the QR code for the isotipo
      const distFromCenter = Math.hypot(
        c + 0.5 - modules / 2,
        r + 0.5 - modules / 2
      );
      if (distFromCenter < centerClearRadius) continue;

      if (nextBit() || (r === 6 && c % 2 === 0) || (c === 6 && r % 2 === 0)) {
        ctx.fillRect(qrX + c * cell + 1, qrY + r * cell + 1, cell - 2, cell - 2);
      }
    }
  }

  // Right arm wordmark ("HelpMeNow")
  ctx.fillStyle = primaryInk;
  ctx.font = '800 72px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('HelpMeNow', width * 0.725, cy + 2);

  const logoSize = 108;
  const drawCenterIsotipo = (isotipoCanvas: HTMLCanvasElement) => {
    ctx.drawImage(
      isotipoCanvas,
      centerX - logoSize / 2,
      cy - logoSize / 2,
      logoSize,
      logoSize
    );
  };

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  loadMonochromeIsotipo(primaryInk)
    .then((assets) => {
      drawCenterIsotipo(assets.canvas);
      tex.needsUpdate = true;
    })
    .catch(() => {
      // Fail silently
    });

  return tex;
}

function createSiliconeMicroTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(size, size);
    let s = 918273;
    for (let i = 0; i < img.data.length; i += 4) {
      s = (s * 1664525 + 1013904223) % 4294967296;
      const v = 120 + ((s >>> 24) % 24);
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 3);
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.08,
      size / 2,
      size / 2,
      size * 0.48
    );
    grad.addColorStop(0, 'rgba(10, 37, 64, 0.2)');
    grad.addColorStop(0.55, 'rgba(0, 87, 255, 0.07)');
    grad.addColorStop(1, 'rgba(244, 248, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  return shape;
}

export const PersistentWristband3D: React.FC<PersistentWristband3DProps> = ({
  selectedColor,
  onScrollStateChange,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const selectedColorRef = useRef<WristbandColor>(selectedColor);
  const pointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const scrollMetricsRef = useRef<{
    globalProgress: number;
    scrollyStage: number;
    inScrollyZone: boolean;
  }>({
    globalProgress: 0,
    scrollyStage: 0,
    inScrollyZone: false,
  });
  const onScrollStateChangeRef = useRef(onScrollStateChange);

  const [webglAvailable, setWebglAvailable] = useState(true);

  useEffect(() => {
    selectedColorRef.current = selectedColor;
  }, [selectedColor]);

  useEffect(() => {
    onScrollStateChangeRef.current = onScrollStateChange;
  }, [onScrollStateChange]);

  // Continuous page scroll listener mapped cleanly to DOM milestones
  useEffect(() => {
    const syncKeyframeAnchors = (maxScroll: number) => {
      const vh = window.innerHeight || 800;
      const getFrac = (id: string, ratio = 0) => {
        const el = document.getElementById(id);
        if (!el) return null;
        const y = el.offsetTop - vh * 0.18 + Math.max(0, el.offsetHeight - vh * 0.75) * ratio;
        return THREE.MathUtils.clamp(y / maxScroll, 0.01, 0.99);
      };

      const s1 = getFrac('pulsera-3d', 0);
      const s4 = getFrac('pulsera-3d', 1);
      const f1 = getFrac('ficha-rescate', 0.05);
      const f2 = getFrac('ficha-rescate', 0.92);
      const perf = getFrac('perfiles', 0.4);
      const seg = getFrac('seguridad', 0.3);
      const act = getFrac('activacion', 0.3);
      const pla = getFrac('planes', 0.2);

      const candidates = [
        0,
        s1 ?? 0.07,
        s1 !== null && s4 !== null ? THREE.MathUtils.lerp(s1, s4, 0.33) : 0.14,
        s1 !== null && s4 !== null ? THREE.MathUtils.lerp(s1, s4, 0.66) : 0.21,
        s4 ?? 0.28,
        f1 ?? 0.33,
        f2 ?? 0.49,
        perf ?? 0.59,
        seg ?? 0.71,
        act ?? 0.8,
        pla ?? 0.89,
        1.0,
      ];

      for (let k = 1; k < GLOBAL_KEYFRAMES.length - 1; k++) {
        const minAllowed = GLOBAL_KEYFRAMES[k - 1].t + 0.01;
        const maxAllowed = 1 - (GLOBAL_KEYFRAMES.length - 1 - k) * 0.01;
        GLOBAL_KEYFRAMES[k].t = THREE.MathUtils.clamp(candidates[k], minAllowed, maxAllowed);
      }
      GLOBAL_KEYFRAMES[0].t = 0;
      GLOBAL_KEYFRAMES[GLOBAL_KEYFRAMES.length - 1].t = 1;
    };

    const computeProgress = () => {
      const scrollY = window.scrollY;
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      syncKeyframeAnchors(maxScroll);
      const globalProgress = THREE.MathUtils.clamp(scrollY / maxScroll, 0, 1);

      const scrollyEl = document.getElementById('pulsera-3d');
      let scrollyStage = 0;
      let inScrollyZone = false;

      if (scrollyEl) {
        const rect = scrollyEl.getBoundingClientRect();
        const total = Math.max(1, scrollyEl.offsetHeight - window.innerHeight * 0.7);
        const localP = THREE.MathUtils.clamp(
          (window.innerHeight * 0.25 - rect.top) / total,
          0,
          1
        );
        scrollyStage =
          localP < 0.25 ? 0 : localP < 0.5 ? 1 : localP < 0.75 ? 2 : 3;
        inScrollyZone =
          rect.top < window.innerHeight * 0.65 && rect.bottom > window.innerHeight * 0.35;
      }

      scrollMetricsRef.current = {
        globalProgress,
        scrollyStage,
        inScrollyZone,
      };
    };

    computeProgress();
    window.addEventListener('scroll', computeProgress, { passive: true });
    window.addEventListener('resize', computeProgress, { passive: true });
    return () => {
      window.removeEventListener('scroll', computeProgress);
      window.removeEventListener('resize', computeProgress);
    };
  }, []);

  // Three.js Persistent Scene
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglAvailable(false);
      return;
    }

    const width = mount.clientWidth || window.innerWidth;
    const height = mount.clientHeight || window.innerHeight;

    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    mount.appendChild(canvas);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglAvailable(false);
    };
    const onContextRestored = () => {
      setWebglAvailable(true);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = null;

    const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 60);
    camera.position.set(0, 0.25, 5.15);
    camera.lookAt(0, 0, 0);

    // Environment reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight('#ECF4FF', '#B5CBE8', 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFFDF8', 1.65);
    keyLight.position.set(4.5, 6.2, 5.4);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 20;
    const d = 4.2;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#7EB2FF', 1.15);
    rimLight.position.set(-5.0, 3.0, -4.5);
    scene.add(rimLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softbox = new THREE.RectAreaLight('#FFFFFF', 0.55, 5.2, 2.2);
      softbox.position.set(0, 5.5, 4.8);
      softbox.lookAt(0, 0, 0);
      scene.add(softbox);
    }

    // Textures
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const siliconeBumpTex = createSiliconeMicroTexture();
    const lightInkGraphicTex = createStrapGraphicTexture(true);
    lightInkGraphicTex.anisotropy = maxAniso;
    const darkInkGraphicTex = createStrapGraphicTexture(false);
    darkInkGraphicTex.anisotropy = maxAniso;
    const shadowTexture = createContactShadowTexture();

    // Materials
    const cobaltBase = new THREE.Color('#0052CC');
    const polarBase = new THREE.Color('#EDF3FC');
    const blackBase = new THREE.Color('#252B34');
    const initialColor = new THREE.Color(
      selectedColorRef.current === 'cobalt'
        ? '#0052CC'
        : selectedColorRef.current === 'polar'
        ? '#EDF3FC'
        : '#252B34'
    );

    const strapMaterial = new THREE.MeshPhysicalMaterial({
      color: initialColor,
      roughness: 0.72,
      metalness: 0.0,
      bumpMap: siliconeBumpTex,
      bumpScale: 0.0045,
      clearcoat: 0.0,
      sheen: 0.14,
      sheenRoughness: 0.85,
      sheenColor: new THREE.Color('#64748B'),
    });

    const graphicMaterial = new THREE.MeshStandardMaterial({
      map:
        selectedColorRef.current === 'polar'
          ? darkInkGraphicTex
          : lightInkGraphicTex,
      transparent: true,
      alphaTest: 0.05,
      roughness: 0.38,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    const brushedSteelMaterial = new THREE.MeshPhysicalMaterial({
      color: '#E1E8F0',
      metalness: 0.94,
      roughness: 0.18,
      anisotropy: 0.75,
      anisotropyRotation: Math.PI / 2,
    });

    const holeRecessMaterial = new THREE.MeshStandardMaterial({
      color: '#11151B',
      roughness: 0.92,
      metalness: 0.04,
    });

    const holeRimMaterial = new THREE.MeshStandardMaterial({
      color: '#39424F',
      roughness: 0.48,
      metalness: 0.15,
    });

    // Root Pivot Group
    const stagePivot = new THREE.Group();
    scene.add(stagePivot);

    const wristbandGroup = new THREE.Group();
    stagePivot.add(wristbandGroup);

    // 1. Pre-allocated Dynamic Silicone Strap BufferGeometry
    const strapStride = PROFILE_STEPS + 1;
    const strapVertCount = (STRAP_SEGMENTS + 1) * strapStride;
    const strapPositions = new Float32Array(strapVertCount * 3);
    const strapUvs = new Float32Array(strapVertCount * 2);
    const strapIndices: number[] = [];

    for (let i = 0; i <= STRAP_SEGMENTS; i++) {
      const u = i / STRAP_SEGMENTS;
      for (let j = 0; j <= PROFILE_STEPS; j++) {
        const v = j / PROFILE_STEPS;
        const uvIdx = (i * strapStride + j) * 2;
        strapUvs[uvIdx] = u * 8;
        strapUvs[uvIdx + 1] = v;
      }
    }
    for (let i = 0; i < STRAP_SEGMENTS; i++) {
      for (let j = 0; j < PROFILE_STEPS; j++) {
        const a = i * strapStride + j;
        const b = (i + 1) * strapStride + j;
        const c = (i + 1) * strapStride + (j + 1);
        const d = i * strapStride + (j + 1);
        strapIndices.push(a, b, d);
        strapIndices.push(b, c, d);
      }
    }
    const strapGeo = new THREE.BufferGeometry();
    const strapPosAttr = new THREE.BufferAttribute(strapPositions, 3);
    strapPosAttr.setUsage(THREE.DynamicDrawUsage);
    strapGeo.setAttribute('position', strapPosAttr);
    strapGeo.setAttribute('uv', new THREE.BufferAttribute(strapUvs, 2));
    strapGeo.setIndex(strapIndices);

    const strapMesh = new THREE.Mesh(strapGeo, strapMaterial);
    strapMesh.castShadow = true;
    strapMesh.receiveShadow = true;
    wristbandGroup.add(strapMesh);

    // 2. Pre-allocated Dynamic Outer Graphic Ribbon BufferGeometry
    const ribStride = RIBBON_ROWS + 1;
    const ribVertCount = (RIBBON_SEGMENTS + 1) * ribStride;
    const ribPositions = new Float32Array(ribVertCount * 3);
    const ribUvs = new Float32Array(ribVertCount * 2);
    const ribIndices: number[] = [];

    for (let i = 0; i <= RIBBON_SEGMENTS; i++) {
      const u = i / RIBBON_SEGMENTS;
      for (let j = 0; j <= RIBBON_ROWS; j++) {
        const v = j / RIBBON_ROWS;
        const uvIdx = (i * ribStride + j) * 2;
        ribUvs[uvIdx] = u;
        ribUvs[uvIdx + 1] = v;
      }
    }
    for (let i = 0; i < RIBBON_SEGMENTS; i++) {
      for (let j = 0; j < RIBBON_ROWS; j++) {
        const a = i * ribStride + j;
        const b = (i + 1) * ribStride + j;
        const c = (i + 1) * ribStride + (j + 1);
        const d = i * ribStride + (j + 1);
        ribIndices.push(a, b, d);
        ribIndices.push(b, c, d);
      }
    }
    const ribbonGeo = new THREE.BufferGeometry();
    const ribbonPosAttr = new THREE.BufferAttribute(ribPositions, 3);
    ribbonPosAttr.setUsage(THREE.DynamicDrawUsage);
    ribbonGeo.setAttribute('position', ribbonPosAttr);
    ribbonGeo.setAttribute('uv', new THREE.BufferAttribute(ribUvs, 2));
    ribbonGeo.setIndex(ribIndices);

    const ribbonMesh = new THREE.Mesh(ribbonGeo, graphicMaterial);
    wristbandGroup.add(ribbonMesh);

    // 3. Keeper Loop mounted cleanly at Left Tip (lies flat when open, hinges 90° when closed)
    const keeperGroup = new THREE.Group();
    const keeperShape = createRoundedRectShape(0.34, 0.64, 0.11);
    const keeperHole = createRoundedRectShape(0.22, 0.51, 0.06);
    keeperShape.holes.push(keeperHole);
    const keeperGeo = new THREE.ExtrudeGeometry(keeperShape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.018,
      bevelSegments: 3,
    });
    keeperGeo.center();
    const keeperMesh = new THREE.Mesh(keeperGeo, strapMaterial);
    keeperMesh.castShadow = true;
    keeperGroup.add(keeperMesh);
    wristbandGroup.add(keeperGroup);

    // 4. Seven Circular Sizing Holes along Left Arm (s in [-2.68, -1.42])
    const holeSValues = [-2.68, -2.47, -2.26, -2.05, -1.84, -1.63, -1.42];
    const holeRimGeo = new THREE.TorusGeometry(0.044, 0.008, 10, 22);
    const holePlugGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.135, 16);
    const holeGroups = holeSValues.map(() => {
      const g = new THREE.Group();
      const plug = new THREE.Mesh(holePlugGeo, holeRecessMaterial);
      plug.rotation.x = Math.PI / 2;
      g.add(plug);

      const frontRim = new THREE.Mesh(holeRimGeo, holeRimMaterial);
      frontRim.position.z = 0.064;
      g.add(frontRim);

      const backRim = new THREE.Mesh(holeRimGeo, holeRimMaterial);
      backRim.position.z = -0.064;
      g.add(backRim);

      wristbandGroup.add(g);
      return g;
    });

    // 5. Brushed Steel Clasp Stud Pin at Right Tip (s = +HALF_LEN - 0.22)
    const studGroup = new THREE.Group();
    const studCapGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.036, 28);
    const studStemGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.15, 20);
    const studCap = new THREE.Mesh(studCapGeo, brushedSteelMaterial);
    studCap.rotation.x = Math.PI / 2;
    studCap.position.z = 0.072;
    studCap.castShadow = true;
    studGroup.add(studCap);

    const studBackCap = new THREE.Mesh(studCapGeo, brushedSteelMaterial);
    studBackCap.rotation.x = Math.PI / 2;
    studBackCap.position.z = -0.068;
    studBackCap.scale.setScalar(0.85);
    studGroup.add(studBackCap);

    const studStem = new THREE.Mesh(studStemGeo, brushedSteelMaterial);
    studStem.rotation.x = Math.PI / 2;
    studGroup.add(studStem);
    wristbandGroup.add(studGroup);

    // 6. Digital Shield Halo (activated in Stage 4)
    const shieldGroup = new THREE.Group();
    wristbandGroup.add(shieldGroup);

    const haloOuterMat = new THREE.MeshBasicMaterial({
      color: '#0057FF',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const haloInnerMat = new THREE.MeshBasicMaterial({
      color: '#60A5FA',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });

    const haloOuterGeo = new THREE.TorusGeometry(1.85, 0.016, 12, 96);
    const haloOuterMesh = new THREE.Mesh(haloOuterGeo, haloOuterMat);
    haloOuterMesh.rotation.x = Math.PI / 2.25;
    shieldGroup.add(haloOuterMesh);

    const haloInnerGeo = new THREE.TorusGeometry(1.62, 0.01, 10, 96);
    const haloInnerMesh = new THREE.Mesh(haloInnerGeo, haloInnerMat);
    haloInnerMesh.rotation.x = -Math.PI / 2.6;
    haloInnerMesh.rotation.y = 0.35;
    shieldGroup.add(haloInnerMesh);

    // Ground Contact Shadow
    const shadowGeo = new THREE.PlaneGeometry(5.6, 3.6);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      depthWrite: false,
      opacity: 0.52,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.82;
    stagePivot.add(shadowPlane);

    // Sync strap attachments helper (called whenever fold updates)
    const syncAttachments = (fold: number) => {
      // Keeper loop at left tip: lies flat in strap plane when open, hinges 90° to clasp when closed
      const hingeFactor = smoothstep(0.18, 0.78, fold);
      const keeperS = -HALF_LEN + 0.02 + hingeFactor * 0.12;
      evalStrapFrame(keeperS, fold, _frameOut);
      keeperGroup.position.set(
        _frameOut.px - _frameOut.nx * (hingeFactor * 0.045),
        0,
        _frameOut.pz - _frameOut.nz * (hingeFactor * 0.045)
      );
      keeperGroup.rotation.y =
        Math.atan2(_frameOut.nx, _frameOut.nz) + (Math.PI / 2) * hingeFactor;

      // Sizing holes along left arm
      for (let i = 0; i < holeSValues.length; i++) {
        evalStrapFrame(holeSValues[i], fold, _frameOut);
        const hg = holeGroups[i];
        hg.position.set(_frameOut.px, 0, _frameOut.pz);
        hg.rotation.y = Math.atan2(_frameOut.nx, _frameOut.nz);
      }

      // Brushed steel clasp pin near right tip
      evalStrapFrame(HALF_LEN - 0.22, fold, _frameOut);
      studGroup.position.set(_frameOut.px, 0, _frameOut.pz);
      studGroup.rotation.y = Math.atan2(_frameOut.nx, _frameOut.nz);
    };

    // Anchor helper for SVG leader line
    const getAnchorWorldPos = (
      key: 'qr' | 'strap' | 'clasp' | 'shield',
      fold: number,
      target: THREE.Vector3
    ) => {
      if (key === 'qr') {
        evalStrapFrame(0.18, fold, _frameOut);
        target.set(
          _frameOut.px + _frameOut.nx * 0.09,
          0.1,
          _frameOut.pz + _frameOut.nz * 0.09
        );
      } else if (key === 'strap') {
        evalStrapFrame(-1.7, fold, _frameOut);
        target.set(
          _frameOut.px + _frameOut.nx * 0.09,
          0.08,
          _frameOut.pz + _frameOut.nz * 0.09
        );
      } else if (key === 'clasp') {
        evalStrapFrame(HALF_LEN - 0.22, fold, _frameOut);
        target.set(
          _frameOut.px + _frameOut.nx * 0.12,
          0.06,
          _frameOut.pz + _frameOut.nz * 0.12
        );
      } else {
        target.set(1.1, 0.45, 0.75);
      }
      wristbandGroup.localToWorld(target);
    };

    // Initial geometry build at current scroll position
    sampleKeyframes(scrollMetricsRef.current.globalProgress, _interpolatedPose);
    let currentFold = _interpolatedPose.fold;
    let lastBuiltFold = -1;
    updateStrapGeometries(currentFold, strapPosAttr, strapGeo, ribbonPosAttr, ribbonGeo);
    syncAttachments(currentFold);
    lastBuiltFold = currentFold;

    stagePivot.position.set(
      _interpolatedPose.posX,
      _interpolatedPose.posY,
      _interpolatedPose.posZ
    );
    stagePivot.scale.setScalar(_interpolatedPose.scale);
    wristbandGroup.rotation.set(
      _interpolatedPose.rotX,
      _interpolatedPose.rotY,
      _interpolatedPose.rotZ
    );

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const handlePointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      pointerRef.current.x = THREE.MathUtils.clamp(nx, -1, 1);
      pointerRef.current.y = THREE.MathUtils.clamp(ny, -1, 1);
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const handleResize = () => {
      if (!mount) return;
      const w = mount.clientWidth || window.innerWidth;
      const h = mount.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();
    let currentShieldAlpha = 0;
    let lastEmitTime = -1;
    let lastTextureMode: boolean = selectedColorRef.current === 'polar';

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || !gl.fenceSync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;

      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const metrics = scrollMetricsRef.current;

      sampleKeyframes(metrics.globalProgress, _interpolatedPose);

      const aspectFactor = THREE.MathUtils.clamp(camera.aspect / 1.45, 0.22, 1.0);
      const mobileScaleMul = camera.aspect < 0.85 ? 0.68 : 1.0;

      const targetPosX = _interpolatedPose.posX * aspectFactor;
      const targetPosY = _interpolatedPose.posY;
      const targetScale = _interpolatedPose.scale * mobileScaleMul;

      const posDamp = 4.4;
      const rotDamp = 4.8;

      stagePivot.position.x = THREE.MathUtils.damp(
        stagePivot.position.x,
        targetPosX,
        posDamp,
        delta
      );
      stagePivot.position.y = THREE.MathUtils.damp(
        stagePivot.position.y,
        targetPosY + Math.sin(elapsed * 1.25) * 0.025,
        posDamp,
        delta
      );
      stagePivot.position.z = THREE.MathUtils.damp(
        stagePivot.position.z,
        _interpolatedPose.posZ,
        posDamp,
        delta
      );

      const newScale = THREE.MathUtils.damp(
        stagePivot.scale.x,
        targetScale,
        posDamp,
        delta
      );
      stagePivot.scale.setScalar(newScale);

      // Smooth parametric curling from open strap (0) -> closed ring (1)
      currentFold = THREE.MathUtils.damp(
        currentFold,
        _interpolatedPose.fold,
        4.6,
        delta
      );
      if (Math.abs(currentFold - lastBuiltFold) > 0.0005) {
        updateStrapGeometries(
          currentFold,
          strapPosAttr,
          strapGeo,
          ribbonPosAttr,
          ribbonGeo
        );
        syncAttachments(currentFold);
        lastBuiltFold = currentFold;
      }

      const targetRotX = _interpolatedPose.rotX + pointerRef.current.y * 0.09;
      const targetRotY = _interpolatedPose.rotY + pointerRef.current.x * 0.14;
      const targetRotZ = _interpolatedPose.rotZ;

      wristbandGroup.rotation.x = THREE.MathUtils.damp(
        wristbandGroup.rotation.x,
        targetRotX,
        rotDamp,
        delta
      );
      wristbandGroup.rotation.y = THREE.MathUtils.damp(
        wristbandGroup.rotation.y,
        targetRotY,
        rotDamp,
        delta
      );
      wristbandGroup.rotation.z = THREE.MathUtils.damp(
        wristbandGroup.rotation.z,
        targetRotZ,
        rotDamp,
        delta
      );

      camera.position.z = THREE.MathUtils.damp(
        camera.position.z,
        _interpolatedPose.camZ,
        posDamp,
        delta
      );
      camera.position.y = THREE.MathUtils.damp(
        camera.position.y,
        _interpolatedPose.camY,
        posDamp,
        delta
      );
      camera.lookAt(0, 0, 0);

      // Smooth silicone color blend (Cobalt <-> Polar <-> Black) + graphic ink swap
      const isPolar = selectedColorRef.current === 'polar';
      const targetStrapColor =
        selectedColorRef.current === 'cobalt'
          ? cobaltBase
          : isPolar
          ? polarBase
          : blackBase;
      strapMaterial.color.lerp(targetStrapColor, 1 - Math.exp(-8 * delta));

      if (isPolar !== lastTextureMode) {
        graphicMaterial.map = isPolar ? darkInkGraphicTex : lightInkGraphicTex;
        graphicMaterial.needsUpdate = true;
        lastTextureMode = isPolar;
      }

      // Digital Shield Halo
      currentShieldAlpha = THREE.MathUtils.damp(
        currentShieldAlpha,
        _interpolatedPose.shieldAlpha,
        4.0,
        delta
      );
      haloOuterMat.opacity = currentShieldAlpha * 0.44;
      haloInnerMat.opacity = currentShieldAlpha * 0.28;
      shieldGroup.rotation.z = elapsed * 0.35;
      haloInnerMesh.rotation.z = -elapsed * 0.45;
      shieldGroup.scale.setScalar(0.88 + currentShieldAlpha * 0.14);

      renderer.render(scene, camera);

      if (elapsed - lastEmitTime > 0.04) {
        lastEmitTime = elapsed;
        const anchorKey = SCROLLY_STAGES[metrics.scrollyStage].anchorKey;
        getAnchorWorldPos(anchorKey, currentFold, _projVec);
        _projVec.project(camera);

        const cw = mount?.clientWidth || window.innerWidth;
        const ch = mount?.clientHeight || window.innerHeight;
        const ax = ((_projVec.x + 1) / 2) * cw;
        const ay = ((-_projVec.y + 1) / 2) * ch;

        onScrollStateChangeRef.current({
          globalProgress: metrics.globalProgress,
          scrollyStage: metrics.scrollyStage,
          inScrollyZone: metrics.inScrollyZone,
          anchor: {
            x: ax,
            y: ay,
            visible: metrics.inScrollyZone && _projVec.z < 1 && cw >= 768,
          },
        });
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);

      strapGeo.dispose();
      ribbonGeo.dispose();
      keeperGeo.dispose();
      holeRimGeo.dispose();
      holePlugGeo.dispose();
      studCapGeo.dispose();
      studStemGeo.dispose();
      haloOuterGeo.dispose();
      haloInnerGeo.dispose();
      shadowGeo.dispose();

      strapMaterial.dispose();
      graphicMaterial.dispose();
      brushedSteelMaterial.dispose();
      holeRecessMaterial.dispose();
      holeRimMaterial.dispose();
      haloOuterMat.dispose();
      haloInnerMat.dispose();
      shadowMat.dispose();

      siliconeBumpTex.dispose();
      lightInkGraphicTex.dispose();
      darkInkGraphicTex.dispose();
      shadowTexture.dispose();
      envRT.dispose();

      renderer.dispose();
      if (canvas.parentNode === mount) {
        mount.removeChild(canvas);
      }
    };
  }, []);

  if (!webglAvailable) return null;

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="fixed inset-0 top-16 z-[1] pointer-events-none"
    />
  );
};
