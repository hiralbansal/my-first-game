import * as THREE from "three";

export interface PandaRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  tail: THREE.Mesh;
  bambooStaff: THREE.Group;
  shadow: THREE.Mesh;
}

/**
 * Builds a stylized 3D Panda in the lightest shade of pastel ice-blue (#E4F4FF)
 * holding a realistic segmented green bamboo stalk at a natural diagonal slant in its right paw.
 */
export function buildPanda(): PandaRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Lightest shade of blue for the panda's main fur
  const lightBlueFur = new THREE.MeshStandardMaterial({
    color: 0xe3f3ff, // Ultra-light pastel ice blue
    roughness: 0.72,
    metalness: 0.04,
  });

  // Slightly softer/brighter ice-blue for belly & snout highlights
  const paleIceBlue = new THREE.MeshStandardMaterial({
    color: 0xf0f9ff,
    roughness: 0.68,
    metalness: 0.02,
  });

  // Classic panda dark charcoal-navy markings for ears, shoulder band, limbs & eye patches
  const darkFur = new THREE.MeshStandardMaterial({
    color: 0x1b2330,
    roughness: 0.75,
    metalness: 0.06,
  });

  // Glossy black for eyes and nose
  const glossyBlack = new THREE.MeshStandardMaterial({
    color: 0x0b0e14,
    roughness: 0.12,
    metalness: 0.25,
  });

  const eyeHighlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const padMat = new THREE.MeshStandardMaterial({
    color: 0xb9dcfa,
    roughness: 0.6,
  });

  // ---- TORSO ----
  const torsoGeo = new THREE.SphereGeometry(0.62, 24, 20);
  torsoGeo.scale(1.02, 1.12, 0.94);
  const torso = new THREE.Mesh(torsoGeo, lightBlueFur);
  torso.position.set(0, 1.12, 0);
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyGroup.add(torso);

  // Soft pale ice-blue belly patch
  const bellyGeo = new THREE.SphereGeometry(0.46, 20, 16);
  bellyGeo.scale(0.95, 1.0, 0.65);
  const belly = new THREE.Mesh(bellyGeo, paleIceBlue);
  belly.position.set(0, 1.05, -0.34);
  bodyGroup.add(belly);

  // Dark shoulder band (classic panda saddle across upper chest & back)
  const saddleGeo = new THREE.TorusGeometry(0.55, 0.16, 12, 24);
  saddleGeo.scale(1.06, 0.92, 0.95);
  const saddle = new THREE.Mesh(saddleGeo, darkFur);
  saddle.rotation.x = Math.PI / 2;
  saddle.position.set(0, 1.46, 0);
  saddle.castShadow = true;
  bodyGroup.add(saddle);

  // Cute round ice-blue tail on the back (visible from chase camera!)
  const tail = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 16, 14),
    paleIceBlue
  );
  tail.position.set(0, 0.88, 0.56);
  tail.castShadow = true;
  bodyGroup.add(tail);

  // ---- HEAD ----
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.98, -0.04);
  bodyGroup.add(headGroup);

  const headGeo = new THREE.SphereGeometry(0.52, 26, 22);
  headGeo.scale(1.08, 0.96, 1.0);
  const head = new THREE.Mesh(headGeo, lightBlueFur);
  head.castShadow = true;
  head.receiveShadow = true;
  headGroup.add(head);

  // Round dark ears
  const earGeo = new THREE.SphereGeometry(0.19, 16, 14);
  earGeo.scale(1.0, 1.0, 0.72);
  const leftEar = new THREE.Mesh(earGeo, darkFur);
  leftEar.position.set(-0.42, 0.4, 0.04);
  leftEar.castShadow = true;
  headGroup.add(leftEar);

  const rightEar = new THREE.Mesh(earGeo, darkFur);
  rightEar.position.set(0.42, 0.4, 0.04);
  rightEar.castShadow = true;
  headGroup.add(rightEar);

  // Snout & nose (facing -Z, forward down the track)
  const snoutGeo = new THREE.SphereGeometry(0.2, 16, 14);
  snoutGeo.scale(1.15, 0.85, 0.85);
  const snout = new THREE.Mesh(snoutGeo, paleIceBlue);
  snout.position.set(0, -0.08, -0.44);
  headGroup.add(snout);

  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 12, 10),
    glossyBlack
  );
  nose.scale.set(1.25, 0.85, 0.8);
  nose.position.set(0, -0.02, -0.58);
  headGroup.add(nose);

  // Eye patches + expressive glossy eyes
  const patchGeo = new THREE.SphereGeometry(0.145, 14, 12);
  patchGeo.scale(1.0, 1.22, 0.5);
  [-1, 1].forEach((side) => {
    const patch = new THREE.Mesh(patchGeo, darkFur);
    patch.position.set(side * 0.21, 0.08, -0.43);
    patch.rotation.z = side * 0.22;
    headGroup.add(patch);

    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 12, 10),
      glossyBlack
    );
    eye.position.set(side * 0.21, 0.1, -0.49);
    headGroup.add(eye);

    const glint = new THREE.Mesh(
      new THREE.SphereGeometry(0.02, 8, 8),
      eyeHighlightMat
    );
    glint.position.set(side * 0.23, 0.12, -0.53);
    headGroup.add(glint);
  });

  // ---- LEFT ARM ----
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.62, 1.44, -0.02);
  bodyGroup.add(leftArm);

  const armUpperGeo = new THREE.CapsuleGeometry(0.155, 0.38, 10, 14);
  const leftArmMesh = new THREE.Mesh(armUpperGeo, darkFur);
  leftArmMesh.position.set(-0.04, -0.22, 0);
  leftArmMesh.rotation.z = -0.18;
  leftArmMesh.castShadow = true;
  leftArm.add(leftArmMesh);

  const leftPaw = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 14, 12),
    darkFur
  );
  leftPaw.position.set(-0.09, -0.44, -0.04);
  leftArm.add(leftPaw);

  // ---- RIGHT ARM + SLANTED BAMBOO STICK ----
  const rightArm = new THREE.Group();
  rightArm.position.set(0.62, 1.44, -0.02);
  bodyGroup.add(rightArm);

  const rightArmMesh = new THREE.Mesh(armUpperGeo, darkFur);
  rightArmMesh.position.set(0.06, -0.2, -0.06);
  rightArmMesh.rotation.z = 0.28;
  rightArmMesh.rotation.x = 0.32;
  rightArmMesh.castShadow = true;
  rightArm.add(rightArmMesh);

  const rightPaw = new THREE.Mesh(
    new THREE.SphereGeometry(0.165, 14, 12),
    darkFur
  );
  rightPaw.position.set(0.14, -0.4, -0.15);
  rightPaw.castShadow = true;
  rightArm.add(rightPaw);

  // ---- BAMBOO STALK HELD AT A SLANT IN RIGHT PAW ----
  const bambooStaff = new THREE.Group();
  // Positioned right inside the right paw grip
  bambooStaff.position.set(0.16, -0.4, -0.16);
  // Slanted diagonally outward & upward-forward like a carried bamboo stick
  bambooStaff.rotation.set(0.32, 0.14, -0.58);
  rightArm.add(bambooStaff);

  const bambooGreenMat = new THREE.MeshStandardMaterial({
    color: 0x4caf50,
    roughness: 0.42,
    metalness: 0.06,
  });
  const bambooDarkGreenMat = new THREE.MeshStandardMaterial({
    color: 0x388e3c,
    roughness: 0.45,
    metalness: 0.05,
  });
  const bambooRingMat = new THREE.MeshStandardMaterial({
    color: 0xc5e1a5,
    roughness: 0.55,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x66bb6a,
    roughness: 0.45,
    side: THREE.DoubleSide,
  });

  // 5 segmented bamboo internodes (bottom extends slightly below paw, top extends well above shoulder)
  const segCount = 5;
  const segLen = 0.42;
  const startY = -0.58;
  for (let i = 0; i < segCount; i++) {
    const rBottom = 0.064 - i * 0.004;
    const rTop = 0.06 - i * 0.004;
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(rTop, rBottom, segLen, 12),
      i % 2 === 0 ? bambooGreenMat : bambooDarkGreenMat
    );
    seg.position.y = startY + i * segLen + segLen * 0.5;
    seg.castShadow = true;
    bambooStaff.add(seg);

    // Distinct pale bamboo node ring between segments
    if (i > 0) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(rBottom + 0.005, 0.014, 8, 14),
        bambooRingMat
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = startY + i * segLen;
      bambooStaff.add(ring);
    }
  }

  // Fresh green bamboo leaves sprouting near the top nodes (adds awesome silhouette!)
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.08, 0.18, 0, 0.42);
  leafShape.quadraticCurveTo(-0.08, 0.18, 0, 0);
  const leafGeo = new THREE.ShapeGeometry(leafShape, 8);

  const leafConfigs = [
    { y: startY + segLen * 3.95, rz: -0.75, ry: 0.2, rx: 0.25, s: 1.0 },
    { y: startY + segLen * 4.05, rz: 0.85, ry: -0.35, rx: -0.15, s: 0.9 },
    { y: startY + segLen * 4.75, rz: -0.55, ry: 0.6, rx: 0.1, s: 1.1 },
    { y: startY + segLen * 4.85, rz: 0.65, ry: -0.5, rx: 0.3, s: 0.95 },
    { y: startY + segLen * 4.95, rz: -0.15, ry: 1.1, rx: -0.35, s: 0.85 },
  ];

  leafConfigs.forEach((cfg) => {
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.set(0, cfg.y, 0);
    leaf.rotation.set(cfg.rx, cfg.ry, cfg.rz);
    leaf.scale.setScalar(cfg.s);
    leaf.castShadow = true;
    bambooStaff.add(leaf);
  });

  // ---- LEGS ----
  const legGeo = new THREE.CapsuleGeometry(0.18, 0.28, 10, 14);
  const footGeo = new THREE.SphereGeometry(0.19, 14, 12);
  footGeo.scale(1.0, 0.72, 1.25);

  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.3, 0.56, 0);
  bodyGroup.add(leftLeg);

  const leftLegMesh = new THREE.Mesh(legGeo, darkFur);
  leftLegMesh.position.set(0, -0.22, 0);
  leftLegMesh.castShadow = true;
  leftLeg.add(leftLegMesh);

  const leftFoot = new THREE.Mesh(footGeo, darkFur);
  leftFoot.position.set(0, -0.44, -0.04);
  leftFoot.castShadow = true;
  leftLeg.add(leftFoot);

  const leftPad = new THREE.Mesh(
    new THREE.CircleGeometry(0.11, 12),
    padMat
  );
  leftPad.position.set(0, -0.44, 0.18);
  leftLeg.add(leftPad);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.3, 0.56, 0);
  bodyGroup.add(rightLeg);

  const rightLegMesh = new THREE.Mesh(legGeo, darkFur);
  rightLegMesh.position.set(0, -0.22, 0);
  rightLegMesh.castShadow = true;
  rightLeg.add(rightLegMesh);

  const rightFoot = new THREE.Mesh(footGeo, darkFur);
  rightFoot.position.set(0, -0.44, -0.04);
  rightFoot.castShadow = true;
  rightLeg.add(rightFoot);

  const rightPad = new THREE.Mesh(
    new THREE.CircleGeometry(0.11, 12),
    padMat
  );
  rightPad.position.set(0, -0.44, 0.18);
  rightLeg.add(rightPad);

  // Soft contact shadow directly underneath panda on the trail
  const shadowGeo = new THREE.CircleGeometry(0.76, 24);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x0b1610,
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  });
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  return {
    root,
    bodyGroup,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    tail,
    bambooStaff,
    shadow,
  };
}
