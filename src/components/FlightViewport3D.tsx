/**
 * FlightViewport3D.tsx
 * SKYWARD SOVEREIGN: THE APEX SQUADRON â€” E-Studios (Enes Ã–ztÃ¼rk)
 * Birincil 3D WebGL Motoru:
 * - Ana MenÃ¼ modunda Anatolia-Kartal Hava ÃœssÃ¼ HangarÄ± sinematik kamerasÄ±
 * - UÃ§uÅŸ modunda tam tÄ±klanabilir 3D Kokpit + 3. ÅahÄ±s Takip KamerasÄ± (V)
 * - Klavye, Fare LÃ¶vyesi, Serbest Kokpit BakÄ±ÅŸÄ± (R / SaÄŸ TÄ±k) ve Web Gamepad / HOTAS desteÄŸi
 */

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Aerodynamics_Physics,
  ControlInputs,
  PhysicsState,
} from '../engine/Aerodynamics_Physics';
import {
  AIRCRAFT_SPECS,
  AircraftId,
  CareerSaveData,
  WeaponType,
} from '../engine/FlightAcademy_SaveSystem';
import { Weapons_Radar_Countermeasures } from '../engine/Weapons_Radar_Countermeasures';
import { EnemyAceAI_MissionManager } from '../engine/EnemyAceAI_MissionManager';
import { AviationAudio_Weather, terrainHeightAt } from '../engine/AviationAudio_Weather';
import {
  buildAnatoliaHangarScene,
  buildEnemySurfaceModel,
  buildJetModel,
  buildRegionEnvironment,
  JetMeshRig,
} from '../engine/AircraftModels3D';
import {
  CockpitControlId,
  CockpitControlMeta,
  InteractiveCockpit_HUD,
} from '../engine/InteractiveCockpit_HUD';

export interface FlightHudSummary {
  missionTitle: string;
  missionCode: string;
  objectiveSummary: string;
  nextObjectiveLabel: string;
  nextObjectiveDistKm: number;
  waypointsRemaining: number;
  hostilesRemaining: number;
  score: number;
  airKills: number;
  groundKills: number;
  elapsedSec: number;
  hullIntegrity: number;
  gLocBlackout: number;
  redOutIntensity: number;
  nvgActive: boolean;
  cameraMode: 'COCKPIT' | 'CHASE';
  freeLookActive: boolean;
  mach: number;
  supersonic: boolean;
  stalling: boolean;
  rwrStatus: 'CLEAR' | 'LOCK' | 'MISSILE_LAUNCH';
  radioFeed: { sender: string; text: string; timeSec: number }[];
  hoveredSwitchLabel: string | null;
  statusBanner: string | null;
  hotasConnectedName: string | null;
}

interface FlightViewport3DProps {
  mode: 'HANGAR' | 'FLIGHT';
  saveData: CareerSaveData;
  activeMissionId: number;
  paused: boolean;
  audio: AviationAudio_Weather;
  onHudUpdate: (summary: FlightHudSummary) => void;
  onMissionEnd: (result: {
    victory: boolean;
    reason?: string;
    score: number;
    durationSec: number;
    airKills: number;
    groundKills: number;
    hullRemainingPct: number;
  }) => void;
}

const _camTarget = new THREE.Vector3();
const _camOffset = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _lookDir = new THREE.Vector3();
const _hmcsEuler = new THREE.Euler(0, 0, 0, 'YXZ');

export const FlightViewport3D: React.FC<FlightViewport3DProps> = ({
  mode,
  saveData,
  activeMissionId,
  paused,
  audio,
  onHudUpdate,
  onMissionEnd,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  // Keep latest props in refs so WebGL scene never tears down on UI updates
  const propsRef = useRef({
    mode,
    saveData,
    activeMissionId,
    paused,
    audio,
    onHudUpdate,
    onMissionEnd,
  });
  propsRef.current = {
    mode,
    saveData,
    activeMissionId,
    paused,
    audio,
    onHudUpdate,
    onMissionEnd,
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Software WebGL Guard
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL baÅŸlatÄ±lamadÄ±. LÃ¼tfen donanÄ±m hÄ±zlandÄ±rmalÄ± bir tarayÄ±cÄ± kullanÄ±n.');
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      isSoftwareGl
        ? 1
        : propsRef.current.saveData.settings.graphicsQuality === '4K_ULTRA'
        ? Math.min(window.devicePixelRatio, 2)
        : propsRef.current.saveData.settings.graphicsQuality === 'HIGH'
        ? Math.min(window.devicePixelRatio, 1.5)
        : 1
    );
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('Grafik baÄŸlamÄ± geÃ§ici olarak kesildi, yeniden yÃ¼kleniyor...');
    };
    const onContextRestored = () => setWebglError(null);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      propsRef.current.saveData.settings.fieldOfView,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.15,
      34000
    );

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    // Global 3-Point Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xfda4af, 0x1e293b, 0.75);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xffedd5, 2.2);
    sunLight.position.set(140, 180, -220);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 800;
    sunLight.shadow.camera.left = -45;
    sunLight.shadow.camera.right = 45;
    sunLight.shadow.camera.top = 45;
    sunLight.shadow.camera.bottom = -45;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.7);
    rimLight.position.set(-90, 60, 120);
    scene.add(rimLight);

    // --- Hangar State ---
    let currentHangarAircraft: AircraftId | null = null;
    let hangarObj: ReturnType<typeof buildAnatoliaHangarScene> | null = null;

    // --- Flight State ---
    let flightGroup: THREE.Group | null = null;
    let regionCleanup: (() => void) | null = null;
    let cockpitHud: InteractiveCockpit_HUD | null = null;
    let playerJetRig: JetMeshRig | null = null;
    let physics: Aerodynamics_Physics | null = null;
    let weapons: Weapons_Radar_Countermeasures | null = null;
    let missionMgr: EnemyAceAI_MissionManager | null = null;
    let carrierMesh: THREE.Group | null = null;

    const enemyVisuals = new Map<string, { rig?: JetMeshRig; mesh?: THREE.Group }>();
    const projectileMeshes = new Map<string, THREE.Mesh>();
    const cmMeshes = new Map<string, THREE.Mesh>();
    const waypointRings = new Map<string, THREE.Mesh>();
    const explosions: { mesh: THREE.Mesh; age: number; maxAge: number }[] = [];

    let cameraMode: 'COCKPIT' | 'CHASE' = 'COCKPIT';
    let freeLookActive = false;
    let headYaw = 0;
    let headPitch = 0;
    let mouseStickX = 0;
    let mouseStickY = 0;
    let hoveredSwitchLabel: string | null = null;
    let statusBanner: string | null = null;
    let statusBannerTimer = 0;
    let missionEndedReported = false;
    let activeFlightSignature = '';

    // Shared reusable geometries/materials for projectiles & explosions
    const bulletGeo = new THREE.CylinderGeometry(0.12, 0.12, 6, 6);
    bulletGeo.rotateX(Math.PI / 2);
    const bulletMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const missileGeo = new THREE.CylinderGeometry(0.24, 0.24, 3.8, 8);
    missileGeo.rotateX(Math.PI / 2);
    const playerMissileMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const enemyMissileMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const flareGeo = new THREE.SphereGeometry(0.9, 6, 6);
    const flareMat = new THREE.MeshBasicMaterial({ color: 0xfb923c });
    const chaffMat = new THREE.MeshBasicMaterial({ color: 0xcbd5e1 });
    const ringGeo = new THREE.TorusGeometry(95, 6.5, 10, 32);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.78 });
    const expGeo = new THREE.SphereGeometry(1, 12, 12);

    const setBanner = (msg: string, sec = 2.4) => {
      statusBanner = msg;
      statusBannerTimer = sec;
    };

    const clearFlightScene = () => {
      if (flightGroup) {
        scene.remove(flightGroup);
        flightGroup = null;
      }
      if (regionCleanup) {
        regionCleanup();
        regionCleanup = null;
      }
      if (cockpitHud) {
        cockpitHud.dispose();
        cockpitHud = null;
      }
      enemyVisuals.clear();
      projectileMeshes.clear();
      cmMeshes.clear();
      waypointRings.clear();
      explosions.length = 0;
      physics = null;
      weapons = null;
      missionMgr = null;
      playerJetRig = null;
      carrierMesh = null;
    };

    const clearHangarScene = () => {
      if (hangarObj) {
        scene.remove(hangarObj.group);
        hangarObj.dispose();
        hangarObj = null;
        currentHangarAircraft = null;
      }
    };

    const initHangar = (aircraftId: AircraftId) => {
      clearFlightScene();
      clearHangarScene();
      currentHangarAircraft = aircraftId;
      hangarObj = buildAnatoliaHangarScene(aircraftId);
      scene.add(hangarObj.group);

      scene.background = new THREE.Color(0xd97757);
      scene.fog = new THREE.FogExp2(0xd97757, 0.0014);
      hemiLight.color.setHex(0xfdba74);
      hemiLight.groundColor.setHex(0x1e293b);
      hemiLight.intensity = 0.85;
      sunLight.color.setHex(0xffedd5);
      sunLight.intensity = 2.4;
      sunLight.position.set(120, 95, -240);
    };

    const initFlight = (missionId: number, aircraftId: AircraftId, loadout: WeaponType[]) => {
      clearHangarScene();
      clearFlightScene();
      missionEndedReported = false;
      cameraMode = 'COCKPIT';
      headYaw = 0;
      headPitch = 0;

      const s = propsRef.current.saveData;
      missionMgr = new EnemyAceAI_MissionManager(missionId, terrainHeightAt);
      const reg = missionMgr.region;

      scene.background = new THREE.Color(reg.skyHorizonHex);
      scene.fog = new THREE.FogExp2(reg.fogColorHex, reg.weather === 'CANYON_FOG' ? 0.00024 : 0.000095);
      hemiLight.color.setHex(reg.skyTopHex);
      hemiLight.groundColor.setHex(reg.terrainPalette === 'MEDITERRANEAN' ? 0x0c4a6e : 0x1e293b);
      hemiLight.intensity = reg.id === 4 ? 0.42 : 0.9;
      sunLight.color.setHex(reg.id === 4 ? 0x94a3b8 : 0xfff7ed);
      sunLight.intensity = reg.id === 4 ? 0.55 : 2.1;

      flightGroup = new THREE.Group();
      scene.add(flightGroup);

      const env = buildRegionEnvironment(reg);
      flightGroup.add(env.group);
      carrierMesh = env.carrierMesh;
      regionCleanup = env.dispose;

      const startPos = missionMgr.mission.startOnCarrier
        ? new THREE.Vector3(0, 21.6, -1120)
        : missionMgr.mission.startOnGround
        ? new THREE.Vector3(0, 2.8, 350)
        : new THREE.Vector3(0, reg.id === 3 ? 650 : 1850, 0);

      physics = new Aerodynamics_Physics(aircraftId, loadout, {
        startPos,
        startSpeedMs: missionMgr.mission.startOnGround ? 0 : 235,
        startOnGround: Boolean(missionMgr.mission.startOnGround),
        startOnCarrier: Boolean(missionMgr.mission.startOnCarrier),
        engineRunning: true,
        realisticStall: s.settings.realisticStall,
        gLocEnabled: s.settings.gLocEnabled,
      });

      weapons = new Weapons_Radar_Countermeasures(AIRCRAFT_SPECS[aircraftId], loadout);

      // Player Jet Model (visible in Chase Cam; hidden in Cockpit Cam except nose/wings feel)
      playerJetRig = buildJetModel(aircraftId, false);
      flightGroup.add(playerJetRig.root);

      // Interactive 3D Cockpit attached to Player Jet transform
      cockpitHud = new InteractiveCockpit_HUD();
      playerJetRig.root.add(cockpitHud.root);
      cockpitHud.root.position.set(0, 0.58, -3.7);

      // Spawn visual models for mission entities
      for (const t of missionMgr.targets) {
        if (t.kind === 'WAYPOINT') {
          const ring = new THREE.Mesh(ringGeo, ringMat);
          ring.position.copy(t.position);
          ring.visible = t.alive;
          flightGroup.add(ring);
          waypointRings.set(t.id, ring);
        } else if (t.kind === 'FIGHTER' || t.kind === 'BOMBER') {
          const rig = buildJetModel(t.kind === 'BOMBER' ? 'E-15' : 'E-16', true, t.kind === 'BOMBER' ? 0x334155 : 0x7f1d1d);
          if (t.kind === 'BOMBER') rig.root.scale.setScalar(1.65);
          rig.root.position.copy(t.position);
          flightGroup.add(rig.root);
          enemyVisuals.set(t.id, { rig });
        } else {
          const m = buildEnemySurfaceModel(t.kind);
          m.position.copy(t.position);
          flightGroup.add(m);
          enemyVisuals.set(t.id, { mesh: m });
        }
      }

      setBanner(`${missionMgr.mission.code}: ${missionMgr.mission.title}`, 3.5);
    };

    // --- Input State & Listeners ---
    const keys: Record<string, boolean> = {};
    const raycaster = new THREE.Raycaster();
    const mouseNdc = new THREE.Vector2();
    let pointerRightDown = false;
    let prevPointerX = 0;
    let prevPointerY = 0;

    const handleCockpitControlClick = (controlId: CockpitControlId) => {
      if (!physics || !weapons || !cockpitHud) return;
      propsRef.current.audio.playSwitchClick();
      switch (controlId) {
        case 'ENGINE_START': {
          const on = physics.toggleEngine();
          setBanner(on ? 'MOTOR Ã‡ALIÅTIRILDI' : 'MOTOR KAPATILDI');
          break;
        }
        case 'MASTER_ARM': {
          const arm = weapons.toggleMasterArm();
          setBanner(arm ? 'MASTER ARM: AKTÄ°F' : 'MASTER ARM: GÃœVENLÄ°');
          break;
        }
        case 'GEAR_LEVER': {
          const gear = physics.toggleGear();
          setBanner(gear ? 'Ä°NÄ°Å TAKIMI: AÃ‡IK' : 'Ä°NÄ°Å TAKIMI: KAPALI');
          break;
        }
        case 'FLAP_LEVER': {
          const flaps = physics.toggleFlaps();
          setBanner(flaps ? 'KANAT FLAPLARI: Ä°NÄ°K' : 'KANAT FLAPLARI: TOPLU');
          break;
        }
        case 'TAILHOOK_LEVER': {
          const hook = physics.toggleTailhook();
          setBanner(hook ? 'YAKALAMA KANCASI: Ä°NÄ°K' : 'YAKALAMA KANCASI: Ã‡EKÄ°LÄ°');
          break;
        }
        case 'COCKPIT_LIGHT': {
          const next = !cockpitHud.isCockpitLightOn();
          cockpitHud.setCockpitLight(next);
          setBanner(next ? 'KOKPÄ°T AYDINLATMA: AÃ‡IK' : 'KOKPÄ°T AYDINLATMA: KISIK');
          break;
        }
        case 'NVG_SWITCH': {
          const next = !cockpitHud.isNvgOn();
          cockpitHud.setNvg(next);
          setBanner(next ? 'GECE GÃ–RÃœÅ VÄ°ZÃ–RÃœ: AKTÄ°F' : 'GECE GÃ–RÃœÅ VÄ°ZÃ–RÃœ: KAPALI');
          break;
        }
        case 'MFD_LEFT': {
          const m = weapons.cycleRadarMode();
          setBanner(`RADAR MODU: ${m === 'DOGFIGHT_HMCS' ? 'HMCS KASK VÄ°ZÃ–RÃœ' : m}`);
          break;
        }
        case 'MFD_CENTER': {
          weapons.cycleTarget();
          setBanner('RADAR HEDEFÄ° DEÄÄ°ÅTÄ°RÄ°LDÄ°');
          break;
        }
        case 'MFD_RIGHT': {
          const w = weapons.cycleSelectedWeapon();
          setBanner(`SÄ°LAH SEÃ‡Ä°LDÄ°: ${w}`);
          break;
        }
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (propsRef.current.mode !== 'FLIGHT') return;
      propsRef.current.audio.ensureInitialized();
      keys[e.code] = true;

      if (e.repeat) return;
      if (e.code === 'KeyG') handleCockpitControlClick('GEAR_LEVER');
      else if (e.code === 'KeyL') handleCockpitControlClick('FLAP_LEVER');
      else if (e.code === 'KeyH') handleCockpitControlClick('TAILHOOK_LEVER');
      else if (e.code === 'KeyN') handleCockpitControlClick('NVG_SWITCH');
      else if (e.code === 'KeyM') handleCockpitControlClick('MFD_LEFT');
      else if (e.code === 'Tab') {
        e.preventDefault();
        handleCockpitControlClick('MFD_CENTER');
      } else if (e.code === 'KeyY' || e.code === 'Digit1') {
        handleCockpitControlClick('MFD_RIGHT');
      } else if (e.code === 'KeyB') {
        handleCockpitControlClick('MASTER_ARM');
      } else if (e.code === 'KeyI') {
        handleCockpitControlClick('ENGINE_START');
      } else if (e.code === 'KeyV') {
        cameraMode = cameraMode === 'COCKPIT' ? 'CHASE' : 'COCKPIT';
        setBanner(cameraMode === 'COCKPIT' ? 'KAMERA: 3D KOKPÄ°T' : 'KAMERA: DIÅ TAKÄ°P');
      } else if (e.code === 'KeyR') {
        freeLookActive = !freeLookActive;
        if (!freeLookActive) {
          headYaw = 0;
          headPitch = 0;
        }
        setBanner(freeLookActive ? 'SERBEST BAKIÅ / HMCS AÃ‡IK' : 'BAKIÅ MERKEZLENDÄ°');
      } else if (e.code === 'KeyF' || e.code === 'Enter') {
        if (physics && weapons) {
          const res = weapons.fireSelectedOrdnance(
            physics.state.position,
            physics.state.velocity,
            physics.state.quaternion,
            performance.now() / 1000,
            (w) => physics?.removeWeaponMass(w)
          );
          if (res.fired) {
            propsRef.current.audio.playMissileLaunch();
            setBanner(`FÃœZE ATEÅLENDÄ°: ${res.weapon}`);
          } else if (res.reason) {
            setBanner(res.reason);
          }
        }
      } else if (e.code === 'KeyX') {
        if (physics && weapons && weapons.deployChaff(physics.state.position, physics.state.velocity, performance.now() / 1000)) {
          propsRef.current.audio.playCountermeasure();
          setBanner('CHAFF FIRLATILDI');
        }
      } else if (e.code === 'KeyC') {
        if (physics && weapons && weapons.deployFlare(physics.state.position, physics.state.velocity, performance.now() / 1000)) {
          propsRef.current.audio.playCountermeasure();
          setBanner('FLARE FIRLATILDI');
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };

    const onPointerDown = (e: PointerEvent) => {
      propsRef.current.audio.ensureInitialized();
      if (propsRef.current.mode !== 'FLIGHT' || propsRef.current.paused) return;

      if (e.button === 2) {
        pointerRightDown = true;
        prevPointerX = e.clientX;
        prevPointerY = e.clientY;
        return;
      }

      // Check clickable 3D cockpit switches / MFDs first
      if (cameraMode === 'COCKPIT' && cockpitHud) {
        const rect = renderer.domElement.getBoundingClientRect();
        mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(mouseNdc, camera);
        const hits = raycaster.intersectObjects(cockpitHud.clickables, false);
        if (hits.length > 0) {
          const meta = hits[0].object.userData as CockpitControlMeta | undefined;
          if (meta?.controlId) {
            handleCockpitControlClick(meta.controlId);
            return;
          }
        }
      }

      // Mouse Stick fire when in MOUSE_STICK mode
      if (propsRef.current.saveData.settings.controls.inputMode === 'MOUSE_STICK' && e.button === 0) {
        keys['MouseLeft'] = true;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.button === 2) pointerRightDown = false;
      if (e.button === 0) keys['MouseLeft'] = false;
    };

    let lastHoverCheck = 0;
    const onPointerMove = (e: PointerEvent) => {
      if (propsRef.current.mode !== 'FLIGHT') return;
      const rect = renderer.domElement.getBoundingClientRect();
      mouseNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouseNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (pointerRightDown || freeLookActive) {
        const dx = pointerRightDown ? e.clientX - prevPointerX : e.movementX || 0;
        const dy = pointerRightDown ? e.clientY - prevPointerY : e.movementY || 0;
        if (pointerRightDown) {
          headYaw = THREE.MathUtils.clamp(headYaw - dx * 0.0045, -1.65, 1.65);
          headPitch = THREE.MathUtils.clamp(headPitch - dy * 0.0045, -0.65, 1.05);
        } else {
          headYaw = THREE.MathUtils.clamp(-mouseNdc.x * 1.4, -1.65, 1.65);
          headPitch = THREE.MathUtils.clamp(mouseNdc.y * 0.85, -0.65, 1.05);
        }
        prevPointerX = e.clientX;
        prevPointerY = e.clientY;
      } else if (propsRef.current.saveData.settings.controls.inputMode === 'MOUSE_STICK') {
        mouseStickX = THREE.MathUtils.clamp(mouseNdc.x, -1, 1);
        mouseStickY = THREE.MathUtils.clamp(mouseNdc.y, -1, 1);
      }

      // Throttled cockpit hover tooltip raycast
      const now = performance.now();
      if (cameraMode === 'COCKPIT' && cockpitHud && now - lastHoverCheck > 60) {
        lastHoverCheck = now;
        raycaster.setFromCamera(mouseNdc, camera);
        const hits = raycaster.intersectObjects(cockpitHud.clickables, false);
        if (hits.length > 0) {
          const meta = hits[0].object.userData as CockpitControlMeta | undefined;
          hoveredSwitchLabel = meta?.label ?? null;
          renderer.domElement.style.cursor = 'pointer';
        } else {
          hoveredSwitchLabel = null;
          renderer.domElement.style.cursor = 'default';
        }
      }
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', onResize);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('contextmenu', onContextMenu);

    // --- Main Simulation & Render Loop ---
    const clock = new THREE.Clock();
    let frameId = 0;
    let hudEmitTimer = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const { mode: curMode, saveData: curSave, activeMissionId: curMissionId, paused: isPaused } =
        propsRef.current;

      // Sync FOV if changed in settings
      if (Math.abs(camera.fov - curSave.settings.fieldOfView) > 0.5) {
        camera.fov = curSave.settings.fieldOfView;
        camera.updateProjectionMatrix();
      }

      if (curMode === 'HANGAR') {
        activeFlightSignature = '';
        if (!hangarObj || currentHangarAircraft !== curSave.selectedAircraft) {
          initHangar(curSave.selectedAircraft);
        }
        if (hangarObj) {
          // Smooth gliding hangar camera
          const orbitT = elapsed * 0.18;
          camera.position.set(Math.sin(orbitT) * 14.5, 4.4 + Math.sin(orbitT * 0.7) * 0.8, Math.cos(orbitT) * 14.5);
          camera.lookAt(0, 2.2, 0);

          // Background takeoff jet animation on distant runway
          const cycle = (elapsed * 0.12) % 1;
          const tz = 120 - cycle * 720;
          const ty = cycle > 0.45 ? 2.0 + Math.pow((cycle - 0.45) * 1.8, 2) * 85 : 2.0;
          hangarObj.takeoffJet.root.position.set(48, ty, tz);
          hangarObj.takeoffJet.root.rotation.x = cycle > 0.45 ? 0.22 : 0;

          // Subtle idle technician animation
          hangarObj.technicians.forEach((tech, idx) => {
            tech.rotation.y = Math.sin(elapsed * 0.9 + idx) * 0.15 + (idx === 0 ? 0.9 : -0.9);
          });
        }
        propsRef.current.audio.silenceFlightLoops();
        propsRef.current.audio.updateMenuMusic(dt);
      } else {
        // FLIGHT MODE
        const sig = `${curMissionId}_${curSave.selectedAircraft}_${curSave.aircraftStates[curSave.selectedAircraft].loadout.join(',')}`;
        if (sig !== activeFlightSignature) {
          activeFlightSignature = sig;
          initFlight(
            curMissionId,
            curSave.selectedAircraft,
            curSave.aircraftStates[curSave.selectedAircraft].loadout
          );
        }

        if (physics && weapons && missionMgr && playerJetRig && cockpitHud && flightGroup) {
          physics.setOptions(curSave.settings.realisticStall, curSave.settings.gLocEnabled);

          if (!isPaused && !missionMgr.missionComplete && !missionMgr.missionFailed) {
            // 1. Gather Keyboard + Mouse + Gamepad/HOTAS inputs
            const ctrl = curSave.settings.controls;
            let pitch = 0;
            let roll = 0;
            let yaw = 0;
            let throttleDelta = 0;
            let setThrottle: number | undefined;
            let hotasName: string | null = null;

            if (keys['KeyW'] || keys['ArrowUp']) pitch -= 1;
            if (keys['KeyS'] || keys['ArrowDown']) pitch += 1;
            if (keys['KeyA'] || keys['ArrowLeft']) roll -= 1;
            if (keys['KeyD'] || keys['ArrowRight']) roll += 1;
            if (keys['KeyQ']) yaw -= 1;
            if (keys['KeyE']) yaw += 1;
            if (keys['ShiftLeft'] || keys['ShiftRight'] || keys['Equal']) throttleDelta += 1;
            if (keys['ControlLeft'] || keys['ControlRight'] || keys['Minus']) throttleDelta -= 1;

            if (ctrl.inputMode === 'MOUSE_STICK' && !pointerRightDown && !freeLookActive) {
              if (Math.abs(mouseStickX) > 0.05) roll += mouseStickX;
              if (Math.abs(mouseStickY) > 0.05) pitch += mouseStickY;
            }

            // Poll Web Gamepad / HOTAS API
            const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
            for (const gp of gamepads) {
              if (!gp) continue;
              hotasName = gp.id;
              const dz = ctrl.hotasDeadzone;
              const axRoll = gp.axes[ctrl.hotasRollAxis] ?? 0;
              const axPitch = gp.axes[ctrl.hotasPitchAxis] ?? 0;
              const axYaw = gp.axes[ctrl.hotasYawAxis] ?? 0;
              if (Math.abs(axRoll) > dz) roll += axRoll;
              if (Math.abs(axPitch) > dz) pitch += axPitch;
              if (Math.abs(axYaw) > dz) yaw += axYaw;

              if (gp.axes.length > ctrl.hotasThrottleAxis) {
                const rawThr = gp.axes[ctrl.hotasThrottleAxis];
                // Normalize [-1..1] HOTAS axis to [0..1]
                setThrottle = THREE.MathUtils.clamp((1 - rawThr) * 0.5, 0, 1);
              }
              if (gp.buttons[0]?.pressed) keys['GamepadFireGun'] = true;
              else keys['GamepadFireGun'] = false;
              break;
            }

            if (ctrl.invertY) pitch = -pitch;

            const inputs: ControlInputs = {
              pitch: THREE.MathUtils.clamp(pitch * ctrl.pitchSensitivity, -1, 1),
              roll: THREE.MathUtils.clamp(roll * ctrl.rollSensitivity, -1, 1),
              yaw: THREE.MathUtils.clamp(yaw * ctrl.yawSensitivity, -1, 1),
              throttleDelta,
              setThrottle,
              airbrake: Boolean(keys['KeyZ'] || keys['KeyK']),
              wheelBrake: Boolean(keys['KeyZ'] || keys['Period']),
            };

            // Weather & Turbulence
            propsRef.current.audio.updateWeather(dt, missionMgr.region.weather, elapsed);
            if (missionMgr.region.id === 4) {
              sunLight.intensity = 0.55 + propsRef.current.audio.lightningIntensity * 5.0;
            }

            // Step Aerodynamics
            physics.step(
              dt,
              inputs,
              (x, z) => terrainHeightAt(x, z, missionMgr!.region.id),
              missionMgr.carrierBounds,
              propsRef.current.audio.windTurbulence
            );

            if (physics.state.justCrossedMach1) {
              propsRef.current.audio.playSonicBoom();
              setBanner('SES DUVARI AÅILDI â€” MACH 1.0+ SONÄ°K PATLAMA!');
            }

            // Cannon fire
            if (keys['Space'] || keys['MouseLeft'] || keys['GamepadFireGun']) {
              const shot = weapons.fireCannon(
                physics.state.position,
                physics.state.velocity,
                physics.state.quaternion,
                dt
              );
              if (shot) propsRef.current.audio.playCannonShot();
            }

            // HMCS look direction (camera world forward)
            camera.getWorldDirection(_lookDir);

            // Update Radar, Guided Missiles, Countermeasures
            weapons.updateRadarAndGuidance(
              dt,
              physics.state.position,
              physics.state.velocity,
              physics.state.quaternion,
              _lookDir,
              missionMgr.targets,
              (x, z) => terrainHeightAt(x, z, missionMgr!.region.id),
              (hit) => {
                if (hit.target === 'PLAYER') {
                  physics?.applyDamage(hit.projectile.damage);
                  propsRef.current.audio.playExplosion();
                  setBanner('UÃ‡AK Ä°SABET ALDI!');
                } else if (hit.target !== 'TERRAIN') {
                  hit.target.hp -= hit.projectile.damage;
                  if (hit.target.hp <= 0) {
                    missionMgr?.registerKill(hit.target);
                    propsRef.current.audio.playExplosion();
                  }
                }
                // Spawn visual explosion sphere
                if (hit.projectile.weaponType !== 'CANNON_20MM' || hit.target !== 'TERRAIN') {
                  const expMat = new THREE.MeshBasicMaterial({
                    color: hit.projectile.weaponType === 'CANNON_20MM' ? 0xfacc15 : 0xf97316,
                    transparent: true,
                    opacity: 0.9,
                  });
                  const expMesh = new THREE.Mesh(expGeo, expMat);
                  expMesh.position.copy(hit.position);
                  const maxS = hit.projectile.weaponType === 'CANNON_20MM' ? 6 : 42;
                  expMesh.scale.setScalar(2);
                  flightGroup?.add(expMesh);
                  explosions.push({ mesh: expMesh, age: 0, maxAge: maxS > 10 ? 0.85 : 0.25 });
                }
              }
            );

            // Update Mission & Enemy Ace AI
            const stoppedOnCarrier =
              physics.state.onCarrier && physics.state.airspeedMs < 24;
            missionMgr.update(
              dt,
              physics.state.position,
              stoppedOnCarrier,
              physics.spec.stealthFactor,
              physics.state.hullIntegrity,
              weapons,
              terrainHeightAt
            );

            // Sync Player 3D Aircraft Mesh
            const pState: PhysicsState = physics.state;
            playerJetRig.root.position.copy(pState.position);
            playerJetRig.root.quaternion.copy(pState.quaternion);
            playerJetRig.canopyMesh.visible = cameraMode === 'CHASE';
            playerJetRig.gearGroup.visible = pState.gearTransition > 0.05;
            playerJetRig.gearGroup.scale.y = pState.gearTransition;
            playerJetRig.tailhook.rotation.x = pState.tailhookDown ? 0.55 : 0;
            playerJetRig.flaps.forEach((f) => (f.rotation.x = pState.flapsTransition * 0.45));

            playerJetRig.afterburnerCones.forEach((cone) => {
              cone.visible = pState.afterburner;
              if (pState.afterburner) {
                cone.scale.set(1, 1, 0.85 + Math.random() * 0.45);
              }
            });

            const vaporMat = playerJetRig.vaporCone.material as THREE.MeshBasicMaterial;
            vaporMat.opacity = pState.vaporConeIntensity * 0.52;
            playerJetRig.vaporCone.visible = pState.vaporConeIntensity > 0.02;

            // Sync Carrier Mesh
            if (carrierMesh && missionMgr.carrierBounds) {
              carrierMesh.position.copy(missionMgr.carrierBounds.position);
            }

            // Sync Enemy Visuals & Waypoints
            for (const t of missionMgr.targets) {
              if (t.kind === 'WAYPOINT') {
                const ring = waypointRings.get(t.id);
                if (ring) {
                  ring.visible = t.alive;
                  ring.rotation.z = elapsed * 1.4;
                }
                continue;
              }
              const vis = enemyVisuals.get(t.id);
              if (!vis) continue;
              const obj = vis.rig ? vis.rig.root : vis.mesh!;
              obj.visible = t.alive;
              if (!t.alive) continue;
              obj.position.copy(t.position);

              const agent = missionMgr.aiAgents.find((a) => a.entity.id === t.id);
              if (vis.rig && agent) {
                vis.rig.root.quaternion.copy(agent.quaternion);
                vis.rig.afterburnerCones.forEach((c) => (c.visible = true));
              }
            }

            // Sync Projectiles
            const activeProjIds = new Set<string>();
            for (const proj of weapons.projectiles) {
              activeProjIds.add(proj.id);
              let mesh = projectileMeshes.get(proj.id);
              if (!mesh) {
                if (proj.weaponType === 'CANNON_20MM') {
                  mesh = new THREE.Mesh(bulletGeo, bulletMat);
                } else {
                  mesh = new THREE.Mesh(
                    missileGeo,
                    proj.isPlayer ? playerMissileMat : enemyMissileMat
                  );
                }
                flightGroup.add(mesh);
                projectileMeshes.set(proj.id, mesh);
              }
              mesh.position.copy(proj.position);
              mesh.quaternion.copy(proj.quaternion);
            }
            for (const [id, mesh] of projectileMeshes.entries()) {
              if (!activeProjIds.has(id)) {
                flightGroup.remove(mesh);
                projectileMeshes.delete(id);
              }
            }

            // Sync Countermeasures (Chaff & Flare)
            const activeCmIds = new Set<string>();
            for (const cm of weapons.countermeasures) {
              activeCmIds.add(cm.id);
              let mesh = cmMeshes.get(cm.id);
              if (!mesh) {
                mesh = new THREE.Mesh(flareGeo, cm.kind === 'FLARE' ? flareMat : chaffMat);
                flightGroup.add(mesh);
                cmMeshes.set(cm.id, mesh);
              }
              mesh.position.copy(cm.position);
            }
            for (const [id, mesh] of cmMeshes.entries()) {
              if (!activeCmIds.has(id)) {
                flightGroup.remove(mesh);
                cmMeshes.delete(id);
              }
            }

            // Update Explosions
            for (let i = explosions.length - 1; i >= 0; i--) {
              const ex = explosions[i];
              ex.age += dt;
              const prog = ex.age / ex.maxAge;
              if (prog >= 1) {
                flightGroup.remove(ex.mesh);
                (ex.mesh.material as THREE.Material).dispose();
                explosions.splice(i, 1);
              } else {
                const maxR = ex.maxAge > 0.5 ? 48 : 8;
                ex.mesh.scale.setScalar(2 + prog * maxR);
                (ex.mesh.material as THREE.MeshBasicMaterial).opacity = 1 - prog;
              }
            }

            // Camera Placement (1st Person Cockpit vs 3rd Person Chase)
            if (cameraMode === 'COCKPIT') {
              cockpitHud.root.visible = true;
              _camOffset.set(0, 0.96, -3.72).applyQuaternion(pState.quaternion).add(pState.position);
              camera.position.copy(_camOffset);

              _hmcsEuler.set(headPitch, headYaw, 0, 'YXZ');
              const headQuat = new THREE.Quaternion().setFromEuler(_hmcsEuler);
              camera.quaternion.copy(pState.quaternion).multiply(headQuat);
            } else {
              cockpitHud.root.visible = false;
              _camOffset
                .set(0, 5.2, 21.5)
                .applyQuaternion(pState.quaternion)
                .add(pState.position);
              camera.position.lerp(_camOffset, 1 - Math.exp(-10 * dt));
              _camTarget
                .set(0, 1.5, -18)
                .applyQuaternion(pState.quaternion)
                .add(pState.position);
              camera.lookAt(_camTarget);
            }

            // Project Locked Target onto Cockpit HUD Glass
            let lockedTargetScreen: {
              x: number;
              y: number;
              visible: boolean;
              distM: number;
              callsign: string;
            } | null = null;
            if (weapons.state.lockedTargetId) {
              const lc = weapons.state.radarContacts.find(
                (c) => c.target.id === weapons!.state.lockedTargetId
              );
              if (lc) {
                _projVec.copy(lc.target.position).project(camera);
                if (_projVec.z < 1) {
                  lockedTargetScreen = {
                    x: (_projVec.x + 1) * 0.5,
                    y: (-_projVec.y + 1) * 0.5,
                    visible: true,
                    distM: lc.distanceM,
                    callsign: lc.target.callsign,
                  };
                }
              }
            }

            const objs = missionMgr.getRemainingObjectives();

            cockpitHud.update({
              dt,
              pitchInput: inputs.pitch,
              rollInput: inputs.roll,
              physics: pState,
              weapons: weapons.state,
              hudColor: curSave.settings.hudColor,
              camera,
              objectiveLabel: objs.nextObjectiveLabel,
              objectivePos: objs.nextObjectivePos,
              lockedTargetScreenPos: lockedTargetScreen,
            });

            // Audio Update
            const combatLevel =
              weapons.state.rwrStatus === 'MISSILE_LAUNCH'
                ? 1
                : objs.hostilesRemaining > 0
                ? 0.65
                : 0.25;
            propsRef.current.audio.updateFlightAudio(dt, {
              engineRunning: pState.engineRunning,
              rpmPct: pState.engineRpmPct,
              afterburner: pState.afterburner,
              airspeedMs: pState.airspeedMs,
              rwrStatus: weapons.state.rwrStatus,
              lockToneActive: weapons.state.lockToneActive,
              stalling: pState.stalling,
              gStrainLevel: pState.gStrainLevel,
              combatIntensity: combatLevel,
              inCockpit: cameraMode === 'COCKPIT',
            });

            if (statusBannerTimer > 0) {
              statusBannerTimer -= dt;
              if (statusBannerTimer <= 0) statusBanner = null;
            }

            // Throttled HUD callback to React overlay (15 Hz)
            hudEmitTimer += dt;
            if (hudEmitTimer >= 0.066) {
              hudEmitTimer = 0;
              const nextDistKm = objs.nextObjectivePos
                ? pState.position.distanceTo(objs.nextObjectivePos) / 1000
                : 0;
              propsRef.current.onHudUpdate({
                missionTitle: missionMgr.mission.title,
                missionCode: missionMgr.mission.code,
                objectiveSummary: missionMgr.mission.objectiveSummary,
                nextObjectiveLabel: objs.nextObjectiveLabel,
                nextObjectiveDistKm: nextDistKm,
                waypointsRemaining: objs.waypointsRemaining,
                hostilesRemaining: objs.hostilesRemaining,
                score: missionMgr.score,
                airKills: missionMgr.airKills,
                groundKills: missionMgr.groundKills,
                elapsedSec: missionMgr.elapsedSec,
                hullIntegrity: pState.hullIntegrity,
                gLocBlackout: pState.gLocBlackout,
                redOutIntensity: pState.redOutIntensity,
                nvgActive: cockpitHud.isNvgOn(),
                cameraMode,
                freeLookActive,
                mach: pState.mach,
                supersonic: pState.supersonic,
                stalling: pState.stalling,
                rwrStatus: weapons.state.rwrStatus,
                radioFeed: [...missionMgr.radioFeed],
                hoveredSwitchLabel,
                statusBanner,
                hotasConnectedName: hotasName,
              });
            }

            // Mission End Notification
            if ((missionMgr.missionComplete || missionMgr.missionFailed) && !missionEndedReported) {
              missionEndedReported = true;
              propsRef.current.audio.silenceFlightLoops();
              propsRef.current.onMissionEnd({
                victory: missionMgr.missionComplete,
                reason: missionMgr.failReason,
                score: missionMgr.score,
                durationSec: missionMgr.elapsedSec,
                airKills: missionMgr.airKills,
                groundKills: missionMgr.groundKills,
                hullRemainingPct: pState.hullIntegrity,
              });
            }
          } else if (isPaused) {
            propsRef.current.audio.silenceFlightLoops();
          }
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (propsRef.current.mode === 'HANGAR') {
      initHangar(propsRef.current.saveData.selectedAircraft);
    }
    tick();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      clearHangarScene();
      clearFlightScene();
      bulletGeo.dispose();
      bulletMat.dispose();
      missileGeo.dispose();
      playerMissileMat.dispose();
      enemyMissileMat.dispose();
      flareGeo.dispose();
      flareMat.dispose();
      chaffMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      expGeo.dispose();
      renderer.dispose();
    };
  }, []);

  if (webglError) {
    return (
      <div className="fixed inset-0 bg-[#080B10] flex items-center justify-center p-8 text-center">
        <div className="max-w-md border border-slate-800 bg-slate-900/90 p-6 rounded-lg">
          <h2 className="font-display text-xl text-amber-400 mb-2">3D Grafik Motoru UyarÄ±sÄ±</h2>
          <p className="text-sm text-slate-300">{webglError}</p>
        </div>
      </div>
    );
  }

  return <div ref={mountRef} className="fixed inset-0 w-full h-full z-0" />;
};
