import * as THREE from 'three';
import { CharacterSpec } from '../game/GameState';

export interface CharacterMaterialSet {
  skin: THREE.MeshPhysicalMaterial;
  lip: THREE.MeshPhysicalMaterial;
  hair: THREE.MeshStandardMaterial;
  eyeWhite: THREE.MeshPhysicalMaterial;
  iris: THREE.MeshPhysicalMaterial;
  jacket: THREE.MeshStandardMaterial;
  jacketAccent: THREE.MeshStandardMaterial;
  shirt: THREE.MeshStandardMaterial;
  ankaraTrim: THREE.MeshStandardMaterial;
  trousers: THREE.MeshStandardMaterial;
  shoeUpper: THREE.MeshPhysicalMaterial;
  shoeSole: THREE.MeshStandardMaterial;
  neonTrim: THREE.MeshStandardMaterial;
  hardwareMetal: THREE.MeshStandardMaterial;
  packFabric: THREE.MeshStandardMaterial;
  lastmaVest?: THREE.MeshStandardMaterial;
}

const cachedTextures: {
  skinBump?: THREE.CanvasTexture;
  skinRoughness?: THREE.CanvasTexture;
  hairBump?: THREE.CanvasTexture;
  irisColor?: THREE.CanvasTexture;
  fabricBump?: THREE.CanvasTexture;
} = {};

function createSkinTextures(): { bump: THREE.CanvasTexture; roughness: THREE.CanvasTexture } {
  if (cachedTextures.skinBump && cachedTextures.skinRoughness) {
    return { bump: cachedTextures.skinBump, roughness: cachedTextures.skinRoughness };
  }

  // Subtle organic micro-pore bump & skin sheen variation map
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 128;
  bumpCanvas.height = 128;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1800; i++) {
    const x = (i * 73) % 128;
    const y = (i * 137) % 128;
    const v = 118 + ((i * 29) % 24);
    bCtx.fillStyle = `rgb(${v},${v},${v})`;
    bCtx.fillRect(x, y, 2, 2);
  }
  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(3, 3);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 128;
  roughCanvas.height = 128;
  const rCtx = roughCanvas.getContext('2d')!;
  rCtx.fillStyle = '#929292'; // ~0.57 baseline roughness
  rCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 700; i++) {
    const x = (i * 53) % 128;
    const y = (i * 97) % 128;
    const v = 130 + ((i * 19) % 35);
    rCtx.fillStyle = `rgb(${v},${v},${v})`;
    rCtx.fillRect(x, y, 3, 3);
  }
  const roughness = new THREE.CanvasTexture(roughCanvas);
  roughness.wrapS = roughness.wrapT = THREE.RepeatWrapping;

  cachedTextures.skinBump = bump;
  cachedTextures.skinRoughness = roughness;
  return { bump, roughness };
}

function createHairBumpTexture(): THREE.CanvasTexture {
  if (cachedTextures.hairBump) return cachedTextures.hairBump;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#555555';
  ctx.fillRect(0, 0, 128, 128);

  // Coiled Afro curl clusters
  for (let y = 4; y < 128; y += 7) {
    for (let x = 4; x < 128; x += 7) {
      const jitterX = ((x * 17 + y * 31) % 5) - 2;
      const jitterY = ((x * 23 + y * 13) % 5) - 2;
      ctx.fillStyle = '#d4d4d4';
      ctx.beginPath();
      ctx.arc(x + jitterX, y + jitterY, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#262626';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  cachedTextures.hairBump = tex;
  return tex;
}

function createIrisTexture(): THREE.CanvasTexture {
  if (cachedTextures.irisColor) return cachedTextures.irisColor;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(64, 64, 14, 64, 64, 62);
  grad.addColorStop(0, '#09090b');
  grad.addColorStop(0.38, '#09090b');
  grad.addColorStop(0.42, '#3f1d0b');
  grad.addColorStop(0.75, '#5c2d14');
  grad.addColorStop(0.95, '#1c0f08');
  grad.addColorStop(1, '#09090b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  // Subtle iris fibers
  ctx.strokeStyle = 'rgba(180, 110, 60, 0.25)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(64 + Math.cos(a) * 28, 64 + Math.sin(a) * 28);
    ctx.lineTo(64 + Math.cos(a) * 56, 64 + Math.sin(a) * 56);
    ctx.stroke();
  }

  // Stylized CGI specular catchlight dot
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.beginPath();
  ctx.arc(48, 46, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.beginPath();
  ctx.arc(80, 82, 4.5, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedTextures.irisColor = tex;
  return tex;
}

function createFabricBumpTexture(): THREE.CanvasTexture {
  if (cachedTextures.fabricBump) return cachedTextures.fabricBump;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? '#969696' : '#6c6c6c';
    ctx.fillRect(0, y, 128, 2);
  }
  for (let x = 0; x < 128; x += 4) {
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(x, 0, 1, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  cachedTextures.fabricBump = tex;
  return tex;
}

function createAnkaraTrimTexture(primaryHex: number, secondaryHex: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const pCol = `#${new THREE.Color(primaryHex).getHexString()}`;
  const sCol = `#${new THREE.Color(secondaryHex).getHexString()}`;

  ctx.fillStyle = pCol;
  ctx.fillRect(0, 0, 128, 128);

  // Geometric Nigerian Ankara diamond & chevron motif
  ctx.fillStyle = sCol;
  for (let y = 0; y < 128; y += 32) {
    for (let x = 0; x < 128; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x + 16, y + 3);
      ctx.lineTo(x + 29, y + 16);
      ctx.lineTo(x + 16, y + 29);
      ctx.lineTo(x + 3, y + 16);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(x + 16, y + 16, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = sCol;
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

function createLastmaVestTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  // Hi-vis Lagos LASTMA yellow vest with maroon border & silver reflective band
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 14, 256, 12);
  ctx.fillRect(0, 102, 256, 12);

  ctx.fillStyle = '#881337';
  ctx.fillRect(18, 34, 220, 58);
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 36, 216, 54);

  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('LASTMA', 128, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCharacterMaterials(spec: CharacterSpec, forPursuer = false): CharacterMaterialSet {
  const { bump: skinBump, roughness: skinRough } = createSkinTextures();
  const hairBump = createHairBumpTexture();
  const irisMap = createIrisTexture();
  const fabricBump = createFabricBumpTexture();

  // Warm subsurface-style velvety skin shader using MeshPhysicalMaterial sheen
  const skinBase = new THREE.Color(spec.skinColor);
  const sheenTint = skinBase.clone().lerp(new THREE.Color(0xd97746), 0.55);

  const skin = new THREE.MeshPhysicalMaterial({
    color: spec.skinColor,
    roughness: 0.54,
    metalness: 0.02,
    roughnessMap: skinRough,
    bumpMap: skinBump,
    bumpScale: 0.006,
    sheen: 0.42,
    sheenRoughness: 0.68,
    sheenColor: sheenTint,
    clearcoat: 0.07,
    clearcoatRoughness: 0.65,
  });

  const lipColor = skinBase.clone().multiplyScalar(0.76).lerp(new THREE.Color(0x7c3f38), 0.35);
  const lip = new THREE.MeshPhysicalMaterial({
    color: lipColor,
    roughness: 0.38,
    clearcoat: 0.2,
    clearcoatRoughness: 0.45,
  });

  const hair = new THREE.MeshStandardMaterial({
    color: spec.hairColor,
    roughness: 0.84,
    metalness: 0.04,
    bumpMap: hairBump,
    bumpScale: 0.018,
  });

  const eyeWhite = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.14,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08,
  });

  const iris = new THREE.MeshPhysicalMaterial({
    map: irisMap,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });

  const jacket = new THREE.MeshStandardMaterial({
    color: spec.outfitPrimary,
    roughness: 0.56,
    metalness: 0.08,
    bumpMap: fabricBump,
    bumpScale: 0.012,
    side: THREE.DoubleSide,
  });

  const jacketAccent = new THREE.MeshStandardMaterial({
    color: spec.outfitSecondary,
    roughness: 0.42,
    metalness: 0.14,
    bumpMap: fabricBump,
    bumpScale: 0.008,
  });

  const shirt = new THREE.MeshStandardMaterial({
    color: forPursuer ? 0xfef08a : 0xf1f5f9,
    roughness: 0.72,
    metalness: 0.02,
    bumpMap: fabricBump,
    bumpScale: 0.009,
  });

  const ankaraTex = createAnkaraTrimTexture(spec.outfitPrimary, spec.outfitSecondary);
  const ankaraTrim = new THREE.MeshStandardMaterial({
    map: ankaraTex,
    roughness: 0.55,
    metalness: 0.05,
  });

  const trousers = new THREE.MeshStandardMaterial({
    color: forPursuer ? 0x0f172a : 0x1e293b,
    roughness: 0.74,
    metalness: 0.05,
    bumpMap: fabricBump,
    bumpScale: 0.014,
  });

  const shoeUpper = new THREE.MeshPhysicalMaterial({
    color: spec.shoeColor,
    roughness: 0.34,
    metalness: 0.14,
    clearcoat: 0.52,
    clearcoatRoughness: 0.25,
  });

  const shoeSole = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.58,
    metalness: 0.04,
  });

  const neonTrim = new THREE.MeshStandardMaterial({
    color: forPursuer ? 0xfbbf24 : spec.outfitSecondary,
    emissive: forPursuer ? 0xf59e0b : spec.outfitSecondary,
    emissiveIntensity: 0.9,
    roughness: 0.24,
  });

  const hardwareMetal = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.24,
    metalness: 0.85,
  });

  const packFabric = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.58,
    metalness: 0.18,
    bumpMap: fabricBump,
    bumpScale: 0.01,
  });

  const lastmaVest = forPursuer
    ? new THREE.MeshStandardMaterial({
        map: createLastmaVestTexture(),
        roughness: 0.42,
        metalness: 0.14,
      })
    : undefined;

  return {
    skin,
    lip,
    hair,
    eyeWhite,
    iris,
    jacket,
    jacketAccent,
    shirt,
    ankaraTrim,
    trousers,
    shoeUpper,
    shoeSole,
    neonTrim,
    hardwareMetal,
    packFabric,
    lastmaVest,
  };
}
