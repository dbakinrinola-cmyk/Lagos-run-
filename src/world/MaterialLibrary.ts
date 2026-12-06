import * as THREE from 'three';

export class MaterialLibrary {
  private maxAnisotropy = 1;
  private textures: THREE.Texture[] = [];
  private materials: THREE.Material[] = [];

  public roadMaterial!: THREE.MeshPhysicalMaterial;
  public sidewalkMaterial!: THREE.MeshStandardMaterial;
  public outerGroundMaterial!: THREE.MeshStandardMaterial;
  public danfoSideMaterial!: THREE.MeshPhysicalMaterial;
  public busSideMaterials: THREE.MeshPhysicalMaterial[] = [];
  public busEndMaterial!: THREE.MeshPhysicalMaterial;
  public busRoofMaterial!: THREE.MeshPhysicalMaterial;
  public busUnderbodyMaterial!: THREE.MeshStandardMaterial;
  public windshieldGlassMaterial!: THREE.MeshPhysicalMaterial;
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
  public ankaraMaterials: THREE.MeshStandardMaterial[] = [];
  public shopSignMaterials: THREE.MeshStandardMaterial[] = [];
  public busStopSignMaterial!: THREE.MeshStandardMaterial;
  public crosswalkMaterial!: THREE.MeshStandardMaterial;
  public nigerianFlagMaterial!: THREE.MeshStandardMaterial;
  public lastmaVanMaterial!: THREE.MeshPhysicalMaterial;
  public lastmaVanEndMaterial!: THREE.MeshPhysicalMaterial;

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

    // Subtle weathered Lagos asphalt repair patches
    rctx.fillStyle = 'rgba(18, 22, 28, 0.42)';
    rctx.fillRect(62, 118, 72, 46);
    rctx.fillRect(356, 310, 68, 58);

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

    // 2. Lagos Commercial Shuttle Bus Textures (Bright Lagos Yellow + Two Bold Black Horizontal Stripes + Sliding Windows + Worn Paint & Road Dust)
    const busRoughCanvas = document.createElement('canvas');
    busRoughCanvas.width = 512;
    busRoughCanvas.height = 256;
    const brCtx = busRoughCanvas.getContext('2d')!;
    brCtx.fillStyle = '#525252'; // Satin painted upper body (~0.32 roughness)
    brCtx.fillRect(0, 0, 512, 256);
    const dustRoughGrad = brCtx.createLinearGradient(0, 175, 0, 256);
    dustRoughGrad.addColorStop(0, 'rgba(82,82,82,0)');
    dustRoughGrad.addColorStop(1, '#e0e0e0'); // Matte road dust near lower sill
    brCtx.fillStyle = dustRoughGrad;
    brCtx.fillRect(0, 175, 512, 81);
    const busRoughTex = this.registerTexture(new THREE.CanvasTexture(busRoughCanvas), false);

    const busLiveries = [
      { yellow: '#facc15', route: 'OSHODI - CMS', fleet: 'LG-418', wearSeed: 1, windowCount: 4 },
      { yellow: '#f5c518', route: 'IKEJA - YABA', fleet: 'LA-702', wearSeed: 2, windowCount: 5 },
      { yellow: '#fbbf24', route: 'LEKKI - VI', fleet: 'EK-209', wearSeed: 3, windowCount: 6 },
    ];

    busLiveries.forEach((liv) => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 256;
      const ctx = c.getContext('2d')!;

      // Bright Lagos commercial yellow base
      ctx.fillStyle = liv.yellow;
      ctx.fillRect(0, 0, 512, 256);

      // Subtle sun-faded upper highlight & slightly worn paint patches
      const sunGrad = ctx.createLinearGradient(0, 0, 0, 90);
      sunGrad.addColorStop(0, 'rgba(255, 251, 214, 0.25)');
      sunGrad.addColorStop(1, 'rgba(255, 251, 214, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, 512, 90);

      // Faint vertical body panel seams
      ctx.fillStyle = 'rgba(120, 53, 15, 0.22)';
      for (let px = 88; px < 480; px += 96) {
        ctx.fillRect(px, 24, 2, 210);
      }

      // Two bold black horizontal stripes running end-to-end along the side
      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, 140, 512, 18); // Upper bold black stripe
      ctx.fillRect(0, 170, 512, 14); // Lower bold black stripe

      // Slightly worn paint scuffs along edges and stripes
      ctx.fillStyle = 'rgba(234, 179, 8, 0.35)';
      for (let s = 0; s < 16; s++) {
        const sx = ((s * 67 + liv.wearSeed * 43) % 480) + 12;
        const sy = 140 + ((s * 13) % 42);
        ctx.fillRect(sx, sy, 6 + (s % 7), 2);
      }
      ctx.fillStyle = 'rgba(146, 64, 14, 0.28)';
      for (let s = 0; s < 14; s++) {
        const sx = ((s * 83 + liv.wearSeed * 29) % 490) + 8;
        const sy = 192 + ((s * 11) % 45);
        ctx.fillRect(sx, sy, 8 + (s % 10), 3);
      }

      // Rectangular sliding passenger windows across upper side beltline
      const padX = 24;
      const spanW = 512 - padX * 2;
      const gap = 10;
      const winW = (spanW - gap * (liv.windowCount - 1)) / liv.windowCount;
      for (let i = 0; i < liv.windowCount; i++) {
        const wx = padX + i * (winW + gap);
        const wy = 32;
        const wh = 86;

        // Black rubber weatherstripping gasket
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(wx - 3, wy - 3, winW + 6, wh + 6);

        // Dark tinted passenger window cavity
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(wx, wy, winW, wh);

        // Sliding window vertical aluminum sash divider
        const midX = wx + winW * 0.5;
        ctx.fillStyle = '#475569';
        ctx.fillRect(midX - 2, wy, 4, wh);

        // Subtle sky reflection across left/right sliding glass panes
        ctx.fillStyle = 'rgba(186, 230, 253, 0.26)';
        ctx.fillRect(wx + 3, wy + 4, winW * 0.44, 24);
        ctx.fillStyle = 'rgba(253, 230, 138, 0.2)';
        ctx.fillRect(midX + 4, wy + 8, winW * 0.42, 20);
      }

      // Lagos commercial route & fleet stencil
      ctx.fillStyle = '#090d16';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(liv.route, 26, 204);
      ctx.textAlign = 'right';
      ctx.fillText(liv.fleet, 486, 204);

      // Realistic road dust & wheel-splash weathering along lower body skirt
      const dustGrad = ctx.createLinearGradient(0, 186, 0, 256);
      dustGrad.addColorStop(0, 'rgba(120, 82, 48, 0)');
      dustGrad.addColorStop(0.55, 'rgba(120, 82, 48, 0.28)');
      dustGrad.addColorStop(1, 'rgba(68, 52, 38, 0.58)');
      ctx.fillStyle = dustGrad;
      ctx.fillRect(0, 186, 512, 70);

      for (let d = 0; d < 45; d++) {
        const dx = ((d * 59 + liv.wearSeed * 37) % 500) + 6;
        const dy = 212 + ((d * 17) % 40);
        ctx.fillStyle = d % 2 === 0 ? 'rgba(92, 68, 44, 0.35)' : 'rgba(161, 132, 96, 0.28)';
        ctx.fillRect(dx, dy, 4 + (d % 6), 2 + (d % 3));
      }

      const sideTex = this.registerTexture(new THREE.CanvasTexture(c), true);
      const sideMat = this.registerMaterial(
        new THREE.MeshPhysicalMaterial({
          map: sideTex,
          roughnessMap: busRoughTex,
          roughness: 0.52,
          metalness: 0.16,
          clearcoat: 0.68,
          clearcoatRoughness: 0.24,
        }),
      );
      this.busSideMaterials.push(sideMat);
    });
    this.danfoSideMaterial = this.busSideMaterials[0];

    // Clean Lagos yellow front/rear body texture (with twin black corner wrap stripes + lower dust, no side windows)
    const endCanvas = document.createElement('canvas');
    endCanvas.width = 256;
    endCanvas.height = 256;
    const ectx = endCanvas.getContext('2d')!;
    ectx.fillStyle = '#facc15';
    ectx.fillRect(0, 0, 256, 256);
    ectx.fillStyle = '#090d16';
    ectx.fillRect(0, 146, 256, 16);
    ectx.fillRect(0, 174, 256, 12);
    const endDust = ectx.createLinearGradient(0, 188, 0, 256);
    endDust.addColorStop(0, 'rgba(92, 68, 44, 0)');
    endDust.addColorStop(1, 'rgba(68, 52, 38, 0.56)');
    ectx.fillStyle = endDust;
    ectx.fillRect(0, 188, 256, 68);
    const endTex = this.registerTexture(new THREE.CanvasTexture(endCanvas), true);

    this.busEndMaterial = this.registerMaterial(
      new THREE.MeshPhysicalMaterial({
        map: endTex,
        roughness: 0.42,
        metalness: 0.16,
        clearcoat: 0.65,
        clearcoatRoughness: 0.22,
      }),
    );

    this.busRoofMaterial = this.registerMaterial(
      new THREE.MeshPhysicalMaterial({
        color: 0xfde047,
        roughness: 0.48,
        metalness: 0.1,
        clearcoat: 0.45,
        clearcoatRoughness: 0.3,
      }),
    );

    this.busUnderbodyMaterial = this.registerMaterial(
      new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.92, metalness: 0.1 }),
    );

    // Semi-transparent reflective front windshield so driver silhouette inside cab is clearly visible
    this.windshieldGlassMaterial = this.registerMaterial(
      new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        roughness: 0.08,
        metalness: 0.12,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        transparent: true,
        opacity: 0.44,
        envMapIntensity: 1.6,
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

    // 5. Lagos Street Billboards & LASTMA Traffic Notices
    const billboardConfigs = [
      { bg: '#0f172a', fg: '#f8fafc', accent: '#2dd4bf', title: 'EKO SKYLINE', sub: 'THIRD MAINLAND · 11.8 KM' },
      { bg: '#7c2d12', fg: '#fef3c7', accent: '#fbbf24', title: 'JOLLOF & SUYA HUB', sub: 'IKEJA · ALLEN AVENUE' },
      { bg: '#0c4a6e', fg: '#e0f2fe', accent: '#38bdf8', title: 'IKORODU RD BRT', sub: 'YABA & OSHODI EXPRESS' },
      { bg: '#881337', fg: '#ffe4e6', accent: '#facc15', title: 'BALOGUN MARKET', sub: 'LAGOS ISLAND & MARINA' },
      { bg: '#064e3b', fg: '#ecfdf5', accent: '#34d399', title: 'LAGOS RUN', sub: 'OUTRUN LASTMA!' },
      { bg: '#7f1d1d', fg: '#fef08a', accent: '#facc15', title: 'LASTMA PATROL', sub: 'OBEY TRAFFIC RULES' },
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

    // 9. Everyday Nigerian Ankara & Adire Textile Materials + Zebra Crosswalk Decal
    const ankaraPalettes = [
      { bg: '#b45309', accent1: '#fef08a', accent2: '#0f172a' },
      { bg: '#0f766e', accent1: '#fbbf24', accent2: '#f8fafc' },
      { bg: '#9f1239', accent1: '#fde047', accent2: '#1e293b' },
      { bg: '#1d4ed8', accent1: '#38bdf8', accent2: '#fef9c3' },
    ];
    ankaraPalettes.forEach((pal) => {
      const ac = document.createElement('canvas');
      ac.width = 128;
      ac.height = 128;
      const actx = ac.getContext('2d')!;
      actx.fillStyle = pal.bg;
      actx.fillRect(0, 0, 128, 128);
      for (let y = 0; y < 128; y += 32) {
        for (let x = 0; x < 128; x += 32) {
          actx.strokeStyle = pal.accent1;
          actx.lineWidth = 3;
          actx.beginPath();
          actx.arc(x + 16, y + 16, 11, 0, Math.PI * 2);
          actx.stroke();
          actx.fillStyle = pal.accent2;
          actx.beginPath();
          actx.moveTo(x + 16, y + 8);
          actx.lineTo(x + 24, y + 16);
          actx.lineTo(x + 16, y + 24);
          actx.lineTo(x + 8, y + 16);
          actx.closePath();
          actx.fill();
        }
      }
      const atex = this.registerTexture(new THREE.CanvasTexture(ac), true);
      atex.wrapS = THREE.RepeatWrapping;
      atex.wrapT = THREE.RepeatWrapping;
      this.ankaraMaterials.push(
        this.registerMaterial(
          new THREE.MeshStandardMaterial({ map: atex, roughness: 0.78, metalness: 0.04 }),
        ),
      );
    });

    const cwCanvas = document.createElement('canvas');
    cwCanvas.width = 256;
    cwCanvas.height = 128;
    const cwCtx = cwCanvas.getContext('2d')!;
    cwCtx.clearRect(0, 0, 256, 128);
    cwCtx.fillStyle = 'rgba(248, 250, 252, 0.88)';
    for (let x = 12; x < 248; x += 42) {
      cwCtx.fillRect(x, 10, 24, 108);
    }
    const cwTex = this.registerTexture(new THREE.CanvasTexture(cwCanvas), true);
    this.crosswalkMaterial = this.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: cwTex,
        transparent: true,
        roughness: 0.85,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    );

    // 10. Nigerian Shopfront Signboards & Bus Stop Sign
    const shopConfigs = [
      { bg: '#b91c1c', accent: '#facc15', title: 'MAMA PUT · AMALA', sub: 'HOT JOLLOF & SUYA' },
      { bg: '#0369a1', accent: '#f8fafc', title: 'OTIGBA TECH', sub: 'PHONES · REPAIRS · POS' },
      { bg: '#047857', accent: '#fde047', title: 'EKO PHARMACY', sub: 'SUPERMART & DRINKS' },
      { bg: '#7c2d12', accent: '#fbbf24', title: 'BALOGUN ANKARA', sub: 'FABRICS & TAILORING' },
    ];
    shopConfigs.forEach((sc) => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 64;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = sc.bg;
      ctx.fillRect(0, 0, 256, 64);
      ctx.strokeStyle = sc.accent;
      ctx.lineWidth = 4;
      ctx.strokeRect(3, 3, 250, 58);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(sc.title, 128, 28);
      ctx.fillStyle = sc.accent;
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText(sc.sub, 128, 49);
      const tex = this.registerTexture(new THREE.CanvasTexture(c), true);
      this.shopSignMaterials.push(
        this.registerMaterial(
          new THREE.MeshStandardMaterial({
            map: tex,
            emissive: new THREE.Color(sc.accent),
            emissiveMap: tex,
            emissiveIntensity: 0.25,
            roughness: 0.42,
          }),
        ),
      );
    });

    const bsCanvas = document.createElement('canvas');
    bsCanvas.width = 128;
    bsCanvas.height = 128;
    const bsCtx = bsCanvas.getContext('2d')!;
    bsCtx.fillStyle = '#0f766e';
    bsCtx.fillRect(0, 0, 128, 128);
    bsCtx.fillStyle = '#facc15';
    bsCtx.fillRect(0, 0, 128, 36);
    bsCtx.fillStyle = '#0f172a';
    bsCtx.font = 'bold 22px sans-serif';
    bsCtx.textAlign = 'center';
    bsCtx.fillText('BUS STOP', 64, 26);
    bsCtx.fillStyle = '#f8fafc';
    bsCtx.font = 'bold 17px sans-serif';
    bsCtx.fillText('DANFO · BRT', 64, 72);
    bsCtx.fillStyle = '#fde047';
    bsCtx.font = 'bold 14px sans-serif';
    bsCtx.fillText('LAGOS TRANSIT', 64, 102);
    const bsTex = this.registerTexture(new THREE.CanvasTexture(bsCanvas), true);
    this.busStopSignMaterial = this.registerMaterial(
      new THREE.MeshStandardMaterial({ map: bsTex, roughness: 0.35, metalness: 0.15 }),
    );

    // 11. Nigerian National Flag (Green-White-Green)
    const flagCanvas = document.createElement('canvas');
    flagCanvas.width = 192;
    flagCanvas.height = 128;
    const fctx = flagCanvas.getContext('2d')!;
    fctx.fillStyle = '#008751';
    fctx.fillRect(0, 0, 64, 128);
    fctx.fillStyle = '#ffffff';
    fctx.fillRect(64, 0, 64, 128);
    fctx.fillStyle = '#008751';
    fctx.fillRect(128, 0, 64, 128);
    // Subtle cloth ripple shading
    const waveShade = fctx.createLinearGradient(0, 0, 192, 0);
    waveShade.addColorStop(0, 'rgba(0,0,0,0.08)');
    waveShade.addColorStop(0.35, 'rgba(255,255,255,0.14)');
    waveShade.addColorStop(0.65, 'rgba(0,0,0,0.1)');
    waveShade.addColorStop(1, 'rgba(255,255,255,0.08)');
    fctx.fillStyle = waveShade;
    fctx.fillRect(0, 0, 192, 128);
    const flagTex = this.registerTexture(new THREE.CanvasTexture(flagCanvas), true);
    this.nigerianFlagMaterial = this.registerMaterial(
      new THREE.MeshStandardMaterial({
        map: flagTex,
        roughness: 0.65,
        metalness: 0.04,
        side: THREE.DoubleSide,
      }),
    );

    // 12. LASTMA Traffic Patrol Van Livery (Maroon + Hi-Vis Yellow Stripes + Bold LASTMA Badge)
    const lvCanvas = document.createElement('canvas');
    lvCanvas.width = 512;
    lvCanvas.height = 256;
    const lvCtx = lvCanvas.getContext('2d')!;
    lvCtx.fillStyle = '#7f1d1d';
    lvCtx.fillRect(0, 0, 512, 256);
    lvCtx.fillStyle = '#facc15';
    lvCtx.fillRect(0, 146, 512, 28);
    lvCtx.fillStyle = '#0f172a';
    lvCtx.fillRect(0, 174, 512, 10);
    // Tinted upper side windows
    lvCtx.fillStyle = '#1e293b';
    lvCtx.fillRect(28, 34, 130, 82);
    lvCtx.fillRect(178, 34, 142, 82);
    lvCtx.fillRect(340, 34, 140, 82);
    // Hi-vis chevron bars at rear
    lvCtx.fillStyle = '#facc15';
    for (let cx = 24; cx < 130; cx += 26) {
      lvCtx.fillRect(cx, 192, 14, 44);
    }
    lvCtx.fillStyle = '#fef08a';
    lvCtx.font = 'bold 34px sans-serif';
    lvCtx.textAlign = 'center';
    lvCtx.fillText('LASTMA', 310, 224);
    lvCtx.fillStyle = '#ffffff';
    lvCtx.font = 'bold 13px sans-serif';
    lvCtx.fillText('LAGOS STATE TRAFFIC PATROL', 310, 244);
    const lvTex = this.registerTexture(new THREE.CanvasTexture(lvCanvas), true);
    this.lastmaVanMaterial = this.registerMaterial(
      new THREE.MeshPhysicalMaterial({
        map: lvTex,
        roughness: 0.34,
        metalness: 0.22,
        clearcoat: 0.78,
        clearcoatRoughness: 0.18,
      }),
    );

    const lvEndCanvas = document.createElement('canvas');
    lvEndCanvas.width = 256;
    lvEndCanvas.height = 256;
    const lveCtx = lvEndCanvas.getContext('2d')!;
    lveCtx.fillStyle = '#7f1d1d';
    lveCtx.fillRect(0, 0, 256, 256);
    lveCtx.fillStyle = '#facc15';
    lveCtx.fillRect(0, 148, 256, 28);
    lveCtx.fillStyle = '#fef08a';
    lveCtx.font = 'bold 32px sans-serif';
    lveCtx.textAlign = 'center';
    lveCtx.fillText('LASTMA', 128, 214);
    const lvEndTex = this.registerTexture(new THREE.CanvasTexture(lvEndCanvas), true);
    this.lastmaVanEndMaterial = this.registerMaterial(
      new THREE.MeshPhysicalMaterial({
        map: lvEndTex,
        roughness: 0.34,
        metalness: 0.22,
        clearcoat: 0.78,
      }),
    );
  }

  public dispose(): void {
    this.textures.forEach((t) => t.dispose());
    this.materials.forEach((m) => m.dispose());
  }
}
