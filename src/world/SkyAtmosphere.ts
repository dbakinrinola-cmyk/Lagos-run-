import * as THREE from 'three';
import { DistrictSpec } from '../game/GameState';

const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uZenithColor;
  uniform vec3 uMidColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunDir;
  uniform vec3 uSunColor;
  uniform float uTime;

  varying vec3 vWorldDir;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float h = clamp(dir.y, -0.15, 1.0);

    // Three-stop warm Nigerian sunset sky gradient
    vec3 sky = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.24, max(h, 0.0)));
    sky = mix(sky, uZenithColor, smoothstep(0.18, 0.78, max(h, 0.0)));

    // Warm atmospheric glow near the solar azimuth
    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    float halo = pow(sunDot, 7.0) * 0.45;
    float corona = pow(sunDot, 64.0) * 0.65;
    float sunDisc = smoothstep(0.9965, 0.9988, sunDot);
    sky += uSunColor * (halo + corona + sunDisc * 1.35);

    // Subtle wispy sunset cloud bands
    if (h > 0.02) {
      vec2 cloudUv = dir.xz / (h + 0.18) * 1.45 + vec2(uTime * 0.008, uTime * 0.004);
      float c = noise(cloudUv) * 0.65 + noise(cloudUv * 2.3) * 0.35;
      float cloudMask = smoothstep(0.54, 0.84, c) * smoothstep(0.02, 0.22, h) * (1.0 - smoothstep(0.45, 0.85, h));
      vec3 cloudColor = mix(vec3(1.0, 0.72, 0.48), uSunColor, pow(sunDot, 3.0) * 0.8);
      sky = mix(sky, cloudColor, cloudMask * 0.38);
    }

    gl_FragColor = vec4(sky, 1.0);
  }
`;

export function createSunsetEnvMap(renderer: THREE.WebGLRenderer): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Rich sunset IBL equirectangular reflection gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#1e3a5f');   // deep coastal zenith
  grad.addColorStop(0.32, '#3b82a6');  // twilight azure
  grad.addColorStop(0.47, '#fb923c');  // Nigerian golden-hour horizon
  grad.addColorStop(0.53, '#fde047');  // warm solar specular band
  grad.addColorStop(0.62, '#7c2d12');  // warm terracotta bounce
  grad.addColorStop(1.0, '#1e293b');   // dark asphalt ground bounce
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Sun hot-spot for crisp specular highlights on vehicles, coins & visors
  const sunGrad = ctx.createRadialGradient(256, 122, 4, 256, 122, 68);
  sunGrad.addColorStop(0, 'rgba(255, 251, 235, 1)');
  sunGrad.addColorStop(0.25, 'rgba(253, 224, 71, 0.8)');
  sunGrad.addColorStop(1, 'rgba(251, 146, 60, 0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(180, 50, 152, 152);

  // Subtle futuristic skyline neon bounce strips along lower horizon
  ctx.fillStyle = 'rgba(45, 212, 191, 0.28)';
  for (let x = 20; x < 500; x += 48) {
    ctx.fillRect(x, 134, 18, 5);
  }

  const equirect = new THREE.CanvasTexture(canvas);
  equirect.colorSpace = THREE.SRGBColorSpace;
  equirect.mapping = THREE.EquirectangularReflectionMapping;

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envTex = pmrem.fromEquirectangular(equirect).texture;
  equirect.dispose();
  pmrem.dispose();
  return envTex;
}

export class SkyAtmosphere {
  public readonly group = new THREE.Group();
  private skyMat: THREE.ShaderMaterial;
  private skylineGroup = new THREE.Group();
  private sunDir = new THREE.Vector3(-0.22, 0.16, -0.96).normalize();

  private targetZenith = new THREE.Color(0x1d4ed8);
  private targetMid = new THREE.Color(0xf97316);
  private targetHorizon = new THREE.Color(0xfdba74);
  private targetFog = new THREE.Color(0xfbbf74);

  private currentZenith = new THREE.Color(0x1d4ed8);
  private currentMid = new THREE.Color(0xf97316);
  private currentHorizon = new THREE.Color(0xfdba74);
  private currentFog = new THREE.Color(0xfbbf74);

  constructor() {
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: {
        uZenithColor: { value: this.currentZenith },
        uMidColor: { value: this.currentMid },
        uHorizonColor: { value: this.currentHorizon },
        uSunDir: { value: this.sunDir },
        uSunColor: { value: new THREE.Color(0xffe4a0) },
        uTime: { value: 0 },
      },
      vertexShader: SKY_VERTEX_SHADER,
      fragmentShader: SKY_FRAGMENT_SHADER,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });

    const dome = new THREE.Mesh(new THREE.SphereGeometry(210, 28, 18), this.skyMat);
    dome.renderOrder = -10;
    this.group.add(dome);

    // Distant futuristic Lagos horizon skyline (silhouettes + glowing spires)
    const silhouetteMat = new THREE.MeshBasicMaterial({
      color: 0x3b2a3e,
      transparent: true,
      opacity: 0.72,
      fog: false,
    });
    const neonStripMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.55,
      fog: false,
    });

    for (let i = -10; i <= 10; i++) {
      if (Math.abs(i) < 2) continue; // Keep highway corridor open into sunset
      const x = i * 16 + (i % 2 === 0 ? 4 : -4);
      const w = 8 + (Math.abs(i * 7) % 6);
      const h = 24 + (Math.abs(i * 13) % 44);
      const z = -155 - (Math.abs(i * 5) % 24);

      const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, 8), silhouetteMat);
      tower.position.set(x, h * 0.5 - 4, z);
      this.skylineGroup.add(tower);

      if (Math.abs(i) % 2 === 1) {
        const crown = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 1.1, 8.2), neonStripMat);
        crown.position.set(x, h - 5.5, z);
        this.skylineGroup.add(crown);
      }
    }
    this.group.add(this.skylineGroup);
  }

  private computeTargets(spec: DistrictSpec): void {
    // Blend district personality with warm Nigerian golden-hour palette
    const districtSky = new THREE.Color(spec.skyColor);
    const sunsetWarm = new THREE.Color(0xf97316);
    const sunsetGold = new THREE.Color(0xfdba74);
    const deepTwilight = new THREE.Color(0x1e3a5f);

    this.targetZenith.copy(districtSky).lerp(deepTwilight, 0.45);
    this.targetMid.copy(districtSky).lerp(sunsetWarm, 0.58);
    this.targetHorizon.copy(sunsetGold).lerp(new THREE.Color(spec.accentColor), 0.18);
    this.targetFog.copy(this.targetHorizon).lerp(new THREE.Color(spec.fogColor), 0.35);
  }

  public reset(spec: DistrictSpec, scene: THREE.Scene): void {
    this.computeTargets(spec);
    this.currentZenith.copy(this.targetZenith);
    this.currentMid.copy(this.targetMid);
    this.currentHorizon.copy(this.targetHorizon);
    this.currentFog.copy(this.targetFog);
    this.applyToScene(scene);
  }

  public update(dt: number, elapsed: number, spec: DistrictSpec, scene: THREE.Scene): void {
    this.computeTargets(spec);
    const blend = Math.min(1, dt * 1.25);
    this.currentZenith.lerp(this.targetZenith, blend);
    this.currentMid.lerp(this.targetMid, blend);
    this.currentHorizon.lerp(this.targetHorizon, blend);
    this.currentFog.lerp(this.targetFog, blend);
    this.skyMat.uniforms.uTime.value = elapsed;
    this.applyToScene(scene);
  }

  private applyToScene(scene: THREE.Scene): void {
    if (scene.background instanceof THREE.Color) {
      scene.background.copy(this.currentFog);
    }
    if (scene.fog instanceof THREE.FogExp2 || scene.fog instanceof THREE.Fog) {
      scene.fog.color.copy(this.currentFog);
    }
  }

  public dispose(): void {
    this.skyMat.dispose();
  }
}
