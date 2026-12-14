/**
 * AircraftModels3D.ts
 * SKYWARD SOVEREIGN: THE APEX SQUADRON — E-Studios (Enes Öztürk)
 * Prosedürel 3–12+ parçalı kompozit Three.js modelleri:
 * - E-16 Viper, E-15 Strike Eagle, E-22 Sovereign Raptor
 * - Anatolia-Kartal Hava Üssü Hangarı (teknisyenler, mühimmat arabası, pistten kalkan jet)
 * - TCG Anadolu-Kartal Uçak Gemisi, SAM Bataryaları, Baraj Kompleksi, Demir Kartal Uçan Kale
 * - 5 Bölge 3D Arazi & Bulut katmanları
 */

import * as THREE from 'three';
import { AircraftId, AIRCRAFT_SPECS } from './FlightAcademy_SaveSystem';
import { RegionId, RegionInfo } from './EnemyAceAI_MissionManager';
import { terrainHeightAt } from './AviationAudio_Weather';

export interface JetMeshRig {
  root: THREE.Group;
  canopyMesh: THREE.Mesh;
  afterburnerCones: THREE.Mesh[];
  vaporCone: THREE.Mesh;
  gearGroup: THREE.Group;
  tailhook: THREE.Mesh;
  flaps: THREE.Mesh[];
}

function createAircraftPanelTexture(baseHex: string, stripeHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Panel lines & rivets
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
  }

  // Tactical squadron stripe
  ctx.fillStyle = stripeHex;
  ctx.fillRect(0, 232, 512, 22);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(0, 254, 512, 6);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function buildJetModel(
  aircraftId: AircraftId,
  isEnemy = false,
  customTint?: number
): JetMeshRig {
  const spec = AIRCRAFT_SPECS[aircraftId];
  const root = new THREE.Group();

  const baseColor = isEnemy
    ? customTint ?? 0x475569
    : spec.baseColorHex;
  const accentColor = isEnemy ? 0xdc2626 : spec.accentColorHex;

  const hullTex = createAircraftPanelTexture(
    '#' + new THREE.Color(baseColor).getHexString(),
    '#' + new THREE.Color(accentColor).getHexString()
  );

  const hullMat = new THREE.MeshStandardMaterial({
    map: hullTex,
    roughness: aircraftId === 'E-22' ? 0.62 : 0.38,
    metalness: aircraftId === 'E-22' ? 0.55 : 0.72,
  });

  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.3,
    metalness: 0.88,
  });

  const canopyMat = new THREE.MeshPhysicalMaterial({
    color: aircraftId === 'E-22' ? 0xd97706 : 0x38bdf8,
    roughness: 0.08,
    metalness: 0.15,
    transparent: true,
    opacity: 0.72,
    clearcoat: 1.0,
  });

  // 1. Primary Fuselage
  const fuselageLen = aircraftId === 'E-16' ? 14.5 : aircraftId === 'E-15' ? 18.2 : 17.8;
  const fuselageGeo = new THREE.CylinderGeometry(0.68, 0.92, fuselageLen * 0.72, 12);
  fuselageGeo.rotateX(Math.PI / 2);
  const fuselage = new THREE.Mesh(fuselageGeo, hullMat);
  fuselage.scale.set(1.28, 0.78, 1);
  fuselage.castShadow = true;
  fuselage.receiveShadow = true;
  root.add(fuselage);

  // 2. Nose Cone (Radome)
  const noseGeo = new THREE.ConeGeometry(0.68, 4.4, 12);
  noseGeo.rotateX(-Math.PI / 2);
  const nose = new THREE.Mesh(noseGeo, darkMetalMat);
  nose.scale.set(1.22, 0.76, 1);
  nose.position.set(0, -0.05, -fuselageLen * 0.36 - 2.1);
  nose.castShadow = true;
  root.add(nose);

  // 3. Bubble Canopy
  const canopyGeo = new THREE.SphereGeometry(0.62, 16, 12);
  const canopy = new THREE.Mesh(canopyGeo, canopyMat);
  canopy.scale.set(0.85, 0.72, 3.1);
  canopy.position.set(0, 0.62, -fuselageLen * 0.2);
  root.add(canopy);

  // 4. Main Swept Wings (Extruded aerodynamic planform)
  const wingShape = new THREE.Shape();
  if (aircraftId === 'E-22') {
    // Diamond-delta stealth wings
    wingShape.moveTo(0.8, -2.5);
    wingShape.lineTo(6.6, 1.4);
    wingShape.lineTo(6.6, 3.1);
    wingShape.lineTo(1.2, 4.2);
    wingShape.lineTo(0.8, 4.2);
  } else if (aircraftId === 'E-15') {
    wingShape.moveTo(0.9, -2.2);
    wingShape.lineTo(6.5, 1.2);
    wingShape.lineTo(6.5, 3.0);
    wingShape.lineTo(1.0, 3.4);
  } else {
    wingShape.moveTo(0.75, -1.8);
    wingShape.lineTo(4.9, 1.3);
    wingShape.lineTo(4.9, 2.55);
    wingShape.lineTo(0.8, 2.9);
  }
  wingShape.closePath();

  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  wingGeo.rotateX(Math.PI / 2);

  const rightWing = new THREE.Mesh(wingGeo, hullMat);
  rightWing.position.set(0, 0.06, 0.5);
  rightWing.castShadow = true;
  rightWing.receiveShadow = true;
  root.add(rightWing);

  const leftWing = new THREE.Mesh(wingGeo, hullMat);
  leftWing.scale.x = -1;
  leftWing.position.set(0, 0.06, 0.5);
  leftWing.castShadow = true;
  leftWing.receiveShadow = true;
  root.add(leftWing);

  // 5. Horizontal Stabilators
  const stabGeo = new THREE.BoxGeometry(2.4, 0.09, 1.6);
  const rightStab = new THREE.Mesh(stabGeo, hullMat);
  rightStab.position.set(1.75, 0.0, fuselageLen * 0.34);
  rightStab.rotation.y = -0.35;
  root.add(rightStab);

  const leftStab = new THREE.Mesh(stabGeo, hullMat);
  leftStab.position.set(-1.75, 0.0, fuselageLen * 0.34);
  leftStab.rotation.y = 0.35;
  root.add(leftStab);

  // 6. Vertical Tail Fins (Single on E-16, Twin canted on E-15 / E-22)
  const finGeo = new THREE.BoxGeometry(0.11, 2.35, 2.1);
  if (spec.twinEngine) {
    const finR = new THREE.Mesh(finGeo, hullMat);
    finR.position.set(1.15, 1.2, fuselageLen * 0.32);
    finR.rotation.z = aircraftId === 'E-22' ? -0.36 : -0.1;
    finR.rotation.x = 0.25;
    root.add(finR);

    const finL = new THREE.Mesh(finGeo, hullMat);
    finL.position.set(-1.15, 1.2, fuselageLen * 0.32);
    finL.rotation.z = aircraftId === 'E-22' ? 0.36 : 0.1;
    finL.rotation.x = 0.25;
    root.add(finL);
  } else {
    const fin = new THREE.Mesh(finGeo, hullMat);
    fin.position.set(0, 1.35, fuselageLen * 0.33);
    fin.rotation.x = 0.24;
    root.add(fin);
  }

  // 7. Air Intakes
  const intakeGeo = new THREE.BoxGeometry(0.65, 0.55, 3.2);
  if (spec.twinEngine) {
    const intR = new THREE.Mesh(intakeGeo, darkMetalMat);
    intR.position.set(0.95, -0.25, -1.8);
    root.add(intR);
    const intL = new THREE.Mesh(intakeGeo, darkMetalMat);
    intL.position.set(-0.95, -0.25, -1.8);
    root.add(intL);
  } else {
    const intC = new THREE.Mesh(intakeGeo, darkMetalMat);
    intC.position.set(0, -0.58, -2.0);
    root.add(intC);
  }

  // 8. Exhaust Nozzles & Afterburner Plume Cones
  const afterburnerCones: THREE.Mesh[] = [];
  const nozzleGeo = new THREE.CylinderGeometry(0.45, 0.38, 1.1, 12);
  nozzleGeo.rotateX(Math.PI / 2);

  const abMat = new THREE.MeshBasicMaterial({
    color: 0xff8c1a,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const abGeo = new THREE.ConeGeometry(0.42, 4.6, 12);
  abGeo.rotateX(Math.PI / 2);

  const offsetsX = spec.twinEngine ? [-0.68, 0.68] : [0];
  for (const ox of offsetsX) {
    const nozzle = new THREE.Mesh(nozzleGeo, darkMetalMat);
    nozzle.position.set(ox, 0, fuselageLen * 0.38);
    root.add(nozzle);

    const plume = new THREE.Mesh(abGeo, abMat.clone());
    plume.position.set(ox, 0, fuselageLen * 0.38 + 2.5);
    plume.visible = false;
    root.add(plume);
    afterburnerCones.push(plume);
  }

  // 9. Flaps
  const flaps: THREE.Mesh[] = [];
  const flapGeo = new THREE.BoxGeometry(2.1, 0.08, 0.55);
  const flapR = new THREE.Mesh(flapGeo, darkMetalMat);
  flapR.position.set(2.4, 0.02, 3.2);
  root.add(flapR);
  flaps.push(flapR);
  const flapL = new THREE.Mesh(flapGeo, darkMetalMat);
  flapL.position.set(-2.4, 0.02, 3.2);
  root.add(flapL);
  flaps.push(flapL);

  // 10. Landing Gear Group
  const gearGroup = new THREE.Group();
  const strutGeo = new THREE.CylinderGeometry(0.06, 0.06, 1.35, 8);
  const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.18, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.88, metalness: 0.1 });

  const gearOffsets: [number, number, number][] = [
    [0, -0.95, -3.5],
    [-1.4, -0.95, 1.6],
    [1.4, -0.95, 1.6],
  ];
  for (const [gx, gy, gz] of gearOffsets) {
    const strut = new THREE.Mesh(strutGeo, darkMetalMat);
    strut.position.set(gx, gy, gz);
    gearGroup.add(strut);
    const wheel = new THREE.Mesh(wheelGeo, tireMat);
    wheel.position.set(gx, gy - 0.65, gz);
    gearGroup.add(wheel);
  }
  root.add(gearGroup);

  // 11. Carrier Tailhook
  const hookGeo = new THREE.BoxGeometry(0.09, 0.09, 2.2);
  const tailhook = new THREE.Mesh(hookGeo, darkMetalMat);
  tailhook.position.set(0, -0.45, fuselageLen * 0.34);
  root.add(tailhook);

  // 12. Supersonic Prandtl-Glauert Vapor Cone
  const vaporGeo = new THREE.ConeGeometry(4.2, 6.5, 24, 1, true);
  vaporGeo.rotateX(-Math.PI / 2);
  const vaporMat = new THREE.MeshBasicMaterial({
    color: 0xe2e8f0,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const vaporCone = new THREE.Mesh(vaporGeo, vaporMat);
  vaporCone.position.set(0, 0, 1.2);
  root.add(vaporCone);

  return {
    root,
    canopyMesh: canopy,
    afterburnerCones,
    vaporCone,
    gearGroup,
    tailhook,
    flaps,
  };
}

/**
 * Anatolia-Kartal Hava Üssü Hangar Sahnesi (Ana Menü)
 */
export function buildAnatoliaHangarScene(selectedAircraft: AircraftId): {
  group: THREE.Group;
  heroJet: JetMeshRig;
  takeoffJet: JetMeshRig;
  technicians: THREE.Group[];
  dispose: () => void;
} {
  const group = new THREE.Group();

  // Hangar Floor (polished concrete with tactical yellow markings)
  const floorCanvas = document.createElement('canvas');
  floorCanvas.width = 512;
  floorCanvas.height = 512;
  const fctx = floorCanvas.getContext('2d')!;
  fctx.fillStyle = '#1f2937';
  fctx.fillRect(0, 0, 512, 512);
  fctx.strokeStyle = 'rgba(245, 158, 11, 0.6)';
  fctx.lineWidth = 6;
  fctx.strokeRect(20, 20, 472, 472);
  fctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  fctx.lineWidth = 2;
  for (let i = 0; i < 512; i += 64) {
    fctx.beginPath();
    fctx.moveTo(i, 0);
    fctx.lineTo(i, 512);
    fctx.stroke();
    fctx.beginPath();
    fctx.moveTo(0, i);
    fctx.lineTo(512, i);
    fctx.stroke();
  }
  const floorTex = new THREE.CanvasTexture(floorCanvas);
  floorTex.colorSpace = THREE.SRGBColorSpace;
  floorTex.repeat.set(6, 6);
  floorTex.wrapS = THREE.RepeatWrapping;
  floorTex.wrapT = THREE.RepeatWrapping;

  const apron = new THREE.Mesh(
    new THREE.PlaneGeometry(340, 340),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.55, metalness: 0.25 })
  );
  apron.rotation.x = -Math.PI / 2;
  apron.receiveShadow = true;
  group.add(apron);

  // Hangar Arch Steel Truss Columns & Roof (open front facing runway & mountains)
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.78 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65, metalness: 0.5 });

  for (const x of [-15, 15]) {
    for (const z of [-12, 0, 12]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.9, 10, 0.9), steelMat);
      col.position.set(x, 5, z);
      col.castShadow = true;
      group.add(col);
    }
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(32, 0.6, 28), roofMat);
  roof.position.set(0, 10.2, 0);
  roof.castShadow = true;
  group.add(roof);

  // Distant Runway Strip
  const runway = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 650),
    new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 })
  );
  runway.rotation.x = -Math.PI / 2;
  runway.position.set(48, 0.04, -180);
  group.add(runway);

  // Sunrise Toros Mountains Backdrop
  const mtnGeo = new THREE.PlaneGeometry(1600, 1600, 64, 64);
  mtnGeo.rotateX(-Math.PI / 2);
  const posAttr = mtnGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i) - 520;
    const dist = Math.hypot(vx, vz);
    const mask = THREE.MathUtils.smoothstep(dist, 240, 560);
    const h =
      mask *
      (Math.abs(Math.sin(vx * 0.012) * Math.cos(vz * 0.01)) * 120 +
        Math.abs(Math.sin(vx * 0.028)) * 45);
    posAttr.setY(i, h - 0.5);
  }
  mtnGeo.computeVertexNormals();
  const mtnMesh = new THREE.Mesh(
    mtnGeo,
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.92, metalness: 0.05 })
  );
  mtnMesh.position.set(0, 0, -450);
  group.add(mtnMesh);

  // Hero Jet in Hangar
  const heroJet = buildJetModel(selectedAircraft, false);
  heroJet.root.position.set(0, 1.75, 0);
  heroJet.root.rotation.y = Math.PI * 0.14;
  group.add(heroJet.root);

  // Ordnance Cart beside Hero Jet
  const cartGroup = new THREE.Group();
  const cartBody = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.55, 1.2),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.45, metalness: 0.5 })
  );
  cartBody.position.y = 0.55;
  cartGroup.add(cartBody);
  const missileOnCart = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 2.8, 10),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.6 })
  );
  missileOnCart.rotation.z = Math.PI / 2;
  missileOnCart.position.y = 0.98;
  cartGroup.add(missileOnCart);
  cartGroup.position.set(-4.2, 0, -1.5);
  cartGroup.rotation.y = 0.4;
  group.add(cartGroup);

  // 2 Ground Maintenance Technicians
  const technicians: THREE.Group[] = [];
  const techPositions: [number, number, number][] = [
    [-3.1, 0, -2.5],
    [3.5, 0, 1.8],
  ];
  for (const [tx, ty, tz] of techPositions) {
    const tech = new THREE.Group();
    const suitMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.75 });
    const vestMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.6 });
    const headMat = new THREE.MeshStandardMaterial({ color: 0xd6b49c, roughness: 0.7 });

    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.85, 0.25), suitMat);
    legs.position.y = 0.42;
    tech.add(legs);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.65, 0.28), vestMat);
    torso.position.y = 1.15;
    tech.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), headMat);
    head.position.y = 1.64;
    tech.add(head);

    tech.position.set(tx, ty, tz);
    tech.lookAt(0, 0.8, 0);
    group.add(tech);
    technicians.push(tech);
  }

  // Background Takeoff Jet on Runway
  const takeoffJet = buildJetModel('E-15', false);
  takeoffJet.root.position.set(48, 2.0, -40);
  takeoffJet.afterburnerCones.forEach((c) => (c.visible = true));
  group.add(takeoffJet.root);

  return {
    group,
    heroJet,
    takeoffJet,
    technicians,
    dispose: () => {
      floorTex.dispose();
    },
  };
}

/**
 * 5 Bölge için 3D Arazi ve Çevre Nesneleri Oluşturucu
 */
export function buildRegionEnvironment(region: RegionInfo): {
  group: THREE.Group;
  carrierMesh: THREE.Group | null;
  dispose: () => void;
} {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];

  // Terrain / Sea Mesh
  const size = 36000;
  const segs = 128;
  const terrainGeo = new THREE.PlaneGeometry(size, size, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);

  const pos = terrainGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vz = pos.getZ(i);
    const h = terrainHeightAt(vx, vz, region.id);
    pos.setY(i, h);

    if (region.id === 2) {
      c.setHex(h <= 1 ? 0x0c4a6e : 0x64748b);
    } else if (region.id === 1) {
      if (h < 10) c.setHex(0x3f4a3c);
      else if (h < 350) c.setHex(0x6b5b4b);
      else c.setHex(0x94a3b8);
    } else if (region.id === 3) {
      c.setHex(h < 40 ? 0x334155 : 0x78716c);
    } else if (region.id === 4) {
      c.setHex(0x1e293b);
    } else {
      c.setHex(h > 650 ? 0xe2e8f0 : 0x475569);
    }
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();
  disposables.push(terrainGeo);

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: region.id === 2 ? 0.25 : 0.9,
    metalness: region.id === 2 ? 0.45 : 0.06,
  });
  disposables.push(terrainMat);

  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // Anatolia-Kartal Runway in Region 1
  if (region.id === 1) {
    const rwGeo = new THREE.PlaneGeometry(55, 2200);
    const rwMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });
    const rw = new THREE.Mesh(rwGeo, rwMat);
    rw.rotation.x = -Math.PI / 2;
    rw.position.set(0, 0.35, -350);
    group.add(rw);
    disposables.push(rwGeo, rwMat);
  }

  // Volumetric-look Cloud Layer (InstancedMesh)
  const cloudGeo = new THREE.IcosahedronGeometry(180, 1);
  const cloudMat = new THREE.MeshStandardMaterial({
    color: region.id === 4 ? 0x1e293b : 0xf1f5f9,
    roughness: 0.95,
    transparent: true,
    opacity: region.id === 4 ? 0.68 : 0.52,
  });
  const cloudCount = 55;
  const clouds = new THREE.InstancedMesh(cloudGeo, cloudMat, cloudCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < cloudCount; i++) {
    dummy.position.set(
      (Math.random() - 0.5) * 24000,
      2100 + Math.random() * 1400,
      -Math.random() * 18000 + 3000
    );
    dummy.scale.set(2.5 + Math.random() * 3, 0.55 + Math.random() * 0.4, 2 + Math.random() * 2.5);
    dummy.updateMatrix();
    clouds.setMatrixAt(i, dummy.matrix);
  }
  clouds.computeBoundingSphere();
  group.add(clouds);
  disposables.push(cloudGeo, cloudMat);

  // Aircraft Carrier in Region 2
  let carrierMesh: THREE.Group | null = null;
  if (region.id === 2) {
    carrierMesh = buildAircraftCarrierModel();
    group.add(carrierMesh);
  }

  return {
    group,
    carrierMesh,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

export function buildAircraftCarrierModel(): THREE.Group {
  const carrier = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65, metalness: 0.4 });
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78, metalness: 0.2 });
  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });

  // Lower hull
  const hull = new THREE.Mesh(new THREE.BoxGeometry(38, 17, 250), hullMat);
  hull.position.set(0, 8.5, 0);
  carrier.add(hull);

  // Flight deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(52, 2.2, 265), deckMat);
  deck.position.set(0, 18, 0);
  carrier.add(deck);

  // Runway centerline
  const line = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 240), stripeMat);
  line.rotation.x = -Math.PI / 2;
  line.position.set(0, 19.15, 0);
  carrier.add(line);

  // Control Island Tower
  const tower = new THREE.Mesh(new THREE.BoxGeometry(9, 16, 36), hullMat);
  tower.position.set(19, 27, 15);
  carrier.add(tower);

  return carrier;
}

export function buildEnemySurfaceModel(kind: 'SAM' | 'SHIP' | 'DAM_NODE' | 'FORTRESS'): THREE.Group {
  const g = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.65 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4, metalness: 0.5 });

  if (kind === 'FORTRESS') {
    // Massive Flying Command Fortress "Demir Kartal"
    const body = new THREE.Mesh(new THREE.BoxGeometry(110, 26, 210), metalMat);
    g.add(body);
    const wing = new THREE.Mesh(new THREE.BoxGeometry(280, 10, 75), metalMat);
    wing.position.set(0, 4, -10);
    g.add(wing);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(34, 24, 52), accentMat);
    bridge.position.set(0, 22, -45);
    g.add(bridge);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    for (const ex of [-95, -45, 45, 95]) {
      const eng = new THREE.Mesh(new THREE.CylinderGeometry(8, 10, 28, 12), coreMat);
      eng.rotation.x = Math.PI / 2;
      eng.position.set(ex, -4, 40);
      g.add(eng);
    }
    return g;
  }

  if (kind === 'SHIP') {
    const hull = new THREE.Mesh(new THREE.BoxGeometry(18, 12, 95), metalMat);
    g.add(hull);
    const superS = new THREE.Mesh(new THREE.BoxGeometry(12, 14, 28), accentMat);
    superS.position.set(0, 12, -8);
    g.add(superS);
    return g;
  }

  if (kind === 'DAM_NODE') {
    const concrete = new THREE.Mesh(
      new THREE.BoxGeometry(46, 38, 28),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 })
    );
    g.add(concrete);
    const turbine = new THREE.Mesh(new THREE.CylinderGeometry(10, 10, 32, 12), accentMat);
    turbine.position.y = 12;
    g.add(turbine);
    return g;
  }

  // SAM Battery
  const base = new THREE.Mesh(new THREE.BoxGeometry(18, 6, 18), metalMat);
  g.add(base);
  const dish = new THREE.Mesh(new THREE.ConeGeometry(7, 10, 12), accentMat);
  dish.position.y = 8;
  g.add(dish);
  return g;
}
