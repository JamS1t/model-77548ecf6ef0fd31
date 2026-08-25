import * as THREE from 'three';

export interface DeviceRig {
  root: THREE.Group;
  body: THREE.Group;
  parts: Record<'lens' | 'core' | 'shell' | 'grip', THREE.Object3D>;
  update: (dt: number, f: number, glow: number, hover: number, t: number) => void;
}

export function createDevice(): DeviceRig {
  const R = 0.78;

  const metalDark = new THREE.MeshStandardMaterial({
    color: 0x3c4046,
    metalness: 1,
    roughness: 0.34
  });
  const metalCap = new THREE.MeshPhysicalMaterial({
    color: 0x474b53,
    metalness: 1,
    roughness: 0.28,
    clearcoat: 0.55,
    clearcoatRoughness: 0.3
  });
  const metalFlute = new THREE.MeshStandardMaterial({
    color: 0x565b64,
    metalness: 1,
    roughness: 0.46
  });
  const ventMat = new THREE.MeshStandardMaterial({
    color: 0x0c0d10,
    metalness: 0.9,
    roughness: 0.55
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: 0x1a1206,
    emissive: new THREE.Color(0xffa64f),
    emissiveIntensity: 1.1,
    metalness: 0.4,
    roughness: 0.4
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x201004,
    emissive: new THREE.Color(0xff9e3d),
    emissiveIntensity: 1.4,
    roughness: 0.35,
    side: THREE.DoubleSide
  });
  const rodMat = new THREE.MeshStandardMaterial({
    color: 0x000000,
    emissive: new THREE.Color(0xffc37e),
    emissiveIntensity: 3.2,
    roughness: 0.2
  });
  const lensMat = new THREE.MeshStandardMaterial({
    color: 0x140c04,
    emissive: new THREE.Color(0xffc37e),
    emissiveIntensity: 1.6,
    roughness: 0.15
  });
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0x110b04,
    emissive: new THREE.Color(0xffb35c),
    emissiveIntensity: 2,
    roughness: 0.3
  });
  const haloMat = new THREE.MeshStandardMaterial({
    color: 0x8b93a1,
    metalness: 1,
    roughness: 0.24,
    emissive: new THREE.Color(0xff9d3c),
    emissiveIntensity: 0.14
  });

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const latheBottom = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.001, -1.52),
      new THREE.Vector2(0.30, -1.52),
      new THREE.Vector2(0.58, -1.47),
      new THREE.Vector2(0.71, -1.36),
      new THREE.Vector2(0.762, -1.19),
      new THREE.Vector2(0.785, -1.02)
    ],
    96
  );
  const capBot = new THREE.Mesh(latheBottom, metalDark);
  const gBot = new THREE.Group();
  gBot.add(capBot);
  body.add(gBot);

  const ventGeo = new THREE.BoxGeometry(0.014, 0.1, 0.035);
  const vents = new THREE.InstancedMesh(ventGeo, ventMat, 16);
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const eu = new THREE.Euler();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    eu.set(0, -a, 0);
    q.setFromEuler(eu);
    m4.compose(new THREE.Vector3(Math.cos(a) * (R - 0.002), -1.27, Math.sin(a) * (R - 0.002)), q, new THREE.Vector3(1, 1, 1));
    vents.setMatrixAt(i, m4);
  }
  gBot.add(vents);

  const latheTop = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.785, 1.02),
      new THREE.Vector2(0.772, 1.15),
      new THREE.Vector2(0.70, 1.28),
      new THREE.Vector2(0.55, 1.375),
      new THREE.Vector2(0.36, 1.425),
      new THREE.Vector2(0.315, 1.47),
      new THREE.Vector2(0.33, 1.525),
      new THREE.Vector2(0.295, 1.55)
    ],
    96
  );
  const capTop = new THREE.Mesh(latheTop, metalCap);
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.262, 48), lensMat);
  lens.rotation.x = -Math.PI / 2;
  lens.position.y = 1.548;
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 12), ledMat);
  led.position.set(Math.cos(0.65) * 0.545, 1.402, Math.sin(0.65) * 0.545);
  const gTop = new THREE.Group();
  gTop.add(capTop, lens, led);
  body.add(gTop);

  const shellPanels: THREE.Mesh[] = [];
  const gap = 0.17;
  const seg = Math.PI / 2 - gap;
  const shellMat = new THREE.MeshPhysicalMaterial({
    color: 0x3a3e46,
    metalness: 1,
    roughness: 0.31,
    clearcoat: 0.5,
    clearcoatRoughness: 0.28,
    side: THREE.DoubleSide
  });
  for (let i = 0; i < 4; i++) {
    const start = (i / 4) * Math.PI * 2 + gap / 2;
    const geo = new THREE.CylinderGeometry(R, R, 2.06, 48, 1, true, start, seg);
    const p = new THREE.Mesh(geo, shellMat);
    p.userData.dir = new THREE.Vector3(Math.cos(start + seg / 2), 0, Math.sin(start + seg / 2));
    p.userData.a = i;
    shellPanels.push(p);
    body.add(p);
  }

  const fluteCount = 54;
  const flutes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.052, 0.36, 0.07), metalFlute, fluteCount);
  for (let i = 0; i < fluteCount; i++) {
    const a = (i / fluteCount) * Math.PI * 2;
    eu.set(0, -a, 0);
    q.setFromEuler(eu);
    m4.compose(new THREE.Vector3(Math.cos(a) * (R + 0.012), -0.62, Math.sin(a) * (R + 0.012)), q, new THREE.Vector3(1, 1, 1));
    flutes.setMatrixAt(i, m4);
  }
  body.add(flutes);

  const ringGeo = new THREE.TorusGeometry(R + 0.014, 0.02, 12, 96);
  const ringTop = new THREE.Mesh(ringGeo, accentMat);
  ringTop.rotation.x = Math.PI / 2;
  ringTop.position.y = 1.035;
  const ringBot = new THREE.Mesh(ringGeo, accentMat);
  ringBot.rotation.x = Math.PI / 2;
  ringBot.position.y = -1.035;
  gTop.add(ringTop);
  gBot.add(ringBot);

  const coreGroup = new THREE.Group();
  const coreOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 1.86, 48, 1, true), coreMat);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 2.0, 32), rodMat);
  coreGroup.add(coreOuter, rod);
  const coilGeo = new THREE.TorusGeometry(0.295, 0.013, 8, 64);
  const coils: THREE.Mesh[] = [];
  for (let i = -2; i <= 2; i++) {
    const c = new THREE.Mesh(coilGeo, accentMat);
    c.rotation.x = Math.PI / 2;
    c.position.y = i * 0.33;
    coils.push(c);
    coreGroup.add(c);
  }
  const coreLight = new THREE.PointLight(0xffa64d, 3, 8, 2);
  coreLight.position.y = 0;
  coreGroup.add(coreLight);
  body.add(coreGroup);

  const haloGroup = new THREE.Group();
  const halo1 = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.0075, 8, 128), haloMat);
  const halo2 = new THREE.Mesh(new THREE.TorusGeometry(1.88, 0.005, 8, 128), haloMat);
  halo1.rotation.x = 1.32;
  halo2.rotation.x = 1.12;
  halo2.rotation.y = 0.5;
  haloGroup.add(halo1, halo2);
  root.add(haloGroup);

  const baseCoreY = 0;

  function update(dt: number, f: number, glow: number, hover: number, t: number) {
    const e = Math.max(0, Math.min(1, f));
    for (const p of shellPanels) {
      const dir = p.userData.dir as THREE.Vector3;
      const d = e * 1.12;
      p.position.set(dir.x * d, 0, dir.z * d);
      p.rotation.y = (p.userData.a % 2 === 0 ? 1 : -1) * e * 0.28;
    }
    gTop.position.y = e * 1.78;
    gBot.position.y = -e * 1.34;
    flutes.position.y = -e * 0.85;
    const gs = 1 + e * 0.16;
    flutes.scale.set(gs, 1, gs);

    coreGroup.position.y = baseCoreY + e * 0.5;
    coreGroup.scale.setScalar(1 + e * 0.1);
    haloGroup.scale.setScalar(1 + e * 0.55);

    halo1.rotation.z += dt * 0.22;
    halo2.rotation.z -= dt * 0.16;

    const g = glow + hover * 0.7;
    coreMat.emissiveIntensity = 0.75 + g * 1.15;
    rodMat.emissiveIntensity = 1.5 + g * 1.7 + hover * 1.1;
    lensMat.emissiveIntensity = 1.0 + g * 1.3;
    accentMat.emissiveIntensity = 0.5 + g * 0.9;
    ledMat.emissiveIntensity = (Math.sin(t * 2.3) > 0.55 ? 2.6 : 0.3) + g * 0.6;
    haloMat.emissiveIntensity = 0.08 + g * 0.18;
    coreLight.intensity = 1.2 + g * 5 + hover * 2;

    body.position.y = Math.sin(t * 0.72) * 0.035;
    body.rotation.z = Math.sin(t * 0.47) * 0.011;
  }

  return {
    root,
    body,
    parts: { lens, core: rod, shell: shellPanels[0], grip: flutes },
    update
  };
}
