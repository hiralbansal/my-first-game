import * as THREE from "three";
import { buildPanda, PandaRig } from "./pandaBuilder";
import {
  AnimatedBird,
  AnimatedButterfly,
  AnimatedDragonfly,
  createBird,
  createButterfly,
  createDragonfly,
  createFireflies,
  createForestChunk,
  createForestFloorTexture,
  createTrailTexture,
  ForestChunk,
} from "./forestBuilder";
import {
  ActiveCoin,
  ActiveObstacle,
  createGoldCoin,
  createHighArch,
  createHighBee,
  createLowLog,
  createTemplePillar,
} from "./obstacleBuilder";
import { soundEngine } from "./sound";

export type GameState = "MENU" | "PLAYING" | "PAUSED" | "GAMEOVER";

export interface HudSnapshot {
  score: number;
  highScore: number;
  coins: number;
  stage: number;
  speedMultiplier: number;
  distance: number;
  state: GameState;
}

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

const LANE_WIDTH = 2.55;
const LANE_POSITIONS = [-LANE_WIDTH, 0, LANE_WIDTH];
const CHUNK_LENGTH = 24;
const NUM_CHUNKS = 7;

const GRAVITY = -44;
const JUMP_VELOCITY = 16.5;
const FAST_FALL_VELOCITY = -26;
const SLIDE_DURATION = 0.68;

const STAGE_THEMES = [
  {
    name: "SUNLIT FOREST",
    sky: 0x78c5ef,
    fog: 0x9ed9c5,
    sun: 0xfff4d6,
    hemiSky: 0x9de0ff,
    hemiGround: 0x2d5a27,
  },
  {
    name: "GOLDEN CANOPY",
    sky: 0x7ab8e8,
    fog: 0xc5dfb8,
    sun: 0xffe0a8,
    hemiSky: 0xb8e2ff,
    hemiGround: 0x3b5f24,
  },
  {
    name: "AMBER SUNSET",
    sky: 0xe68b60,
    fog: 0xdf9f74,
    sun: 0xffb36b,
    hemiSky: 0xffc896,
    hemiGround: 0x453420,
  },
  {
    name: "MYSTIC TWILIGHT",
    sky: 0x2a456e,
    fog: 0x32576b,
    sun: 0x9ad8ff,
    hemiSky: 0x6ea6db,
    hemiGround: 0x162b24,
  },
];

export class PandaRunnerEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private clock: THREE.Clock;
  private rafId: number | null = null;
  private resizeObserver: ResizeObserver;

  // Lighting & Atmosphere
  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private fog!: THREE.FogExp2;
  private sunDisc!: THREE.Mesh;
  private skyColor = new THREE.Color(STAGE_THEMES[0].sky);
  private fogColor = new THREE.Color(STAGE_THEMES[0].fog);

  // World
  private trailTex!: THREE.CanvasTexture;
  private floorTex!: THREE.CanvasTexture;
  private chunks: ForestChunk[] = [];
  private butterflies: AnimatedButterfly[] = [];
  private dragonflies: AnimatedDragonfly[] = [];
  private birds: AnimatedBird[] = [];
  private fireflies!: THREE.Points;
  private clouds: THREE.Group[] = [];

  // Player
  private panda!: PandaRig;
  private currentLane = 1; // 0 = left, 1 = center, 2 = right
  private playerX = 0;
  private playerY = 0;
  private playerVy = 0;
  private isGrounded = true;
  private slideTimer = 0;
  private runPhase = 0;
  private jumpBuffer = 0;
  private dustTimer = 0;

  // Camera juice
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private landingDip = 0;

  // Obstacles & Coins & Particles
  private obstacles: ActiveObstacle[] = [];
  private coinsList: ActiveCoin[] = [];
  private particles: Particle[] = [];
  private particleGeo = new THREE.SphereGeometry(0.11, 6, 6);
  private dustMat = new THREE.MeshBasicMaterial({
    color: 0xd9c2a3,
    transparent: true,
    opacity: 0.72,
  });
  private sparkleMat = new THREE.MeshBasicMaterial({
    color: 0xffe066,
    transparent: true,
    opacity: 0.95,
  });

  // Game Progression State
  public state: GameState = "MENU";
  private baseSpeed = 20;
  private speed = 20;
  private distance = 0;
  private score = 0;
  private highScore = 0;
  private coins = 0;
  private coinStreak = 0;
  private coinStreakTimer = 0;
  private stage = 1;
  private nextSpawnZ = -34;
  private elapsedTotal = 0;
  private hudAccumulator = 0;

  // Callbacks to React UI
  private onHudUpdate: (snap: HudSnapshot) => void;
  private onStageBanner: (stage: number, themeName: string) => void;

  constructor(
    container: HTMLElement,
    onHudUpdate: (snap: HudSnapshot) => void,
    onStageBanner: (stage: number, themeName: string) => void
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.onStageBanner = onStageBanner;

    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem("panda_forest_3d_hi");
      if (saved) this.highScore = parseInt(saved, 10) || 0;
    }

    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    container.appendChild(this.renderer.domElement);

    // Scene & Camera
    this.scene = new THREE.Scene();
    this.scene.background = this.skyColor.clone();
    this.fog = new THREE.FogExp2(this.fogColor.getHex(), 0.0115);
    this.scene.fog = this.fog;

    this.camera = new THREE.PerspectiveCamera(
      62,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      260
    );
    this.camera.position.set(0, 4.7, 7.6);
    this.camera.lookAt(0, 1.8, -10);

    this.clock = new THREE.Clock();

    this.setupLighting();
    this.setupGroundAndSky();
    this.setupForestAndWildlife();
    this.setupPanda();

    // Responsive full-screen resize handling
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);
    window.addEventListener("resize", this.handleResize);

    this.emitHud();
    this.animate();
  }

  private setupLighting() {
    this.hemiLight = new THREE.HemisphereLight(
      STAGE_THEMES[0].hemiSky,
      STAGE_THEMES[0].hemiGround,
      1.05
    );
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(STAGE_THEMES[0].sun, 1.85);
    this.sunLight.position.set(22, 34, 16);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 110;
    const d = 24;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);

    // Subtle rim fill light so the ice-blue panda pops crisply from behind
    const rimLight = new THREE.DirectionalLight(0xcbeeff, 0.55);
    rimLight.position.set(-10, 8, 12);
    this.scene.add(rimLight);
  }

  private setupGroundAndSky() {
    this.trailTex = createTrailTexture();
    this.floorTex = createForestFloorTexture();

    // Wide forest floor plane
    const forestFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(180, 220),
      new THREE.MeshStandardMaterial({
        map: this.floorTex,
        roughness: 0.95,
      })
    );
    forestFloor.rotation.x = -Math.PI / 2;
    forestFloor.position.set(0, -0.02, -75);
    forestFloor.receiveShadow = true;
    this.scene.add(forestFloor);

    // Central 3-lane Temple-Forest trail (9 units wide)
    const trail = new THREE.Mesh(
      new THREE.PlaneGeometry(9.2, 220),
      new THREE.MeshStandardMaterial({
        map: this.trailTex,
        roughness: 0.88,
      })
    );
    trail.rotation.x = -Math.PI / 2;
    trail.position.set(0, 0.005, -75);
    trail.receiveShadow = true;
    this.scene.add(trail);

    // Glowing sun in the sky
    this.sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(9, 28),
      new THREE.MeshBasicMaterial({
        color: 0xfff9db,
        fog: false,
      })
    );
    this.sunDisc.position.set(36, 44, -155);
    this.scene.add(this.sunDisc);

    const sunHalo = new THREE.Mesh(
      new THREE.CircleGeometry(18, 28),
      new THREE.MeshBasicMaterial({
        color: 0xfff3b0,
        transparent: true,
        opacity: 0.25,
        fog: false,
        depthWrite: false,
      })
    );
    sunHalo.position.set(36, 44, -156);
    this.scene.add(sunHalo);

    // Distant layered mountain ridges on the horizon
    const mtnMatBack = new THREE.MeshStandardMaterial({
      color: 0x4b7f76,
      roughness: 1,
    });
    const mtnMatFront = new THREE.MeshStandardMaterial({
      color: 0x356958,
      roughness: 1,
    });
    for (let i = -5; i <= 5; i++) {
      const h = 24 + Math.abs(Math.sin(i * 1.4)) * 22;
      const mtn = new THREE.Mesh(
        new THREE.ConeGeometry(28 + Math.random() * 14, h, 5),
        i % 2 === 0 ? mtnMatBack : mtnMatFront
      );
      mtn.position.set(i * 26, h * 0.42 - 3, -145 - Math.abs(i) * 4);
      this.scene.add(mtn);
    }

    // Stylized puffy 3D clouds drifting in the sky
    const cloudMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.86,
      fog: false,
    });
    for (let i = 0; i < 9; i++) {
      const cGroup = new THREE.Group();
      for (let j = 0; j < 4; j++) {
        const puff = new THREE.Mesh(
          new THREE.SphereGeometry(2.6 + Math.random() * 1.8, 10, 8),
          cloudMat
        );
        puff.position.set(
          (j - 1.5) * 2.5,
          Math.random() * 1.2,
          (Math.random() - 0.5) * 1.5
        );
        puff.scale.set(1.3, 0.72, 0.9);
        cGroup.add(puff);
      }
      cGroup.position.set(
        (Math.random() - 0.5) * 140,
        28 + Math.random() * 18,
        -95 - Math.random() * 55
      );
      this.scene.add(cGroup);
      this.clouds.push(cGroup);
    }
  }

  private setupForestAndWildlife() {
    // Lush forest chunks (trees, bushes, flowers, deer, rabbits, foxes)
    for (let i = 0; i < NUM_CHUNKS; i++) {
      const z = 12 - i * CHUNK_LENGTH;
      const chunk = createForestChunk(z);
      this.scene.add(chunk.group);
      this.chunks.push(chunk);
    }

    // Animated Butterflies fluttering across the forest & trail edges
    for (let i = 0; i < 20; i++) {
      const b = createButterfly();
      this.scene.add(b.group);
      this.butterflies.push(b);
    }

    // Shimmering Dragonflies skimming near bushes
    for (let i = 0; i < 10; i++) {
      const d = createDragonfly();
      this.scene.add(d.group);
      this.dragonflies.push(d);
    }

    // Soaring forest birds overhead
    for (let i = 0; i < 7; i++) {
      const bird = createBird();
      this.scene.add(bird.group);
      this.birds.push(bird);
    }

    // Floating sunlit forest fireflies / golden dust motes
    this.fireflies = createFireflies(95);
    this.scene.add(this.fireflies);
  }

  private setupPanda() {
    this.panda = buildPanda();
    this.panda.root.position.set(0, 0, 0);
    this.scene.add(this.panda.root);
  }

  // ---- PUBLIC GAME CONTROLS ----

  public startGame() {
    soundEngine.unlock();
    soundEngine.playStart();
    this.clearDynamicEntities();

    this.currentLane = 1;
    this.playerX = 0;
    this.playerY = 0;
    this.playerVy = 0;
    this.isGrounded = true;
    this.slideTimer = 0;
    this.jumpBuffer = 0;
    this.shakeTimer = 0;
    this.landingDip = 0;

    this.speed = this.baseSpeed;
    this.distance = 0;
    this.score = 0;
    this.coins = 0;
    this.coinStreak = 0;
    this.stage = 1;
    this.nextSpawnZ = -34;
    this.state = "PLAYING";

    // Pre-populate upcoming waves so the track immediately looks exciting
    for (let i = 0; i < 4; i++) {
      this.spawnWave();
    }

    this.emitHud();
  }

  public togglePause() {
    if (this.state === "PLAYING") {
      this.state = "PAUSED";
      this.emitHud();
    } else if (this.state === "PAUSED") {
      this.state = "PLAYING";
      this.clock.getDelta(); // flush paused delta
      this.emitHud();
    }
  }

  public moveLeft() {
    if (this.state !== "PLAYING") return;
    if (this.currentLane > 0) {
      this.currentLane -= 1;
      soundEngine.playLaneSwitch();
    }
  }

  public moveRight() {
    if (this.state !== "PLAYING") return;
    if (this.currentLane < 2) {
      this.currentLane += 1;
      soundEngine.playLaneSwitch();
    }
  }

  public jump() {
    if (this.state === "MENU" || this.state === "GAMEOVER") {
      this.startGame();
      return;
    }
    if (this.state !== "PLAYING") return;

    if (this.isGrounded) {
      this.executeJump();
    } else {
      // Input buffer for crisp jump feel right before landing
      this.jumpBuffer = 0.16;
    }
  }

  private executeJump() {
    this.isGrounded = false;
    this.playerVy = JUMP_VELOCITY;
    this.slideTimer = 0;
    this.jumpBuffer = 0;
    soundEngine.playJump();
    this.spawnDustBurst(this.playerX, 0.12, 0, 7);
  }

  public slide() {
    if (this.state !== "PLAYING") return;
    if (!this.isGrounded) {
      // Fast-drop slam like Subway Surfers!
      this.playerVy = Math.min(this.playerVy, FAST_FALL_VELOCITY);
    }
    if (this.slideTimer <= 0.1) {
      soundEngine.playSlide();
    }
    this.slideTimer = SLIDE_DURATION;
  }

  // ---- SPAWNING SYSTEM (ALWAYS SOLVABLE!) ----

  private clearDynamicEntities() {
    this.obstacles.forEach((o) => this.scene.remove(o.mesh));
    this.obstacles = [];
    this.coinsList.forEach((c) => this.scene.remove(c.mesh));
    this.coinsList = [];
    this.particles.forEach((p) => this.scene.remove(p.mesh));
    this.particles = [];
  }

  private spawnWave() {
    const z = this.nextSpawnZ;
    // Spacing scales naturally with speed
    const gap = Math.max(15.5, 21 - (this.stage - 1) * 0.7) + Math.random() * 5;
    this.nextSpawnZ -= gap;

    // Pick 1 or 2 lanes to have obstacles, ALWAYS guaranteeing at least 1 open or jump/slide-able lane
    const lanes = [0, 1, 2];
    const blockedCount =
      this.stage === 1 && Math.random() < 0.55 ? 1 : Math.random() < 0.65 ? 2 : 1;

    // Shuffle lanes
    for (let i = lanes.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [lanes[i], lanes[j]] = [lanes[j], lanes[i]];
    }

    const obstacleLanes = lanes.slice(0, blockedCount);
    const openLane = lanes[blockedCount]; // Guaranteed clear lane for coin lines!

    obstacleLanes.forEach((laneIdx) => {
      const laneX = LANE_POSITIONS[laneIdx];
      const roll = Math.random();
      let obs: ActiveObstacle;
      if (roll < 0.34) {
        obs = createLowLog(laneIdx, laneX, z);
        // Optional jump-arc of golden coins over the log!
        if (Math.random() < 0.55) {
          for (let k = -2; k <= 2; k++) {
            const arcY = 1.15 + (1 - (k * k) / 4) * 1.45;
            this.addCoin(laneIdx, laneX, arcY, z + k * 1.85);
          }
        }
      } else if (roll < 0.56) {
        obs = createHighArch(laneIdx, laneX, z);
        // Optional low coins encouraging a cool slide underneath!
        if (Math.random() < 0.45) {
          for (let k = -1; k <= 1; k++) {
            this.addCoin(laneIdx, laneX, 0.75, z + k * 2.0);
          }
        }
      } else if (roll < 0.73) {
        obs = createHighBee(laneIdx, laneX, z);
      } else {
        obs = createTemplePillar(laneIdx, laneX, z);
      }

      this.scene.add(obs.mesh);
      this.obstacles.push(obs);
    });

    // Spawn an inviting line of golden coins along the clear lane
    if (openLane !== undefined && Math.random() < 0.78) {
      const cx = LANE_POSITIONS[openLane];
      const count = 3 + Math.floor(Math.random() * 3);
      for (let i = 0; i < count; i++) {
        this.addCoin(openLane, cx, 1.05, z - i * 2.2);
      }
    }
  }

  private addCoin(lane: number, x: number, y: number, z: number) {
    const coin = createGoldCoin(lane, x, y, z);
    this.scene.add(coin.mesh);
    this.coinsList.push(coin);
  }

  // ---- PARTICLES ----

  private spawnDustBurst(x: number, y: number, z: number, count: number) {
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.particleGeo, this.dustMat);
      mesh.position.set(
        x + (Math.random() - 0.5) * 0.45,
        y + Math.random() * 0.15,
        z + (Math.random() - 0.5) * 0.3
      );
      mesh.scale.setScalar(0.6 + Math.random() * 0.8);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vx: (Math.random() - 0.5) * 2.5,
        vy: 1.2 + Math.random() * 2.2,
        vz: 1.5 + Math.random() * 2.5,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.2,
      });
    }
  }

  private spawnCoinSparkle(x: number, y: number, z: number) {
    for (let i = 0; i < 8; i++) {
      const mesh = new THREE.Mesh(this.particleGeo, this.sparkleMat);
      mesh.position.set(x, y, z);
      mesh.scale.setScalar(0.55 + Math.random() * 0.45);
      this.scene.add(mesh);
      const ang = (i / 8) * Math.PI * 2;
      this.particles.push({
        mesh,
        vx: Math.cos(ang) * (2.5 + Math.random() * 1.8),
        vy: 1.5 + Math.random() * 2.5,
        vz: Math.sin(ang) * (2.5 + Math.random() * 1.8),
        life: 0,
        maxLife: 0.38,
      });
    }
  }

  // ---- MAIN LOOP ----

  private animate = () => {
    this.rafId = requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsedTotal += dt;

    if (this.state === "PLAYING") {
      this.updateGameplay(dt);
    } else if (this.state === "MENU") {
      this.updateMenuIdle(dt);
    } else if (this.state === "GAMEOVER") {
      this.updateGameOverIdle(dt);
    }

    this.updateWildlifeAndAtmosphere(dt);
    this.updateParticles(dt);

    this.renderer.render(this.scene, this.camera);
  };

  private updateMenuIdle(dt: number) {
    // Gentle scenic camera & breathing ice-blue panda holding slanted bamboo
    const t = this.elapsedTotal;
    this.panda.bodyGroup.position.y = Math.sin(t * 2.6) * 0.05;
    this.panda.headGroup.rotation.y = Math.sin(t * 1.1) * 0.18;
    this.panda.rightArm.rotation.x = Math.sin(t * 2.0) * 0.08;
    this.panda.leftArm.rotation.x = -Math.sin(t * 2.0) * 0.06;
    this.panda.leftLeg.rotation.x = 0;
    this.panda.rightLeg.rotation.x = 0;

    // Gentle forward camera orbit showing the panda & lush forest ahead
    this.camera.position.x = Math.sin(t * 0.45) * 1.4;
    this.camera.position.y = 3.8 + Math.sin(t * 0.7) * 0.15;
    this.camera.position.z = 6.2;
    this.camera.lookAt(0, 1.55, -8);

    // Slowly scroll ground textures for subtle living motion
    this.trailTex.offset.y -= dt * 0.35;
    this.floorTex.offset.y -= dt * 0.35;
  }

  private updateGameOverIdle(dt: number) {
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const s = (this.shakeTimer / 0.38) * this.shakeIntensity;
      this.camera.position.x += (Math.random() - 0.5) * s;
      this.camera.position.y += (Math.random() - 0.5) * s;
    }
  }

  private updateGameplay(dt: number) {
    // Smooth speed progression & stage calculation
    const targetSpeed = Math.min(44, this.baseSpeed + this.distance * 0.014);
    this.speed += (targetSpeed - this.speed) * dt * 2.0;

    const moveDist = this.speed * dt;
    this.distance += moveDist;
    this.score = Math.floor(this.distance * 0.75) + this.coins * 15;

    const newStage = Math.floor(this.score / 250) + 1;
    if (newStage > this.stage) {
      this.stage = newStage;
      soundEngine.playStageUp();
      const theme = STAGE_THEMES[(this.stage - 1) % STAGE_THEMES.length];
      this.onStageBanner(this.stage, theme.name);
    }

    // Smoothly blend sky & lighting toward current stage's time-of-day theme
    const theme = STAGE_THEMES[(this.stage - 1) % STAGE_THEMES.length];
    this.skyColor.lerp(new THREE.Color(theme.sky), dt * 0.7);
    this.fogColor.lerp(new THREE.Color(theme.fog), dt * 0.7);
    this.scene.background = this.skyColor;
    this.fog.color.copy(this.fogColor);
    this.sunLight.color.lerp(new THREE.Color(theme.sun), dt * 0.7);
    this.hemiLight.color.lerp(new THREE.Color(theme.hemiSky), dt * 0.7);
    this.hemiLight.groundColor.lerp(new THREE.Color(theme.hemiGround), dt * 0.7);

    // Scroll trail & forest floor textures seamlessly
    const texDelta = (moveDist / 220) * 2;
    this.trailTex.offset.y += texDelta * 8.2;
    this.floorTex.offset.y += texDelta * 16.4;

    // Scroll & recycle forest chunks
    for (const chunk of this.chunks) {
      chunk.z += moveDist;
      if (chunk.z > 24) {
        chunk.z -= NUM_CHUNKS * CHUNK_LENGTH;
      }
      chunk.group.position.z = chunk.z;
    }

    // ---- PLAYER LANE & VERTICAL PHYSICS ----
    const targetX = LANE_POSITIONS[this.currentLane];
    const prevX = this.playerX;
    this.playerX += (targetX - this.playerX) * Math.min(1, dt * 15);
    const vx = (this.playerX - prevX) / Math.max(dt, 0.001);

    if (this.jumpBuffer > 0) this.jumpBuffer -= dt;

    if (!this.isGrounded) {
      this.playerVy += GRAVITY * dt;
      this.playerY += this.playerVy * dt;
      if (this.playerY <= 0) {
        this.playerY = 0;
        this.playerVy = 0;
        this.isGrounded = true;
        this.landingDip = 0.22;
        this.spawnDustBurst(this.playerX, 0.1, 0, 6);
        if (this.jumpBuffer > 0) {
          this.executeJump();
        }
      }
    }

    if (this.slideTimer > 0) {
      this.slideTimer = Math.max(0, this.slideTimer - dt);
    }

    if (this.coinStreakTimer > 0) {
      this.coinStreakTimer -= dt;
      if (this.coinStreakTimer <= 0) this.coinStreak = 0;
    }

    // ---- ANIMATE ICE-BLUE PANDA & SLANTED BAMBOO ----
    this.runPhase += dt * (this.speed * 0.62);
    const isSliding = this.slideTimer > 0 && this.isGrounded;

    this.panda.root.position.set(this.playerX, 0, 0);
    this.panda.bodyGroup.position.y = this.playerY;

    // Bank/lean smoothly into lane changes
    const targetTiltZ = THREE.MathUtils.clamp(-vx * 0.028, -0.32, 0.32);
    this.panda.bodyGroup.rotation.z +=
      (targetTiltZ - this.panda.bodyGroup.rotation.z) * Math.min(1, dt * 14);

    if (isSliding) {
      // Sleek crouch/slide pose to duck under temple arches & forest bees
      this.panda.bodyGroup.scale.set(1.12, 0.54, 1.15);
      this.panda.bodyGroup.rotation.x = -0.32;
      this.panda.leftLeg.rotation.x = 0.6;
      this.panda.rightLeg.rotation.x = -0.6;
      this.panda.rightArm.rotation.x = -0.45;
      this.panda.leftArm.rotation.x = -0.35;
    } else {
      // Smoothly return to full height
      this.panda.bodyGroup.scale.lerp(new THREE.Vector3(1, 1, 1), dt * 18);
      if (this.isGrounded) {
        const stride = Math.sin(this.runPhase);
        const bounce = Math.abs(Math.cos(this.runPhase)) * 0.11;
        this.panda.bodyGroup.position.y = this.playerY + bounce;
        this.panda.bodyGroup.rotation.x = 0.14; // Forward athletic sprint lean
        this.panda.leftLeg.rotation.x = stride * 0.85;
        this.panda.rightLeg.rotation.x = -stride * 0.85;
        this.panda.leftArm.rotation.x = -stride * 0.72;
        // Right arm holds the slanted bamboo stick steadily with natural athletic bobbing
        this.panda.rightArm.rotation.x = stride * 0.28 + 0.12;
        this.panda.headGroup.rotation.z = Math.sin(this.runPhase * 0.5) * 0.05;
        this.panda.tail.position.y = 0.88 + Math.abs(stride) * 0.04;

        // Running footstep dust puffs
        this.dustTimer += dt;
        if (this.dustTimer > 0.11) {
          this.dustTimer = 0;
          this.spawnDustBurst(this.playerX, 0.08, 0.45, 2);
        }
      } else {
        // Dynamic mid-air jump pose
        this.panda.bodyGroup.rotation.x = THREE.MathUtils.clamp(
          -this.playerVy * 0.022,
          -0.25,
          0.3
        );
        this.panda.leftLeg.rotation.x = 0.55;
        this.panda.rightLeg.rotation.x = -0.35;
        this.panda.leftArm.rotation.x = -0.75;
        this.panda.rightArm.rotation.x = -0.35;
      }
    }

    // Contact shadow shrinks & softens as panda jumps higher
    const shadowScale = Math.max(0.35, 1 - this.playerY * 0.14);
    this.panda.shadow.scale.setScalar(shadowScale);
    (this.panda.shadow.material as THREE.MeshBasicMaterial).opacity =
      0.38 * shadowScale;

    // ---- UPDATE & COLLIDE OBSTACLES ----
    this.nextSpawnZ += moveDist;
    while (this.nextSpawnZ > -105) {
      this.spawnWave();
    }

    const playerBottom = this.playerY;
    const playerTop = this.playerY + (isSliding ? 1.15 : 2.15);
    const playerHalfW = 0.48;
    const playerHalfD = 0.45;

    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const obs = this.obstacles[i];
      obs.z += moveDist;
      obs.mesh.position.z = obs.z;

      // Animate buzzing forest bees
      if (obs.kind === "HIGH_BEE") {
        obs.phase += dt * 16;
        obs.mesh.position.y = 1.95 + Math.sin(obs.phase * 0.35) * 0.12;
        if (obs.wings) {
          obs.wings[0].rotation.z = Math.sin(obs.phase * 2.5) * 0.55;
          obs.wings[1].rotation.z = -Math.sin(obs.phase * 2.5) * 0.55;
        }
      }

      // Check 3D AABB collision
      const obsX = LANE_POSITIONS[obs.lane];
      const hitX = Math.abs(this.playerX - obsX) < playerHalfW + obs.halfWidth * 0.76;
      const hitZ = Math.abs(obs.z) < playerHalfD + obs.halfDepth * 0.78;
      const hitY = playerTop > obs.minY + 0.08 && playerBottom < obs.maxY - 0.08;

      if (hitX && hitZ && hitY) {
        this.triggerGameOver();
        return;
      }

      if (obs.z > 14) {
        this.scene.remove(obs.mesh);
        this.obstacles.splice(i, 1);
      }
    }

    // ---- UPDATE & COLLECT GOLDEN COINS ----
    for (let i = this.coinsList.length - 1; i >= 0; i--) {
      const coin = this.coinsList[i];
      coin.z += moveDist;
      coin.mesh.position.z = coin.z;
      coin.mesh.rotation.y += dt * 3.8;
      coin.mesh.position.y =
        coin.y + Math.sin(this.elapsedTotal * 4 + coin.phase) * 0.1;

      if (!coin.collected) {
        const dx = this.playerX - coin.x;
        const dy = this.playerY + 1.0 - coin.mesh.position.y;
        const dz = coin.z;
        if (dx * dx + dy * dy + dz * dz < 1.55 * 1.55) {
          coin.collected = true;
          this.coins += 1;
          this.coinStreak += 1;
          this.coinStreakTimer = 1.6;
          soundEngine.playCoin(this.coinStreak);
          this.spawnCoinSparkle(coin.x, coin.mesh.position.y, coin.z);
          this.scene.remove(coin.mesh);
          this.coinsList.splice(i, 1);
          continue;
        }
      }

      if (coin.z > 12) {
        this.scene.remove(coin.mesh);
        this.coinsList.splice(i, 1);
      }
    }

    // ---- DYNAMIC CHASE CAMERA (SUBWAY SURFERS / TEMPLE RUN FEEL) ----
    this.landingDip = Math.max(0, this.landingDip - dt * 1.8);
    const camTargetX = this.playerX * 0.58;
    const camTargetY = 4.65 + this.playerY * 0.32 - this.landingDip * 0.4;
    this.camera.position.x += (camTargetX - this.camera.position.x) * Math.min(1, dt * 8);
    this.camera.position.y += (camTargetY - this.camera.position.y) * Math.min(1, dt * 8);
    this.camera.position.z = 7.45;
    this.camera.lookAt(this.playerX * 0.35, 1.65 + this.playerY * 0.25, -14);

    // Subtle speed-based FOV boost
    const targetFov = 62 + Math.min(10, (this.speed - this.baseSpeed) * 0.42);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov += (targetFov - this.camera.fov) * dt * 3;
      this.camera.updateProjectionMatrix();
    }

    // Throttled HUD updates (~15Hz) so React stays super light
    this.hudAccumulator += dt;
    if (this.hudAccumulator >= 0.065) {
      this.hudAccumulator = 0;
      this.emitHud();
    }
  }

  private updateWildlifeAndAtmosphere(dt: number) {
    const t = this.elapsedTotal;
    const worldScroll = this.state === "PLAYING" ? this.speed * dt : dt * 2.5;

    // Animate forest animals inside each chunk (deer grazing, rabbits hopping, foxes looking)
    for (const chunk of this.chunks) {
      for (const animal of chunk.animals) {
        if (animal.type === "deer" && animal.head) {
          animal.head.rotation.z = Math.sin(t * 1.6 + animal.phase) * 0.22;
        } else if (animal.type === "rabbit") {
          const hop = Math.max(0, Math.sin(t * 4.5 + animal.phase));
          animal.group.position.y = hop * hop * 0.48;
        } else if (animal.type === "fox" && animal.head) {
          animal.head.rotation.y = Math.sin(t * 2.2 + animal.phase) * 0.35;
        }
      }
    }

    // Animate colorful butterflies fluttering organically
    for (const b of this.butterflies) {
      b.phase += dt * b.speed;
      const flap = Math.sin(t * 18 + b.phase) * 0.92;
      b.leftWing.rotation.y = flap;
      b.rightWing.rotation.y = -flap;

      b.baseZ += worldScroll * 0.85;
      if (b.baseZ > 12) {
        b.baseZ = -95 - Math.random() * 20;
        const side = Math.random() > 0.5 ? 1 : -1;
        b.baseX = side * (2.6 + Math.random() * 6.5);
      }

      b.group.position.x = b.baseX + Math.sin(b.phase) * b.radiusX;
      b.group.position.y = b.baseY + Math.cos(b.phase * 1.3) * b.radiusY;
      b.group.position.z = b.baseZ;
      b.group.rotation.y = Math.cos(b.phase) * 0.6;
    }

    // Animate shimmering dragonflies
    for (const d of this.dragonflies) {
      d.phase += dt * d.speed;
      d.group.position.z += worldScroll * 0.95;
      if (d.group.position.z > 12) {
        d.group.position.z = -95 - Math.random() * 20;
      }
      d.group.position.x = d.baseX + Math.sin(d.phase * 1.7) * 1.3;
      d.group.position.y = d.baseY + Math.sin(d.phase * 3.1) * 0.35;
      const buzz = Math.sin(t * 42 + d.phase) * 0.35;
      d.wings.forEach((w, idx) => {
        w.rotation.z = idx % 2 === 0 ? buzz : -buzz;
      });
    }

    // Animate soaring birds overhead
    for (const bird of this.birds) {
      bird.phase += dt * 7;
      const flap = Math.sin(bird.phase) * 0.55;
      bird.leftWing.rotation.z = flap;
      bird.rightWing.rotation.z = -flap;
      bird.group.position.x += bird.speedX * dt;
      if (bird.group.position.x > 48) bird.group.position.x = -48;
      if (bird.group.position.x < -48) bird.group.position.x = 48;
    }

    // Float fireflies / sunlit forest motes gently
    const pos = this.fireflies.geometry.attributes
      .position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      let z = pos.getZ(i) + worldScroll * 0.65;
      if (z > 10) z = -95;
      const y = pos.getY(i) + Math.sin(t * 2 + i) * dt * 0.35;
      pos.setY(i, Math.max(0.5, Math.min(6.0, y)));
      pos.setZ(i, z);
    }
    pos.needsUpdate = true;

    // Slowly drift clouds
    for (const cloud of this.clouds) {
      cloud.position.x += dt * 0.6;
      if (cloud.position.x > 85) cloud.position.x = -85;
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.vy -= 6 * dt;
      const remain = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(remain * 0.9);
    }
  }

  private triggerGameOver() {
    this.state = "GAMEOVER";
    this.shakeTimer = 0.38;
    this.shakeIntensity = 0.55;
    soundEngine.playHit();
    this.spawnDustBurst(this.playerX, 0.8, 0, 14);

    if (this.score > this.highScore) {
      this.highScore = this.score;
      if (typeof window !== "undefined") {
        window.localStorage.setItem(
          "panda_forest_3d_hi",
          String(this.highScore)
        );
      }
    }
    this.emitHud();
  }

  private emitHud() {
    this.onHudUpdate({
      score: this.score,
      highScore: this.highScore,
      coins: this.coins,
      stage: this.stage,
      speedMultiplier: Number((this.speed / this.baseSpeed).toFixed(2)),
      distance: Math.floor(this.distance),
      state: this.state,
    });
  }

  private handleResize = () => {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  public dispose() {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    window.removeEventListener("resize", this.handleResize);
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
