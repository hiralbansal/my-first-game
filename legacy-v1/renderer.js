/**
 * Realistic & Cute 3D + 2D Canvas Renderers for Panda Runner.
 * Zero external dependencies — works 100% offline.
 */

(function (global) {
  'use strict';

  const LOGICAL_WIDTH = 800;
  const LOGICAL_HEIGHT = 340;

  // 3D Camera & Perspective Constants
  const HORIZON_Y = 124;
  const CAM_HEIGHT = 108;
  const CAM_OFFSET_Z = 160;
  const FOCAL_LENGTH = 260;
  const TRAIL_HALF_W = 108;
  const MAX_DRAW_Z = 820;

  // 2D Ground Constant
  const GROUND_Y_2D = 278;
  const PANDA_X_2D = 96;

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function project3D(wx, wy, wz) {
    const depth = wz + CAM_OFFSET_Z;
    if (!Number.isFinite(depth) || depth <= 12) return null;
    const scale = FOCAL_LENGTH / depth;
    return {
      x: LOGICAL_WIDTH * 0.5 + wx * scale,
      y: HORIZON_Y + (CAM_HEIGHT - wy) * scale,
      scale,
      depth
    };
  }

  // Helper: Shaded 3D-looking sphere/ellipse
  function drawShadedEllipse(ctx, cx, cy, rx, ry, lightColor, midColor, darkColor, lightOffsetX = -0.3, lightOffsetY = -0.35) {
    if (rx <= 0.4 || ry <= 0.4) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    const grad = ctx.createRadialGradient(
      rx * lightOffsetX,
      rx * lightOffsetY,
      rx * 0.08,
      0,
      0,
      rx
    );
    grad.addColorStop(0, lightColor);
    grad.addColorStop(0.55, midColor);
    grad.addColorStop(1, darkColor);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Helper: Shaded cylinder/capsule segment
  function drawBambooCulm(ctx, x, bottomY, w, h, isNight, hasLeaves, seed) {
    if (w < 1 || h < 2) return;
    const topY = bottomY - h;
    const left = x - w * 0.5;

    // Main stalk gradient (cylindrical 3D lighting)
    const grad = ctx.createLinearGradient(left, 0, left + w, 0);
    if (isNight) {
      grad.addColorStop(0, '#1f4d28');
      grad.addColorStop(0.32, '#4ea858');
      grad.addColorStop(0.58, '#388542');
      grad.addColorStop(1, '#16381c');
    } else {
      grad.addColorStop(0, '#275e2c');
      grad.addColorStop(0.3, '#72c96e');
      grad.addColorStop(0.58, '#419446');
      grad.addColorStop(1, '#1d4721');
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(left, topY, w, h, Math.min(w * 0.3, 4));
    ctx.fill();

    // Specular highlight strip
    ctx.fillStyle = isNight ? 'rgba(180, 245, 190, 0.16)' : 'rgba(235, 255, 225, 0.34)';
    ctx.fillRect(left + w * 0.24, topY + 2, Math.max(1, w * 0.14), Math.max(0, h - 4));

    // Bamboo nodes (rings)
    const nodeCount = Math.max(2, Math.floor(h / Math.max(10, w * 1.45)));
    const nodeColor = isNight ? '#15331a' : '#1b421e';
    const nodeHighlight = isNight ? '#6fd47a' : '#9ee38f';

    for (let i = 1; i < nodeCount; i++) {
      const ny = topY + (h * i) / nodeCount;
      ctx.fillStyle = nodeColor;
      ctx.fillRect(left - 1, ny - 1, w + 2, Math.max(1.5, w * 0.16));
      ctx.fillStyle = nodeHighlight;
      ctx.fillRect(left, ny - Math.max(1.5, w * 0.16), w, Math.max(1, w * 0.09));
    }

    // Top rim
    ctx.fillStyle = nodeColor;
    ctx.fillRect(left - 0.5, topY, w + 1, Math.max(1.5, w * 0.14));

    // Cute realistic bamboo leaves
    if (hasLeaves && w >= 3) {
      const leafColor = isNight ? '#49a353' : '#4ca84c';
      const leafLight = isNight ? '#72cf7c' : '#7ad46e';
      const leafSize = Math.max(5, w * 1.35);

      drawLeaf(ctx, left + w * 0.15, topY + h * 0.22, -0.55 - (seed % 2) * 0.2, leafSize, leafColor, leafLight);
      drawLeaf(ctx, left + w * 0.85, topY + h * 0.42, 0.55 + (seed % 2) * 0.2, leafSize * 0.9, leafColor, leafLight);
      if (h > w * 2.5) {
        drawLeaf(ctx, left + w * 0.2, topY + h * 0.65, -0.7, leafSize * 0.8, leafColor, leafLight);
      }
    }
  }

  function drawLeaf(ctx, x, y, angle, len, color, highlight) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.5, -len * 0.28, len, 0);
    ctx.quadraticCurveTo(len * 0.5, len * 0.28, 0, 0);
    ctx.fill();

    ctx.fillStyle = highlight;
    ctx.beginPath();
    ctx.moveTo(len * 0.1, 0);
    ctx.quadraticCurveTo(len * 0.5, -len * 0.14, len * 0.85, 0);
    ctx.quadraticCurveTo(len * 0.45, 0, len * 0.1, 0);
    ctx.fill();
    ctx.restore();
  }

  // Shared Sky, Sun/Moon, Stars, Clouds & Distant Mountains
  function drawSkyAndBackdrop(ctx, state, timestamp, horizonY) {
    const isNight = state.isNight;

    // Sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + 12);
    if (isNight) {
      skyGrad.addColorStop(0, '#0d1324');
      skyGrad.addColorStop(0.55, '#19233d');
      skyGrad.addColorStop(1, '#283655');
    } else {
      skyGrad.addColorStop(0, '#78bce8');
      skyGrad.addColorStop(0.58, '#b8e1f5');
      skyGrad.addColorStop(1, '#e7f4e4');
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, horizonY + 12);

    // Stars & Crescent Moon in Night Mode, Soft Sun in Day Mode
    if (isNight) {
      for (const star of state.stars) {
        const sy = Math.min(horizonY - 12, star.y);
        const twinkle = 0.4 + 0.6 * Math.sin(timestamp * 0.003 + star.phase);
        ctx.fillStyle = `rgba(240, 246, 255, ${twinkle.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(star.x, sy, star.size * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }
      drawMoon(ctx, state.moonX, 42, state.moonPhase);
    } else {
      // Soft glowing sun
      const sunX = LOGICAL_WIDTH - 130;
      const sunY = 44;
      const sunGlow = ctx.createRadialGradient(sunX, sunY, 6, sunX, sunY, 54);
      sunGlow.addColorStop(0, 'rgba(255, 250, 214, 0.95)');
      sunGlow.addColorStop(0.35, 'rgba(255, 238, 165, 0.45)');
      sunGlow.addColorStop(1, 'rgba(255, 238, 165, 0)');
      ctx.fillStyle = sunGlow;
      ctx.beginPath();
      ctx.arc(sunX, sunY, 54, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft realistic clouds
    for (const cloud of state.clouds) {
      drawSoftCloud(ctx, cloud.x, cloud.y, isNight);
    }

    // Distant misty mountains
    drawMountains(ctx, horizonY, state.distance, isNight, state.mode === '3d');
  }

  function drawMoon(ctx, x, y, moonPhase) {
    ctx.save();
    const glow = ctx.createRadialGradient(x, y, 8, x, y, 32);
    glow.addColorStop(0, 'rgba(235, 242, 255, 0.35)');
    glow.addColorStop(1, 'rgba(235, 242, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, 32, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f4f7ff';
    ctx.beginPath();
    ctx.arc(x, y, 13, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#18223b';
    ctx.beginPath();
    ctx.arc(x - 6 + moonPhase * 2, y - 2, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSoftCloud(ctx, x, y, isNight) {
    ctx.save();
    ctx.fillStyle = isNight ? 'rgba(130, 148, 184, 0.22)' : 'rgba(255, 255, 255, 0.78)';
    ctx.beginPath();
    ctx.arc(x, y, 13, 0, Math.PI * 2);
    ctx.arc(x + 15, y - 5, 16, 0, Math.PI * 2);
    ctx.arc(x + 32, y - 1, 13, 0, Math.PI * 2);
    ctx.arc(x + 16, y + 4, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawMountains(ctx, horizonY, distance, isNight, is3D) {
    const offset = is3D ? 0 : (distance * 0.06) % LOGICAL_WIDTH;
    ctx.save();

    // Far ridge
    ctx.fillStyle = isNight ? '#1c2842' : '#9cc2b3';
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 4);
    for (let x = -120; x <= LOGICAL_WIDTH + 160; x += 80) {
      const px = x - (offset % 160);
      const peak = Math.sin((x + 40) * 0.015) * 20 + Math.cos(x * 0.008) * 14;
      ctx.lineTo(px, horizonY - 26 - Math.abs(peak));
    }
    ctx.lineTo(LOGICAL_WIDTH, horizonY + 4);
    ctx.closePath();
    ctx.fill();

    // Closer forested hills
    ctx.fillStyle = isNight ? '#17282b' : '#73a67c';
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 4);
    for (let x = -120; x <= LOGICAL_WIDTH + 160; x += 70) {
      const px = x - ((offset * 1.6) % 140);
      const peak = Math.cos(x * 0.02) * 12 + 12;
      ctx.lineTo(px, horizonY - 8 - peak);
    }
    ctx.lineTo(LOGICAL_WIDTH, horizonY + 4);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  // Flying Bamboo Bee (used in both 3D scaled & 2D)
  function drawRealisticBee(ctx, cx, cy, scale, frame, isNight, facingLeft) {
    ctx.save();
    ctx.translate(cx, cy);
    if (!facingLeft) {
      ctx.scale(-1, 1);
    }
    ctx.scale(scale, scale);

    // Translucent fluttering wings
    const wingY = frame === 0 ? -13 : 5;
    const wingRot = frame === 0 ? -0.35 : 0.4;
    ctx.save();
    ctx.translate(2, wingY * 0.45);
    ctx.rotate(wingRot);
    ctx.fillStyle = isNight ? 'rgba(180, 230, 255, 0.55)' : 'rgba(225, 246, 255, 0.78)';
    ctx.strokeStyle = isNight ? 'rgba(140, 200, 240, 0.7)' : 'rgba(120, 175, 210, 0.8)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, -6, 9, 13, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Fuzzy golden-black striped body
    drawShadedEllipse(ctx, 2, 0, 15, 10, '#ffe066', '#f2b01e', '#9c6808');

    // Black stripes
    ctx.fillStyle = '#242228';
    ctx.beginPath();
    ctx.ellipse(2, 0, 3.2, 9.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(9, 0, 2.8, 8.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cute head
    drawShadedEllipse(ctx, -11, -1, 7.5, 7, '#44444e', '#26262e', '#141418');
    // Glossy eye
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-13, -2.5, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(-13.6, -2.5, 1.3, 0, Math.PI * 2);
    ctx.fill();

    // Little stinger
    ctx.fillStyle = '#242228';
    ctx.beginPath();
    ctx.moveTo(16, -2);
    ctx.lineTo(22, 0);
    ctx.lineTo(16, 2);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  // =========================================================================
  // 3D RENDERER — Straight-running realistic cute panda in 3D bamboo forest
  // =========================================================================
  function render3D(ctx, state, timestamp) {
    const isNight = state.isNight;

    // 1. Sky, Sun/Moon, Clouds, Mountains
    drawSkyAndBackdrop(ctx, state, timestamp, HORIZON_Y);

    // 2. Ground plane (grassy forest floor)
    const floorGrad = ctx.createLinearGradient(0, HORIZON_Y, 0, LOGICAL_HEIGHT);
    if (isNight) {
      floorGrad.addColorStop(0, '#16281c');
      floorGrad.addColorStop(0.35, '#1d3624');
      floorGrad.addColorStop(1, '#142419');
    } else {
      floorGrad.addColorStop(0, '#5a9449');
      floorGrad.addColorStop(0.35, '#4b823c');
      floorGrad.addColorStop(1, '#37662c');
    }
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, HORIZON_Y, LOGICAL_WIDTH, LOGICAL_HEIGHT - HORIZON_Y);

    // 3. Straight 3D Dirt/Bamboo Trail down the center
    const farL = project3D(-TRAIL_HALF_W, 0, MAX_DRAW_Z);
    const farR = project3D(TRAIL_HALF_W, 0, MAX_DRAW_Z);
    const nearL = project3D(-TRAIL_HALF_W, 0, -90);
    const nearR = project3D(TRAIL_HALF_W, 0, -90);

    if (farL && farR && nearL && nearR) {
      const trailGrad = ctx.createLinearGradient(0, HORIZON_Y, 0, LOGICAL_HEIGHT);
      if (isNight) {
        trailGrad.addColorStop(0, '#2a2826');
        trailGrad.addColorStop(0.5, '#3b3733');
        trailGrad.addColorStop(1, '#2b2724');
      } else {
        trailGrad.addColorStop(0, '#bfa984');
        trailGrad.addColorStop(0.45, '#d6c19c');
        trailGrad.addColorStop(1, '#b89f78');
      }
      ctx.fillStyle = trailGrad;
      ctx.beginPath();
      ctx.moveTo(farL.x, farL.y);
      ctx.lineTo(farR.x, farR.y);
      ctx.lineTo(nearR.x, nearR.y);
      ctx.lineTo(nearL.x, nearL.y);
      ctx.closePath();
      ctx.fill();

      // Subtle center path highlight & edge borders so straight alignment is crystal clear
      ctx.strokeStyle = isNight ? 'rgba(90, 140, 95, 0.45)' : 'rgba(90, 130, 62, 0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(farL.x, farL.y);
      ctx.lineTo(nearL.x, nearL.y);
      ctx.moveTo(farR.x, farR.y);
      ctx.lineTo(nearR.x, nearR.y);
      ctx.stroke();
    }

    // 4. Scrolling 3D trail depth markers & pebbles (gives crisp sense of straight speed)
    const spacing = 85;
    const zOffset = state.distance % spacing;
    for (let wz = MAX_DRAW_Z; wz >= -60; wz -= spacing) {
      const z = wz - zOffset;
      if (z < -60) continue;
      const pL = project3D(-TRAIL_HALF_W * 0.92, 0, z);
      const pR = project3D(TRAIL_HALF_W * 0.92, 0, z);
      if (!pL || !pR) continue;

      const alpha = clamp(1 - z / MAX_DRAW_Z, 0.08, 0.4);
      ctx.strokeStyle = isNight
        ? `rgba(255, 255, 255, ${(alpha * 0.14).toFixed(2)})`
        : `rgba(120, 95, 60, ${(alpha * 0.25).toFixed(2)})`;
      ctx.lineWidth = Math.max(1, pL.scale * 1.2);
      ctx.beginPath();
      ctx.moveTo(pL.x, pL.y);
      ctx.lineTo(pR.x, pR.y);
      ctx.stroke();

      // Little pebbles on path
      const pebbleSide = ((Math.floor((state.distance + wz) / spacing) % 3) - 1) * 45;
      const pp = project3D(pebbleSide, 0, z + 20);
      if (pp) {
        ctx.fillStyle = isNight ? 'rgba(160,160,170,0.25)' : 'rgba(110,90,65,0.35)';
        ctx.beginPath();
        ctx.ellipse(pp.x, pp.y, 4 * pp.scale, 2 * pp.scale, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 5. Collect Z-sorted 3D items: Side Bamboo Forest + Obstacles
    const drawList = [];

    // Side bamboo forest lining both sides of the straight trail
    const forestSpacing = 110;
    const forestOffset = state.distance % forestSpacing;
    for (let i = 0; i < 9; i++) {
      const wz = MAX_DRAW_Z - i * forestSpacing - forestOffset;
      if (wz < -50) continue;
      const idx = Math.floor((state.distance + i * forestSpacing) / forestSpacing);
      drawList.push({ type: 'scenery', wz, side: -1, xOff: -TRAIL_HALF_W - 26 - (idx % 3) * 22, h: 125 + (idx % 2) * 35, seed: idx });
      drawList.push({ type: 'scenery', wz: wz + 35, side: 1, xOff: TRAIL_HALF_W + 26 + ((idx + 1) % 3) * 22, h: 135 + ((idx + 1) % 2) * 30, seed: idx + 1 });
    }

    // Active obstacles along the straight trail
    for (const obs of state.obstacles) {
      drawList.push({ type: 'obstacle', wz: obs.dist, obs });
    }

    // Sort far-to-near (largest wz first)
    drawList.sort((a, b) => b.wz - a.wz);

    // Draw everything behind the panda (wz > 0)
    for (const item of drawList) {
      if (item.wz <= 0) continue;
      if (item.type === 'scenery') {
        draw3DSceneryBamboo(ctx, item, isNight);
      } else {
        draw3DObstacle(ctx, item.obs, isNight, timestamp);
      }
    }

    // 6. Dust particles behind/around panda
    drawParticles(ctx, state, true);

    // 7. Cute & Realistic 3D Panda running straight at wz = 0
    draw3DPanda(ctx, state, timestamp);

    // 8. Draw any obstacle that has just passed panda (wz <= 0 and still visible)
    for (const item of drawList) {
      if (item.wz > 0) continue;
      if (item.type === 'scenery') {
        draw3DSceneryBamboo(ctx, item, isNight);
      } else {
        draw3DObstacle(ctx, item.obs, isNight, timestamp);
      }
    }

    // 9. Atmospheric horizon haze for realistic 3D depth (seamless fade in & out)
    const hazeGrad = ctx.createLinearGradient(0, HORIZON_Y - 24, 0, HORIZON_Y + 34);
    if (isNight) {
      hazeGrad.addColorStop(0, 'rgba(30, 42, 68, 0)');
      hazeGrad.addColorStop(0.42, 'rgba(30, 42, 68, 0.42)');
      hazeGrad.addColorStop(1, 'rgba(30, 42, 68, 0)');
    } else {
      hazeGrad.addColorStop(0, 'rgba(225, 242, 228, 0)');
      hazeGrad.addColorStop(0.42, 'rgba(225, 242, 228, 0.45)');
      hazeGrad.addColorStop(1, 'rgba(225, 242, 228, 0)');
    }
    ctx.fillStyle = hazeGrad;
    ctx.fillRect(0, HORIZON_Y - 24, LOGICAL_WIDTH, 58);
  }

  function draw3DSceneryBamboo(ctx, item, isNight) {
    const p = project3D(item.xOff, 0, item.wz);
    if (!p) return;
    const h = item.h * p.scale;
    const w = Math.max(2.5, 11 * p.scale);

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, w * 1.1, w * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();

    drawBambooCulm(ctx, p.x, p.y, w, h, isNight, true, item.seed);
  }

  function draw3DObstacle(ctx, obs, isNight, timestamp) {
    const pGround = project3D(0, 0, obs.dist);
    if (!pGround) return;

    if (obs.isFlyer) {
      // Hovering flying bamboo bee above the trail
      const bob = Math.sin(timestamp * 0.01 + obs.dist * 0.03) * 3;
      const beeY = obs.bottomY + obs.height * 0.5 + bob;
      const pBee = project3D(0, beeY, obs.dist);
      if (!pBee) return;

      // Ground shadow underneath bee so player can judge height accurately
      const shadowAlpha = clamp(0.32 - obs.bottomY * 0.002, 0.1, 0.3);
      ctx.fillStyle = `rgba(0, 0, 0, ${shadowAlpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(pGround.x, pGround.y, 20 * pGround.scale, 6 * pGround.scale, 0, 0, Math.PI * 2);
      ctx.fill();

      drawRealisticBee(ctx, pBee.x, pBee.y, pBee.scale * 1.15, obs.frame, isNight, true);
      return;
    }

    // Ground Bamboo Hurdles / Clusters across the center path
    const count = obs.stalkCount || 1;
    const totalW = obs.width * 1.15;
    const stalkH = obs.height * pGround.scale * 1.15;
    const stalkW = Math.max(3, 13 * pGround.scale);

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    ctx.beginPath();
    ctx.ellipse(pGround.x, pGround.y + 1, totalW * 0.55 * pGround.scale, 7 * pGround.scale, 0, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < count; i++) {
      const frac = count === 1 ? 0 : (i / (count - 1) - 0.5);
      const wx = frac * totalW * 0.72;
      const pStalk = project3D(wx, 0, obs.dist);
      if (!pStalk) continue;
      const hMod = i === 1 && count === 3 ? 1.12 : (i % 2 === 0 ? 1.0 : 0.88);
      drawBambooCulm(ctx, pStalk.x, pStalk.y, stalkW, stalkH * hMod, isNight, true, i);
    }

    // Crossbar bamboo tie if double/triple for clear hurdle silhouette
    if (count >= 2) {
      const barY = pGround.y - stalkH * 0.48;
      const barW = totalW * 0.82 * pGround.scale;
      const barH = Math.max(2.5, 6 * pGround.scale);
      ctx.fillStyle = isNight ? '#3c7a42' : '#539e4c';
      ctx.beginPath();
      ctx.roundRect(pGround.x - barW * 0.5, barY, barW, barH, barH * 0.4);
      ctx.fill();
    }
  }

  function draw3DPanda(ctx, state, timestamp) {
    const panda = state.panda;
    const isDucking = panda.grounded && panda.ducking;
    const isIdle = state.state === 'IDLE';
    const isCrash = state.state === 'GAME_OVER';

    const pGround = project3D(0, 0, 0);
    const pBody = project3D(0, panda.y, 0);
    if (!pGround || !pBody) return;

    const s = pBody.scale; // ~1.625 at z=0

    // 1. Soft Ground Shadow (shrinks & fades as panda jumps higher)
    const jumpFactor = clamp(1 - panda.y / 140, 0.35, 1);
    ctx.fillStyle = `rgba(0, 0, 0, ${(0.3 * jumpFactor).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(
      pGround.x,
      pGround.y + 2,
      26 * s * jumpFactor * (isDucking ? 1.15 : 1),
      8 * s * jumpFactor,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Stride phase (straight forward-backward leg & arm swing)
    const stride = isIdle || isCrash ? 0 : Math.sin(panda.runCycle);
    const bounce = isIdle
      ? Math.sin(timestamp * 0.004) * 1.4
      : isCrash
        ? 0
        : Math.abs(Math.cos(panda.runCycle)) * 3.2;

    const baseX = pBody.x;
    const baseY = pBody.y - bounce * s * 0.45;
    const crouchScaleY = isDucking ? 0.64 : 1;
    const crouchDrop = isDucking ? 12 * s : 0;

    ctx.save();
    ctx.translate(baseX, baseY + crouchDrop);

    // 2. Hind Legs (Left & Right, pumping straight forward/back — zero sideways tilt)
    const leftLegY = panda.grounded ? -stride * 5 * s : -5 * s;
    const rightLegY = panda.grounded ? stride * 5 * s : -5 * s;
    const leftLegScale = panda.grounded ? 1 - stride * 0.1 : 0.92;
    const rightLegScale = panda.grounded ? 1 + stride * 0.1 : 0.92;

    // Left hind leg
    drawShadedEllipse(ctx, -10 * s, -7 * s + leftLegY, 7.2 * s * leftLegScale, 8.5 * s * leftLegScale, '#3d3f4a', '#212229', '#111216');
    // Cute deeper rosy paw pad peek when leg kicks back
    if (stride < -0.2 && panda.grounded) {
      ctx.fillStyle = '#eb558c';
      ctx.beginPath();
      ctx.ellipse(-10 * s, -5 * s + leftLegY, 3 * s, 2.2 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Right hind leg
    drawShadedEllipse(ctx, 10 * s, -7 * s + rightLegY, 7.2 * s * rightLegScale, 8.5 * s * rightLegScale, '#3d3f4a', '#212229', '#111216');
    if (stride > 0.2 && panda.grounded) {
      ctx.fillStyle = '#eb558c';
      ctx.beginPath();
      ctx.ellipse(10 * s, -5 * s + rightLegY, 3 * s, 2.2 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Front Arms (swinging opposite to hind legs)
    const armOffsetL = panda.grounded ? stride * 4.5 * s : -6 * s;
    const armOffsetR = panda.grounded ? -stride * 4.5 * s : -6 * s;
    drawShadedEllipse(ctx, -18 * s, (-20 * crouchScaleY) * s + armOffsetL, 5.8 * s, 7.8 * s, '#3d3f4a', '#212229', '#111216');
    drawShadedEllipse(ctx, 18 * s, (-20 * crouchScaleY) * s + armOffsetR, 5.8 * s, 7.8 * s, '#3d3f4a', '#212229', '#111216');

    // 4. Chubby Pink Torso with soft 3D shading
    drawShadedEllipse(
      ctx,
      0,
      (-20 * crouchScaleY) * s,
      19.5 * s * (isDucking ? 1.12 : 1),
      16.5 * s * crouchScaleY,
      '#ffe8f1',
      '#ffb3cf',
      '#d9729b',
      -0.25,
      -0.4
    );

    // 5. Black Shoulder Saddle Band (classic giant panda marking)
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, (-27 * crouchScaleY) * s, 17.5 * s, 6.2 * s * crouchScaleY, 0, 0, Math.PI * 2);
    const bandGrad = ctx.createLinearGradient(0, -34 * s, 0, -20 * s);
    bandGrad.addColorStop(0, '#2e3038');
    bandGrad.addColorStop(1, '#15161b');
    ctx.fillStyle = bandGrad;
    ctx.fill();
    ctx.restore();

    // 6. Fluffy Round Pink Pom-Pom Tail (centered straight on back when running)
    if (!isIdle) {
      drawShadedEllipse(
        ctx,
        0,
        (-10 * crouchScaleY) * s + (stride * 0.8 * s),
        5.5 * s,
        5.2 * s,
        '#ffe8f1',
        '#ffb3cf',
        '#d9729b'
      );
    }

    // 7. Round Cute Panda Head (faces player in IDLE, runs straight down trail in PLAYING)
    const headY = (-39 * crouchScaleY) * s + (isDucking ? 5 * s : 0);

    // Fluffy Round Black Ears
    drawShadedEllipse(ctx, -13.5 * s, headY - 12.5 * s, 6.4 * s, 6.4 * s, '#3f414d', '#202129', '#121317');
    drawShadedEllipse(ctx, 13.5 * s, headY - 12.5 * s, 6.4 * s, 6.4 * s, '#3f414d', '#202129', '#121317');

    if (isIdle) {
      // Deeper rosy inner ears visible when facing the player
      ctx.fillStyle = 'rgba(235, 85, 140, 0.78)';
      ctx.beginPath();
      ctx.arc(-13.5 * s, headY - 12 * s, 2.7 * s, 0, Math.PI * 2);
      ctx.arc(13.5 * s, headY - 12 * s, 2.7 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    // Head sphere (pink fur with soft 3D shading)
    drawShadedEllipse(ctx, 0, headY, 17.5 * s, 15.2 * s, '#ffeaf2', '#ffb3cf', '#d9729b', -0.25, -0.45);

    if (isIdle) {
      // Cute front-facing panda face when idle (blinks & smiles!)
      // Eye patches
      ctx.fillStyle = '#1e1f26';
      ctx.beginPath();
      ctx.ellipse(-6.5 * s, headY - 1 * s, 4.4 * s, 5.2 * s, -0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(6.5 * s, headY - 1 * s, 4.4 * s, 5.2 * s, 0.28, 0, Math.PI * 2);
      ctx.fill();

      // Eyes (blinking or glossy)
      if (panda.isBlinking) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6 * s;
        ctx.beginPath();
        ctx.moveTo(-8.5 * s, headY - 1 * s);
        ctx.lineTo(-4.5 * s, headY - 1 * s);
        ctx.moveTo(4.5 * s, headY - 1 * s);
        ctx.lineTo(8.5 * s, headY - 1 * s);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-6.2 * s, headY - 1.8 * s, 2.0 * s, 0, Math.PI * 2);
        ctx.arc(6.2 * s, headY - 1.8 * s, 2.0 * s, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.beginPath();
        ctx.arc(-7.4 * s, headY + 0.2 * s, 0.85 * s, 0, Math.PI * 2);
        ctx.arc(5.0 * s, headY + 0.2 * s, 0.85 * s, 0, Math.PI * 2);
        ctx.fill();
      }

      // Deeper rosy cheeks
      ctx.fillStyle = 'rgba(230, 60, 115, 0.58)';
      ctx.beginPath();
      ctx.ellipse(-10.8 * s, headY + 3.8 * s, 3.2 * s, 2.0 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(10.8 * s, headY + 3.8 * s, 3.2 * s, 2.0 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cute button nose & tiny smile
      ctx.fillStyle = '#1d1e24';
      ctx.beginPath();
      ctx.ellipse(0, headY + 2.8 * s, 2.6 * s, 1.8 * s, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#2d2f38';
      ctx.lineWidth = 1.2 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-1.8 * s, headY + 5.2 * s, 1.8 * s, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(1.8 * s, headY + 5.2 * s, 1.8 * s, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    }

    // Cute dizzy stars when crashed
    if (isCrash) {
      for (let i = 0; i < 3; i++) {
        const ang = timestamp * 0.005 + (i * Math.PI * 2) / 3;
        const sx = Math.cos(ang) * 14 * s;
        const sy = headY - 18 * s + Math.sin(ang) * 3 * s;
        ctx.fillStyle = '#ffd54f';
        ctx.beginPath();
        ctx.arc(sx, sy, 2.5 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  // =========================================================================
  // 2D RENDERER — Realistic & Cute Side-Profile Straight Runner
  // =========================================================================
  function render2D(ctx, state, timestamp) {
    const isNight = state.isNight;

    // 1. Sky, Sun/Moon, Clouds, Mountains (flush with GROUND_Y_2D so there is zero gap)
    drawSkyAndBackdrop(ctx, state, timestamp, GROUND_Y_2D);

    // 2. Parallax mid-ground bamboo forest silhouettes
    const bgSpacing = 74;
    const bgOffset = (state.distance * 0.35) % bgSpacing;
    ctx.save();
    for (let x = -bgSpacing; x < LOGICAL_WIDTH + bgSpacing; x += bgSpacing) {
      const bx = x - bgOffset;
      const idx = Math.floor((state.distance * 0.35 + x) / bgSpacing);
      const bh = 95 + (Math.abs(idx) % 3) * 28;
      ctx.fillStyle = isNight ? 'rgba(38, 72, 48, 0.45)' : 'rgba(98, 152, 95, 0.42)';
      ctx.fillRect(bx, GROUND_Y_2D - bh, 6, bh);
      ctx.fillRect(bx + 14, GROUND_Y_2D - bh * 0.78, 4, bh * 0.78);
    }
    ctx.restore();

    // 3. Lush Grassy Earth Ground
    const grassGrad = ctx.createLinearGradient(0, GROUND_Y_2D, 0, LOGICAL_HEIGHT);
    if (isNight) {
      grassGrad.addColorStop(0, '#2a5430');
      grassGrad.addColorStop(0.18, '#2b2824');
      grassGrad.addColorStop(1, '#1b1917');
    } else {
      grassGrad.addColorStop(0, '#5ea84c');
      grassGrad.addColorStop(0.18, '#b59970');
      grassGrad.addColorStop(1, '#8c714d');
    }
    ctx.fillStyle = grassGrad;
    ctx.fillRect(0, GROUND_Y_2D, LOGICAL_WIDTH, LOGICAL_HEIGHT - GROUND_Y_2D);

    // Grass horizon highlight line
    ctx.fillStyle = isNight ? '#3f7846' : '#7ac75e';
    ctx.fillRect(0, GROUND_Y_2D, LOGICAL_WIDTH, 4);

    // Pebbles & grass tufts
    for (const seg of state.groundSegments) {
      const sx = Math.round(seg.x);
      if (seg.isBump) {
        ctx.fillStyle = isNight ? '#44854d' : '#65b34f';
        ctx.fillRect(sx, GROUND_Y_2D - 3, 6, 3);
      } else {
        ctx.fillStyle = isNight ? 'rgba(180,175,165,0.22)' : 'rgba(95,75,48,0.35)';
        ctx.fillRect(sx, GROUND_Y_2D + 10 + seg.yOffset * 2, seg.w + 2, 3);
      }
    }

    // 4. Obstacles (Bamboo Stalks & Flying Bamboo Bees)
    for (const obs of state.obstacles) {
      const ox = PANDA_X_2D + obs.dist;
      if (ox < -80 || ox > LOGICAL_WIDTH + 80) continue;

      if (obs.isFlyer) {
        const bob = Math.sin(timestamp * 0.01 + obs.dist * 0.03) * 3;
        const beeCenterY = GROUND_Y_2D - (obs.bottomY + obs.height * 0.5 + bob);

        // Ground shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
        ctx.beginPath();
        ctx.ellipse(ox, GROUND_Y_2D + 2, 16, 4, 0, 0, Math.PI * 2);
        ctx.fill();

        drawRealisticBee(ctx, ox, beeCenterY, 1.0, obs.frame, isNight, true);
      } else {
        const count = obs.stalkCount || 1;
        const totalW = obs.width;

        // Ground shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
        ctx.beginPath();
        ctx.ellipse(ox, GROUND_Y_2D + 2, totalW * 0.6, 5, 0, 0, Math.PI * 2);
        ctx.fill();

        for (let i = 0; i < count; i++) {
          const frac = count === 1 ? 0 : (i / (count - 1) - 0.5);
          const sx = ox + frac * totalW * 0.72;
          const hMod = i === 1 && count === 3 ? 1.1 : (i % 2 === 0 ? 1.0 : 0.88);
          drawBambooCulm(ctx, sx, GROUND_Y_2D, 11, obs.height * hMod, isNight, true, i);
        }
      }
    }

    // 5. Dust particles
    drawParticles(ctx, state, false);

    // 6. Realistic & Cute 2D Side-Profile Panda running straight right
    draw2DPanda(ctx, state, timestamp);
  }

  function draw2DPanda(ctx, state, timestamp) {
    const panda = state.panda;
    const isDucking = panda.grounded && panda.ducking;
    const isIdle = state.state === 'IDLE';
    const isCrash = state.state === 'GAME_OVER';

    const groundY = GROUND_Y_2D;
    const jumpFactor = clamp(1 - panda.y / 140, 0.35, 1);

    // Soft ground shadow
    ctx.fillStyle = `rgba(0, 0, 0, ${(0.22 * jumpFactor).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(PANDA_X_2D, groundY + 2, 22 * jumpFactor * (isDucking ? 1.2 : 1), 5 * jumpFactor, 0, 0, Math.PI * 2);
    ctx.fill();

    const stride = isIdle || isCrash ? 0 : Math.sin(panda.runCycle);
    const bounce = isIdle
      ? Math.sin(timestamp * 0.004) * 1.2
      : isCrash
        ? 0
        : Math.abs(Math.cos(panda.runCycle)) * 2.5;

    const py = groundY - panda.y - bounce;

    ctx.save();
    ctx.translate(PANDA_X_2D, py);

    const legSwing = panda.grounded ? stride * 10 : -5;
    const armSwing = panda.grounded ? -stride * 9 : -8;

    // Back leg
    ctx.save();
    ctx.translate(-3, -14);
    ctx.rotate((-legSwing * Math.PI) / 180 * 1.8);
    drawShadedEllipse(ctx, 0, 7, 5.5, 8, '#2c2d35', '#191a20', '#101014');
    ctx.restore();

    // Back arm
    ctx.save();
    ctx.translate(6, isDucking ? -14 : -24);
    ctx.rotate((-armSwing * Math.PI) / 180 * 1.8);
    drawShadedEllipse(ctx, 2, 7, 4.5, 7, '#2c2d35', '#191a20', '#101014');
    ctx.restore();

    // Fluffy round pink tail on the back (left)
    drawShadedEllipse(ctx, isDucking ? -22 : -15, isDucking ? -13 : -16, 5, 5, '#ffe8f1', '#ffb3cf', '#d9729b');

    // Chubby pink torso (horizontal when ducking, upright-rounded when running)
    if (isDucking) {
      drawShadedEllipse(ctx, -2, -14, 21, 11, '#ffe8f1', '#ffb3cf', '#d9729b');
      // Shoulder band
      ctx.fillStyle = '#1e1f26';
      ctx.beginPath();
      ctx.ellipse(7, -15, 7, 10, 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      drawShadedEllipse(ctx, 0, -21, 15, 16, '#ffe8f1', '#ffb3cf', '#d9729b');
      // Shoulder band
      ctx.fillStyle = '#1e1f26';
      ctx.beginPath();
      ctx.ellipse(2, -28, 13.5, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Front leg
    ctx.save();
    ctx.translate(4, -14);
    ctx.rotate((legSwing * Math.PI) / 180 * 1.8);
    drawShadedEllipse(ctx, 0, 7, 6, 8.2, '#3d3f4a', '#212229', '#111216');
    ctx.restore();

    // Front arm
    ctx.save();
    ctx.translate(2, isDucking ? -12 : -24);
    ctx.rotate((armSwing * Math.PI) / 180 * 1.8);
    drawShadedEllipse(ctx, 2, 7, 4.8, 7.5, '#3d3f4a', '#212229', '#111216');
    ctx.restore();

    // Round Cute Head facing straight right
    const hx = isDucking ? 17 : 8;
    const hy = isDucking ? -18 : -40;

    // Far ear & near ear
    drawShadedEllipse(ctx, hx + 2, hy - 12, 5.5, 5.5, '#2b2c34', '#18191f', '#101014');
    drawShadedEllipse(ctx, hx - 7, hy - 11, 6, 6, '#3d3f4a', '#212229', '#111216');
    ctx.fillStyle = 'rgba(235, 85, 140, 0.75)';
    ctx.beginPath();
    ctx.arc(hx - 6.5, hy - 10.5, 2.3, 0, Math.PI * 2);
    ctx.fill();

    // Head sphere (pink fur with soft 3D shading)
    drawShadedEllipse(ctx, hx, hy, 14.5, 13.2, '#ffeaf2', '#ffb3cf', '#d9729b');

    // Characteristic Panda Eye Patch
    ctx.fillStyle = '#1e1f26';
    ctx.beginPath();
    ctx.ellipse(hx + 5.5, hy - 1.5, 4.2, 5, 0.25, 0, Math.PI * 2);
    ctx.fill();

    // Eye (blinking, crashed, or glossy bright!)
    if (isCrash) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(hx + 4, hy - 3);
      ctx.lineTo(hx + 7.5, hy);
      ctx.moveTo(hx + 7.5, hy - 3);
      ctx.lineTo(hx + 4, hy);
      ctx.stroke();
    } else if (isIdle && panda.isBlinking) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(hx + 3.5, hy - 1.5);
      ctx.lineTo(hx + 7.5, hy - 1.5);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(hx + 6.4, hy - 2.3, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.arc(hx + 4.8, hy - 0.5, 0.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cute button nose at muzzle tip + rosy cheek
    ctx.fillStyle = '#1d1e24';
    ctx.beginPath();
    ctx.ellipse(hx + 13.5, hy + 1.5, 2.4, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(230, 60, 115, 0.58)';
    ctx.beginPath();
    ctx.ellipse(hx + 3, hy + 4.5, 3, 1.9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawParticles(ctx, state, is3D) {
    for (const pt of state.particles) {
      const alpha = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.fillStyle = `rgba(215, 200, 170, ${(alpha * 0.65).toFixed(2)})`;
      if (is3D) {
        const p = project3D(pt.x, pt.y, pt.z);
        if (!p) continue;
        ctx.beginPath();
        ctx.arc(p.x, p.y, pt.size * p.scale, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(PANDA_X_2D + pt.x * 0.5, GROUND_Y_2D - pt.y, pt.size * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // =========================================================================
  // HUD & GAME OVER OVERLAY (shared across 3D & 2D)
  // =========================================================================
  function renderHUD(ctx, state) {
    const isNight = state.isNight;
    const textInk = isNight ? '#f1f5f9' : '#1e293b';
    const pillBg = isNight ? 'rgba(20, 28, 46, 0.72)' : 'rgba(255, 255, 255, 0.78)';
    const pillBorder = isNight ? 'rgba(148, 163, 184, 0.28)' : 'rgba(30, 41, 59, 0.14)';

    ctx.save();

    // Top-left: Mode pill (3D / 2D) + Stage + Speed Multiplier
    const modeLabel = state.mode === '3d' ? '3D' : '2D';
    const speedMult = (state.speed / state.baseSpeed).toFixed(2) + 'x';

    // Mode pill
    ctx.fillStyle = state.mode === '3d' ? '#2563eb' : '#059669';
    ctx.beginPath();
    ctx.roundRect(16, 14, 38, 24, 6);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(modeLabel, 35, 26);

    // Stage & Speed pill
    ctx.fillStyle = pillBg;
    ctx.strokeStyle = pillBorder;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(62, 14, 144, 24, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = textInk;
    ctx.font = 'bold 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`STAGE ${state.stage}`, 72, 26);
    ctx.fillStyle = isNight ? '#86efac' : '#15803d';
    ctx.textAlign = 'right';
    ctx.fillText(speedMult, 196, 26);

    // Top-right: High Score & Current Score
    const pad5 = (n) => String(Math.min(99999, n)).padStart(5, '0');
    const scoreBoxW = state.highScore > 0 ? 174 : 90;
    ctx.fillStyle = pillBg;
    ctx.strokeStyle = pillBorder;
    ctx.beginPath();
    ctx.roundRect(LOGICAL_WIDTH - 16 - scoreBoxW, 14, scoreBoxW, 26, 6);
    ctx.fill();
    ctx.stroke();

    ctx.font = 'bold 16px "Courier New", Courier, monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    let displayScore = state.score;
    let hideCurrent = false;
    if (state.flashTimer > 0) {
      displayScore = state.flashScore;
      hideCurrent = Math.floor(state.flashTimer * 8) % 2 === 1;
    }

    if (!hideCurrent) {
      ctx.fillStyle = textInk;
      ctx.fillText(pad5(displayScore), LOGICAL_WIDTH - 26, 27);
    }

    if (state.highScore > 0) {
      ctx.fillStyle = isNight ? '#94a3b8' : '#64748b';
      ctx.fillText(`HI ${pad5(state.highScore)}`, LOGICAL_WIDTH - 92, 27);
    }

    // Stage Clear Banner (fades in/out smoothly)
    if (state.stageBannerTimer > 0) {
      const alpha = clamp(state.stageBannerTimer * 2, 0, 1);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgba(22, 163, 74, 0.92)';
      ctx.beginPath();
      ctx.roundRect(LOGICAL_WIDTH / 2 - 125, 48, 250, 32, 16);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`STAGE ${state.stage} — SPEED UP! (${speedMult})`, LOGICAL_WIDTH / 2, 64);
      ctx.globalAlpha = 1;
    }

    // Idle prompt
    if (state.state === 'IDLE') {
      ctx.fillStyle = pillBg;
      ctx.strokeStyle = pillBorder;
      ctx.beginPath();
      ctx.roundRect(LOGICAL_WIDTH / 2 - 145, LOGICAL_HEIGHT - 44, 290, 28, 14);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = textInk;
      ctx.font = '600 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Press Space / ↑ or Tap to Start Running', LOGICAL_WIDTH / 2, LOGICAL_HEIGHT - 30);
    }

    ctx.restore();
  }

  function renderGameOver(ctx, state) {
    const isNight = state.isNight;
    ctx.save();

    // Subtle backdrop dim
    ctx.fillStyle = isNight ? 'rgba(10, 14, 24, 0.45)' : 'rgba(15, 23, 42, 0.24)';
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Card
    const cardW = 260;
    const cardH = 136;
    const cx = LOGICAL_WIDTH / 2;
    const cy = LOGICAL_HEIGHT / 2;

    ctx.fillStyle = isNight ? 'rgba(30, 34, 48, 0.94)' : 'rgba(255, 255, 255, 0.95)';
    ctx.strokeStyle = isNight ? 'rgba(148, 163, 184, 0.3)' : 'rgba(15, 23, 42, 0.12)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isNight ? '#f8fafc' : '#1e293b';
    ctx.font = 'bold 18px "Courier New", Courier, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('G A M E   O V E R', cx, cy - 40);

    ctx.fillStyle = isNight ? '#cbd5e1' : '#475569';
    ctx.font = '600 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(`Stage ${state.stage}  •  Score ${state.score}`, cx, cy - 15);

    // Restart button
    const btnSize = 36;
    const btnY = cy + 24;
    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.roundRect(cx - btnSize / 2, btnY - btnSize / 2, btnSize, btnSize, 8);
    ctx.fill();

    // Circular arrow inside button
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(cx, btnY, 8.5, -Math.PI * 0.65, Math.PI * 1.15);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx - 2, btnY - 12.5);
    ctx.lineTo(cx + 4.5, btnY - 8.5);
    ctx.lineTo(cx - 2, btnY - 4.5);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  global.PandaRenderer = {
    LOGICAL_WIDTH,
    LOGICAL_HEIGHT,
    render3D,
    render2D,
    renderHUD,
    renderGameOver
  };
})(window);
