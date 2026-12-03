import * as THREE from 'three';

export class MaterialLibrary {
  private maxAnisotropy = 1;
  private textures: THREE.Texture[] = [];
  private materials: THREE.Material[] = [];

  public roadMaterial!: THREE.MeshPhysicalMaterial;
  public sidewalkMaterial!: THREE.MeshStandardMaterial;
  public outerGroundMaterial!: THREE.MeshStandardMaterial;
  public danfoSideMaterial!: THREE.MeshPhysicalMaterial;
  public kekeSideMaterial!: THREE.MeshPhysicalMaterial;
  public billboardTextures: THREE.CanvasTexture[] = [];
  public billboardMaterials: THREE.MeshStandardMaterial[] = [];
  public buildingFacadeTextures: THREE.CanvasTexture[] = [];
  public coinMaterial!: THREE.MeshStandardMaterial;
  public tireMaterial!: THREE.MeshStandardMaterial;
  public chromeMaterial!: THREE.MeshPhysicalMaterial;
  public glassMaterial!: THREE.MeshPhysicalMaterial;
  public hazardStripeMaterial!: THREE.MeshStandardMaterial;
  public roadSignMaterials: THREE.MeshStandardMaterial[] = [];
  public neonCyanMat!: THREE.MeshStandardMaterial;
  public neonAmberMat!: THREE.MeshStandardMaterial;
  public neonEmeraldMat!: THREE.MeshStandardMaterial;
  public waterMaterial!: THREE.MeshPhysicalMaterial;

  constructor(maxAnisotropy: number) {
    this.maxAnisotropy = maxAnisotropy;
    this.initTexturesAndMaterials();
  }

  private registerTexture<T extends THREE.Texture>(tex: T, isColor = true): T {
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = this.maxAnisotropy;
    this.textures.push(tex);
    return tex;
  }

  private registerMaterial<T extends THREE.Material>(mat: T): T {
    this.materials.push(mat);
    return mat;
  }

  private initTexturesAndMaterials(): void {
    // 1. Multi-layer Reflective Lagos Asphalt (Diffuse + Roughness Map + Bump Map + AO Edge Shading)
    const roadCanvas = document.createElement('canvas');
    roadCanvas.width = 512;
    roadCanvas.height = 512;
    const rctx = roadCanvas.getContext('2d')!;
    rctx.fillStyle = '#232832';
    rctx.fillRect(0, 0, 512, 512);

    // Roughness map canvas (darker = glossy sun-reflecting tire tracks & damp sheen)
    const roughCanvas = document.createElement('canvas');
    roughCanvas.width = 512;
    roughCanvas.height = 512;
    const rgctx = roughCanvas.getContext('2d')!;
    rgctx.fillStyle = '#b8b8b8'; // ~0.72 roughness baseline
    rgctx.fillRect(0, 0, 512, 512);

    // Bump map canvas
    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = 512;
    bumpCanvas.height = 512;
    const bctx = bumpCanvas.getContext('2d')!;
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, 512, 512);

    // Subtle longitudinal tire wear polishing in all 3 lanes
    const laneCenters = [94, 256, 418];
    laneCenters.forEach((lx) => {
      const wearGrad = rgctx.createLinearGradient(lx - 42, 0, lx + 42, 0);
      wearGrad.addColorStop(0, 'rgba(55,55,55,0)');
      wearGrad.addColorStop(0.3, 'rgba(55,55,55,0.55)');
      wearGrad.addColorStop(0.5, 'rgba(35,35,35,0.7)');
      wearGrad.addColorStop(0.7, 'rgba(55,55,55,0.55)');
      wearGrad.addColorStop(1, 'rgba(55,55,55,0)');
      rgctx.fillStyle = wearGrad;
      rgctx.fillRect(lx - 42, 0, 84, 512);
    });

    // Subtle puddle reflection patches for sunset reflections
    for (let i = 0; i < 6; i++) {
      const px = 70 + ((i * 89) % 370);
      const py = 50 + ((i * 137) % 410);
      const pg = rgctx.createRadialGradient(px, py, 6, px, py, 44);
      pg.addColorStop(0, '#1e1e1e');
      pg.addColorStop(0.65, '#3d3d3d');
      pg.addColorStop(1, 'rgba(180,180,180,0)');
      rgctx.fillStyle = pg;
      rgctx.fillRect(px - 46, py - 46, 92, 92);
    }

    // Fine aggregate mineral grain
    for (let i = 0; i < 3600; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const v = 28 + Math.floor(Math.random() * 32);
      rctx.fillStyle = `rgb(${v},${v + 3},${v + 7})`;
      rctx.fillRect(x, y, 2, 2);

      const bv = 108 + Math.floor(Math.random() * 40);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x, y, 2, 2);
    }

    // Baked kerb ambient occlusion along left/right edges of roadway
    const aoLeft = rctx.createLinearGradient(0, 0, 38, 0);
    aoLeft.addColorStop(0, 'rgba(5, 8, 15, 0.72)');
    aoLeft.addColorStop(1, 'rgba(5, 8, 15, 0)');
    rctx.fillStyle = aoLeft;
    rctx.fillRect(0, 0, 38, 512);

    const aoRight = rctx.createLinearGradient(474, 0, 512, 0);
    aoRight.addColorStop(0, 'rgba(5, 8, 15, 0)');
    aoRight.addColorStop(1, 'rgba(5, 8, 15, 0.72)');
    rctx.fillStyle = aoRight;
    rctx.fillRect(474, 0, 38, 512);

    // Crisp outer edge white lines & warm Lagos yellow dashed lane dividers
    rctx.fillStyle = '#f8fafc';
    rctx.fillRect(18, 0, 9, 512);
    rctx.fillRect(485, 0, 9, 512);
    rctx.fillStyle = '#fbbf24';
    for (let y = 16; y < 512; y += 96) {
      rctx.fillRect(168, y, 10, 54);
      rctx.fillRect(334, y, 10, 54);
    }

    const roadTex = this.registerTexture(new THREE.CanvasTexture(roadCanvas), true);
    roadTex.wrapS = THREE.ClampToEdgeWrapping;
    roadTex.wrapT = THREE.RepeatWrapping;
    roadTex.repeat.set(1, 2);

    const roadRoughTex = this.registerTexture(new THREE.CanvasTexture(roughCanvas), false);
    roadRoughTex.wrapS = THREE.ClampToEdgeWrapping;
    roadRoughTex.wrapT = THREE.RepeatWrapping;
    roadRoughTex.repeat.set(1, 2);

    const roadBumpTex = this.registerTexture(new THREE.CanvasTexture(bumpCanvas), false);
    roadBumpTex.wrapS = THREE.ClampToEdgeWrapping;
    roadBumpTex.wrapT = THREE.RepeatWrapping;
    roadBumpTex.repeat.set(1, 2);

    this.roadMaterial = this.registerMaterial(
      new THREE.MeshPhysicalMaterial({
        map: roadTex,
        roughnessMap: roadRoughTex,
        bumpMap: roadBumpTex,
        bumpScale: 0.035,
        roughness: 0.72,
        metalness: 0.08,
        clearcoat: 0.28,
        clearcoatRoughness: 0.22,
        envMapIntensity: 1.15,
      }),
    );

    // 1b. Sidewalk Interlocking Stone Paving Texture + Baked Curb AO
    const swCanvas = document.createElement('canvas');
    swCanvas.width = 256;
    swCanvas.height = 256;
    const swCtx = swCanvas.getContext('2d')!;
    swCtx.fillStyle = '#cbd5e1';
    swCtx.fillRect(0, 0, 256, 256);
    swCtx.strokeStyle = 'rgba(15, 23, 42, 0.16)';
    swCtx.lineWidth = 2;
    for (let y = 0; y < 256; y += 32) {
      const offset = (y / 32) % 2 === 0 ? 0 : 32;
      for (let x = -32; x < 256; x += 64) {
        swCtx.strokeRect(x + offset, y, 64, 32);
      }
    }
    const swAo = swCtx.createLinearGradient(0, 0, 256, 0);
    swAo.addColorStop(0, 'rgba(15, 23, 42, 0.22)');
    swAo.addColorStop(0.2, 'rgba(15, 23, 42, 0)');
    swAo.addColorStop(0.8, 'rgba(15, 23, 42, 0)');
    swAo.addColorStop(1, 'rgba(15, 23, 42, 0.3)');
    swCtx.fillStyle = swAo;
    swCtx.fillRect(0, 0, 256, 256);
    const swTex = this.registerTexture(new THREE.CanvasTexture(swCanvas), true);
    swTex.wrapS = THREE.RepeatWrapping;
    swTex.wrapT = THREE.RepeatWrapping;
    swTex.repeat.set(1, 6);
    this.sidewalkMaterial = this.registerMaterial(
      new THREE.MeshStandardMaterial({ map: swTex, roughness: 0.84, metalness: 0.05 }),
    );
    this.outerGroundMaterial = this.registerMaterial(
      new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.94, metalness: 0.02 }),
    );

    // 2. Danfo Bus Yellow + Twin Black Stripe Texture (Clearcoat Metallic Paint)
    const danfoCanvas = document.createElement('canvas');
    danfoCanvas.width = 256;
    danfoCanvas.height = 256;
    const dctx = danfoCanvas.getContext('2d')!;
    dctx.fillStyle = '#facc15';
    dctx.fillRect(0, 0, 256, 256);
    // Subtle lower panel AO shade
    const dAo = dctx.createLinearGradient(0, 180, 0, 256);
    dAo.addColorStop(0, 'rgba(0,0,0,0)');
    dAo.addColorStop(1, 'rgba(15,23,42,0.28)');
    dctx.fillStyle = dAo;
    dctx.fillRect(0, 180, 256, 76);
    // Twin black Lagos stripes
    dctx.fillStyle = '#0f172a';
    dctx.fillRect(0, 148, 256, 16);
    dctx.fillRect(0, 174, 256, 10);
    // Side windows with sky glint
    for (let wx = 18; wx < 220; wx += 56) {
      dctx.fillStyle = '#0f172a';
      dctx.fillRect(wx - 2, 42, 46, 76);
      dctx.fillStyle = '#1e293b';
      dctx.fillRect(wx, 44, 42, 72);
      dctx.fillStyle = '#fde68a';
      dctx.fillRect(wx + 4, 48, 34, 14);
    }
    const danfoTex = this.registerTexture(new THREE.CanvasTexture(danfoCanvas));
    this.danfoSideMaterial = this.registerMaterial(
      new THREE.MeshPhysicalMaterial({
        map: danfoTex,
        roughness: 0.28,
        metalness: 0.22,
        clearcoat: 0.85,
        clearcoatRoughness: 0.14,
      }),
    );

    // 3. Keke Napep Yellow/Green Texture (Clearcoat)
    const kekeCanvas = document.createElement('canvas');
    kekeCanvas.width = 128;
    kekeCanvas.height = 128;
    const kctx = kekeCanvas.getContext('2d')!;
    kctx.fillStyle = '#fbbf24';
    kctx.fillRect(0, 0, 128, 128);
    kctx.fillStyle = '#15803d';
    kctx.fillRect(0, 88, 128, 40);
    kctx.fillStyle = '#fde68a';
    kctx.fillRect(0, 82, 128, 6);
    const kekeTex = this.registerTexture(new THREE.CanvasTexture(kekeCanvas));
    this.kekeSideMaterial = this.registerMaterial(
      new THREE.MeshPhysicalMaterial({
        map: kekeTex,
        roughness: 0.32,
        metalness: 0.18,
        clearcoat: 0.72,
        clearcoatRoughness: 0.18,
      }),
    );

    // 4. Hazard Stripe Texture (Red/White Barriers & Cones)
    const hazCanvas = document.createElement('canvas');
    hazCanvas.width = 128;
    hazCanvas.height = 128;
    const hctx = hazCanvas.getContext('2d')!;
    hctx.fillStyle = '#f8fafc';
    hctx.fillRect(0, 0, 128, 128);
    hctx.fillStyle = '#ef4444';
    for (let i = -128; i < 256; i += 32) {
      hctx.beginPath();
      hctx.moveTo(i, 0);
      hctx.lineTo(i + 16, 0);
      hctx.lineTo(i + 144, 128);
      hctx.lineTo(i + 128, 128);
      hctx.closePath();
      hctx.fill();
    }
    const hazTex = this.registerTexture(new THREE.CanvasTexture(hazCanvas));
    this.hazardStripeMaterial = this.registerMaterial(
      new THREE.MeshStandardMaterial({ map: hazTex, roughness: 0.45, metalness: 0.12 }),
    );

    // 5. Futuristic Lagos Street Billboards / Holographic Signs
    const billboardConfigs = [
      { bg: '#0f172a', fg: '#f8fafc', accent: '#2dd4bf', title: 'EKO SKYLINE 2099', sub: 'SMART EXPRESSWAY' },
      { bg: '#7c2d12', fg: '#fef3c7', accent: '#fbbf24', title: 'JOLLOF & SUYA HUB', sub: 'OPEN 24 HOURS' },
      { bg: '#0c4a6e', fg: '#e0f2fe', accent: '#38bdf8', title: 'YABA SILICON LAGOON', sub: 'NEXT EXIT 200M' },
      { bg: '#881337', fg: '#ffe4e6', accent: '#f59e0b', title: 'LAGOS RUN', sub: 'OUTRUN LASMA!' },
    ];
    billboardConfigs.forEach((cfg) => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 128;
      const ctx = c.getContext('2d')!;
      const bgGrad = ctx.createLinearGradient(0, 0, 256, 128);
      bgGrad.addColorStop(0, cfg.bg);
      bgGrad.addColorStop(1, '#090d16');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, 256, 128);
      ctx.strokeStyle = cfg.accent;
      ctx.lineWidth = 6;
      ctx.strokeRect(6, 6, 244, 116);
      ctx.fillStyle = cfg.fg;
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(cfg.title, 128, 56);
      ctx.fillStyle = cfg.accent;
      ctx.font = 'bold 17px sans-serif';
      ctx.fillText(cfg.sub, 128, 90);
      const tex = this.registerTexture(new THREE.CanvasTexture(c));
      this.billboardTextures.push(tex);
      this.billboardMaterials.push(
        this.registerMaterial(
          new THREE.MeshStandardMaterial({
            map: tex,
            emissive: new THREE.Color(cfg.accent),
            emissiveMap: tex,
            emissiveIntensity: 0.48,
            roughness: 0.3,
            metalness: 0.25,
          }),
        ),
      );
    });

    // 6. Futuristic & Classic Lagos Architectural Facade Textures (with recessed mullions & warm sunset window bounce)
    const facadeConfigs = [
      { wall: '#f1f5f9', frame: '#1e293b', lit: '#fde68a', glow: '#38bdf8' },
      { wall: '#e2e8f0', frame: '#0f172a', lit: '#fed7aa', glow: '#2dd4bf' },
      { wall: '#fef3c7', frame: '#334155', lit: '#bae6fd', glow: '#fbbf24' },
      { wall: '#dbeafe', frame: '#1e293b', lit: '#fbcfe8', glow: '#38bdf8' },
    ];
    facadeConfigs.forEach((fc) => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = fc.wall;
      ctx.fillRect(0, 0, 256, 256);

      // Subtle base & floor-slab ambient occlusion horizontal bands
      for (let row = 0; row < 4; row++) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
        ctx.fillRect(0, row * 64, 256, 6);
        for (let col = 0; col < 4; col++) {
          const x = 14 + col * 60;
          const y = 14 + row * 62;
          ctx.fillStyle = fc.frame;
          ctx.fillRect(x, y, 40, 44);
          const isLit = (row + col) % 3 !== 0;
          ctx.fillStyle = isLit ? fc.lit : '#334155';
          ctx.fillRect(x + 4, y + 4, 32, 36);
          if (isLit) {
            ctx.fillStyle = 'rgba(255,255,255,0.35)';
            ctx.fillRect(x + 6, y + 6, 12, 32);
          }
        }
      }
      // Vertical futuristic accent strip
      ctx.fillStyle = fc.glow;
      ctx.fillRect(2, 0, 4, 256);

      const tex = this.registerTexture(new THREE.CanvasTexture(c));
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      this.buildingFacadeTextures.push(tex);
    });

    // 7. Shared PBR & Physical materials
    this.coinMaterial = this.registerMaterial(
      new THREE.MeshPhysicalMaterial({
        color: 0xfbbf24,
        emissive: 0xd97706,
        emissiveIntensity: 0.42,
        metalness: 0.94,
        roughness: 0.14,
        clearcoat: 0.8,
        clearcoatRoughness: 0.1,
      }),
    );
    this.tireMaterial = this.registerMaterial(
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.88, metalness: 0.06 }),
    );
    this.chromeMaterial = this.registerMaterial(
      new THREE.MeshPhysicalMaterial({
        color: 0xe2e8f0,
        metalness: 0.95,
        roughness: 0.12,
        clearcoat: 0.6,
      }),
    );
    this.glassMaterial = this.registerMaterial(
      new THREE.MeshPhysicalMaterial({
        color: 0x0ea5e9,
        metalness: 0.25,
        roughness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        envMapIntensity: 1.6,
      }),
    );

    this.neonCyanMat = this.registerMaterial(
      new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x06b6d4,
        emissiveIntensity: 1.45,
        roughness: 0.2,
      }),
    );
    this.neonAmberMat = this.registerMaterial(
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xf59e0b,
        emissiveIntensity: 1.5,
        roughness: 0.2,
      }),
    );
    this.neonEmeraldMat = this.registerMaterial(
      new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x10b981,
        emissiveIntensity: 1.35,
        roughness: 0.2,
      }),
    );

    // Lagoon water with procedural wave normal bump
    const waterNormalCanvas = document.createElement('canvas');
    waterNormalCanvas.width = 128;
    waterNormalCanvas.height = 128;
    const wctx = waterNormalCanvas.getContext('2d')!;
    wctx.fillStyle = '#8080ff';
    wctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 8) {
      wctx.fillStyle = y % 16 === 0 ? '#9090ff' : '#7070ff';
      wctx.fillRect(0, y, 128, 4);
    }
    const waterBump = this.registerTexture(new THREE.CanvasTexture(waterNormalCanvas), false);
    waterBump.wrapS = THREE.RepeatWrapping;
    waterBump.wrapT = THREE.RepeatWrapping;
    waterBump.repeat.set(6, 4);
    this.waterMaterial = this.registerMaterial(
      new THREE.MeshPhysicalMaterial({
        color: 0x0369a1,
        roughness: 0.14,
        metalness: 0.45,
        clearcoat: 1.0,
        clearcoatRoughness: 0.1,
        bumpMap: waterBump,
        bumpScale: 0.08,
        envMapIntensity: 1.65,
      }),
    );

    // 8. Nigerian Road Sign 2x2 Texture Atlas
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 256;
    signCanvas.height = 256;
    const sctx = signCanvas.getContext('2d')!;
    const signs = [
      { x: 0, y: 0, bg: '#f8fafc', border: '#dc2626', fg: '#0f172a', top: 'MAX', bot: '60' },
      { x: 128, y: 0, bg: '#facc15', border: '#0f172a', fg: '#0f172a', top: 'PED', bot: 'XING' },
      { x: 0, y: 128, bg: '#059669', border: '#f8fafc', fg: '#ffffff', top: 'LAGOS', bot: 'EAST' },
      { x: 128, y: 128, bg: '#dc2626', border: '#f8fafc', fg: '#ffffff', top: 'RAIL', bot: 'AHEAD' },
    ];
    signs.forEach((sg) => {
      sctx.fillStyle = sg.bg;
      sctx.fillRect(sg.x, sg.y, 128, 128);
      sctx.strokeStyle = sg.border;
      sctx.lineWidth = 10;
      sctx.strokeRect(sg.x + 8, sg.y + 8, 112, 112);
      sctx.fillStyle = sg.fg;
      sctx.font = 'bold 26px sans-serif';
      sctx.textAlign = 'center';
      sctx.fillText(sg.top, sg.x + 64, sg.y + 56);
      sctx.font = 'bold 30px sans-serif';
      sctx.fillText(sg.bot, sg.x + 64, sg.y + 96);
    });
    const baseAtlas = this.registerTexture(new THREE.CanvasTexture(signCanvas));
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 2; col++) {
        const cloned = baseAtlas.clone();
        cloned.needsUpdate = true;
        cloned.colorSpace = THREE.SRGBColorSpace;
        cloned.repeat.set(0.5, 0.5);
        cloned.offset.set(col * 0.5, 1 - (row + 1) * 0.5);
        this.textures.push(cloned);
        this.roadSignMaterials.push(
          this.registerMaterial(
            new THREE.MeshStandardMaterial({ map: cloned, roughness: 0.38, metalness: 0.18 }),
          ),
        );
      }
    }
  }

  public dispose(): void {
    this.textures.forEach((t) => t.dispose());
    this.materials.forEach((m) => m.dispose());
  }
}
