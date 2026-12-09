/**
 * Offline Panda Runner — Chrome Dino-style endless runner featuring Panda & Bamboo.
 * Zero external assets or network calls; runs cleanly online or offline.
 */

(function (global) {
  'use strict';

  const Sprites = global.PandaSprites;
  const Sound = global.PandaSound;

  const LOGICAL_WIDTH = 800;
  const LOGICAL_HEIGHT = 240;
  const GROUND_Y = 200;
  const PIXEL = 2;

  const BASE_SPEED = 6.2;
  const MAX_SPEED = 14.0;
  const GRAVITY = 0.62;
  const JUMP_VELOCITY = -11.9;
  const PANDA_X = 56;

  const HIGH_SCORE_KEY = 'panda_runner_high_score_v1';

  const OBSTACLE_TYPES = [
    { id: 'bamboo_small', grid: Sprites.BAMBOO_SMALL, minScore: 0, padX: 6, padY: 4 },
    { id: 'bamboo_tall', grid: Sprites.BAMBOO_TALL, minScore: 0, padX: 6, padY: 5 },
    { id: 'bamboo_double', grid: Sprites.BAMBOO_DOUBLE, minScore: 40, padX: 6, padY: 5 },
    { id: 'bamboo_triple', grid: Sprites.BAMBOO_TRIPLE, minScore: 140, padX: 7, padY: 5 }
  ];

  class PandaGame {
    constructor(canvas, options) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.options = options || {};

      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.resizeCanvas();

      this.highScore = this.loadHighScore();
      this.state = 'IDLE'; // IDLE | PLAYING | GAME_OVER
      this.lastTime = 0;

      this.resetWorld();
      this.initAmbient();
      this.bindEvents();

      this.rafId = requestAnimationFrame((ts) => this.loop(ts));
    }

    resizeCanvas() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = LOGICAL_WIDTH * this.dpr;
      this.canvas.height = LOGICAL_HEIGHT * this.dpr;
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this.ctx.imageSmoothingEnabled = false;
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

    resetWorld() {
      this.speed = BASE_SPEED;
      this.distance = 0;
      this.score = 0;
      this.lastMilestone = 0;

      // Milestone flash animation state
      this.flashTimer = 0;
      this.flashScore = 0;

      // Night mode cycle (every 700 pts, lasts 250 pts)
      this.isNight = false;
      this.moonPhase = 0;
      this.syncTheme();

      // Panda state
      this.panda = {
        x: PANDA_X,
        y: GROUND_Y - Sprites.PANDA_IDLE.length * PIXEL,
        vy: 0,
        grounded: true,
        ducking: false,
        jumpHeld: false,
        animTimer: 0,
        frame: 0,
        blinkTimer: 0,
        isBlinking: false
      };

      // World objects
      this.obstacles = [];
      this.nextSpawnGap = 320;
      this.gameOverAt = 0;
      this.introSlide = 0;
    }

    initAmbient() {
      // Ground bumps & pebbles
      this.groundSegments = [];
      for (let x = 0; x < LOGICAL_WIDTH + 60; x += 18) {
        this.groundSegments.push({
          x,
          w: Math.random() < 0.35 ? 4 : 2,
          yOffset: 4 + Math.floor(Math.random() * 10),
          isBump: Math.random() < 0.2
        });
      }

      // Clouds
      this.clouds = [
        { x: 180, y: 46, speedFactor: 0.18 },
        { x: 460, y: 28, speedFactor: 0.14 },
        { x: 700, y: 58, speedFactor: 0.22 }
      ];

      // Stars for night mode
      this.stars = [];
      for (let i = 0; i < 16; i++) {
        this.stars.push({
          x: Math.floor(Math.random() * LOGICAL_WIDTH),
          y: 18 + Math.floor(Math.random() * 90),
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
        // Ignore right-clicks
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
        // Short debounce so an accidental jump tap at crash doesn't skip the Game Over screen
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

      // Speed & score progression
      this.speed = Math.min(MAX_SPEED, BASE_SPEED + this.score * 0.0048);
      this.distance += this.speed * step;
      this.score = Math.floor(this.distance * 0.025);

      // 100-point milestone chime & flash
      const milestone = Math.floor(this.score / 100) * 100;
      if (milestone > 0 && milestone > this.lastMilestone) {
        this.lastMilestone = milestone;
        this.flashScore = milestone;
        this.flashTimer = 1.05;
        Sound.playMilestone();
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

      // Update Panda physics
      const standingHeight = Sprites.PANDA_IDLE.length * PIXEL;
      const duckingHeight = Sprites.PANDA_DUCK_1.length * PIXEL;
      const activeHeight = this.panda.grounded && this.panda.ducking ? duckingHeight : standingHeight;
      const groundTop = GROUND_Y - activeHeight;

      if (!this.panda.grounded) {
        let grav = GRAVITY;
        if (this.keys.duck) {
          // Fast drop when holding Down in mid-air
          grav = GRAVITY * 3.1;
          this.panda.vy = Math.max(this.panda.vy, 5.5);
        } else if (!this.panda.jumpHeld && this.panda.vy < -3.5) {
          // Variable jump height for crisp short hops
          grav = GRAVITY * 2.2;
        }
        this.panda.vy += grav * step;
        this.panda.y += this.panda.vy * step;

        const targetTop = GROUND_Y - (this.keys.duck ? duckingHeight : standingHeight);
        if (this.panda.y >= targetTop) {
          this.panda.y = targetTop;
          this.panda.vy = 0;
          this.panda.grounded = true;
          this.panda.ducking = this.keys.duck;
        }
      } else {
        this.panda.ducking = this.keys.duck;
        this.panda.y = groundTop;
      }

      // Running leg animation
      this.panda.animTimer += dt * (this.speed / BASE_SPEED);
      if (this.panda.animTimer >= 0.09) {
        this.panda.animTimer = 0;
        this.panda.frame = (this.panda.frame + 1) % 2;
      }

      // Scroll ground pebbles
      for (const seg of this.groundSegments) {
        seg.x -= this.speed * step;
        if (seg.x < -20) {
          seg.x += LOGICAL_WIDTH + 60;
          seg.yOffset = 4 + Math.floor(Math.random() * 10);
          seg.isBump = Math.random() < 0.2;
        }
      }

      // Scroll clouds
      for (const cloud of this.clouds) {
        cloud.x -= this.speed * cloud.speedFactor * step;
        if (cloud.x < -60) {
          cloud.x = LOGICAL_WIDTH + 30 + Math.random() * 120;
          cloud.y = 22 + Math.floor(Math.random() * 58);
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
        obs.x -= obsSpeed * step;

        if (obs.isFlyer) {
          obs.animTimer += dt;
          if (obs.animTimer >= 0.08) {
            obs.animTimer = 0;
            obs.frame = (obs.frame + 1) % 2;
          }
        }

        if (obs.x + obs.width < -20) {
          this.obstacles.splice(i, 1);
        }
      }

      // Check distance from rightmost obstacle to spawn next one
      const lastObs = this.obstacles[this.obstacles.length - 1];
      const distFromRight = lastObs
        ? LOGICAL_WIDTH - (lastObs.x + lastObs.width)
        : LOGICAL_WIDTH;

      if (distFromRight >= this.nextSpawnGap) {
        this.spawnObstacle();
        const minGap = this.speed * 42 + 70;
        const maxExtra = 180 + this.speed * 10;
        this.nextSpawnGap = minGap + Math.random() * maxExtra;
      }
    }

    spawnObstacle() {
      // Unlock flying bamboo bees at score >= 100 (28% chance)
      const spawnBee = this.score >= 100 && Math.random() < 0.28;

      if (spawnBee) {
        const grid = Sprites.BEE_UP;
        const width = grid[0].length * PIXEL;
        const height = grid.length * PIXEL;
        // 3 heights: low (jump), mid (jump or duck), high (walk/duck under)
        const heights = [GROUND_Y - 34, GROUND_Y - 62, GROUND_Y - 90];
        const y = heights[Math.floor(Math.random() * heights.length)];

        this.obstacles.push({
          isFlyer: true,
          x: LOGICAL_WIDTH + 20,
          y,
          width,
          height,
          padX: 6,
          padY: 6,
          animTimer: 0,
          frame: 0,
          speedOffset: (Math.random() < 0.5 ? 0.7 : -0.3)
        });
        return;
      }

      const eligible = OBSTACLE_TYPES.filter((t) => this.score >= t.minScore);
      const chosen = eligible[Math.floor(Math.random() * eligible.length)];
      const width = chosen.grid[0].length * PIXEL;
      const height = chosen.grid.length * PIXEL;

      this.obstacles.push({
        isFlyer: false,
        grid: chosen.grid,
        x: LOGICAL_WIDTH + 20,
        y: GROUND_Y - height,
        width,
        height,
        padX: chosen.padX,
        padY: chosen.padY
      });
    }

    getPandaHitbox() {
      const isDucking = this.panda.grounded && this.panda.ducking;
      const grid = isDucking ? Sprites.PANDA_DUCK_1 : Sprites.PANDA_IDLE;
      const w = grid[0].length * PIXEL;
      const h = grid.length * PIXEL;

      // Forgiving inner collision box so outer ear/fur edges don't cause unfair hits
      return {
        x: this.panda.x + 8,
        y: this.panda.y + 6,
        width: w - 16,
        height: h - 10
      };
    }

    checkCollision() {
      const pBox = this.getPandaHitbox();

      for (const obs of this.obstacles) {
        const oBox = {
          x: obs.x + obs.padX,
          y: obs.y + obs.padY,
          width: obs.width - obs.padX * 2,
          height: obs.height - obs.padY * 2
        };

        const overlap =
          pBox.x < oBox.x + oBox.width &&
          pBox.x + pBox.width > oBox.x &&
          pBox.y < oBox.y + oBox.height &&
          pBox.y + pBox.height > oBox.y;

        if (overlap) return true;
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
      const bg = this.isNight ? '#1c1c1e' : '#f7f7f7';
      const ink = this.isNight ? '#e5e5e5' : '#535353';
      const mutedInk = this.isNight ? '#5c5c60' : '#bcbcbc';

      // Background
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      // Stars & crescent moon in Night Mode
      if (this.isNight) {
        for (const star of this.stars) {
          const twinkle = 0.45 + 0.55 * Math.sin(timestamp * 0.003 + star.phase);
          ctx.fillStyle = `rgba(229, 229, 229, ${twinkle.toFixed(2)})`;
          ctx.fillRect(star.x, star.y, star.size, star.size);
        }
        this.drawMoon(ctx, this.moonX, 34, bg, ink);
      }

      // Clouds
      for (const cloud of this.clouds) {
        Sprites.drawSprite(ctx, Sprites.CLOUD, cloud.x, cloud.y, PIXEL, this.isNight, mutedInk);
      }

      // Ground horizon line
      ctx.fillStyle = ink;
      ctx.fillRect(0, GROUND_Y, LOGICAL_WIDTH, 2);

      // Ground pebbles & tufts
      ctx.fillStyle = ink;
      for (const seg of this.groundSegments) {
        const sx = Math.round(seg.x);
        if (seg.isBump) {
          ctx.fillRect(sx, GROUND_Y - 2, 6, 2);
        } else {
          ctx.fillRect(sx, GROUND_Y + seg.yOffset, seg.w, 2);
        }
      }

      // Obstacles (Bamboo & Flying Bamboo Bees)
      for (const obs of this.obstacles) {
        const grid = obs.isFlyer
          ? (obs.frame === 0 ? Sprites.BEE_UP : Sprites.BEE_DOWN)
          : obs.grid;
        Sprites.drawSprite(ctx, grid, obs.x, obs.y, PIXEL, this.isNight);
      }

      // Panda
      const pandaGrid = this.getPandaSprite();
      Sprites.drawSprite(ctx, pandaGrid, this.panda.x, this.panda.y, PIXEL, this.isNight);

      // Score HUD (top right)
      this.renderScore(ctx, ink);

      // Game Over overlay
      if (this.state === 'GAME_OVER') {
        this.renderGameOver(ctx, ink, bg);
      }
    }

    getPandaSprite() {
      if (this.state === 'GAME_OVER') {
        return Sprites.PANDA_CRASH;
      }
      if (this.state === 'IDLE') {
        return this.panda.isBlinking ? Sprites.PANDA_BLINK : Sprites.PANDA_IDLE;
      }
      if (!this.panda.grounded) {
        return Sprites.PANDA_JUMP;
      }
      if (this.panda.ducking) {
        return this.panda.frame === 0 ? Sprites.PANDA_DUCK_1 : Sprites.PANDA_DUCK_2;
      }
      return this.panda.frame === 0 ? Sprites.PANDA_RUN_1 : Sprites.PANDA_RUN_2;
    }

    drawMoon(ctx, x, y, bg, ink) {
      ctx.save();
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(x - 5 + this.moonPhase * 2, y - 2, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    renderScore(ctx, ink) {
      ctx.save();
      ctx.font = 'bold 18px "Courier New", Courier, monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';

      const pad5 = (n) => String(Math.min(99999, n)).padStart(5, '0');
      const rightX = LOGICAL_WIDTH - 20;
      const topY = 16;

      // Milestone blink effect (shows milestone number blinking 4 times)
      let displayScore = this.score;
      let hideCurrent = false;
      if (this.flashTimer > 0) {
        displayScore = this.flashScore;
        hideCurrent = Math.floor(this.flashTimer * 8) % 2 === 1;
      }

      if (!hideCurrent) {
        ctx.fillStyle = ink;
        ctx.fillText(pad5(displayScore), rightX, topY);
      }

      if (this.highScore > 0) {
        ctx.fillStyle = this.isNight ? '#9a9aa0' : '#757575';
        ctx.fillText(`HI ${pad5(this.highScore)}`, rightX - 76, topY);
      }
      ctx.restore();
    }

    renderGameOver(ctx, ink, bg) {
      ctx.save();
      ctx.fillStyle = ink;
      ctx.font = 'bold 20px "Courier New", Courier, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('G A M E   O V E R', LOGICAL_WIDTH / 2, 74);

      // Classic Chrome-style rounded square restart button with curved arrow
      const cx = LOGICAL_WIDTH / 2;
      const cy = 114;
      const size = 34;

      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.roundRect(cx - size / 2, cy - size / 2, size, size, 6);
      ctx.fill();

      // Circular arrow inside button
      ctx.strokeStyle = bg;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(cx, cy, 8, -Math.PI * 0.65, Math.PI * 1.15);
      ctx.stroke();

      // Arrowhead
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(cx - 2, cy - 12);
      ctx.lineTo(cx + 4, cy - 8);
      ctx.lineTo(cx - 2, cy - 4);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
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
