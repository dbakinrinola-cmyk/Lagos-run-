import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import { MissionManager } from '../missions/MissionManager';
import { CharacterManager } from '../player/CharacterManager';
import { Player } from '../player/Player';
import { Pursuer } from '../player/Pursuer';
import { PowerUpManager } from '../powerups/PowerUpManager';
import { createSunsetEnvMap } from '../world/SkyAtmosphere';
import { WorldManager } from '../world/WorldManager';
import { CinematicComposer } from './CinematicComposer';
import { CollisionSystem } from './CollisionSystem';
import { DifficultyManager } from './DifficultyManager';
import { GameLoop, detectSoftwareWebGL } from './GameLoop';
import {
  CHARACTERS,
  CharacterId,
  DISTRICTS,
  DistrictId,
  GamePhase,
  GraphicsQuality,
  HUDSnapshot,
  INITIAL_HUD_SNAPSHOT,
} from './GameState';
import { InputAction, InputManager } from './InputManager';
import { Physics } from './Physics';
import { SaveManager } from './SaveManager';
import { ScoreManager } from './ScoreManager';

export class Game {
  public readonly saveManager = new SaveManager();
  public readonly audio = new AudioManager();
  public readonly input = new InputManager();
  public readonly difficulty = new DifficultyManager();
  public readonly scoreManager = new ScoreManager();
  public readonly powerUps = new PowerUpManager();
  public readonly missions = new MissionManager(this.saveManager);
  public readonly characters = new CharacterManager(this.saveManager);
  public readonly collisionSystem = new CollisionSystem();

  private container: HTMLElement | null = null;
  private renderer!: THREE.WebGLRenderer;
  private composer!: CinematicComposer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private sunLight!: THREE.DirectionalLight;
  private envTexture: THREE.Texture | null = null;
  private isSoftwareGl = false;

  private world!: WorldManager;
  private player!: Player;
  private pursuer!: Pursuer;
  private loop!: GameLoop;

  private phase: GamePhase = GamePhase.MENU;
  private hudListeners = new Set<(snap: HUDSnapshot) => void>();
  private lastHudEmit = 0;
  private bannerTimer = 0;
  private bannerMessage: string | null = null;
  private skyCoinTimer = 0;
  private cameraShake = 0;
  private cameraRoll = 0;
  private motionBlurCurrent = 0;
  private nearMissPunch = 0;
  private lastNearMissHorn = 0;
  private wasNewHighScore = false;
  private xpEarned = 0;
  private contextLost = false;
  private menuCameraMode: 'menu' | 'shop' = 'menu';
  private stumbleGraceTimer = 0;
  private slowFrameAcc = 0;
  private slowFrameCount = 0;
  private adaptiveDprReduced = false;
  private pausedRenderPending = false;
  private orientationResizeTimer: number | null = null;
  private pushedRunHistory = false;

  private camPos = new THREE.Vector3(0, 4.6, 8.2);
  private camTarget = new THREE.Vector3(0, 1.5, -10);

  public mount(container: HTMLElement): void {
    if (this.container) return;
    this.container = container;
    this.isSoftwareGl = detectSoftwareWebGL();

    const settings = this.saveManager.getData().settings;
    this.audio.configure(settings);

    // 1. Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height);
    container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);

    // 2. Scene + Atmospheric Sunset Fog + Procedural Sunset IBL Reflections
    this.scene = new THREE.Scene();
    const startDistrict = DISTRICTS.find((d) => d.id === this.saveManager.getData().selectedStartDistrict) || DISTRICTS[0];
    this.scene.background = new THREE.Color(0xfdba74);
    this.scene.fog = new THREE.FogExp2(0xfdba74, 0.0085);

    this.envTexture = createSunsetEnvMap(this.renderer);
    this.scene.environment = this.envTexture;

    // 3. Camera
    this.camera = new THREE.PerspectiveCamera(62, width / height, 0.1, 260);
    this.camera.position.set(2.4, 2.5, 4.8);
    this.camera.lookAt(0, 1.2, 0);

    // 4. Warm Nigerian Sunset Key Light + Cool Coastal Sky/Terracotta Hemisphere Fill + Rim
    const hemi = new THREE.HemisphereLight(0x93c5fd, 0x9a3412, 0.86);
    this.scene.add(hemi);

    this.sunLight = new THREE.DirectionalLight(0xffd9a0, 2.05);
    this.sunLight.position.set(-14, 22, -26);
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 86;
    this.sunLight.shadow.camera.left = -15;
    this.sunLight.shadow.camera.right = 15;
    this.sunLight.shadow.camera.top = 24;
    this.sunLight.shadow.camera.bottom = -14;
    this.sunLight.shadow.bias = -0.00045;
    this.sunLight.shadow.normalBias = 0.022;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.62);
    rimLight.position.set(14, 12, 22);
    this.scene.add(rimLight);

    // 5. World, Player, Pursuer, Post-Processing
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.world = new WorldManager(maxAniso, this.saveManager, this.difficulty);
    this.world.reset(startDistrict.id, this.scene);
    this.scene.add(this.world.group);

    this.player = new Player(this.characters.getSelected());
    this.scene.add(this.player.group);

    this.pursuer = new Pursuer();
    this.scene.add(this.pursuer.group);

    this.composer = new CinematicComposer(
      this.renderer,
      this.scene,
      this.camera,
      this.isSoftwareGl,
      width,
      height,
    );

    this.applyGraphicsQuality(settings.graphicsQuality);

    // Pre-compile shaders on GPU devices
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // 6. Input, Resize & Mobile Lifecycle
    this.input.attach(this.renderer.domElement);
    this.input.onAction(this.handleInput);
    window.addEventListener('resize', this.handleResize);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    window.addEventListener('pagehide', this.handlePageHide);
    window.addEventListener('blur', this.handleWindowBlur);
    window.addEventListener('focus', this.handleWindowFocus);
    window.addEventListener('orientationchange', this.handleOrientationChange);
    document.addEventListener('backbutton', this.handleAndroidBackButton);
    window.addEventListener('popstate', this.handlePopState);

    // Subscribe to save changes for settings & character sync
    this.saveManager.subscribe(this.handleSaveChange);

    // 7. Start Render Loop
    this.loop = new GameLoop(this.renderer, this.isSoftwareGl, this.tick);
    this.loop.start();
    this.emitHud(true);
  }

  public unmount(): void {
    if (!this.container) return;
    this.loop.stop();
    this.audio.dispose();
    this.input.detach();
    window.removeEventListener('resize', this.handleResize);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    window.removeEventListener('pagehide', this.handlePageHide);
    window.removeEventListener('blur', this.handleWindowBlur);
    window.removeEventListener('focus', this.handleWindowFocus);
    window.removeEventListener('orientationchange', this.handleOrientationChange);
    document.removeEventListener('backbutton', this.handleAndroidBackButton);
    window.removeEventListener('popstate', this.handlePopState);
    if (this.orientationResizeTimer !== null) {
      window.clearTimeout(this.orientationResizeTimer);
      this.orientationResizeTimer = null;
    }
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.disposeSceneResources();
    this.composer.dispose();
    this.world.dispose();
    this.envTexture?.dispose();
    this.sunLight?.shadow?.map?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
    this.container = null;
  }

  public subscribeHUD(listener: (snap: HUDSnapshot) => void): () => void {
    this.hudListeners.add(listener);
    listener(this.buildHUDSnapshot());
    return () => this.hudListeners.delete(listener);
  }

  public getPhase(): GamePhase {
    return this.phase;
  }

  public setMenuCameraMode(mode: 'menu' | 'shop'): void {
    this.menuCameraMode = mode;
    if (mode === 'menu' && this.player) {
      this.player.setCharacter(this.characters.getSelected());
      this.player.group.rotation.y = 0;
    }
  }

  public setPreviewCharacter(id: CharacterId | null): void {
    if (!this.player) return;
    if (!id) {
      this.player.setCharacter(this.characters.getSelected());
      return;
    }
    const spec = CHARACTERS.find((c) => c.id === id);
    if (spec) {
      this.player.setCharacter(spec);
    }
  }

  public startRun(districtId?: DistrictId): void {
    this.audio.unlock();
    const chosenDistrict = districtId || this.saveManager.getData().selectedStartDistrict;
    const spec = this.world.reset(chosenDistrict, this.scene);
    this.player.setCharacter(this.characters.getSelected());
    this.player.reset();
    this.pursuer.reset();
    this.pursuer.triggerStartChase();

    this.scoreManager.reset(this.saveManager.getMultiplier());
    this.powerUps.reset();
    this.missions.startRun();

    this.wasNewHighScore = false;
    this.xpEarned = 0;
    this.cameraShake = 0;
    this.cameraRoll = 0;
    this.motionBlurCurrent = 0;
    this.nearMissPunch = 0;
    this.skyCoinTimer = 0;
    this.stumbleGraceTimer = 0;
    this.pausedRenderPending = false;
    this.menuCameraMode = 'menu';
    this.player.group.rotation.y = 0;
    this.phase = GamePhase.PLAYING;
    this.loop?.resume();

    if (!this.pushedRunHistory && typeof window !== 'undefined' && window.history?.pushState) {
      try {
        window.history.pushState({ lagosRunActive: true }, '');
        this.pushedRunHistory = true;
      } catch {
        // Ignore restricted WebView history states
      }
    }

    this.audio.setDistrictBaseFreq(spec.musicBaseHz);
    this.audio.startMusic('game');
    this.showBanner(`Welcome to ${spec.name}!`, 2.6);
    this.emitHud(true);
  }

  public pauseRun(): void {
    if (this.phase !== GamePhase.PLAYING) return;
    this.phase = GamePhase.PAUSED;
    this.pausedRenderPending = true;
    this.emitHud(true);
  }

  public resumeRun(): void {
    if (this.phase !== GamePhase.PAUSED) return;
    this.pausedRenderPending = false;
    this.audio.unlock();
    this.loop?.resume();
    this.phase = GamePhase.PLAYING;
    this.emitHud(true);
  }

  public returnToMenu(): void {
    this.phase = GamePhase.MENU;
    this.pausedRenderPending = false;
    this.pushedRunHistory = false;
    this.loop?.resume();
    const startDistrict = this.saveManager.getData().selectedStartDistrict;
    const spec = this.world.reset(startDistrict, this.scene);
    this.player.setCharacter(this.characters.getSelected());
    this.player.reset();
    this.pursuer.reset();
    this.motionBlurCurrent = 0;
    this.nearMissPunch = 0;
    this.composer?.setMotionBlur(0);
    this.audio.setDistrictBaseFreq(spec.musicBaseHz);
    this.audio.startMusic('menu');
    this.emitHud(true);
  }

  public triggerAction(action: InputAction): void {
    this.handleInput(action);
  }

  public applyGraphicsQuality(quality: GraphicsQuality): void {
    if (!this.renderer) return;
    const dpr = this.isSoftwareGl
      ? 1
      : quality === 'low'
        ? 1
        : quality === 'medium'
          ? Math.min(window.devicePixelRatio, 1.5)
          : Math.min(window.devicePixelRatio, 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && quality !== 'low';
    if (this.camera) {
      this.camera.far = quality === 'low' ? 145 : quality === 'medium' ? 190 : 250;
      this.camera.updateProjectionMatrix();
    }
    if (this.sunLight) {
      this.sunLight.castShadow = !this.isSoftwareGl && quality !== 'low';
      const mapSize = quality === 'high' ? 2048 : 1024;
      if (this.sunLight.shadow.mapSize.width !== mapSize) {
        this.sunLight.shadow.mapSize.set(mapSize, mapSize);
        this.sunLight.shadow.map?.dispose();
        this.sunLight.shadow.map = null;
      }
    }
    this.world?.setQuality(quality);
    this.composer?.setQuality(quality);
    if (this.phase === GamePhase.PAUSED) {
      this.pausedRenderPending = true;
    }
  }

  private handleSaveChange = (): void => {
    const s = this.saveManager.getData().settings;
    this.audio.configure(s);
    this.applyGraphicsQuality(s.graphicsQuality);
    if (this.player && this.phase === GamePhase.MENU) {
      this.player.setCharacter(this.characters.getSelected());
    }
  };

  private handleInput = (action: InputAction): void => {
    this.audio.unlock();
    if (action === 'pause') {
      if (this.phase === GamePhase.PLAYING) this.pauseRun();
      else if (this.phase === GamePhase.PAUSED) this.resumeRun();
      return;
    }

    if (this.phase !== GamePhase.PLAYING) return;

    const jetpack = this.powerUps.isActive('jetpack');
    const superJump = this.powerUps.isActive('super_jump');

    if (action === 'left') {
      if (this.player.controller.moveLeft()) this.audio.playLaneSwitch();
    } else if (action === 'right') {
      if (this.player.controller.moveRight()) this.audio.playLaneSwitch();
    } else if (action === 'jump') {
      if (this.player.controller.jump(superJump, jetpack)) {
        this.audio.playJump();
        this.missions.reportEvent('jump', 1);
      }
    } else if (action === 'slide') {
      if (this.player.controller.slide(jetpack)) {
        this.audio.playSlide();
        this.missions.reportEvent('slide', 1);
      }
    } else if (action === 'special') {
      const charSpec = this.characters.getSelected();
      if (this.powerUps.triggerSpecial(charSpec.specialPowerUp)) {
        this.audio.playPowerUp();
        this.pursuer.pushBack();
        this.showBanner(`${charSpec.specialName} Activated!`, 2.0);
      }
    }
  };

  private tick = (dt: number, elapsed: number): void => {
    if (this.contextLost) return;

    // Adaptive rendering quality safeguard for entry-level Android GPUs
    if (!this.isSoftwareGl && !this.adaptiveDprReduced && dt > 0.045) {
      this.slowFrameAcc += dt;
      this.slowFrameCount += 1;
      if (this.slowFrameCount > 45 && this.slowFrameAcc > 2.2) {
        this.adaptiveDprReduced = true;
        this.renderer.setPixelRatio(1);
        this.composer.setQuality('medium');
      }
    }

    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) {
        this.bannerMessage = null;
      }
    }

    if (this.phase === GamePhase.MENU) {
      this.player.update(dt, false, 0, false, false);
      this.world.crowd.update(0, dt, elapsed, this.world.districts.getCurrentSpec(), 0);
      this.composer.setMotionBlur(0);
      this.camera.rotation.z = 0;

      if (this.menuCameraMode === 'shop') {
        this.player.group.rotation.y = Math.PI + elapsed * 0.85;
        this.camera.position.set(
          Physics.damp(this.camera.position.x, 0, 8, dt),
          Physics.damp(this.camera.position.y, 1.55, 8, dt),
          Physics.damp(this.camera.position.z, 3.3, 8, dt),
        );
        this.camera.lookAt(0, 0.72, 0);
      } else {
        this.player.group.rotation.y = Physics.damp(this.player.group.rotation.y, 0, 8, dt);
        const angle = Math.sin(elapsed * 0.45) * 0.45;
        this.camera.position.set(Math.sin(angle) * 3.8, 2.35, Math.cos(angle) * 4.4);
        this.camera.lookAt(0, 1.15, -1.5);
      }
      this.composer.render();
      return;
    }

    if (this.phase === GamePhase.PAUSED) {
      if (this.pausedRenderPending) {
        this.pausedRenderPending = false;
        this.composer.render();
      }
      return;
    }

    const isPlaying = this.phase === GamePhase.PLAYING;
    const speedBoost = this.powerUps.isActive('speed_boost');
    const jetpack = this.powerUps.isActive('jetpack');
    const shield = this.powerUps.isActive('shield');
    const magnet = this.powerUps.isActive('magnet');
    const doubleCoins = this.powerUps.isActive('double_coins');

    const distance = this.scoreManager.getDistance();
    const speed = isPlaying ? this.difficulty.getSpeed(distance, speedBoost) : 0;
    const speedFactor = THREE.MathUtils.clamp((speed - 22) / 26, 0, 1);

    if (isPlaying) {
      this.powerUps.update(dt);
      const deltaDist = speed * dt;
      this.scoreManager.update(deltaDist, speedBoost);
      const newDist = this.scoreManager.getDistance();
      const milestone = this.difficulty.checkMilestone(distance, newDist);
      if (milestone) {
        this.nearMissPunch = 0.38;
        this.audio.playPowerUp();
        this.showBanner(milestone.label, 2.4);
      }
      this.missions.reportEvent('distance', newDist);
      this.world.districts.checkDistanceUnlocks(
        this.saveManager.getData().totalDistance + newDist,
      );

      if (jetpack) {
        this.skyCoinTimer -= dt;
        if (this.skyCoinTimer <= 0) {
          this.skyCoinTimer = 1.6;
          this.world.collectibles.spawnSkyTrail(-95, 10);
        }
      }
    }

    const { districtChanged, spec } = this.world.update(
      dt,
      speed,
      this.scoreManager.getDistance(),
      elapsed,
      this.scene,
      isPlaying,
      this.player.controller.x,
    );

    if (districtChanged && isPlaying) {
      this.audio.setDistrictBaseFreq(spec.musicBaseHz);
      this.showBanner(`Entering ${spec.name} · ${spec.subtitle}`, 3.0);
    }

    // Keep crisp directional sun shadow frustum centered on runner's corridor
    const trackX = this.player.controller.x * 0.45;
    this.sunLight.position.x = -14 + trackX;
    this.sunLight.target.position.set(trackX, 0, -6);

    // Update player & LASTMA pursuer (with traffic & obstacle awareness)
    this.player.update(
      dt,
      isPlaying,
      speedFactor,
      jetpack,
      shield,
      (left) => {
        if (isPlaying) this.audio.playFootstep(left);
      },
      speedBoost,
    );
    this.pursuer.update(
      dt,
      this.player.controller.x,
      isPlaying,
      speedFactor,
      this.world.traffic,
      this.world.obstacles,
      this.player.controller.y,
    );

    if (this.nearMissPunch > 0) {
      this.nearMissPunch = Math.max(0, this.nearMissPunch - dt);
    }

    if (isPlaying) {
      const { coinsCollected, powerUpsCollected } = this.world.collectibles.update(
        dt,
        speed,
        this.player.controller.x,
        this.player.controller.y,
        magnet,
      );

      if (coinsCollected > 0) {
        let added = 0;
        for (let i = 0; i < coinsCollected; i++) {
          added += this.scoreManager.addCoin(doubleCoins);
        }
        this.player.triggerCoinCollect();
        this.powerUps.addSpecialCharge(coinsCollected * 0.025);
        this.missions.reportEvent('coin', added);
        this.audio.playCoin();
      }

      if (powerUpsCollected.length > 0) {
        powerUpsCollected.forEach((pType) => {
          this.powerUps.activate(pType);
          this.missions.reportEvent('powerup', 1);
          this.audio.playPowerUp();
          this.showBanner(`${pType.replace('_', ' ').toUpperCase()} ACTIVE!`, 1.8);
        });
      }

      if (this.stumbleGraceTimer > 0) {
        this.stumbleGraceTimer = Math.max(0, this.stumbleGraceTimer - dt);
      }

      const invincible = jetpack || speedBoost || this.stumbleGraceTimer > 0;
      const collision = this.collisionSystem.check(
        this.player,
        this.world.traffic,
        this.world.obstacles,
        invincible,
      );

      if (collision.nearMissVehicle) {
        this.scoreManager.addNearMiss(speedBoost);
        this.missions.reportEvent('near_miss', 1);
        this.pursuer.triggerNearMissReaction();
        this.nearMissPunch = 0.42;
        this.showBanner('CLOSE CALL! +50', 1.2);
        if (elapsed - this.lastNearMissHorn > 1.5) {
          this.lastNearMissHorn = elapsed;
          this.audio.playHorn();
        }
      }

      if (collision.hitType !== 'none') {
        if (this.powerUps.consumeShield()) {
          this.player.triggerRecovery();
          this.audio.playCollision(false);
          this.cameraShake = 0.25;
          if (collision.hitVehicle) this.world.traffic.deactivate(collision.hitVehicle);
          if (collision.hitObstacle) this.world.obstacles.deactivate(collision.hitObstacle);
          this.pursuer.pushBack();
          this.showBanner('SHIELD SAVED YOU!', 1.8);
        } else if (collision.hitType === 'minor' && !this.pursuer.isDangerous()) {
          this.player.controller.triggerStumble();
          if (collision.isGraze) {
            this.player.controller.applyLateralNudge((collision.grazeDir ?? 1) * 0.45);
          }
          this.pursuer.triggerStumbleChase();
          this.stumbleGraceTimer = 0.7;
          this.audio.playCollision(false);
          this.audio.playWhistle();
          this.cameraShake = collision.isGraze ? 0.34 : 0.3;
          if (collision.hitObstacle) this.world.obstacles.deactivate(collision.hitObstacle);
          this.showBanner(
            collision.isGraze
              ? 'GRAZED TRAFFIC! RECOVER — LASTMA IS CLOSE!'
              : 'STUMBLED! RECOVER — LASTMA IS CLOSE!',
            2.5,
          );
        } else {
          this.triggerGameOver();
        }
      }
    }

    // Dynamic CGI Third-Person Chase Camera (FOV surge + stride bob + LASTMA tension zoom + corner banking roll)
    const aspect = this.camera.aspect;
    const isPortrait = aspect < 1;
    const nearMissPulse = this.nearMissPunch > 0 ? Math.sin((this.nearMissPunch / 0.42) * Math.PI) : 0;
    const pursuerZoom = this.pursuer.getDangerLevel() * 0.46;

    const targetFov =
      (isPortrait ? 72 : 60) +
      speedFactor * 5.8 +
      (speedBoost ? 8 : 0) +
      (jetpack ? 4.5 : 0) +
      nearMissPulse * 3.5;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = Physics.damp(this.camera.fov, targetFov, 6.5, dt);
      this.camera.updateProjectionMatrix();
    }

    const sprintBob =
      isPlaying && this.player.controller.isGrounded && !this.player.controller.isSliding
        ? Math.sin(elapsed * (15 + speedFactor * 7)) * 0.045
        : 0;

    const desiredCamX = isPlaying
      ? this.player.controller.x * 0.64
      : this.player.controller.x * 0.55 + 1.35;
    const desiredCamY = isPlaying
      ? (isPortrait ? 5.15 : 4.12) + this.player.controller.y * 0.72 + sprintBob - pursuerZoom * 0.22
      : 3.15;
    const desiredCamZ = isPlaying
      ? (isPortrait ? 8.8 : 7.0) + (speedBoost ? 0.55 : 0) - pursuerZoom - nearMissPulse * 0.38
      : 6.4;

    this.camPos.x = Physics.damp(this.camPos.x, desiredCamX, isPlaying ? 11 : 4.5, dt);
    this.camPos.y = Physics.damp(this.camPos.y, desiredCamY, isPlaying ? 9 : 4.5, dt);
    this.camPos.z = Physics.damp(this.camPos.z, desiredCamZ, isPlaying ? 8 : 4.5, dt);

    let shakeX = 0;
    let shakeY = 0;
    if (this.cameraShake > 0) {
      this.cameraShake = Math.max(0, this.cameraShake - dt * 1.4);
      shakeX = (Math.random() - 0.5) * this.cameraShake;
      shakeY = (Math.random() - 0.5) * this.cameraShake;
    }

    this.camera.position.set(this.camPos.x + shakeX, this.camPos.y + shakeY, this.camPos.z);
    this.camTarget.set(
      Physics.damp(this.camTarget.x, this.player.controller.x * 0.45, 11, dt),
      Physics.damp(this.camTarget.y, (isPlaying ? 1.48 : 1.05) + this.player.controller.y * 0.55, 9, dt),
      isPlaying ? -12 : -2.2,
    );
    this.camera.lookAt(this.camTarget);

    // Subtle cinematic roll tilt when carving across Lagos lanes
    const laneDelta = this.player.controller.targetX - this.player.controller.x;
    const desiredRoll = isPlaying ? THREE.MathUtils.clamp(-laneDelta * 0.025, -0.05, 0.05) : 0;
    this.cameraRoll = Physics.damp(this.cameraRoll, desiredRoll, 10, dt);
    this.camera.rotation.z += this.cameraRoll;

    // Velocity-scaled peripheral radial motion blur during high-speed runs & close calls
    const targetBlur = isPlaying
      ? Math.min(1, speedFactor * 0.48 + (speedBoost ? 0.45 : 0) + (jetpack ? 0.25 : 0) + nearMissPulse * 0.28)
      : 0;
    this.motionBlurCurrent = Physics.damp(this.motionBlurCurrent, targetBlur, 7, dt);
    this.composer.setMotionBlur(this.motionBlurCurrent);

    this.composer.render();

    // Emit HUD updates at ~20Hz to keep React UI silky without GC pressure
    if (elapsed - this.lastHudEmit > 0.05) {
      this.lastHudEmit = elapsed;
      this.emitHud(false);
    }
  };

  private triggerGameOver(): void {
    this.phase = GamePhase.GAME_OVER;
    this.player.controller.triggerCrash();
    this.pursuer.triggerCatch();
    this.cameraShake = 0.52;
    this.audio.playCollision(true);
    this.audio.stopMusic();
    setTimeout(() => {
      if (this.phase === GamePhase.GAME_OVER) {
        this.audio.playGameOver();
      }
    }, 350);

    const spec = this.world.districts.getCurrentSpec();
    const res = this.saveManager.recordRun({
      score: this.scoreManager.getScore(),
      distance: this.scoreManager.getDistance(),
      coins: this.scoreManager.getRunCoins(),
      characterId: this.characters.getSelected().id,
      districtName: spec.name,
      nearMisses: this.scoreManager.getNearMissCount(),
    });
    this.wasNewHighScore = res.isNewHighScore;
    this.xpEarned = res.xpEarned;
    this.emitHud(true);
  }

  private showBanner(msg: string, duration: number): void {
    this.bannerMessage = msg;
    this.bannerTimer = duration;
  }

  private emitHud(force: boolean): void {
    void force;
    const snap = this.buildHUDSnapshot();
    this.hudListeners.forEach((fn) => fn(snap));
  }

  private buildHUDSnapshot(): HUDSnapshot {
    const spec = this.world ? this.world.districts.getCurrentSpec() : DISTRICTS[0];
    const speedBoost = this.powerUps.isActive('speed_boost');
    const speed = this.difficulty.getSpeed(this.scoreManager.getDistance(), speedBoost);
    return {
      ...INITIAL_HUD_SNAPSHOT,
      phase: this.phase,
      score: this.scoreManager.getScore(),
      highScore: Math.max(this.saveManager.getData().highScore, this.scoreManager.getScore()),
      coins: this.scoreManager.getRunCoins(),
      distance: Math.floor(this.scoreManager.getDistance()),
      multiplier: this.scoreManager.getEffectiveMultiplier(speedBoost),
      districtName: spec.name,
      districtSubtitle: spec.subtitle,
      districtIndex: this.world ? this.world.districts.getCurrentIndex() : 0,
      speedKmh: Math.round(speed * 3.4),
      activePowerUps: this.powerUps.getHUDList(),
      specialCharge: this.powerUps.getSpecialCharge(),
      specialReady: this.powerUps.canActivateSpecial(),
      pursuerDanger: this.pursuer ? this.pursuer.getDangerLevel() : 0,
      bannerMessage: this.bannerMessage,
      runMissionsCompleted: this.missions.getNewlyCompletedThisRun(),
      nearMissCount: this.scoreManager.getNearMissCount(),
      wasNewHighScore: this.wasNewHighScore,
      xpEarned: this.xpEarned,
    };
  }

  private handleResize = (): void => {
    if (!this.container || !this.renderer || !this.camera) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    if (width <= 0 || height <= 0) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.composer?.setSize(width, height);
    if (this.phase === GamePhase.PAUSED) {
      this.pausedRenderPending = true;
    }
  };

  private handleOrientationChange = (): void => {
    if (this.orientationResizeTimer !== null) {
      window.clearTimeout(this.orientationResizeTimer);
    }
    this.orientationResizeTimer = window.setTimeout(() => {
      this.orientationResizeTimer = null;
      this.handleResize();
    }, 120);
  };

  private handleVisibilityChange = (): void => {
    if (document.hidden) {
      if (this.phase === GamePhase.PLAYING) {
        this.pauseRun();
      }
      this.audio.suspendForBackground();
      this.loop?.pause();
    } else if (!this.contextLost) {
      this.loop?.resume();
      this.audio.resumeFromBackground();
    }
  };

  private handlePageHide = (): void => {
    if (this.phase === GamePhase.PLAYING) {
      this.pauseRun();
    }
    this.audio.suspendForBackground();
    this.loop?.pause();
  };

  private handleWindowBlur = (): void => {
    if (this.phase === GamePhase.PLAYING) {
      this.pauseRun();
    }
    this.audio.suspendForBackground();
  };

  private handleWindowFocus = (): void => {
    if (!document.hidden && !this.contextLost) {
      this.loop?.resume();
      this.audio.resumeFromBackground();
    }
  };

  private handleAndroidBackButton = (e: Event): void => {
    e.preventDefault();
    if (this.phase === GamePhase.PLAYING) {
      this.pauseRun();
    } else if (this.phase === GamePhase.PAUSED || this.phase === GamePhase.GAME_OVER) {
      this.returnToMenu();
    } else {
      window.dispatchEvent(new CustomEvent('lagos-back-pressed'));
    }
  };

  private handlePopState = (): void => {
    if (this.phase === GamePhase.PLAYING) {
      this.pushedRunHistory = false;
      this.pauseRun();
    } else if (this.phase === GamePhase.PAUSED || this.phase === GamePhase.GAME_OVER) {
      this.pushedRunHistory = false;
      this.returnToMenu();
    } else {
      window.dispatchEvent(new CustomEvent('lagos-back-pressed'));
    }
  };

  private disposeSceneResources(): void {
    if (!this.scene) return;
    const disposedGeos = new Set<THREE.BufferGeometry>();
    const disposedMats = new Set<THREE.Material>();

    this.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry && !disposedGeos.has(mesh.geometry)) {
        disposedGeos.add(mesh.geometry);
        mesh.geometry.dispose();
      }
      const mat = mesh.material;
      if (Array.isArray(mat)) {
        for (const m of mat) {
          if (m && !disposedMats.has(m)) {
            disposedMats.add(m);
            m.dispose();
          }
        }
      } else if (mat && !disposedMats.has(mat)) {
        disposedMats.add(mat);
        mat.dispose();
      }
    });
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
    this.loop?.pause();
    if (this.phase === GamePhase.PLAYING) {
      this.pauseRun();
    }
  };

  private handleContextRestored = (): void => {
    this.contextLost = false;
    if (!document.hidden) {
      this.loop?.resume();
    }
  };
}
