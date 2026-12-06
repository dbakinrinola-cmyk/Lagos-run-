import * as THREE from 'three';
import { MaterialLibrary } from './MaterialLibrary';

export type PedestrianGender = 'man' | 'woman';
export type PedestrianOutfit = 'ankara_wrapper' | 'kaftan' | 'casual';
export type PedestrianCarry = 'none' | 'shopping_bag' | 'backpack' | 'head_tray';

export interface PedestrianRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  hasHeadTray: boolean;
  heightScale: number;
}

const GEO = {
  torso: new THREE.CapsuleGeometry(0.16, 0.34, 3, 7),
  skirt: new THREE.CylinderGeometry(0.175, 0.225, 0.56, 8),
  tunicHem: new THREE.CylinderGeometry(0.185, 0.205, 0.34, 8),
  arm: new THREE.CapsuleGeometry(0.052, 0.3, 3, 6),
  leg: new THREE.CapsuleGeometry(0.064, 0.38, 3, 6),
  shoe: new THREE.BoxGeometry(0.12, 0.08, 0.22),
  head: new THREE.SphereGeometry(0.145, 9, 8),
  eye: new THREE.SphereGeometry(0.018, 5, 5),
  fade: new THREE.CylinderGeometry(0.14, 0.145, 0.08, 8),
  geleBase: new THREE.TorusGeometry(0.14, 0.058, 6, 10),
  geleCrown: new THREE.SphereGeometry(0.155, 8, 6),
  braids: new THREE.CapsuleGeometry(0.04, 0.2, 3, 5),
  capDome: new THREE.SphereGeometry(0.152, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55),
  capBrim: new THREE.BoxGeometry(0.22, 0.025, 0.16),
  hijab: new THREE.SphereGeometry(0.162, 8, 7),
  bagBody: new THREE.BoxGeometry(0.22, 0.24, 0.12),
  bagHandle: new THREE.TorusGeometry(0.05, 0.012, 4, 8),
  backpack: new THREE.BoxGeometry(0.24, 0.3, 0.12),
  trayBase: new THREE.CylinderGeometry(0.28, 0.22, 0.07, 10),
  trayGoods: new THREE.BoxGeometry(0.28, 0.14, 0.24),
  umbrellaCone: new THREE.ConeGeometry(1.35, 0.55, 8),
  pole: new THREE.CylinderGeometry(0.04, 0.045, 2.35, 6),
  tableTop: new THREE.BoxGeometry(1.35, 0.12, 0.85),
  tableLeg: new THREE.BoxGeometry(0.08, 0.78, 0.08),
  crate: new THREE.BoxGeometry(0.36, 0.22, 0.32),
  benchSeat: new THREE.BoxGeometry(2.3, 0.12, 0.58),
  shelterCanopy: new THREE.BoxGeometry(2.65, 0.14, 1.35),
};

export class PedestrianPalette {
  public readonly skins: THREE.MeshStandardMaterial[];
  public readonly shirts: THREE.MeshStandardMaterial[];
  public readonly pants: THREE.MeshStandardMaterial[];
  public readonly wraps: THREE.MeshStandardMaterial[];
  public readonly hairBlack: THREE.MeshStandardMaterial;
  public readonly eyeMat: THREE.MeshBasicMaterial;
  public readonly bagYellow: THREE.MeshStandardMaterial;
  public readonly bagTeal: THREE.MeshStandardMaterial;
  public readonly shoeMat: THREE.MeshStandardMaterial;
  public readonly woodMat: THREE.MeshStandardMaterial;
  public readonly umbrellaMats: THREE.MeshStandardMaterial[];
  public readonly shelterYellow: THREE.MeshStandardMaterial;
  public readonly shelterTeal: THREE.MeshStandardMaterial;
  public readonly busStopSignMat: THREE.MeshStandardMaterial;
  public readonly metalMat: THREE.MeshStandardMaterial;

  constructor(private materials: MaterialLibrary) {
    this.skins = [0x4a2918, 0x5c341f, 0x6b3e26, 0x7c492d, 0x8d5534].map(
      (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.68 }),
    );
    this.shirts = [0xf8fafc, 0x38bdf8, 0xf59e0b, 0x10b981, 0xbe123c, 0x1e3a8a, 0x7c3aed].map(
      (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.72 }),
    );
    this.pants = [0x0f172a, 0x1e293b, 0x334155, 0x3f3f46].map(
      (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.82 }),
    );
    this.wraps = [
      ...this.materials.ankaraMaterials,
      ...this.shirts.slice(2, 5),
    ];
    this.hairBlack = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.88 });
    this.eyeMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    this.bagYellow = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 });
    this.bagTeal = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.55 });
    this.shoeMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.75 });
    this.woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.88 });
    this.umbrellaMats = [0xef4444, 0x16a34a, 0xf59e0b, 0x0284c7].map(
      (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.65 }),
    );
    this.shelterYellow = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45, metalness: 0.15 });
    this.shelterTeal = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.5, metalness: 0.2 });
    this.busStopSignMat = materials.busStopSignMaterial;
    this.metalMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.45, metalness: 0.65 });
  }
}

export function buildPedestrianRig(seed: number, palette: PedestrianPalette): PedestrianRig {
  const gender: PedestrianGender = seed % 2 === 0 ? 'woman' : 'man';
  const outfitRoll = seed % 3;
  const outfit: PedestrianOutfit =
    gender === 'woman'
      ? outfitRoll === 0
        ? 'ankara_wrapper'
        : outfitRoll === 1
          ? 'casual'
          : 'ankara_wrapper'
      : outfitRoll === 0
        ? 'kaftan'
        : 'casual';

  const carryRoll = seed % 5;
  const carry: PedestrianCarry =
    carryRoll === 0
      ? 'shopping_bag'
      : carryRoll === 1
        ? 'backpack'
        : carryRoll === 2 && gender === 'woman'
          ? 'head_tray'
          : carryRoll === 3
            ? 'shopping_bag'
            : 'none';

  const heightScale = 0.9 + ((seed * 17) % 19) * 0.01; // 0.90 .. 1.08

  const skinMat = palette.skins[seed % palette.skins.length];
  const topMat =
    outfit === 'ankara_wrapper' && seed % 4 === 0
      ? palette.wraps[seed % palette.wraps.length]
      : palette.shirts[(seed * 3) % palette.shirts.length];
  const pantMat = palette.pants[(seed * 2) % palette.pants.length];
  const ankaraMat = palette.wraps[(seed + 1) % palette.wraps.length];

  const group = new THREE.Group();
  group.scale.setScalar(heightScale);

  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 0.86;
  group.add(bodyGroup);

  // Legs
  const makeLeg = (x: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(x, -0.02, 0);
    const legMesh = new THREE.Mesh(GEO.leg, pantMat);
    legMesh.position.y = -0.32;
    const shoe = new THREE.Mesh(GEO.shoe, palette.shoeMat);
    shoe.position.set(0, -0.66, 0.03);
    legPivot.add(legMesh, shoe);
    bodyGroup.add(legPivot);
    return legPivot;
  };
  const leftLeg = makeLeg(-0.1);
  const rightLeg = makeLeg(0.1);

  // Torso & Everyday Nigerian Attire
  const torso = new THREE.Mesh(GEO.torso, outfit === 'kaftan' ? topMat : topMat);
  torso.position.y = 0.28;
  torso.scale.set(gender === 'man' ? 1.08 : 0.96, 1, 0.82);
  torso.castShadow = true;
  bodyGroup.add(torso);

  if (outfit === 'ankara_wrapper') {
    const wrapper = new THREE.Mesh(GEO.skirt, ankaraMat);
    wrapper.position.y = -0.18;
    wrapper.castShadow = true;
    bodyGroup.add(wrapper);
  } else if (outfit === 'kaftan') {
    const hem = new THREE.Mesh(GEO.tunicHem, topMat);
    hem.position.y = 0.02;
    bodyGroup.add(hem);
  }

  // Arms + Carry Items
  const makeArm = (x: number) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(x, 0.44, 0);
    const sleeve = new THREE.Mesh(GEO.arm, outfit === 'kaftan' ? topMat : skinMat);
    sleeve.position.y = -0.2;
    armPivot.add(sleeve);
    bodyGroup.add(armPivot);
    return armPivot;
  };
  const leftArm = makeArm(gender === 'man' ? -0.24 : -0.21);
  const rightArm = makeArm(gender === 'man' ? 0.24 : 0.21);

  if (carry === 'shopping_bag') {
    const bag = new THREE.Mesh(GEO.bagBody, seed % 2 === 0 ? palette.bagYellow : palette.bagTeal);
    bag.position.set(0, -0.48, 0);
    const handle = new THREE.Mesh(GEO.bagHandle, palette.hairBlack);
    handle.position.set(0, -0.35, 0);
    rightArm.add(bag, handle);
  } else if (carry === 'backpack') {
    const pack = new THREE.Mesh(GEO.backpack, palette.pants[0]);
    pack.position.set(0, 0.28, -0.17);
    bodyGroup.add(pack);
  }

  // Head + Diverse Hairstyles / Gele / Caps / Hijab
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.56, 0);
  bodyGroup.add(headGroup);

  const head = new THREE.Mesh(GEO.head, skinMat);
  head.position.y = 0.14;
  head.castShadow = true;
  headGroup.add(head);

  [-0.05, 0.05].forEach((ex) => {
    const eye = new THREE.Mesh(GEO.eye, palette.eyeMat);
    eye.position.set(ex, 0.15, 0.13);
    headGroup.add(eye);
  });

  if (gender === 'man') {
    if (seed % 3 === 0) {
      const dome = new THREE.Mesh(GEO.capDome, ankaraMat);
      dome.position.y = 0.17;
      const brim = new THREE.Mesh(GEO.capBrim, palette.pants[0]);
      brim.position.set(0, 0.19, 0.12);
      headGroup.add(dome, brim);
    } else {
      const fade = new THREE.Mesh(GEO.fade, palette.hairBlack);
      fade.position.y = 0.25;
      headGroup.add(fade);
    }
  } else {
    const hairKind = seed % 3;
    if (hairKind === 0) {
      // Iconic colorful Nigerian Gele headwrap
      const ring = new THREE.Mesh(GEO.geleBase, ankaraMat);
      ring.rotation.x = Math.PI / 2 - 0.15;
      ring.position.set(0, 0.23, -0.01);
      const crown = new THREE.Mesh(GEO.geleCrown, ankaraMat);
      crown.position.set(0, 0.26, -0.02);
      crown.scale.set(1.12, 0.82, 1.05);
      headGroup.add(ring, crown);
    } else if (hairKind === 1) {
      // Braids / Locs
      const top = new THREE.Mesh(GEO.capDome, palette.hairBlack);
      top.position.y = 0.16;
      headGroup.add(top);
      for (let i = -1; i <= 1; i++) {
        const braid = new THREE.Mesh(GEO.braids, palette.hairBlack);
        braid.position.set(i * 0.06, 0.14, -0.14);
        braid.rotation.x = 0.22;
        headGroup.add(braid);
      }
    } else {
      // Hijab scarf
      const hijab = new THREE.Mesh(GEO.hijab, ankaraMat);
      hijab.position.set(0, 0.14, -0.02);
      headGroup.add(hijab);
    }
  }

  let hasHeadTray = false;
  if (carry === 'head_tray') {
    hasHeadTray = true;
    const tray = new THREE.Mesh(GEO.trayBase, palette.metalMat);
    tray.position.set(0, 0.34, 0);
    const goods = new THREE.Mesh(GEO.trayGoods, palette.bagYellow);
    goods.position.set(0, 0.42, 0);
    headGroup.add(tray, goods);
  }

  return {
    group,
    bodyGroup,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    hasHeadTray,
    heightScale,
  };
}

export function buildVendorStallProp(seed: number, palette: PedestrianPalette): THREE.Group {
  const g = new THREE.Group();

  const tableTop = new THREE.Mesh(GEO.tableTop, palette.woodMat);
  tableTop.position.y = 0.82;
  tableTop.castShadow = true;
  g.add(tableTop);

  [[-0.58, -0.34], [0.58, -0.34], [-0.58, 0.34], [0.58, 0.34]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(GEO.tableLeg, palette.woodMat);
    leg.position.set(lx, 0.39, lz);
    g.add(leg);
  });

  const c1 = new THREE.Mesh(GEO.crate, palette.umbrellaMats[seed % palette.umbrellaMats.length]);
  c1.position.set(-0.32, 0.99, 0);
  const c2 = new THREE.Mesh(GEO.crate, palette.bagYellow);
  c2.position.set(0.28, 0.99, 0.06);
  g.add(c1, c2);

  const pole = new THREE.Mesh(GEO.pole, palette.metalMat);
  pole.position.set(0, 1.18, -0.25);
  const umbrella = new THREE.Mesh(GEO.umbrellaCone, palette.umbrellaMats[seed % palette.umbrellaMats.length]);
  umbrella.position.set(0, 2.38, -0.25);
  umbrella.castShadow = true;
  g.add(pole, umbrella);

  return g;
}

export function buildBusStopProp(palette: PedestrianPalette): THREE.Group {
  const g = new THREE.Group();

  // Back pillars & yellow-and-teal Lagos transit canopy
  [-1.05, 1.05].forEach((px) => {
    const post = new THREE.Mesh(GEO.pole, palette.shelterTeal);
    post.position.set(px, 1.18, 0.45);
    g.add(post);
  });

  const canopy = new THREE.Mesh(GEO.shelterCanopy, palette.shelterYellow);
  canopy.position.set(0, 2.35, 0.1);
  canopy.castShadow = true;
  g.add(canopy);

  const bench = new THREE.Mesh(GEO.benchSeat, palette.woodMat);
  bench.position.set(0, 0.5, 0.2);
  g.add(bench);

  const signPole = new THREE.Mesh(GEO.pole, palette.metalMat);
  signPole.position.set(-1.35, 1.18, -0.25);
  const signHead = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.08), palette.busStopSignMat);
  signHead.position.set(-1.35, 2.3, -0.25);
  g.add(signPole, signHead);

  return g;
}
