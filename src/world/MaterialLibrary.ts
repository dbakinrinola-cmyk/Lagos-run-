import * as THREE from 'three';

export class MaterialLibrary {
  private maxAnisotropy = 1;
  private textures: THREE.Texture[] = [];
  private materials: THREE.Material[] = [];

  public roadMaterial!: THREE.MeshStandardMaterial;
  public danfoSideMaterial!: THREE.MeshStandardMaterial;
  public kekeSideMaterial!: THREE.MeshStandardMaterial;
  public billboardTextures: THREE.CanvasTexture[] = [];
  public buildingFacadeTextures: THREE.CanvasTexture[] = [];
  public coinMaterial!: THREE.MeshStandardMaterial;
  public tireMaterial!: THREE.MeshStandardMaterial;
  public chromeMaterial!: THREE.MeshStandardMaterial;
  public glassMaterial!: THREE.MeshStandardMaterial;
  public hazardStripeMaterial!: THREE.MeshStandardMaterial;
  public roadSignMaterials: THREE.MeshStandardMaterial[] = [];

  constructor(maxAnisotropy: number) {
    this.maxAnisotropy = maxAnisotropy;
    this.initTexturesAndMaterials();
  }

  private registerTexture<T extends THREE.Texture>(tex: T, isColor = true): T {
    if (isColor) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    tex.anisotropy = this.maxAnisotropy;
    this.textures.push(tex);
    return tex;
  }

  private registerMaterial<T extends THREE.Material>(mat: T): T {
    this.materials.push(mat);
    return mat;
  }

  private initTexturesAndMaterials(): void {
    // 1. Three-Lane Lagos Asphalt Texture with yellow/white lane markings & kerbs
    const roadCanvas = document.createElement('canvas');
    roadCanvas.width = 512;
    roadCanvas.height = 512;
    const rctx = roadCanvas.getContext('2d')!;
    rctx.fillStyle = '#2d333b';
    rctx.fillRect(0, 0, 512, 512);
    // Subtle asphalt grain
    for (let i = 0; i < 2800; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const v = 35 + Math.floor(Math.random() * 25);
      rctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      rctx.fillRect(x, y, 2, 2);
    }
    // Outer edge solid white lines
    rctx.fillStyle = '#f8fafc';
    rctx.fillRect(20, 0, 10, 512);
    rctx.fillRect(482, 0, 10, 512);
    // Dashed lane dividers at 1/3 and 2/3
    rctx.fillStyle = '#fbbf24';
    for (let y = 16; y < 512; y += 96) {
      rctx.fillRect(168, y, 10, 52);
      rctx.fillRect(334, y, 10, 52);
    }
    const roadTex = this.registerTexture(new THREE.CanvasTexture(roadCanvas));
    roadTex.wrapS = THREE.ClampToEdgeWrapping;
    roadTex.wrapT = THREE.RepeatWrapping;
    roadTex.repeat.set(1, 2);
    this.roadMaterial = this.registerMaterial(
      new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.88, metalness: 0.05 }),
    );

    // 2. Danfo Bus Yellow + Twin Black Stripe Texture
    const danfoCanvas = document.createElement('canvas');
    danfoCanvas.width = 256;
    danfoCanvas.height = 256;
    const dctx = danfoCanvas.getContext('2d')!;
    dctx.fillStyle = '#facc15';
    dctx.fillRect(0, 0, 256, 256);
    // Twin black Lagos stripes
    dctx.fillStyle = '#0f172a';
    dctx.fillRect(0, 148, 256, 16);
    dctx.fillRect(0, 174, 256, 10);
    // Side windows
    dctx.fillStyle = '#1e293b';
    for (let wx = 18; wx < 220; wx += 56) {
      dctx.fillRect(wx, 44, 42, 72);
      dctx.fillStyle = '#38bdf8';
      dctx.fillRect(wx + 4, 48, 34, 16);
      dctx.fillStyle = '#1e293b';
    }
    const danfoTex = this.registerTexture(new THREE.CanvasTexture(danfoCanvas));
    this.danfoSideMaterial = this.registerMaterial(
      new THREE.MeshStandardMaterial({ map: danfoTex, roughness: 0.35, metalness: 0.2 }),
    );

    // 3. Keke Napep Yellow/Green Texture
    const kekeCanvas = document.createElement('canvas');
    kekeCanvas.width = 128;
    kekeCanvas.height = 128;
    const kctx = kekeCanvas.getContext('2d')!;
    kctx.fillStyle = '#fbbf24';
    kctx.fillRect(0, 0, 128, 128);
    kctx.fillStyle = '#15803d';
    kctx.fillRect(0, 92, 128, 36);
    const kekeTex = this.registerTexture(new THREE.CanvasTexture(kekeCanvas));
    this.kekeSideMaterial = this.registerMaterial(
      new THREE.MeshStandardMaterial({ map: kekeTex, roughness: 0.4, metalness: 0.15 }),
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
      new THREE.MeshStandardMaterial({ map: hazTex, roughness: 0.5, metalness: 0.1 }),
    );

    // 5. Lagos Street Billboards / Road Signs
    const billboardConfigs = [
      { bg: '#0d9488', fg: '#f8fafc', accent: '#fbbf24', title: 'EKO FOR SHOW', sub: 'LAGOS EXPRESSWAY' },
      { bg: '#f59e0b', fg: '#0f172a', accent: '#0f172a', title: 'JOLLOF SPOT', sub: 'OPEN 24 HOURS' },
      { bg: '#1e293b', fg: '#38bdf8', accent: '#10b981', title: 'IKEJA TECH HUB', sub: 'NEXT EXIT 200M' },
      { bg: '#be123c', fg: '#fef3c7', accent: '#fbbf24', title: 'LAGOS RUN', sub: 'KEEP MOVING!' },
    ];
    billboardConfigs.forEach((cfg) => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 128;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = cfg.bg;
      ctx.fillRect(0, 0, 256, 128);
      ctx.strokeStyle = cfg.accent;
      ctx.lineWidth = 8;
      ctx.strokeRect(6, 6, 244, 116);
      ctx.fillStyle = cfg.fg;
      ctx.font = 'bold 28px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(cfg.title, 128, 58);
      ctx.fillStyle = cfg.accent;
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(cfg.sub, 128, 92);
      this.billboardTextures.push(this.registerTexture(new THREE.CanvasTexture(c)));
    });

    // 6. Building Window Facade Textures
    const facadeColors = ['#fef3c7', '#e0f2fe', '#fce7f3', '#dcfce7'];
    facadeColors.forEach((winBg) => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 256, 256);
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4; col++) {
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(16 + col * 60, 16 + row * 60, 38, 42);
          ctx.fillStyle = winBg;
          ctx.fillRect(20 + col * 60, 20 + row * 60, 30, 34);
        }
      }
      const tex = this.registerTexture(new THREE.CanvasTexture(c));
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      this.buildingFacadeTextures.push(tex);
    });

    // 7. Shared PBR materials
    this.coinMaterial = this.registerMaterial(
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xb45309,
        emissiveIntensity: 0.25,
        metalness: 0.9,
        roughness: 0.18,
      }),
    );
    this.tireMaterial = this.registerMaterial(
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.88, metalness: 0.05 }),
    );
    this.chromeMaterial = this.registerMaterial(
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.92, roughness: 0.16 }),
    );
    this.glassMaterial = this.registerMaterial(
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.3, roughness: 0.12 }),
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
            new THREE.MeshStandardMaterial({ map: cloned, roughness: 0.4, metalness: 0.15 }),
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
