/**
 * Weapons_Radar_Countermeasures.ts
 * SKYWARD SOVEREIGN: THE APEX SQUADRON — E-Studios (Enes Öztürk)
 * BVR / Dogfight / HMCS kask vizör radar kilidi, oransal güdümlü füze algoritmaları,
 * 20mm döner namlulu top, lazer güdümlü bomba, RWR ve Chaff/Flare karşı tedbirleri.
 */

import * as THREE from 'three';
import { AircraftSpec, WEAPON_CATALOG, WeaponType } from './FlightAcademy_SaveSystem';

export type RadarMode = 'BVR' | 'DOGFIGHT_HMCS' | 'AIR_TO_GROUND';

export interface TargetEntity {
  id: string;
  callsign: string;
  kind: 'FIGHTER' | 'BOMBER' | 'FORTRESS' | 'SAM' | 'SHIP' | 'DAM_NODE' | 'WAYPOINT';
  isHostile: boolean;
  isAirborne: boolean;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  hp: number;
  maxHp: number;
  radarCrossSection: number; // 1.0 normal
  alive: boolean;
}

export interface ActiveProjectile {
  id: string;
  ownerId: string;
  isPlayer: boolean;
  weaponType: 'CANNON_20MM' | 'AIM9X_IR' | 'AIM120_AMRAAM' | 'GBU38_LASER' | 'SAM_MISSILE';
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  quaternion: THREE.Quaternion;
  targetId: string | null;
  ageSec: number;
  maxLifeSec: number;
  speedMs: number;
  turnRateRadS: number;
  damage: number;
  guidance: 'BALLISTIC' | 'IR' | 'RADAR' | 'LASER';
  chaffDecoyed: boolean;
  flareDecoyed: boolean;
}

export interface CountermeasureBurst {
  id: string;
  kind: 'CHAFF' | 'FLARE';
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  ageSec: number;
  maxAgeSec: number;
}

export interface RwrThreat {
  sourceId: string;
  label: string;
  bearingRad: number; // relative to aircraft nose
  distanceM: number;
  status: 'SEARCH' | 'LOCK' | 'LAUNCH';
}

export interface RadarContact {
  target: TargetEntity;
  distanceM: number;
  bearingRad: number; // relative to aircraft heading
  elevationRad: number;
  closureMs: number;
  inLockCone: boolean;
}

export interface WeaponsState {
  masterArm: boolean;
  radarMode: RadarMode;
  selectedWeapon: WeaponType | 'CANNON';
  cannonAmmo: number;
  chaffCount: number;
  flareCount: number;
  stations: WeaponType[]; // remaining weapons per station
  lockedTargetId: string | null;
  lockProgress: number; // 0..1
  lockToneActive: boolean;
  rwrStatus: 'CLEAR' | 'LOCK' | 'MISSILE_LAUNCH';
  rwrThreats: RwrThreat[];
  radarContacts: RadarContact[];
  lastChaffTime: number;
  lastFlareTime: number;
  lastFireTime: number;
  hitMarkerTimer: number;
}

const _toTarget = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3();
const _desiredDir = new THREE.Vector3();
const _currentDir = new THREE.Vector3();
const _relVel = new THREE.Vector3();
const _losDir = new THREE.Vector3();

export class Weapons_Radar_Countermeasures {
  public spec: AircraftSpec;
  public state: WeaponsState;
  public projectiles: ActiveProjectile[] = [];
  public countermeasures: CountermeasureBurst[] = [];

  private idCounter = 1;
  private cannonCooldown = 0;

  constructor(spec: AircraftSpec, initialLoadout: WeaponType[]) {
    this.spec = spec;
    const stations = [...initialLoadout];
    const firstWeapon =
      stations.find((w) => w !== 'EMPTY' && w !== 'EXT_FUEL_TANK') ?? 'CANNON';

    this.state = {
      masterArm: true,
      radarMode: 'BVR',
      selectedWeapon: firstWeapon,
      cannonAmmo: spec.cannonAmmo,
      chaffCount: spec.chaffMax,
      flareCount: spec.flareMax,
      stations,
      lockedTargetId: null,
      lockProgress: 0,
      lockToneActive: false,
      rwrStatus: 'CLEAR',
      rwrThreats: [],
      radarContacts: [],
      lastChaffTime: -10,
      lastFlareTime: -10,
      lastFireTime: -10,
      hitMarkerTimer: 0,
    };
  }

  public toggleMasterArm(): boolean {
    this.state.masterArm = !this.state.masterArm;
    return this.state.masterArm;
  }

  public cycleRadarMode(): RadarMode {
    const order: RadarMode[] = ['BVR', 'DOGFIGHT_HMCS', 'AIR_TO_GROUND'];
    const idx = order.indexOf(this.state.radarMode);
    this.state.radarMode = order[(idx + 1) % order.length];
    this.state.lockProgress = 0;
    return this.state.radarMode;
  }

  public setRadarMode(mode: RadarMode): void {
    this.state.radarMode = mode;
    this.state.lockProgress = 0;
  }

  public getWeaponCounts(): Record<WeaponType, number> {
    const counts: Record<WeaponType, number> = {
      EMPTY: 0,
      AIM9X_IR: 0,
      AIM120_AMRAAM: 0,
      GBU38_LASER: 0,
      EXT_FUEL_TANK: 0,
    };
    for (const w of this.state.stations) {
      counts[w] = (counts[w] || 0) + 1;
    }
    return counts;
  }

  public cycleSelectedWeapon(): WeaponType | 'CANNON' {
    const order: (WeaponType | 'CANNON')[] = ['CANNON', 'AIM9X_IR', 'AIM120_AMRAAM', 'GBU38_LASER'];
    const counts = this.getWeaponCounts();
    let idx = order.indexOf(this.state.selectedWeapon);
    for (let step = 1; step <= order.length; step++) {
      const candidate = order[(idx + step) % order.length];
      if (candidate === 'CANNON' || counts[candidate] > 0) {
        this.state.selectedWeapon = candidate;
        this.state.lockProgress = 0;
        return candidate;
      }
    }
    this.state.selectedWeapon = 'CANNON';
    return 'CANNON';
  }

  public cycleTarget(): string | null {
    const hostiles = this.state.radarContacts.filter((c) => c.target.isHostile && c.target.alive);
    if (hostiles.length === 0) {
      this.state.lockedTargetId = null;
      this.state.lockProgress = 0;
      return null;
    }
    const currIdx = hostiles.findIndex((c) => c.target.id === this.state.lockedTargetId);
    const next = hostiles[(currIdx + 1) % hostiles.length];
    this.state.lockedTargetId = next.target.id;
    this.state.lockProgress = 0;
    return next.target.id;
  }

  public deployChaff(playerPos: THREE.Vector3, playerVel: THREE.Vector3, nowSec: number): boolean {
    if (this.state.chaffCount <= 0 || nowSec - this.state.lastChaffTime < 0.35) return false;
    this.state.chaffCount -= 1;
    this.state.lastChaffTime = nowSec;

    for (let i = 0; i < 4; i++) {
      const spread = new THREE.Vector3(
        (Math.random() - 0.5) * 28,
        (Math.random() - 0.5) * 14,
        (Math.random() - 0.5) * 28
      );
      this.countermeasures.push({
        id: `chaff_${this.idCounter++}`,
        kind: 'CHAFF',
        position: playerPos.clone().add(spread.clone().multiplyScalar(0.15)),
        velocity: playerVel.clone().multiplyScalar(0.35).add(spread),
        ageSec: 0,
        maxAgeSec: 4.5,
      });
    }

    // Decoy incoming radar-guided missiles
    for (const proj of this.projectiles) {
      if (!proj.isPlayer && proj.guidance === 'RADAR') {
        const dist = proj.position.distanceTo(playerPos);
        if (dist < 1800 && Math.random() < 0.68) {
          proj.chaffDecoyed = true;
        }
      }
    }
    return true;
  }

  public deployFlare(playerPos: THREE.Vector3, playerVel: THREE.Vector3, nowSec: number): boolean {
    if (this.state.flareCount <= 0 || nowSec - this.state.lastFlareTime < 0.3) return false;
    this.state.flareCount -= 1;
    this.state.lastFlareTime = nowSec;

    for (let i = 0; i < 3; i++) {
      const eject = new THREE.Vector3(
        (Math.random() - 0.5) * 22,
        -12 - Math.random() * 14,
        (Math.random() - 0.5) * 22
      );
      this.countermeasures.push({
        id: `flare_${this.idCounter++}`,
        kind: 'FLARE',
        position: playerPos.clone(),
        velocity: playerVel.clone().multiplyScalar(0.45).add(eject),
        ageSec: 0,
        maxAgeSec: 3.4,
      });
    }

    // Decoy incoming IR missiles
    for (const proj of this.projectiles) {
      if (!proj.isPlayer && proj.guidance === 'IR') {
        const dist = proj.position.distanceTo(playerPos);
        if (dist < 1500 && Math.random() < 0.78) {
          proj.flareDecoyed = true;
        }
      }
    }
    return true;
  }

  public fireCannon(
    playerPos: THREE.Vector3,
    playerVel: THREE.Vector3,
    playerQuat: THREE.Quaternion,
    dt: number
  ): ActiveProjectile | null {
    if (!this.state.masterArm || this.state.cannonAmmo <= 0) return null;
    this.cannonCooldown -= dt;
    if (this.cannonCooldown > 0) return null;
    this.cannonCooldown = 0.055; // ~1100 RPM visual burst rate

    this.state.cannonAmmo = Math.max(0, this.state.cannonAmmo - 2);
    _forward.set(0, 0, -1).applyQuaternion(playerQuat).normalize();
    _right.set(1, 0, 0).applyQuaternion(playerQuat).normalize();

    const muzzlePos = playerPos
      .clone()
      .addScaledVector(_forward, 6.5)
      .addScaledVector(_right, 0.45);

    const dispersion = new THREE.Vector3(
      (Math.random() - 0.5) * 0.008,
      (Math.random() - 0.5) * 0.008,
      (Math.random() - 0.5) * 0.008
    );
    const bulletDir = _forward.clone().add(dispersion).normalize();
    const bulletSpeed = 1050;

    const proj: ActiveProjectile = {
      id: `gun_${this.idCounter++}`,
      ownerId: 'PLAYER',
      isPlayer: true,
      weaponType: 'CANNON_20MM',
      position: muzzlePos,
      velocity: playerVel.clone().addScaledVector(bulletDir, bulletSpeed),
      quaternion: playerQuat.clone(),
      targetId: null,
      ageSec: 0,
      maxLifeSec: 2.2,
      speedMs: bulletSpeed,
      turnRateRadS: 0,
      damage: 14,
      guidance: 'BALLISTIC',
      chaffDecoyed: false,
      flareDecoyed: false,
    };
    this.projectiles.push(proj);
    return proj;
  }

  public fireSelectedOrdnance(
    playerPos: THREE.Vector3,
    playerVel: THREE.Vector3,
    playerQuat: THREE.Quaternion,
    nowSec: number,
    onConsumeStation?: (weapon: WeaponType) => void
  ): { fired: boolean; weapon?: WeaponType; reason?: string } {
    if (!this.state.masterArm) {
      return { fired: false, reason: 'MASTER ARM KAPALI' };
    }
    if (nowSec - this.state.lastFireTime < 0.45) {
      return { fired: false };
    }

    let weaponToFire = this.state.selectedWeapon;
    if (weaponToFire === 'CANNON') {
      // If user hits Missile Fire button while Cannon is selected, auto-pick available missile
      const fallback = this.state.stations.find(
        (w) => w === 'AIM9X_IR' || w === 'AIM120_AMRAAM' || w === 'GBU38_LASER'
      );
      if (!fallback) return { fired: false, reason: 'MÜHİMMAT TÜKENDİ' };
      weaponToFire = fallback;
    }

    const stationIdx = this.state.stations.indexOf(weaponToFire);
    if (stationIdx === -1) {
      return { fired: false, reason: 'SEÇİLİ MÜHİMMAT YOK' };
    }

    const spec = WEAPON_CATALOG[weaponToFire];
    this.state.stations[stationIdx] = 'EMPTY';
    this.state.lastFireTime = nowSec;
    if (onConsumeStation) onConsumeStation(weaponToFire);

    // Auto-select next available weapon if current ran out
    if (!this.state.stations.includes(weaponToFire)) {
      const next =
        this.state.stations.find((w) => w !== 'EMPTY' && w !== 'EXT_FUEL_TANK') ?? 'CANNON';
      this.state.selectedWeapon = next;
    }

    _forward.set(0, 0, -1).applyQuaternion(playerQuat).normalize();
    _up.set(0, 1, 0).applyQuaternion(playerQuat).normalize();
    _right.set(1, 0, 0).applyQuaternion(playerQuat).normalize();

    const sideOffset = (stationIdx % 2 === 0 ? -1 : 1) * (1.8 + Math.floor(stationIdx / 2) * 0.85);
    const launchPos = playerPos
      .clone()
      .addScaledVector(_right, sideOffset)
      .addScaledVector(_up, -0.75)
      .addScaledVector(_forward, 2.2);

    const isBomb = weaponToFire === 'GBU38_LASER';
    const isBvr = weaponToFire === 'AIM120_AMRAAM';

    const proj: ActiveProjectile = {
      id: `ord_${this.idCounter++}`,
      ownerId: 'PLAYER',
      isPlayer: true,
      weaponType: weaponToFire as 'AIM9X_IR' | 'AIM120_AMRAAM' | 'GBU38_LASER',
      position: launchPos,
      velocity: playerVel.clone().addScaledVector(_forward, isBomb ? 8 : 55),
      quaternion: playerQuat.clone(),
      targetId: this.state.lockProgress >= 0.9 ? this.state.lockedTargetId : null,
      ageSec: 0,
      maxLifeSec: isBomb ? 28 : isBvr ? 24 : 14,
      speedMs: isBomb ? 260 : isBvr ? 920 : 760,
      turnRateRadS: isBomb ? 1.15 : isBvr ? 3.2 : 4.4,
      damage: spec.damage,
      guidance: isBomb ? 'LASER' : isBvr ? 'RADAR' : 'IR',
      chaffDecoyed: false,
      flareDecoyed: false,
    };

    this.projectiles.push(proj);
    return { fired: true, weapon: weaponToFire };
  }

  public spawnEnemyMissile(
    origin: THREE.Vector3,
    targetPos: THREE.Vector3,
    weaponType: 'AIM9X_IR' | 'AIM120_AMRAAM' | 'SAM_MISSILE',
    ownerId: string
  ): void {
    const dir = targetPos.clone().sub(origin).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, -1), dir);
    const speed = weaponType === 'SAM_MISSILE' ? 680 : weaponType === 'AIM120_AMRAAM' ? 760 : 640;

    this.projectiles.push({
      id: `emsl_${this.idCounter++}`,
      ownerId,
      isPlayer: false,
      weaponType,
      position: origin.clone(),
      velocity: dir.multiplyScalar(speed * 0.55),
      quaternion: q,
      targetId: 'PLAYER',
      ageSec: 0,
      maxLifeSec: weaponType === 'SAM_MISSILE' ? 16 : 15,
      speedMs: speed,
      turnRateRadS: weaponType === 'AIM9X_IR' ? 2.65 : 2.1,
      damage: weaponType === 'SAM_MISSILE' ? 34 : 28,
      guidance: weaponType === 'AIM9X_IR' ? 'IR' : 'RADAR',
      chaffDecoyed: false,
      flareDecoyed: false,
    });
  }

  public updateRadarAndGuidance(
    dt: number,
    playerPos: THREE.Vector3,
    playerVel: THREE.Vector3,
    playerQuat: THREE.Quaternion,
    hmcsLookDir: THREE.Vector3,
    targets: TargetEntity[],
    terrainHeightAt: (x: number, z: number) => number,
    onImpact: (hit: {
      target: TargetEntity | 'PLAYER' | 'TERRAIN';
      projectile: ActiveProjectile;
      position: THREE.Vector3;
    }) => void
  ): void {
    if (this.state.hitMarkerTimer > 0) {
      this.state.hitMarkerTimer = Math.max(0, this.state.hitMarkerTimer - dt);
    }

    _forward.set(0, 0, -1).applyQuaternion(playerQuat).normalize();
    _right.set(1, 0, 0).applyQuaternion(playerQuat).normalize();
    _up.set(0, 1, 0).applyQuaternion(playerQuat).normalize();

    const maxRadarRangeM = this.spec.radarRangeKm * 1000;
    const contacts: RadarContact[] = [];

    // 1. Scan targets for radar MFD & lock cone
    for (const t of targets) {
      if (!t.alive) continue;
      _toTarget.copy(t.position).sub(playerPos);
      const dist = _toTarget.length();
      if (dist > maxRadarRangeM && t.kind !== 'WAYPOINT') continue;

      const localFwd = _toTarget.dot(_forward);
      const localRight = _toTarget.dot(_right);
      const localUp = _toTarget.dot(_up);
      const bearingRad = Math.atan2(localRight, localFwd);
      const elevationRad = Math.atan2(localUp, Math.max(1, Math.hypot(localFwd, localRight)));

      _relVel.copy(playerVel).sub(t.velocity);
      const closureMs = dist > 1 ? _relVel.dot(_toTarget) / dist : 0;

      // Determine lock cone based on radar mode
      let inLockCone = false;
      if (this.state.radarMode === 'DOGFIGHT_HMCS') {
        const angleToLook = hmcsLookDir.angleTo(_toTarget.clone().normalize());
        inLockCone = t.isHostile && t.isAirborne && dist < 20000 && angleToLook < THREE.MathUtils.degToRad(18);
      } else if (this.state.radarMode === 'AIR_TO_GROUND') {
        const angleToNose = _forward.angleTo(_toTarget.clone().normalize());
        inLockCone = t.isHostile && !t.isAirborne && dist < 24000 && angleToNose < THREE.MathUtils.degToRad(26);
      } else {
        const angleToNose = _forward.angleTo(_toTarget.clone().normalize());
        inLockCone = t.isHostile && dist < maxRadarRangeM && angleToNose < THREE.MathUtils.degToRad(32);
      }

      contacts.push({
        target: t,
        distanceM: dist,
        bearingRad,
        elevationRad,
        closureMs,
        inLockCone,
      });
    }

    contacts.sort((a, b) => a.distanceM - b.distanceM);
    this.state.radarContacts = contacts;

    // 2. Lock-on logic
    let lockedContact = contacts.find((c) => c.target.id === this.state.lockedTargetId);
    if (!lockedContact || !lockedContact.target.alive) {
      const autoCandidate = contacts.find((c) => c.inLockCone && c.target.isHostile);
      this.state.lockedTargetId = autoCandidate ? autoCandidate.target.id : null;
      this.state.lockProgress = 0;
      lockedContact = autoCandidate;
    }

    if (lockedContact && lockedContact.inLockCone) {
      const lockSpeed = this.state.radarMode === 'DOGFIGHT_HMCS' ? 1.65 : 0.95;
      this.state.lockProgress = Math.min(1, this.state.lockProgress + lockSpeed * dt);
    } else {
      this.state.lockProgress = Math.max(0, this.state.lockProgress - 0.8 * dt);
    }
    this.state.lockToneActive = this.state.lockProgress >= 0.92;

    // 3. RWR Threat Assessment
    const threats: RwrThreat[] = [];
    let highestRwr: WeaponsState['rwrStatus'] = 'CLEAR';

    for (const proj of this.projectiles) {
      if (!proj.isPlayer && proj.targetId === 'PLAYER' && !proj.chaffDecoyed && !proj.flareDecoyed) {
        _toTarget.copy(proj.position).sub(playerPos);
        const dist = _toTarget.length();
        const bearingRad = Math.atan2(_toTarget.dot(_right), _toTarget.dot(_forward));
        threats.push({
          sourceId: proj.id,
          label: proj.weaponType === 'SAM_MISSILE' ? 'SAM' : 'MSL',
          bearingRad,
          distanceM: dist,
          status: 'LAUNCH',
        });
        highestRwr = 'MISSILE_LAUNCH';
      }
    }

    for (const c of contacts) {
      if (c.target.isHostile && c.target.alive && c.distanceM < 18000 && c.target.kind !== 'DAM_NODE') {
        const isLocked = c.distanceM < 9500;
        if (isLocked && highestRwr === 'CLEAR') highestRwr = 'LOCK';
        threats.push({
          sourceId: c.target.id,
          label: c.target.kind === 'SAM' ? 'SAM' : c.target.kind === 'SHIP' ? 'NAV' : 'AIR',
          bearingRad: c.bearingRad,
          distanceM: c.distanceM,
          status: isLocked ? 'LOCK' : 'SEARCH',
        });
      }
    }
    this.state.rwrThreats = threats;
    this.state.rwrStatus = highestRwr;

    // 4. Update Countermeasures (Chaff & Flare)
    for (let i = this.countermeasures.length - 1; i >= 0; i--) {
      const cm = this.countermeasures[i];
      cm.ageSec += dt;
      cm.velocity.y -= 9.8 * 0.45 * dt;
      cm.velocity.multiplyScalar(Math.exp(-1.1 * dt));
      cm.position.addScaledVector(cm.velocity, dt);
      if (cm.ageSec >= cm.maxAgeSec) {
        this.countermeasures.splice(i, 1);
      }
    }

    // 5. Update Projectiles & Proportional Navigation
    const targetMap = new Map<string, TargetEntity>();
    for (const t of targets) targetMap.set(t.id, t);

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.ageSec += dt;
      if (proj.ageSec >= proj.maxLifeSec) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (proj.guidance === 'BALLISTIC') {
        proj.velocity.y -= 9.81 * dt;
        proj.position.addScaledVector(proj.velocity, dt);
      } else if (proj.guidance === 'LASER') {
        // Guided bomb: gravity + glide toward ground target
        proj.velocity.y -= 9.81 * 0.65 * dt;
        const tgt = proj.targetId ? targetMap.get(proj.targetId) : undefined;
        if (tgt && tgt.alive) {
          _desiredDir.copy(tgt.position).sub(proj.position).normalize();
          _currentDir.copy(proj.velocity).normalize();
          _currentDir.lerp(_desiredDir, Math.min(1, proj.turnRateRadS * dt)).normalize();
          const spd = Math.max(140, proj.velocity.length());
          proj.velocity.copy(_currentDir).multiplyScalar(spd);
        }
        proj.position.addScaledVector(proj.velocity, dt);
        proj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), proj.velocity.clone().normalize());
      } else {
        // IR or Active Radar Missile with Proportional Navigation + Decoy drift
        let tgtPos: THREE.Vector3 | null = null;
        let tgtVel: THREE.Vector3 | null = null;

        if (!proj.chaffDecoyed && !proj.flareDecoyed) {
          if (proj.targetId === 'PLAYER') {
            tgtPos = playerPos;
            tgtVel = playerVel;
          } else if (proj.targetId) {
            const tgt = targetMap.get(proj.targetId);
            if (tgt && tgt.alive) {
              tgtPos = tgt.position;
              tgtVel = tgt.velocity;
            }
          }
        }

        // Rocket motor acceleration during first 4 seconds
        const currSpd = proj.velocity.length();
        const desiredSpd = proj.ageSec < 4.5 ? proj.speedMs : proj.speedMs * 0.88;
        const nextSpd = THREE.MathUtils.damp(currSpd, desiredSpd, 2.5, dt);

        if (tgtPos && tgtVel) {
          const dist = proj.position.distanceTo(tgtPos);
          const tti = dist / Math.max(120, nextSpd);
          const interceptPoint = tgtPos.clone().addScaledVector(tgtVel, Math.min(tti, 3.5));
          _losDir.copy(interceptPoint).sub(proj.position).normalize();
          _currentDir.copy(proj.velocity).normalize();
          const maxAngle = proj.turnRateRadS * dt;
          const angle = _currentDir.angleTo(_losDir);
          if (angle > 0.001) {
            const t = Math.min(1, maxAngle / angle);
            _currentDir.lerp(_losDir, t).normalize();
          }
          proj.velocity.copy(_currentDir).multiplyScalar(nextSpd);
        } else {
          // Decoyed or lost lock: veer away gently
          if (proj.chaffDecoyed || proj.flareDecoyed) {
            proj.velocity.y += 14 * dt;
          }
          _currentDir.copy(proj.velocity).normalize();
          proj.velocity.copy(_currentDir).multiplyScalar(nextSpd);
        }

        proj.position.addScaledVector(proj.velocity, dt);
        proj.quaternion.setFromUnitVectors(
          new THREE.Vector3(0, 0, -1),
          proj.velocity.clone().normalize()
        );
      }

      // Collision detection
      let hitHandled = false;
      if (proj.isPlayer) {
        const hitRadius =
          proj.weaponType === 'CANNON_20MM'
            ? 14
            : proj.weaponType === 'GBU38_LASER'
            ? 36
            : 28;
        for (const t of targets) {
          if (!t.alive || !t.isHostile) continue;
          const effectiveRadius = t.kind === 'FORTRESS' ? 85 : t.kind === 'SHIP' ? 52 : hitRadius;
          if (proj.position.distanceTo(t.position) <= effectiveRadius) {
            this.state.hitMarkerTimer = 0.25;
            onImpact({ target: t, projectile: proj, position: proj.position.clone() });
            this.projectiles.splice(i, 1);
            hitHandled = true;
            break;
          }
        }
      } else {
        // Enemy projectile vs Player
        if (proj.position.distanceTo(playerPos) <= 18) {
          onImpact({ target: 'PLAYER', projectile: proj, position: proj.position.clone() });
          this.projectiles.splice(i, 1);
          hitHandled = true;
        }
      }

      if (hitHandled) continue;

      // Terrain collision
      const groundH = terrainHeightAt(proj.position.x, proj.position.z);
      if (proj.position.y <= groundH) {
        // Splash damage for GBU bombs near ground targets
        if (proj.isPlayer && proj.weaponType === 'GBU38_LASER') {
          for (const t of targets) {
            if (!t.alive || !t.isHostile || t.isAirborne) continue;
            if (proj.position.distanceTo(t.position) <= 65) {
              this.state.hitMarkerTimer = 0.3;
              onImpact({ target: t, projectile: proj, position: proj.position.clone() });
              break;
            }
          }
        }
        onImpact({ target: 'TERRAIN', projectile: proj, position: proj.position.clone() });
        this.projectiles.splice(i, 1);
      }
    }
  }
}
