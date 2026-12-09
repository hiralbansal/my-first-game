import * as THREE from "three";

export type ObstacleKind = "LOW_LOG" | "HIGH_ARCH" | "HIGH_BEE" | "PILLAR";

export interface ActiveObstacle {
  mesh: THREE.Group;
  kind: ObstacleKind;
  lane: number; // -1, 0, 1
  z: number;
  // Collision box parameters
  halfWidth: number;
  halfDepth: number;
  minY: number;
  maxY: number;
  // For animated obstacles like hovering forest bees
  phase: number;
  wings?: THREE.Mesh[];
}

export interface ActiveCoin {
  mesh: THREE.Group;
  lane: number;
  x: number;
  y: number;
  z: number;
  collected: boolean;
  phase: number;
}

const logBarkMat = new THREE.MeshStandardMaterial({
  color: 0x6d4528,
  roughness: 0.88,
});
const logCutMat = new THREE.MeshStandardMaterial({
  color: 0xd4a973,
  roughness: 0.78,
});
const mossMat = new THREE.MeshStandardMaterial({
  color: 0x4caf50,
  roughness: 0.85,
});
const templeStoneMat = new THREE.MeshStandardMaterial({
  color: 0x707872,
  roughness: 0.86,
});
const templeTrimMat = new THREE.MeshStandardMaterial({
  color: 0x9aa396,
  roughness: 0.8,
});
const runeGlowMat = new THREE.MeshStandardMaterial({
  color: 0x4dd0e1,
  emissive: 0x26c6da,
  emissiveIntensity: 0.65,
  roughness: 0.3,
});
const warningMat = new THREE.MeshStandardMaterial({
  color: 0xffb300,
  emissive: 0xff8f00,
  emissiveIntensity: 0.18,
  roughness: 0.45,
});
const coinGoldMat = new THREE.MeshStandardMaterial({
  color: 0xffd54f,
  emissive: 0xffa000,
  emissiveIntensity: 0.35,
  metalness: 0.78,
  roughness: 0.22,
});

/**
 * Low fallen mossy forest log — JUMP over it!
 */
export function createLowLog(lane: number, laneX: number, z: number): ActiveObstacle {
  const group = new THREE.Group();
  group.position.set(laneX, 0, z);

  // Main horizontal log
  const log = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.5, 2.15, 14),
    logBarkMat
  );
  log.rotation.z = Math.PI / 2;
  log.position.y = 0.5;
  log.castShadow = true;
  log.receiveShadow = true;
  group.add(log);

  // Cut wood end-caps
  [-1.08, 1.08].forEach((x) => {
    const cap = new THREE.Mesh(new THREE.CircleGeometry(0.45, 12), logCutMat);
    cap.rotation.y = x > 0 ? Math.PI / 2 : -Math.PI / 2;
    cap.position.set(x, 0.5, 0);
    group.add(cap);
  });

  // Moss patches & glowing amber mushrooms on top so it's super readable
  const moss = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 10, 8),
    mossMat
  );
  moss.scale.set(2.1, 0.45, 1.1);
  moss.position.set(-0.25, 0.92, 0.05);
  group.add(moss);

  const shroom = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.2, 8),
    warningMat
  );
  shroom.position.set(0.55, 1.02, 0);
  group.add(shroom);

  return {
    mesh: group,
    kind: "LOW_LOG",
    lane,
    z,
    halfWidth: 1.0,
    halfDepth: 0.55,
    minY: 0,
    maxY: 1.02,
    phase: 0,
  };
}

/**
 * High temple-forest wooden archway with hanging vines — SLIDE / DUCK under it!
 */
export function createHighArch(lane: number, laneX: number, z: number): ActiveObstacle {
  const group = new THREE.Group();
  group.position.set(laneX, 0, z);

  // Left & Right side posts (wide enough to slide cleanly between them)
  const postGeo = new THREE.CylinderGeometry(0.14, 0.17, 2.75, 8);
  [-1.12, 1.12].forEach((x) => {
    const post = new THREE.Mesh(postGeo, logBarkMat);
    post.position.set(x, 1.38, 0);
    post.castShadow = true;
    group.add(post);
  });

  // Thick overhead beam at y = 1.65..2.45 (panda standing is ~2.35 tall; sliding is ~1.15 tall!)
  const beam = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 0.72, 0.52),
    logBarkMat
  );
  beam.position.set(0, 2.02, 0);
  beam.castShadow = true;
  group.add(beam);

  // Carved amber temple chevron strip on front of beam for instant visual clarity
  const strip = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.14, 0.55),
    warningMat
  );
  strip.position.set(0, 1.78, 0);
  group.add(strip);

  // Lush moss & vines draped along the top beam
  for (let i = -2; i <= 2; i++) {
    const vine = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.24, 0),
      mossMat
    );
    vine.position.set(i * 0.45, 2.4, 0);
    group.add(vine);
  }

  return {
    mesh: group,
    kind: "HIGH_ARCH",
    lane,
    z,
    halfWidth: 1.0,
    halfDepth: 0.45,
    minY: 1.48, // Safe to slide underneath!
    maxY: 2.8,
    phase: 0,
  };
}

/**
 * Giant buzzing Forest Bee hovering at head height — SLIDE / DUCK under it!
 */
export function createHighBee(lane: number, laneX: number, z: number): ActiveObstacle {
  const group = new THREE.Group();
  group.position.set(laneX, 1.95, z);

  const yellowMat = new THREE.MeshStandardMaterial({
    color: 0xffd600,
    emissive: 0xffab00,
    emissiveIntensity: 0.2,
    roughness: 0.45,
  });
  const blackMat = new THREE.MeshStandardMaterial({
    color: 0x1a1a1a,
    roughness: 0.5,
  });
  const wingMat = new THREE.MeshBasicMaterial({
    color: 0xe8f5ff,
    transparent: true,
    opacity: 0.7,
    side: THREE.DoubleSide,
  });

  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 14, 12),
    yellowMat
  );
  body.scale.set(0.95, 0.9, 1.35);
  body.castShadow = true;
  group.add(body);

  // Black stripes
  [-0.18, 0.12].forEach((sz) => {
    const stripe = new THREE.Mesh(
      new THREE.TorusGeometry(0.41, 0.075, 8, 16),
      blackMat
    );
    stripe.position.z = sz;
    group.add(stripe);
  });

  // Glowing angry eyes facing the player (+Z)
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  [-0.17, 0.17].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), eyeMat);
    eye.position.set(ex, 0.1, 0.52);
    group.add(eye);
  });

  // Flapping translucent wings
  const wings: THREE.Mesh[] = [];
  const wingGeo = new THREE.CircleGeometry(0.42, 12);
  wingGeo.scale(1.4, 0.75, 1);
  [-1, 1].forEach((side) => {
    const w = new THREE.Mesh(wingGeo, wingMat);
    w.position.set(side * 0.48, 0.35, 0);
    w.rotation.x = -Math.PI / 2;
    group.add(w);
    wings.push(w);
  });

  return {
    mesh: group,
    kind: "HIGH_BEE",
    lane,
    z,
    halfWidth: 0.75,
    halfDepth: 0.6,
    minY: 1.48,
    maxY: 2.6,
    phase: Math.random() * Math.PI * 2,
    wings,
  };
}

/**
 * Tall Ancient Mossy Temple Pillar / Boulder — SWITCH LANES to dodge!
 */
export function createTemplePillar(lane: number, laneX: number, z: number): ActiveObstacle {
  const group = new THREE.Group();
  group.position.set(laneX, 0, z);

  // Base pedestal
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.45, 1.75),
    templeTrimMat
  );
  base.position.y = 0.225;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Main tall carved stone column
  const col = new THREE.Mesh(
    new THREE.BoxGeometry(1.38, 3.1, 1.38),
    templeStoneMat
  );
  col.position.y = 1.95;
  col.castShadow = true;
  col.receiveShadow = true;
  group.add(col);

  // Glowing ancient cyan rune band on front face
  const rune = new THREE.Mesh(
    new THREE.BoxGeometry(1.44, 0.22, 1.44),
    runeGlowMat
  );
  rune.position.y = 2.0;
  group.add(rune);

  // Top stone cap + moss clump
  const cap = new THREE.Mesh(
    new THREE.BoxGeometry(1.68, 0.38, 1.68),
    templeTrimMat
  );
  cap.position.y = 3.55;
  cap.castShadow = true;
  group.add(cap);

  const moss = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.45, 1),
    mossMat
  );
  moss.scale.set(1.4, 0.55, 1.2);
  moss.position.set(0.2, 3.82, 0);
  group.add(moss);

  return {
    mesh: group,
    kind: "PILLAR",
    lane,
    z,
    halfWidth: 0.82,
    halfDepth: 0.82,
    minY: 0,
    maxY: 3.9,
    phase: 0,
  };
}

/**
 * Spinning Golden Bamboo Coin collectible (Subway Surfers style).
 */
export function createGoldCoin(
  lane: number,
  x: number,
  y: number,
  z: number
): ActiveCoin {
  const group = new THREE.Group();
  group.position.set(x, y, z);

  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.38, 0.1, 16),
    coinGoldMat
  );
  disc.rotation.x = Math.PI / 2;
  disc.castShadow = true;
  group.add(disc);

  // Inner raised ring
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.26, 0.04, 8, 16),
    coinGoldMat
  );
  ring.position.z = 0.04;
  group.add(ring);

  return {
    mesh: group,
    lane,
    x,
    y,
    z,
    collected: false,
    phase: Math.random() * Math.PI * 2,
  };
}
