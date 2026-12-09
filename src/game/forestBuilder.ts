import * as THREE from "three";

export interface AnimatedButterfly {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  phase: number;
  speed: number;
  radiusX: number;
  radiusY: number;
}

export interface AnimatedDragonfly {
  group: THREE.Group;
  wings: THREE.Mesh[];
  baseX: number;
  baseY: number;
  phase: number;
  speed: number;
}

export interface AnimatedBird {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
  speedX: number;
  phase: number;
}

export interface AnimatedAnimal {
  group: THREE.Group;
  type: "deer" | "rabbit" | "fox";
  head?: THREE.Group;
  phase: number;
  baseY: number;
}

export interface ForestChunk {
  group: THREE.Group;
  animals: AnimatedAnimal[];
  z: number;
}

/**
 * Generates a rich, detailed Temple-Forest 3-lane dirt & stone trail texture via Canvas2D.
 */
export function createTrailTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  // Base warm packed earth
  ctx.fillStyle = "#b99364";
  ctx.fillRect(0, 0, 512, 512);

  // Subtle earthen grain & pebbles
  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 1 + Math.random() * 2.5;
    ctx.fillStyle =
      Math.random() > 0.5
        ? "rgba(92, 66, 38, 0.16)"
        : "rgba(230, 204, 165, 0.18)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Three subtle worn running lanes (Subway Surfers / Temple Run visual lane guides)
  const laneCenters = [108, 256, 404];
  laneCenters.forEach((cx) => {
    const grad = ctx.createLinearGradient(cx - 56, 0, cx + 56, 0);
    grad.addColorStop(0, "rgba(110, 80, 48, 0)");
    grad.addColorStop(0.25, "rgba(218, 187, 144, 0.24)");
    grad.addColorStop(0.5, "rgba(232, 205, 164, 0.34)");
    grad.addColorStop(0.75, "rgba(218, 187, 144, 0.24)");
    grad.addColorStop(1, "rgba(110, 80, 48, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(cx - 56, 0, 112, 512);
  });

  // Ancient inlaid temple stepping stones spaced along the lanes
  for (let row = 0; row < 8; row++) {
    const y = row * 64 + 14;
    laneCenters.forEach((cx) => {
      ctx.fillStyle = "rgba(148, 134, 114, 0.28)";
      ctx.strokeStyle = "rgba(90, 74, 56, 0.25)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx - 34, y, 68, 34, 8);
      ctx.fill();
      ctx.stroke();
    });
  }

  // Subtle mossy divider lines between lanes
  [182, 330].forEach((lx) => {
    ctx.fillStyle = "rgba(84, 112, 62, 0.28)";
    ctx.fillRect(lx - 4, 0, 8, 512);
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = "rgba(74, 128, 56, 0.36)";
      ctx.beginPath();
      ctx.arc(lx + (Math.random() - 0.5) * 10, Math.random() * 512, 3 + Math.random() * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Cobblestone & moss borders on far left & right edges of the trail
  [0, 474].forEach((bx) => {
    ctx.fillStyle = "#5b6e49";
    ctx.fillRect(bx, 0, 38, 512);
    for (let row = 0; row < 12; row++) {
      ctx.fillStyle = row % 2 === 0 ? "#7a7d72" : "#6c7065";
      ctx.beginPath();
      ctx.roundRect(bx + 5, row * 43 + 4, 28, 35, 6);
      ctx.fill();
      ctx.strokeStyle = "#48523f";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a dappled sunlit forest floor grass & moss texture.
 */
export function createForestFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#2f6b36";
  ctx.fillRect(0, 0, 512, 512);

  // Dappled light patches & mossy variation
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 3 + Math.random() * 14;
    const pick = Math.random();
    if (pick < 0.35) {
      ctx.fillStyle = "rgba(33, 82, 40, 0.28)";
    } else if (pick < 0.72) {
      ctx.fillStyle = "rgba(74, 140, 62, 0.24)";
    } else {
      ctx.fillStyle = "rgba(130, 178, 76, 0.16)";
    }
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tiny scattered fallen leaves & clover specks
  for (let i = 0; i < 450; i++) {
    ctx.fillStyle =
      Math.random() > 0.7 ? "rgba(218, 175, 72, 0.32)" : "rgba(56, 114, 48, 0.45)";
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Shared materials for great 60fps performance
const barkMatDark = new THREE.MeshStandardMaterial({
  color: 0x5c3c24,
  roughness: 0.92,
});
const barkMatWarm = new THREE.MeshStandardMaterial({
  color: 0x6e4a2e,
  roughness: 0.88,
});
const pineMats = [
  new THREE.MeshStandardMaterial({ color: 0x1e5631, roughness: 0.82 }),
  new THREE.MeshStandardMaterial({ color: 0x2a6f3d, roughness: 0.8 }),
  new THREE.MeshStandardMaterial({ color: 0x388446, roughness: 0.78 }),
];
const canopyMats = [
  new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.78 }),
  new THREE.MeshStandardMaterial({ color: 0x43a047, roughness: 0.75 }),
  new THREE.MeshStandardMaterial({ color: 0x558b2f, roughness: 0.76 }),
  new THREE.MeshStandardMaterial({ color: 0x689f38, roughness: 0.74 }),
];
const bushMat = new THREE.MeshStandardMaterial({
  color: 0x3b8132,
  roughness: 0.85,
});
const rockMat = new THREE.MeshStandardMaterial({
  color: 0x737d75,
  roughness: 0.9,
});
const flowerColors = [0xffeb3b, 0xff7043, 0xce93d8, 0xffffff, 0x80deea];

/**
 * Creates a tall multi-tiered 3D Pine / Spruce tree.
 */
function createPineTree(scale = 1): THREE.Group {
  const tree = new THREE.Group();

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22 * scale, 0.36 * scale, 2.2 * scale, 8),
    barkMatDark
  );
  trunk.position.y = 1.1 * scale;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  const layers = [
    { y: 2.6, r: 1.75, h: 2.4, m: pineMats[0] },
    { y: 4.1, r: 1.4, h: 2.2, m: pineMats[1] },
    { y: 5.4, r: 1.0, h: 1.9, m: pineMats[2] },
    { y: 6.45, r: 0.58, h: 1.35, m: pineMats[2] },
  ];

  layers.forEach((l) => {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(l.r * scale, l.h * scale, 8),
      l.m
    );
    cone.position.y = l.y * scale;
    cone.castShadow = true;
    cone.receiveShadow = true;
    tree.add(cone);
  });

  return tree;
}

/**
 * Creates a lush broadleaf forest tree (oak/maple style) with multi-cluster crown.
 */
function createBroadleafTree(scale = 1): THREE.Group {
  const tree = new THREE.Group();

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24 * scale, 0.42 * scale, 3.0 * scale, 8),
    barkMatWarm
  );
  trunk.position.y = 1.5 * scale;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  const mat = canopyMats[Math.floor(Math.random() * canopyMats.length)];
  const clusters = [
    { x: 0, y: 3.9, z: 0, r: 1.55 },
    { x: -0.9, y: 3.35, z: 0.45, r: 1.1 },
    { x: 0.95, y: 3.45, z: -0.35, r: 1.15 },
    { x: 0.25, y: 3.4, z: 0.85, r: 1.0 },
    { x: -0.35, y: 4.65, z: -0.25, r: 1.05 },
  ];

  clusters.forEach((c) => {
    const puff = new THREE.Mesh(
      new THREE.DodecahedronGeometry(c.r * scale, 1),
      mat
    );
    puff.position.set(c.x * scale, c.y * scale, c.z * scale);
    puff.castShadow = true;
    puff.receiveShadow = true;
    tree.add(puff);
  });

  return tree;
}

/**
 * Creates a leafy bush with optional wildflowers.
 */
function createBushWithFlowers(withFlowers = true): THREE.Group {
  const g = new THREE.Group();
  const sizes = [
    { x: 0, y: 0.42, z: 0, r: 0.62 },
    { x: 0.45, y: 0.3, z: 0.2, r: 0.44 },
    { x: -0.42, y: 0.32, z: -0.15, r: 0.46 },
  ];
  sizes.forEach((s) => {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s.r, 1), bushMat);
    m.position.set(s.x, s.y, s.z);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  });

  if (withFlowers) {
    const color = flowerColors[Math.floor(Math.random() * flowerColors.length)];
    const fMat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.15,
      roughness: 0.5,
    });
    for (let i = 0; i < 5; i++) {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), fMat);
      f.position.set(
        (Math.random() - 0.5) * 1.0,
        0.55 + Math.random() * 0.32,
        (Math.random() - 0.5) * 0.7
      );
      g.add(f);
    }
  }
  return g;
}

/**
 * Creates a stylized 3D Forest Deer with antlers, slender legs, and animated head.
 */
function createDeer(): AnimatedAnimal {
  const group = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({
    color: 0xa66a3c,
    roughness: 0.8,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0xe8d5be,
    roughness: 0.82,
  });
  const antlerMat = new THREE.MeshStandardMaterial({
    color: 0xd9ccb8,
    roughness: 0.75,
  });

  // Body
  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.32, 0.85, 8, 12),
    coatMat
  );
  body.rotation.z = Math.PI / 2;
  body.position.set(0, 1.02, 0);
  body.castShadow = true;
  group.add(body);

  // White tail
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), bellyMat);
  tail.position.set(-0.56, 1.12, 0);
  group.add(tail);

  // 4 slender legs
  const legGeo = new THREE.CylinderGeometry(0.06, 0.045, 0.92, 8);
  [
    [-0.36, 0.46, 0.16],
    [-0.36, 0.46, -0.16],
    [0.36, 0.46, 0.16],
    [0.36, 0.46, -0.16],
  ].forEach(([x, y, z]) => {
    const leg = new THREE.Mesh(legGeo, coatMat);
    leg.position.set(x, y, z);
    leg.castShadow = true;
    group.add(leg);
  });

  // Neck + Head group (for gentle grazing/looking animation)
  const head = new THREE.Group();
  head.position.set(0.46, 1.25, 0);
  group.add(head);

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.17, 0.58, 8),
    coatMat
  );
  neck.position.set(0.12, 0.24, 0);
  neck.rotation.z = -0.38;
  neck.castShadow = true;
  head.add(neck);

  const skull = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.14, 0.22, 8, 10),
    coatMat
  );
  skull.rotation.z = Math.PI / 2 - 0.15;
  skull.position.set(0.32, 0.54, 0);
  head.add(skull);

  // Ears
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(
      new THREE.ConeGeometry(0.06, 0.2, 6),
      coatMat
    );
    ear.position.set(0.18, 0.68, side * 0.12);
    ear.rotation.x = side * 0.4;
    head.add(ear);

    // Antler branch
    const antler = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.028, 0.42, 6),
      antlerMat
    );
    antler.position.set(0.24, 0.82, side * 0.11);
    antler.rotation.z = -0.2;
    antler.rotation.x = side * 0.32;
    head.add(antler);

    const tine = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.02, 0.2, 5),
      antlerMat
    );
    tine.position.set(0.3, 0.88, side * 0.18);
    tine.rotation.z = -0.65;
    head.add(tine);
  });

  return {
    group,
    type: "deer",
    head,
    phase: Math.random() * Math.PI * 2,
    baseY: 0,
  };
}

/**
 * Creates a cute forest Rabbit that hops gently along the grass edge.
 */
function createRabbit(): AnimatedAnimal {
  const group = new THREE.Group();
  const isWhite = Math.random() > 0.45;
  const furMat = new THREE.MeshStandardMaterial({
    color: isWhite ? 0xf5f0e6 : 0xb89677,
    roughness: 0.82,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.75,
  });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), furMat);
  body.scale.set(1.2, 0.9, 0.95);
  body.position.set(0, 0.22, 0);
  body.castShadow = true;
  group.add(body);

  const head = new THREE.Group();
  head.position.set(0.22, 0.36, 0);
  group.add(head);

  const headMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 12, 10),
    furMat
  );
  head.add(headMesh);

  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.04, 0.2, 6, 8),
      furMat
    );
    ear.position.set(-0.02, 0.22, side * 0.07);
    ear.rotation.z = 0.2;
    ear.rotation.x = side * 0.15;
    head.add(ear);
  });

  const cottonTail = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 8, 8),
    tailMat
  );
  cottonTail.position.set(-0.27, 0.24, 0);
  group.add(cottonTail);

  return {
    group,
    type: "rabbit",
    head,
    phase: Math.random() * Math.PI * 2,
    baseY: 0,
  };
}

/**
 * Creates a Red Forest Fox sitting alertly near a tree trunk.
 */
function createFox(): AnimatedAnimal {
  const group = new THREE.Group();
  const orangeMat = new THREE.MeshStandardMaterial({
    color: 0xd95f24,
    roughness: 0.78,
  });
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xf7f2ea,
    roughness: 0.8,
  });

  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.22, 0.46, 8, 10),
    orangeMat
  );
  body.rotation.z = Math.PI / 2;
  body.position.set(0, 0.44, 0);
  body.castShadow = true;
  group.add(body);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), whiteMat);
  chest.position.set(0.22, 0.42, 0);
  group.add(chest);

  const legGeo = new THREE.CylinderGeometry(0.05, 0.04, 0.36, 6);
  [
    [-0.22, 0.18, 0.11],
    [-0.22, 0.18, -0.11],
    [0.22, 0.18, 0.11],
    [0.22, 0.18, -0.11],
  ].forEach(([x, y, z]) => {
    const leg = new THREE.Mesh(legGeo, orangeMat);
    leg.position.set(x, y, z);
    group.add(leg);
  });

  const head = new THREE.Group();
  head.position.set(0.32, 0.62, 0);
  group.add(head);

  const skull = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.38, 8), orangeMat);
  skull.rotation.z = -Math.PI / 2;
  skull.position.set(0.12, 0, 0);
  head.add(skull);

  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 6), orangeMat);
    ear.position.set(-0.02, 0.16, side * 0.09);
    head.add(ear);
  });

  // Bushy white-tipped tail
  const tail = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.11, 0.42, 8, 10),
    orangeMat
  );
  tail.position.set(-0.45, 0.46, 0.08);
  tail.rotation.z = 0.8;
  group.add(tail);

  const tailTip = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 8, 8),
    whiteMat
  );
  tailTip.position.set(-0.62, 0.62, 0.1);
  group.add(tailTip);

  return {
    group,
    type: "fox",
    head,
    phase: Math.random() * Math.PI * 2,
    baseY: 0,
  };
}

/**
 * Creates a vibrant animated 3D Butterfly with dual flapping wings.
 */
export function createButterfly(): AnimatedButterfly {
  const group = new THREE.Group();
  const palettes = [
    0xff9800, // Monarch orange
    0x29b6f6, // Blue Morpho
    0xffeb3b, // Golden Sulphur
    0xec407a, // Pink swallowtail
    0xab47bc, // Lavender butterfly
  ];
  const color = palettes[Math.floor(Math.random() * palettes.length)];

  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.quadraticCurveTo(0.24, 0.24, 0.3, 0.06);
  wingShape.quadraticCurveTo(0.22, -0.06, 0.24, -0.18);
  wingShape.quadraticCurveTo(0.1, -0.24, 0, -0.04);

  const wingGeo = new THREE.ShapeGeometry(wingShape, 8);
  const wingMat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.22,
    side: THREE.DoubleSide,
    roughness: 0.4,
  });

  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.022, 0.16, 4, 6),
    new THREE.MeshBasicMaterial({ color: 0x1c1c1c })
  );
  body.rotation.x = Math.PI / 2;
  group.add(body);

  const rightWing = new THREE.Mesh(wingGeo, wingMat);
  rightWing.rotation.x = Math.PI / 2;
  group.add(rightWing);

  const leftWing = new THREE.Mesh(wingGeo, wingMat);
  leftWing.rotation.x = Math.PI / 2;
  leftWing.scale.x = -1;
  group.add(leftWing);

  const side = Math.random() > 0.5 ? 1 : -1;
  const baseX = side * (3.2 + Math.random() * 6.5);
  const baseY = 1.4 + Math.random() * 2.8;
  const baseZ = -Math.random() * 95;
  group.position.set(baseX, baseY, baseZ);
  group.scale.setScalar(0.95 + Math.random() * 0.55);

  return {
    group,
    leftWing,
    rightWing,
    baseX,
    baseY,
    baseZ,
    phase: Math.random() * Math.PI * 2,
    speed: 1.5 + Math.random() * 1.4,
    radiusX: 1.2 + Math.random() * 2.0,
    radiusY: 0.45 + Math.random() * 0.65,
  };
}

/**
 * Creates a shimmering 3D Dragonfly darting near the forest bushes.
 */
export function createDragonfly(): AnimatedDragonfly {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x00acc1,
    emissive: 0x00838f,
    emissiveIntensity: 0.25,
    metalness: 0.5,
    roughness: 0.3,
  });
  const wingMat = new THREE.MeshBasicMaterial({
    color: 0xe0f7fa,
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
  });

  const tail = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.026, 0.42, 6),
    bodyMat
  );
  tail.rotation.x = Math.PI / 2;
  group.add(tail);

  const wings: THREE.Mesh[] = [];
  const wingGeo = new THREE.PlaneGeometry(0.42, 0.09);
  [
    [-0.22, 0.02, -0.05],
    [0.22, 0.02, -0.05],
    [-0.19, 0.01, 0.06],
    [0.19, 0.01, 0.06],
  ].forEach(([x, y, z]) => {
    const w = new THREE.Mesh(wingGeo, wingMat);
    w.rotation.x = -Math.PI / 2;
    w.position.set(x, y, z);
    group.add(w);
    wings.push(w);
  });

  const side = Math.random() > 0.5 ? 1 : -1;
  const baseX = side * (4.4 + Math.random() * 4.5);
  const baseY = 1.2 + Math.random() * 1.6;
  group.position.set(baseX, baseY, -Math.random() * 90);

  return {
    group,
    wings,
    baseX,
    baseY,
    phase: Math.random() * Math.PI * 2,
    speed: 2.2 + Math.random() * 1.4,
  };
}

/**
 * Creates a soaring forest bird gliding across the canopy sky.
 */
export function createBird(): AnimatedBird {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: Math.random() > 0.5 ? 0x37474f : 0x5d4037,
    roughness: 0.7,
    side: THREE.DoubleSide,
  });

  const body = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.55, 6), mat);
  body.rotation.x = Math.PI / 2;
  group.add(body);

  const wingGeo = new THREE.PlaneGeometry(0.65, 0.24);
  wingGeo.translate(0.32, 0, 0);
  const rightWing = new THREE.Mesh(wingGeo, mat);
  rightWing.rotation.x = -Math.PI / 2;
  group.add(rightWing);

  const leftWing = new THREE.Mesh(wingGeo, mat);
  leftWing.rotation.x = -Math.PI / 2;
  leftWing.scale.x = -1;
  group.add(leftWing);

  const dir = Math.random() > 0.5 ? 1 : -1;
  group.position.set(
    (Math.random() - 0.5) * 40,
    9 + Math.random() * 8,
    -20 - Math.random() * 80
  );
  group.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;

  return {
    group,
    leftWing,
    rightWing,
    speedX: dir * (4.5 + Math.random() * 4.5),
    phase: Math.random() * Math.PI * 2,
  };
}

/**
 * Builds a 24-unit-long lush Forest Chunk on both sides of the trail
 * with varied trees, undergrowth, wildflowers, rocks, and forest wildlife (NO side bamboos!).
 */
export function createForestChunk(zPos: number): ForestChunk {
  const group = new THREE.Group();
  group.position.z = zPos;
  const animals: AnimatedAnimal[] = [];

  // Populate both Left (-1) and Right (+1) sides of the 9-unit wide trail
  [-1, 1].forEach((side) => {
    // Front row of trees (just outside the cobblestone border, natural spacing)
    for (let i = 0; i < 3; i++) {
      const x = side * (6.8 + Math.random() * 4.2);
      const z = -10 + i * 8 + (Math.random() - 0.5) * 3.5;
      const scale = 0.85 + Math.random() * 0.55;
      const tree =
        Math.random() > 0.45
          ? createPineTree(scale)
          : createBroadleafTree(scale);
      tree.position.set(x, 0, z);
      tree.rotation.y = Math.random() * Math.PI * 2;
      group.add(tree);
    }

    // Deep background forest layer for rich immersive depth
    for (let i = 0; i < 4; i++) {
      const x = side * (12.5 + Math.random() * 14);
      const z = -11 + i * 6.5 + (Math.random() - 0.5) * 3;
      const scale = 1.15 + Math.random() * 0.75;
      const tree =
        Math.random() > 0.35
          ? createPineTree(scale)
          : createBroadleafTree(scale);
      tree.position.set(x, 0, z);
      tree.rotation.y = Math.random() * Math.PI * 2;
      group.add(tree);
    }

    // Undergrowth bushes & wildflowers along the grassy trail edge
    for (let i = 0; i < 3; i++) {
      const bush = createBushWithFlowers(Math.random() > 0.35);
      bush.position.set(
        side * (5.2 + Math.random() * 3.2),
        0,
        -10 + i * 7.5 + (Math.random() - 0.5) * 3
      );
      bush.scale.setScalar(0.8 + Math.random() * 0.55);
      group.add(bush);
    }

    // Mossy forest boulders
    if (Math.random() > 0.3) {
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.65 + Math.random() * 0.55, 1),
        rockMat
      );
      rock.scale.set(1.2, 0.72, 1.0);
      rock.position.set(
        side * (5.6 + Math.random() * 3.5),
        0.28,
        (Math.random() - 0.5) * 18
      );
      rock.rotation.set(Math.random(), Math.random(), Math.random());
      rock.castShadow = true;
      rock.receiveShadow = true;
      group.add(rock);
    }
  });

  // Spawn 1–2 lively forest animals per chunk in clearings beside the trail
  if (Math.random() > 0.2) {
    const side = Math.random() > 0.5 ? 1 : -1;
    const roll = Math.random();
    let animal: AnimatedAnimal;
    if (roll < 0.4) {
      animal = createDeer();
      animal.group.position.set(
        side * (6.2 + Math.random() * 3.5),
        0,
        (Math.random() - 0.5) * 16
      );
      // Face mostly toward the trail
      animal.group.rotation.y = side > 0 ? Math.PI + (Math.random() - 0.5) * 0.8 : (Math.random() - 0.5) * 0.8;
    } else if (roll < 0.75) {
      animal = createRabbit();
      animal.group.position.set(
        side * (5.1 + Math.random() * 2.0),
        0,
        (Math.random() - 0.5) * 16
      );
      animal.group.rotation.y = Math.random() * Math.PI * 2;
    } else {
      animal = createFox();
      animal.group.position.set(
        side * (5.5 + Math.random() * 2.6),
        0,
        (Math.random() - 0.5) * 16
      );
      animal.group.rotation.y = side > 0 ? Math.PI - 0.4 : 0.4;
    }
    group.add(animal.group);
    animals.push(animal);
  }

  return { group, animals, z: zPos };
}

/**
 * Builds floating glowing golden fireflies / sunlit forest dust motes.
 */
export function createFireflies(count = 90): THREE.Points {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 26;
    positions[i * 3 + 1] = 0.6 + Math.random() * 5.2;
    positions[i * 3 + 2] = -Math.random() * 95;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

  const mat = new THREE.PointsMaterial({
    color: 0xfff59d,
    size: 0.22,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  return new THREE.Points(geo, mat);
}
