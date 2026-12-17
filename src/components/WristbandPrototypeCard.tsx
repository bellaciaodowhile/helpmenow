import React, { useEffect, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Download } from 'lucide-react';
import {
  WRISTBAND_COLOR_OPTIONS,
  type WristbandColor,
} from '../data/helpMeNowData';
import { loadMonochromeIsotipo } from '../utils/isotipoAsset';

interface WristbandPrototypeCardProps {
  onViewBatches: () => void;
}

const STRAP_LENGTH = 6.6;
const HALF_LEN = STRAP_LENGTH / 2;
const STRAP_SEGMENTS = 136;
const PROFILE_STEPS = 20;
const RIBBON_SEGMENTS = 120;
const RIBBON_ROWS = 4;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function evalStrapFrame(
  s: number,
  fold: number,
  out: { px: number; pz: number; nx: number; nz: number; hw: number; ht: number }
) {
  const f = Math.max(0, Math.min(1, fold));
  const fSmooth = f * f * (3 - 2 * f);

  const bulge = 0.155 * Math.exp(-Math.pow(s / 0.92, 4));
  const endDist = HALF_LEN - Math.abs(s);
  const tipRound = endDist < 0.24 ? Math.sqrt(Math.max(0.06, endDist / 0.24)) : 1.0;
  out.hw = (0.245 + bulge) * tipRound;
  out.ht = (0.062 + bulge * 0.08) * (endDist < 0.12 ? 0.85 : 1.0);

  const k = fSmooth * 1.135;
  const ovalZ = 1 - 0.3 * fSmooth;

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

  let tx = Math.cos(angle);
  let tz = -Math.sin(angle) * ovalZ;
  const tLen = Math.hypot(tx, tz) || 1;
  tx /= tLen;
  tz /= tLen;
  const nx = -tz;
  const nz = tx;

  const tuck = fSmooth * 0.145 * smoothstep(1.25, 2.85, s);
  px -= nx * tuck;
  pz -= nz * tuck;

  out.px = px;
  out.pz = pz;
  out.nx = nx;
  out.nz = nz;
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
    grad.addColorStop(0, 'rgba(10, 37, 64, 0.22)');
    grad.addColorStop(0.55, 'rgba(0, 87, 255, 0.08)');
    grad.addColorStop(1, 'rgba(244, 248, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

async function createExactStrapTexture(lightInk: boolean): Promise<THREE.CanvasTexture> {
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

  ctx.fillStyle = secondaryInk;
  ctx.font = '800 78px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SOS · ID', width * 0.345, cy + 2);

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

  const centerClearRadius = 4.6;
  ctx.fillStyle = primaryInk;
  for (let r = 0; r < modules; r++) {
    for (let c = 0; c < modules; c++) {
      if (isFinder(r, c)) continue;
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
      const distFromCenter = Math.hypot(c + 0.5 - modules / 2, r + 0.5 - modules / 2);
      if (distFromCenter < centerClearRadius) continue;

      if (nextBit() || (r === 6 && c % 2 === 0) || (c === 6 && r % 2 === 0)) {
        ctx.fillRect(qrX + c * cell + 1, qrY + r * cell + 1, cell - 2, cell - 2);
      }
    }
  }

  ctx.fillStyle = primaryInk;
  ctx.font = '800 72px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('HelpMeNow', width * 0.725, cy + 2);

  try {
    const assets = await loadMonochromeIsotipo(primaryInk);
    const logoSize = 108;
    ctx.drawImage(
      assets.canvas,
      centerX - logoSize / 2,
      cy - logoSize / 2,
      logoSize,
      logoSize
    );
  } catch {
    // Keep clean QR if isotipo fails to load
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

async function renderExactWristbandPrototypePng(
  color: WristbandColor,
  pose: 'closed' | 'flat'
): Promise<string | null> {
  const width = 1200;
  const height = 900;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }

  renderer.setSize(width, height, false);
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = null;

  const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 60);
  if (pose === 'closed') {
    camera.position.set(0, 0.36, 3.35);
  } else {
    camera.position.set(0, 0.32, 6.2);
  }
  camera.lookAt(0, 0, 0);

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
  scene.environment = envRT.texture;
  roomEnv.dispose();
  pmremGenerator.dispose();

  const hemiLight = new THREE.HemisphereLight('#ECF4FF', '#B5CBE8', 0.95);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight('#FFFDF8', 1.65);
  keyLight.position.set(4.5, 6.2, 5.4);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight('#7EB2FF', 1.15);
  rimLight.position.set(-5.0, 3.0, -4.5);
  scene.add(rimLight);

  const isPolar = color === 'polar';
  const strapHex =
    color === 'cobalt' ? '#0052CC' : isPolar ? '#EDF3FC' : '#252B34';

  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const siliconeBumpTex = createSiliconeMicroTexture();
  const graphicTex = await createExactStrapTexture(!isPolar);
  graphicTex.anisotropy = maxAniso;
  const shadowTexture = createContactShadowTexture();

  const strapMaterial = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(strapHex),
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
    map: graphicTex,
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

  const stagePivot = new THREE.Group();
  scene.add(stagePivot);

  const wristbandGroup = new THREE.Group();
  stagePivot.add(wristbandGroup);

  const fold = pose === 'closed' ? 1.0 : 0.0;
  const frameOut = { px: 0, pz: 0, nx: 0, nz: 1, hw: 0.25, ht: 0.068 };

  // 1. Strap Mesh
  const strapStride = PROFILE_STEPS + 1;
  const strapVertCount = (STRAP_SEGMENTS + 1) * strapStride;
  const strapPositions = new Float32Array(strapVertCount * 3);
  const strapUvs = new Float32Array(strapVertCount * 2);
  const strapIndices: number[] = [];

  for (let i = 0; i <= STRAP_SEGMENTS; i++) {
    const u = i / STRAP_SEGMENTS;
    const s = -HALF_LEN + u * STRAP_LENGTH;
    evalStrapFrame(s, fold, frameOut);
    for (let j = 0; j <= PROFILE_STEPS; j++) {
      const v = j / PROFILE_STEPS;
      const phi = v * Math.PI * 2;
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);
      const radial = Math.sign(cosP) * Math.pow(Math.abs(cosP), 0.52) * frameOut.ht;
      const y = Math.sign(sinP) * Math.pow(Math.abs(sinP), 0.52) * frameOut.hw;

      const idx = (i * strapStride + j) * 3;
      strapPositions[idx] = frameOut.px + frameOut.nx * radial;
      strapPositions[idx + 1] = y;
      strapPositions[idx + 2] = frameOut.pz + frameOut.nz * radial;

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
      strapIndices.push(a, b, d, b, c, d);
    }
  }
  const strapGeo = new THREE.BufferGeometry();
  strapGeo.setAttribute('position', new THREE.BufferAttribute(strapPositions, 3));
  strapGeo.setAttribute('uv', new THREE.BufferAttribute(strapUvs, 2));
  strapGeo.setIndex(strapIndices);
  strapGeo.computeVertexNormals();
  const strapMesh = new THREE.Mesh(strapGeo, strapMaterial);
  strapMesh.castShadow = true;
  strapMesh.receiveShadow = true;
  wristbandGroup.add(strapMesh);

  // 2. Graphic Ribbon Mesh
  const ribStride = RIBBON_ROWS + 1;
  const ribVertCount = (RIBBON_SEGMENTS + 1) * ribStride;
  const ribPositions = new Float32Array(ribVertCount * 3);
  const ribUvs = new Float32Array(ribVertCount * 2);
  const ribIndices: number[] = [];
  const ribSpan = STRAP_LENGTH - 0.34;
  const ribStart = -ribSpan / 2;

  for (let i = 0; i <= RIBBON_SEGMENTS; i++) {
    const u = i / RIBBON_SEGMENTS;
    const s = ribStart + u * ribSpan;
    evalStrapFrame(s, fold, frameOut);
    const offset = frameOut.ht + 0.004;
    for (let j = 0; j <= RIBBON_ROWS; j++) {
      const v = j / RIBBON_ROWS;
      const y = (v - 0.5) * (frameOut.hw * 1.66);
      const idx = (i * ribStride + j) * 3;
      ribPositions[idx] = frameOut.px + frameOut.nx * offset;
      ribPositions[idx + 1] = y;
      ribPositions[idx + 2] = frameOut.pz + frameOut.nz * offset;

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
      ribIndices.push(a, b, d, b, c, d);
    }
  }
  const ribbonGeo = new THREE.BufferGeometry();
  ribbonGeo.setAttribute('position', new THREE.BufferAttribute(ribPositions, 3));
  ribbonGeo.setAttribute('uv', new THREE.BufferAttribute(ribUvs, 2));
  ribbonGeo.setIndex(ribIndices);
  ribbonGeo.computeVertexNormals();
  wristbandGroup.add(new THREE.Mesh(ribbonGeo, graphicMaterial));

  // 3. Keeper Loop
  const keeperShape = createRoundedRectShape(0.34, 0.64, 0.11);
  keeperShape.holes.push(createRoundedRectShape(0.22, 0.51, 0.06));
  const keeperGeo = new THREE.ExtrudeGeometry(keeperShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.018,
    bevelSegments: 3,
  });
  keeperGeo.center();
  const keeperMesh = new THREE.Mesh(keeperGeo, strapMaterial);
  const hingeFactor = smoothstep(0.18, 0.78, fold);
  const keeperS = -HALF_LEN + 0.02 + hingeFactor * 0.12;
  evalStrapFrame(keeperS, fold, frameOut);
  keeperMesh.position.set(
    frameOut.px - frameOut.nx * (hingeFactor * 0.045),
    0,
    frameOut.pz - frameOut.nz * (hingeFactor * 0.045)
  );
  keeperMesh.rotation.y =
    Math.atan2(frameOut.nx, frameOut.nz) + (Math.PI / 2) * hingeFactor;
  wristbandGroup.add(keeperMesh);

  // 4. Seven Sizing Holes
  const holeSValues = [-2.68, -2.47, -2.26, -2.05, -1.84, -1.63, -1.42];
  const holeRimGeo = new THREE.TorusGeometry(0.044, 0.008, 10, 22);
  const holePlugGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.135, 16);
  for (const sHole of holeSValues) {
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

    evalStrapFrame(sHole, fold, frameOut);
    g.position.set(frameOut.px, 0, frameOut.pz);
    g.rotation.y = Math.atan2(frameOut.nx, frameOut.nz);
    wristbandGroup.add(g);
  }

  // 5. Brushed Steel Clasp Stud Pin
  const studGroup = new THREE.Group();
  const studCapGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.036, 28);
  const studStemGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.15, 20);
  const studCap = new THREE.Mesh(studCapGeo, brushedSteelMaterial);
  studCap.rotation.x = Math.PI / 2;
  studCap.position.z = 0.072;
  studGroup.add(studCap);

  const studBackCap = new THREE.Mesh(studCapGeo, brushedSteelMaterial);
  studBackCap.rotation.x = Math.PI / 2;
  studBackCap.position.z = -0.068;
  studBackCap.scale.setScalar(0.85);
  studGroup.add(studBackCap);

  const studStem = new THREE.Mesh(studStemGeo, brushedSteelMaterial);
  studStem.rotation.x = Math.PI / 2;
  studGroup.add(studStem);

  evalStrapFrame(HALF_LEN - 0.22, fold, frameOut);
  studGroup.position.set(frameOut.px, 0, frameOut.pz);
  studGroup.rotation.y = Math.atan2(frameOut.nx, frameOut.nz);
  wristbandGroup.add(studGroup);

  // 6. Shadow Plane
  const shadowGeo = new THREE.PlaneGeometry(5.6, 3.6);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTexture,
    transparent: true,
    depthWrite: false,
    opacity: 0.45,
  });
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = -0.78;
  stagePivot.add(shadowPlane);

  if (pose === 'closed') {
    wristbandGroup.rotation.set(0.24, -0.34, -0.02);
    stagePivot.position.set(0, 0.04, 0.12);
    stagePivot.scale.setScalar(1.06);
  } else {
    wristbandGroup.rotation.set(0.24, 0, 0);
    stagePivot.position.set(0, 0.02, 0);
    stagePivot.scale.setScalar(0.68);
  }

  renderer.render(scene, camera);

  // Composite onto crisp ice-blue studio background so downloaded PNG looks finished
  const outCanvas = document.createElement('canvas');
  outCanvas.width = width;
  outCanvas.height = height;
  const outCtx = outCanvas.getContext('2d');
  let dataUrl: string | null = null;
  if (outCtx) {
    const bgGrad = outCtx.createRadialGradient(
      width * 0.5,
      height * 0.44,
      60,
      width * 0.5,
      height * 0.5,
      width * 0.68
    );
    bgGrad.addColorStop(0, '#FFFFFF');
    bgGrad.addColorStop(0.55, '#F4F8FF');
    bgGrad.addColorStop(1, '#E1EDFF');
    outCtx.fillStyle = bgGrad;
    outCtx.fillRect(0, 0, width, height);
    outCtx.drawImage(renderer.domElement, 0, 0, width, height);
    dataUrl = outCanvas.toDataURL('image/png');
  } else {
    dataUrl = renderer.domElement.toDataURL('image/png');
  }

  // Cleanly dispose GPU resources immediately
  strapGeo.dispose();
  ribbonGeo.dispose();
  keeperGeo.dispose();
  holeRimGeo.dispose();
  holePlugGeo.dispose();
  studCapGeo.dispose();
  studStemGeo.dispose();
  shadowGeo.dispose();
  strapMaterial.dispose();
  graphicMaterial.dispose();
  brushedSteelMaterial.dispose();
  holeRecessMaterial.dispose();
  holeRimMaterial.dispose();
  shadowMat.dispose();
  siliconeBumpTex.dispose();
  graphicTex.dispose();
  shadowTexture.dispose();
  envRT.dispose();
  renderer.dispose();

  return dataUrl;
}

export const WristbandPrototypeCard: React.FC<WristbandPrototypeCardProps> = ({
  onViewBatches,
}) => {
  const [selectedColor, setSelectedColor] = useState<WristbandColor>('black');
  const [pose, setPose] = useState<'closed' | 'flat'>('closed');
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);
  const [rendering, setRendering] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setRendering(true);

    renderExactWristbandPrototypePng(selectedColor, pose)
      .then((src) => {
        if (!cancelled) {
          setPreviewSrc(src);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setRendering(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [selectedColor, pose]);

  const activeColorMeta =
    WRISTBAND_COLOR_OPTIONS.find((c) => c.id === selectedColor) ||
    WRISTBAND_COLOR_OPTIONS[0];

  return (
    <div className="rounded-2xl bg-[#F4F8FF] border border-[#DCE8FF] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-extrabold text-[#0A2540]">
          Prototipo en promoción (3D)
        </h3>
        <span className="font-mono text-xs font-bold text-[#0057FF] tabular-nums">
          $25.00
        </span>
      </div>

      <div className="rounded-xl overflow-hidden border border-[#DCE8FF] bg-white relative aspect-[4/3] flex items-center justify-center">
        {previewSrc ? (
          <img
            src={previewSrc}
            alt={`Prototipo 3D pulsera HelpMeNow color ${activeColorMeta.shortLabel}`}
            referrerPolicy="no-referrer"
            className={`w-full h-full object-cover transition-opacity duration-200 ${
              rendering ? 'opacity-60' : 'opacity-100'
            }`}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-b from-white via-[#F4F8FF] to-[#E6F0FF] flex flex-col items-center justify-center p-4 text-center">
            <div
              className="w-40 h-10 rounded-full flex items-center justify-center shadow-sm border border-[#BFD6FF]"
              style={{ backgroundColor: activeColorMeta.swatchHex }}
            >
              <span
                className={`font-mono text-[11px] font-extrabold ${
                  selectedColor === 'polar' ? 'text-[#0A2540]' : 'text-white'
                }`}
              >
                SOS · ID · QR · HelpMeNow
              </span>
            </div>
            <p className="mt-2 text-xs text-[#4A678C]">
              {rendering ? 'Renderizando modelo 3D...' : 'Vista previa del prototipo'}
            </p>
          </div>
        )}
      </div>

      {/* Controls: 3 promoted colors + pose toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <div className="flex items-center gap-1.5" role="group" aria-label="Color del prototipo">
          {WRISTBAND_COLOR_OPTIONS.map((opt) => {
            const active = opt.id === selectedColor;
            return (
              <button
                key={opt.id}
                type="button"
                title={opt.label}
                aria-label={opt.label}
                aria-pressed={active}
                onClick={() => setSelectedColor(opt.id)}
                className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer ${
                  active ? 'scale-110 ring-2 ring-[#0057FF] ring-offset-1' : 'opacity-80 hover:opacity-100'
                }`}
                style={{
                  backgroundColor: opt.swatchHex,
                  borderColor: opt.borderHex,
                }}
              />
            );
          })}
          <span className="ml-1 text-[11px] font-bold text-[#3B5575]">
            {activeColorMeta.shortLabel}
          </span>
        </div>

        <div className="inline-flex rounded-lg border border-[#BFD6FF] bg-white p-0.5">
          <button
            type="button"
            onClick={() => setPose('closed')}
            className={`px-2 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
              pose === 'closed'
                ? 'bg-[#0057FF] text-white'
                : 'text-[#4A678C] hover:text-[#0A2540]'
            }`}
          >
            Cerrada
          </button>
          <button
            type="button"
            onClick={() => setPose('flat')}
            className={`px-2 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
              pose === 'flat'
                ? 'bg-[#0057FF] text-white'
                : 'text-[#4A678C] hover:text-[#0A2540]'
            }`}
          >
            Abierta
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#DCE8FF] text-xs">
        {previewSrc ? (
          <a
            href={previewSrc}
            download={`helpmenow-prototipo-${selectedColor}-${pose}.png`}
            className="inline-flex items-center gap-1 font-bold text-[#0A2540] hover:text-[#0057FF]"
          >
            <Download className="w-3.5 h-3.5 text-[#0057FF]" />
            <span>Descargar imagen</span>
          </a>
        ) : (
          <span className="font-semibold text-[#3B5575]">Silicona IP68 · QR</span>
        )}
        <button
          type="button"
          onClick={onViewBatches}
          className="font-bold text-[#0057FF] hover:underline cursor-pointer whitespace-nowrap"
        >
          Ver lotes →
        </button>
      </div>
    </div>
  );
};
