/**
 * Realistic Panda Runner — 3D & 2D straight-running endless runner.
 * Zero external assets or network calls; runs cleanly online or offline.
 */

(function (global) {
  'use strict';

  const Renderer = global.PandaRenderer;
  const Sound = global.PandaSound;

  const LOGICAL_WIDTH = Renderer.LOGICAL_WIDTH;
  const LOGICAL_HEIGHT = Renderer.LOGICAL_HEIGHT;

  const BASE_SPEED = 6.2;
  const MAX_SPEED = 14.5;
  const STAGE_SCORE_STEP = 150;
  const GRAVITY = 0.62;
  const JUMP_VELOCITY = 12.2;

  const PANDA_STAND_HEIGHT = 52;
  const PANDA_DUCK_HEIGHT = 28;
  const PANDA_HALF_DEPTH = 15;

  const HIGH_SCORE_KEY = 'panda_runner_high_score_v1';

  const OBSTACLE_TYPES = [
    { id: 'bamboo_small', width: 24, height: 40, depth: 20, stalkCount: 1, minScore: 0, padY: 4 },
    { id: 'bamboo_tall', width: 26, height: 54, depth: 22, stalkCount: 1, minScore: 0, padY: 5 },
    { id: 'bamboo_double', width: 42, height: 44, depth: 22, stalkCount: 2, minScore: 40, padY: 5 },
    { id: 'bamboo_triple', width: 58, height: 48, depth: 24, stalkCount: 3, minScore: 140, padY: 5 }
  ];

  class PandaGame {
    constructor(canvas, options) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.options = options || {};

      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.resizeCanvas();

      this.mode = this.options.initialMode === '2d' ? '2d' : '3d';
      this.highScore = this.loadHighScore();
      this.state = 'IDLE'; // IDLE | PLAYING | GAME_OVER
      this.lastTime = 0;

      this.resetWorld();
      this.initAmbient();
      this.bindEvents();
      this.syncMode();

      this.rafId = requestAnimationFrame((ts) => this.loop(ts));
    }

    resizeCanvas() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = LOGICAL_WIDTH * this.dpr;
      this.canvas.height = LOGICAL_HEIGHT * this.dpr;
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.ctx.imageSmoothingEnabled = true;
    }

    loadHighScore() {
      try {
        const saved = localStorage.getItem(HIGH_SCORE_KEY);
        const parsed = parseInt(saved, 10);
        return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
      } catch (_) {
        return 0;
      }
    }

    saveHighScore(score) {
      try {
        localStorage.setItem(HIGH_SCORE_KEY, String(score));
      } catch (_) {
        // Ignore storage restrictions
      }
    }

    setMode(mode) {
      if (mode !== '2d' && mode !== '3d') return;
      if (this.mode === mode) return;
      this.mode = mode;
      this.syncMode();
    }

    toggleMode() {
      this.setMode(this.mode === '3d' ? '2d' : '3d');
    }

    syncMode() {
      if (typeof this.options.onModeChange === 'function') {
        this.options.onModeChange(this.mode);
      }
    }

    resetWorld() {
      this.baseSpeed = BASE_SPEED;
      this.speed = BASE_SPEED;
      this.distance = 0;
      this.score = 0;
      this.stage = 1;
      this.stageBannerTimer = 0;
      this.lastMilestone = 0;

      // Milestone flash animation state
      this.flashTimer = 0;
      this.flashScore = 0;

      // Night mode cycle (every 700 pts, lasts 250 pts)
      this.isNight = false;
      this.moonPhase = 0;
      this.syncTheme();

      // Panda state (y = height above ground, 0 = on ground)
      this.panda = {
        y: 0,
        vy: 0,
        grounded: true,
        ducking: false,
        jumpHeld: false,
        runCycle: 0,
        blinkTimer: 0,
        isBlinking: false
      };

      // World objects
      this.obstacles = [];
      this.particles = [];
      this.nextSpawnGap = 320;
      this.gameOverAt = 0;
    }

    initAmbient() {
      // Ground pebbles for 2D mode
      this.groundSegments = [];
      for (let x = 0; x < LOGICAL_WIDTH + 60; x += 20) {
        this.groundSegments.push({
          x,
          w: Math.random() < 0.35 ? 4 : 2,
          yOffset: 2 + Math.floor(Math.random() * 10),
          isBump: Math.random() < 0.22
        });
      }

      // Clouds
      this.clouds = [
        { x: 160, y: 46, speedFactor: 0.18 },
        { x: 450, y: 28, speedFactor: 0.14 },
        { x: 690, y: 54, speedFactor: 0.22 }
      ];

      // Stars for night mode
      this.stars = [];
      for (let i = 0; i < 24; i++) {
        this.stars.push({
          x: Math.floor(Math.random() * LOGICAL_WIDTH),
          y: 12 + Math.floor(Math.random() * 88),
          size: Math.random() < 0.3 ? 3 : 2,
          phase: Math.random() * Math.PI * 2
        });
      }
      this.moonX = LOGICAL_WIDTH - 140;
    }

    bindEvents() {
      this.keys = {
        jump: false,
        duck: false
      };

      this.onKeyDown = (e) => {
        if (['Space', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyS'].includes(e.code)) {
          e.preventDefault();
        }

        if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
          if (e.repeat) return;
          this.handleJumpPress();
        } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
          this.handleDuckPress(true);
        } else if (e.code === 'KeyV') {
          if (e.repeat) return;
          this.toggleMode();
        }
      };

      this.onKeyUp = (e) => {
        if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
          this.keys.jump = false;
          this.panda.jumpHeld = false;
        } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
          this.handleDuckPress(false);
        }
      };

      this.onPointerDown = (e) => {
        if (e.button && e.button !== 0) return;
        this.handleJumpPress();
      };

      this.onPointerUp = () => {
        this.keys.jump = false;
        this.panda.jumpHeld = false;
      };

      this.onResize = () => this.resizeCanvas();

      window.addEventListener('keydown', this.onKeyDown);
      window.addEventListener('keyup', this.onKeyUp);
      window.addEventListener('resize', this.onResize);
      this.canvas.addEventListener('pointerdown', this.onPointerDown);
      window.addEventListener('pointerup', this.onPointerUp);
    }

    handleJumpPress() {
      if (this.state === 'IDLE') {
        this.startNewRun(true);
        return;
      }

      if (this.state === 'GAME_OVER') {
        if (performance.now() - this.gameOverAt > 350) {
          this.startNewRun(false);
        }
        return;
      }

      if (this.state === 'PLAYING' && this.panda.grounded) {
        this.panda.vy = JUMP_VELOCITY;
        this.panda.grounded = false;
        this.panda.ducking = false;
        this.panda.jumpHeld = true;
        this.keys.jump = true;
        this.spawnDust(5);
        Sound.playJump();
      }
    }

    handleDuckPress(pressed) {
      this.keys.duck = pressed;
      if (this.state === 'PLAYING') {
        this.panda.ducking = pressed;
      }
    }

    startNewRun(withJump) {
      this.resetWorld();
      this.state = 'PLAYING';
      if (withJump) {
        this.panda.vy = JUMP_VELOCITY;
        this.panda.grounded = false;
        this.panda.jumpHeld = true;
        this.spawnDust(5);
        Sound.playJump();
      }
      if (typeof this.options.onStateChange === 'function') {
        this.options.onStateChange(this.state);
      }
    }

    syncTheme() {
      if (typeof this.options.onNightModeChange === 'function') {
        this.options.onNightModeChange(this.isNight);
      }
    }

    spawnDust(count) {
      for (let i = 0; i < count; i++) {
        this.particles.push({
          x: (Math.random() - 0.5) * 28,
          y: 2 + Math.random() * 5,
          z: (Math.random() - 0.5) * 12,
          vx: (Math.random() - 0.5) * 0.8,
          vy: 0.4 + Math.random() * 0.9,
          vz: -1.5 - Math.random() * 1.5,
          size: 3 + Math.random() * 3,
          life: 0.35 + Math.random() * 0.25,
          maxLife: 0.6
        });
      }
    }

    loop(timestamp) {
      if (!this.lastTime) this.lastTime = timestamp;
      const rawDt = (timestamp - this.lastTime) / 1000;
      this.lastTime = timestamp;
      const dt = Math.min(rawDt, 0.05);
      const step = dt * 60;

      this.update(dt, step);
      this.render(timestamp);

      this.rafId = requestAnimationFrame((ts) => this.loop(ts));
    }

    update(dt, step) {
      if (this.state === 'IDLE') {
        this.panda.blinkTimer += dt;
        if (!this.panda.isBlinking && this.panda.blinkTimer > 2.8) {
          this.panda.isBlinking = true;
          this.panda.blinkTimer = 0;
        } else if (this.panda.isBlinking && this.panda.blinkTimer > 0.14) {
          this.panda.isBlinking = false;
          this.panda.blinkTimer = 0;
        }
        return;
      }

      if (this.state !== 'PLAYING') return;

      // Distance & score progression
      this.distance += this.speed * step;
      this.score = Math.floor(this.distance * 0.025);

      // Stage progression & gradual speed increase across stages
      const newStage = Math.floor(this.score / STAGE_SCORE_STEP) + 1;
      if (newStage > this.stage) {
        this.stage = newStage;
        this.stageBannerTimer = 2.2;
        Sound.playStageClear();
      }
      if (this.stageBannerTimer > 0) {
        this.stageBannerTimer = Math.max(0, this.stageBannerTimer - dt);
      }

      const stageBaseSpeed = BASE_SPEED + (this.stage - 1) * 0.95;
      const withinStageProgress = (this.score % STAGE_SCORE_STEP) / STAGE_SCORE_STEP;
      const targetSpeed = Math.min(MAX_SPEED, stageBaseSpeed + withinStageProgress * 0.55);
      // Smoothly interpolate speed so acceleration is always gradual
      this.speed += (targetSpeed - this.speed) * Math.min(1, dt * 2.5);

      // 100-point milestone chime & flash
      const milestone = Math.floor(this.score / 100) * 100;
      if (milestone > 0 && milestone > this.lastMilestone) {
        this.lastMilestone = milestone;
        this.flashScore = milestone;
        this.flashTimer = 1.05;
        if (this.stageBannerTimer <= 0) {
          Sound.playMilestone();
        }
      }
      if (this.flashTimer > 0) {
        this.flashTimer = Math.max(0, this.flashTimer - dt);
      }

      // Day / Night cycle every 700 points (night lasts 250 points)
      const cyclePos = this.score % 950;
      const shouldBeNight = this.score >= 700 && cyclePos >= 700;
      if (shouldBeNight !== this.isNight) {
        this.isNight = shouldBeNight;
        if (this.isNight) {
          this.moonPhase = (this.moonPhase + 1) % 3;
          this.moonX = LOGICAL_WIDTH - 120;
        }
        this.syncTheme();
      }

      // Update Panda vertical physics (y >= 0 above ground)
      if (!this.panda.grounded) {
        let grav = GRAVITY;
        if (this.keys.duck) {
          grav = GRAVITY * 3.1;
          this.panda.vy = Math.min(this.panda.vy, -5.5);
        } else if (!this.panda.jumpHeld && this.panda.vy > 3.5) {
          grav = GRAVITY * 2.2;
        }

        this.panda.vy -= grav * step;
        this.panda.y += this.panda.vy * step;

        if (this.panda.y <= 0) {
          this.panda.y = 0;
          this.panda.vy = 0;
          this.panda.grounded = true;
          this.panda.ducking = this.keys.duck;
          this.spawnDust(4);
        }
      } else {
        this.panda.ducking = this.keys.duck;
        this.panda.y = 0;
      }

      // Smooth straight running stride animation
      this.panda.runCycle += dt * 13 * (this.speed / BASE_SPEED);

      // Update dust particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.x += pt.vx * step;
        pt.y += pt.vy * step;
        pt.z += pt.vz * step;
        pt.life -= dt;
        if (pt.life <= 0) {
          this.particles.splice(i, 1);
        }
      }

      // Scroll 2D ground pebbles
      for (const seg of this.groundSegments) {
        seg.x -= this.speed * step;
        if (seg.x < -20) {
          seg.x += LOGICAL_WIDTH + 60;
          seg.yOffset = 2 + Math.floor(Math.random() * 10);
          seg.isBump = Math.random() < 0.22;
        }
      }

      // Scroll clouds
      for (const cloud of this.clouds) {
        cloud.x -= this.speed * cloud.speedFactor * step;
        if (cloud.x < -60) {
          cloud.x = LOGICAL_WIDTH + 30 + Math.random() * 120;
          cloud.y = 20 + Math.floor(Math.random() * 54);
        }
      }

      // Drift moon slowly in night mode
      if (this.isNight) {
        this.moonX -= this.speed * 0.04 * step;
        if (this.moonX < -40) this.moonX = LOGICAL_WIDTH + 30;
      }

      // Spawn & move obstacles
      this.updateObstacles(dt, step);

      // Collision detection
      if (this.checkCollision()) {
        this.triggerGameOver();
      }
    }

    updateObstacles(dt, step) {
      for (let i = this.obstacles.length - 1; i >= 0; i--) {
        const obs = this.obstacles[i];
        const obsSpeed = obs.isFlyer ? this.speed + obs.speedOffset : this.speed;
        obs.dist -= obsSpeed * step;

        if (obs.isFlyer) {
          obs.animTimer += dt;
          if (obs.animTimer >= 0.08) {
            obs.animTimer = 0;
            obs.frame = (obs.frame + 1) % 2;
          }
        }

        if (obs.dist < -110) {
          this.obstacles.splice(i, 1);
        }
      }

      // Check distance from farthest obstacle to spawn next one
      const lastObs = this.obstacles[this.obstacles.length - 1];
      const spawnDist = 800;
      const distFromSpawn = lastObs ? spawnDist - lastObs.dist : spawnDist;

      if (distFromSpawn >= this.nextSpawnGap) {
        this.spawnObstacle(spawnDist);
        const minGap = this.speed * 44 + 80;
        const maxExtra = 180 + this.speed * 10;
        this.nextSpawnGap = minGap + Math.random() * maxExtra;
      }
    }

    spawnObstacle(spawnDist) {
      // Unlock flying bamboo bees at score >= 100 (28% chance)
      const spawnBee = this.score >= 100 && Math.random() < 0.28;

      if (spawnBee) {
        // 3 heights: low (jump), mid (jump or duck), high (walk/duck under)
        const heights = [6, 36, 64];
        const bottomY = heights[Math.floor(Math.random() * heights.length)];

        this.obstacles.push({
          isFlyer: true,
          dist: spawnDist,
          bottomY,
          width: 36,
          height: 24,
          depth: 26,
          padY: 4,
          animTimer: 0,
          frame: 0,
          speedOffset: Math.random() < 0.5 ? 0.65 : -0.25
        });
        return;
      }

      const eligible = OBSTACLE_TYPES.filter((t) => this.score >= t.minScore);
      const chosen = eligible[Math.floor(Math.random() * eligible.length)];

      this.obstacles.push({
        isFlyer: false,
        dist: spawnDist,
        bottomY: 0,
        width: chosen.width,
        height: chosen.height,
        depth: chosen.depth,
        stalkCount: chosen.stalkCount,
        padY: chosen.padY
      });
    }

    checkCollision() {
      const isDucking = this.panda.grounded && this.panda.ducking;
      const activeH = isDucking ? PANDA_DUCK_HEIGHT : PANDA_STAND_HEIGHT;
      const pBottom = this.panda.y + 4;
      const pTop = this.panda.y + activeH - 4;
      const pMinDist = -PANDA_HALF_DEPTH + 4;
      const pMaxDist = PANDA_HALF_DEPTH - 4;

      for (const obs of this.obstacles) {
        const halfD = obs.depth * 0.5 - 3;
        const oMinDist = obs.dist - halfD;
        const oMaxDist = obs.dist + halfD;
        const oBottom = obs.bottomY + obs.padY;
        const oTop = obs.bottomY + obs.height - obs.padY;

        const distOverlap = pMaxDist > oMinDist && pMinDist < oMaxDist;
        const yOverlap = pTop > oBottom && pBottom < oTop;

        if (distOverlap && yOverlap) return true;
      }
      return false;
    }

    triggerGameOver() {
      this.state = 'GAME_OVER';
      this.gameOverAt = performance.now();
      Sound.playCrash();

      if (this.score > this.highScore) {
        this.highScore = this.score;
        this.saveHighScore(this.highScore);
      }

      if (typeof this.options.onStateChange === 'function') {
        this.options.onStateChange(this.state);
      }
    }

    render(timestamp) {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      if (this.mode === '3d') {
        Renderer.render3D(ctx, this, timestamp);
      } else {
        Renderer.render2D(ctx, this, timestamp);
      }

      Renderer.renderHUD(ctx, this);

      if (this.state === 'GAME_OVER') {
        Renderer.renderGameOver(ctx, this);
      }
    }

    destroy() {
      cancelAnimationFrame(this.rafId);
      window.removeEventListener('keydown', this.onKeyDown);
      window.removeEventListener('keyup', this.onKeyUp);
      window.removeEventListener('resize', this.onResize);
      this.canvas.removeEventListener('pointerdown', this.onPointerDown);
      window.removeEventListener('pointerup', this.onPointerUp);
    }
  }

  global.PandaGame = PandaGame;
})(window);
