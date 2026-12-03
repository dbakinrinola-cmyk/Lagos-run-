import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { GraphicsQuality } from './GameState';

const LagosCinematicShader = {
  uniforms: {
    tDiffuse: { value: null },
    uMotionBlur: { value: 0.0 },
    uGradeIntensity: { value: 1.0 },
    uVignette: { value: 0.24 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uMotionBlur;
    uniform float uGradeIntensity;
    uniform float uVignette;
    varying vec2 vUv;

    void main() {
      vec2 center = vec2(0.5, 0.44);
      vec2 dir = vUv - center;
      float dist = length(dir);

      // Radial speed motion blur concentrated around peripheral screen edges
      float radialWeight = smoothstep(0.18, 0.78, dist) * uMotionBlur;
      vec3 col = texture2D(tDiffuse, vUv).rgb;

      if (radialWeight > 0.002) {
        vec2 stepVec = dir * (0.018 * radialWeight);
        vec3 s1 = texture2D(tDiffuse, vUv - stepVec * 0.5).rgb;
        vec3 s2 = texture2D(tDiffuse, vUv - stepVec * 1.0).rgb;
        vec3 s3 = texture2D(tDiffuse, vUv - stepVec * 1.5).rgb;
        vec3 s4 = texture2D(tDiffuse, vUv - stepVec * 2.0).rgb;
        // Subtle edge chromatic pull on high-speed boosts
        float rEdge = texture2D(tDiffuse, vUv - stepVec * 2.25).r;
        float bEdge = texture2D(tDiffuse, vUv + stepVec * 0.4).b;
        vec3 blurred = (col + s1 + s2 + s3 + s4) * 0.2;
        blurred.r = mix(blurred.r, rEdge, 0.35 * radialWeight);
        blurred.b = mix(blurred.b, bEdge, 0.25 * radialWeight);
        col = mix(col, blurred, clamp(radialWeight * 1.15, 0.0, 0.85));
      }

      // Warm Nigerian Sunset Color Grading (golden highlights + cool twilight shadow contrast)
      float luma = dot(col, vec3(0.299, 0.587, 0.114));
      vec3 shadowTint = vec3(0.95, 0.98, 1.06);
      vec3 highlightTint = vec3(1.07, 1.0, 0.91);
      vec3 graded = col * mix(shadowTint, highlightTint, smoothstep(0.15, 0.85, luma));
      // Gentle vibrance boost preserving skin/road natural tones
      graded = mix(vec3(luma), graded, 1.1);
      col = mix(col, graded, uGradeIntensity);

      // Subtle cinematic framing vignette
      float vig = smoothstep(0.92, 0.28, dist);
      col *= mix(1.0 - uVignette, 1.0, vig);

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

export class CinematicComposer {
  private composer: EffectComposer;
  private bloomPass: UnrealBloomPass;
  private gradeBlurPass: ShaderPass;
  private outputPass: OutputPass;
  private enabled = true;

  constructor(
    private renderer: THREE.WebGLRenderer,
    private scene: THREE.Scene,
    private camera: THREE.PerspectiveCamera,
    private isSoftwareGl: boolean,
    width: number,
    height: number,
  ) {
    this.composer = new EffectComposer(renderer);
    this.composer.addPass(new RenderPass(scene, camera));

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.floor(width * 0.5), Math.floor(height * 0.5)),
      0.34, // subtle cinematic bloom strength
      0.55, // soft glow radius
      0.86, // only hot highlights (sun corona, neon strips, headlights, gold coins)
    );
    this.composer.addPass(this.bloomPass);

    this.gradeBlurPass = new ShaderPass(LagosCinematicShader);
    this.composer.addPass(this.gradeBlurPass);

    this.outputPass = new OutputPass();
    this.composer.addPass(this.outputPass);
  }

  public setQuality(q: GraphicsQuality): void {
    if (this.isSoftwareGl || q === 'low') {
      this.enabled = false;
      this.bloomPass.enabled = false;
      this.gradeBlurPass.enabled = false;
      return;
    }
    this.enabled = true;
    this.bloomPass.enabled = q === 'high';
    this.gradeBlurPass.enabled = true;
  }

  public setMotionBlur(amount: number): void {
    this.gradeBlurPass.uniforms.uMotionBlur.value = THREE.MathUtils.clamp(amount, 0, 1);
  }

  public setSize(width: number, height: number): void {
    this.composer.setSize(width, height);
    this.bloomPass.resolution.set(Math.floor(width * 0.5), Math.floor(height * 0.5));
  }

  public render(): void {
    if (!this.enabled) {
      this.renderer.render(this.scene, this.camera);
      return;
    }
    this.composer.render();
  }

  public dispose(): void {
    this.bloomPass.dispose();
    this.composer.dispose();
  }
}
