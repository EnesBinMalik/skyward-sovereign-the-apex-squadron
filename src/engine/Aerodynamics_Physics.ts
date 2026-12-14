/**
 * Aerodynamics_Physics.ts
 * SKYWARD SOVEREIGN: THE APEX SQUADRON — E-Studios (Enes Öztürk)
 * Gerçekçi aerodinamik uçuş fiziği:
 * - İrtifa bazlı hava yoğunluğu rho(h) ve ses hızı a(h)
 * - Kaldırma Kuvveti (Lift), İndüklenmiş + Parazit + Transonik Dalga Sürüklenmesi (Drag)
 * - Hücum Açısı (AoA) ve Stall/Spin dinamiği
 * - Mach 1 Ses Duvarı Aşımı (Vapor Cone & Sonic Boom tetikleyicisi)
 * - Yakıt tüketimi ve dinamik ağırlık hesabı
 * - G-Kuvveti, G-LOC (bilinç kararması) ve kırmızı kararma (Red-Out)
 * - İniş takımı, flap, hava freni, uçak gemisi yakalama kancası (Tailhook) & katapult fiziği
 */

import * as THREE from 'three';
import {
  AIRCRAFT_SPECS,
  AircraftId,
  AircraftSpec,
  WEAPON_CATALOG,
  WeaponType,
} from './FlightAcademy_SaveSystem';

export interface ControlInputs {
  pitch: number; // -1 (burun aşağı) .. +1 (burun yukarı)
  roll: number; // -1 (sol yatış) .. +1 (sağ yatış)
  yaw: number; // -1 (sol dümen) .. +1 (sağ dümen)
  throttleDelta: number; // -1..+1 continuous change
  setThrottle?: number; // optional direct HOTAS throttle 0..1
  airbrake: boolean;
  wheelBrake: boolean;
}

export interface CarrierDeckBounds {
  position: THREE.Vector3;
  forward: THREE.Vector3;
  right: THREE.Vector3;
  deckHeight: number;
  length: number;
  width: number;
  speedMs: number;
}

export interface PhysicsState {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  quaternion: THREE.Quaternion;
  angularVelocity: THREE.Vector3; // local pitch(x), yaw(y), roll(z) rad/s

  // Aerodynamic metrics
  airspeedMs: number;
  indicatedAirspeedKts: number;
  mach: number;
  altitudeM: number;
  radarAltitudeM: number;
  verticalSpeedMs: number;
  aoaDeg: number;
  sideslipDeg: number;
  gForce: number;
  maxGReached: number;
  liftN: number;
  dragN: number;
  thrustN: number;
  airDensityKgM3: number;

  // Aircraft systems
  throttle: number; // 0..1 (>0.85 = Afterburner)
  afterburner: boolean;
  engineRunning: boolean;
  engineRpmPct: number; // 0..108%
  fuelKg: number;
  maxFuelKg: number;
  currentMassKg: number;
  gearDown: boolean;
  gearTransition: number; // 0..1
  flapsDown: boolean;
  flapsTransition: number; // 0..1
  airbrakeActive: boolean;
  tailhookDown: boolean;
  hookEngaged: boolean;
  onGround: boolean;
  onCarrier: boolean;
  stalling: boolean;
  supersonic: boolean;
  justCrossedMach1: boolean;
  vaporConeIntensity: number; // 0..1

  // Pilot physiology
  gLocBlackout: number; // 0..1 (G-LOC siyah kararma)
  redOutIntensity: number; // 0..1 (negatif G kırmızı kararma)
  gStrainLevel: number; // 0..1
  hullIntegrity: number; // 0..100

  // Heading / Euler readouts
  headingDeg: number;
  pitchDeg: number;
  rollDeg: number;
}

// Reusable scratch math objects (zero GC in loop)
const _forward = new THREE.Vector3();
const _up = new THREE.Vector3();
const _right = new THREE.Vector3();
const _localVel = new THREE.Vector3();
const _gravityForce = new THREE.Vector3();
const _liftForce = new THREE.Vector3();
const _dragForce = new THREE.Vector3();
const _thrustForce = new THREE.Vector3();
const _sideForce = new THREE.Vector3();
const _totalForce = new THREE.Vector3();
const _rotDelta = new THREE.Quaternion();
const _eulerScratch = new THREE.Euler(0, 0, 0, 'YXZ');
const _axisX = new THREE.Vector3(1, 0, 0);
const _axisY = new THREE.Vector3(0, 1, 0);
const _axisZ = new THREE.Vector3(0, 0, 1);
const _relCarrier = new THREE.Vector3();

const GRAVITY = 9.80665;
const RHO_SEA_LEVEL = 1.225;

export class Aerodynamics_Physics {
  public spec: AircraftSpec;
  public state: PhysicsState;
  private loadoutMassKg = 0;
  private loadoutDragIndex = 0;
  private prevMach = 0;
  private realisticStall = true;
  private gLocEnabled = true;

  constructor(
    aircraftId: AircraftId,
    loadout: WeaponType[],
    options?: {
      startPos?: THREE.Vector3;
      startHeadingRad?: number;
      startSpeedMs?: number;
      startOnGround?: boolean;
      startOnCarrier?: boolean;
      engineRunning?: boolean;
      realisticStall?: boolean;
      gLocEnabled?: boolean;
    }
  ) {
    this.spec = AIRCRAFT_SPECS[aircraftId];
    this.realisticStall = options?.realisticStall ?? true;
    this.gLocEnabled = options?.gLocEnabled ?? true;

    let extraFuel = 0;
    for (const w of loadout) {
      const wSpec = WEAPON_CATALOG[w];
      this.loadoutMassKg += wSpec.massKg;
      this.loadoutDragIndex += wSpec.dragIndex;
      if (w === 'EXT_FUEL_TANK') extraFuel += 1400;
    }

    const totalFuel = this.spec.internalFuelKg + extraFuel;
    const startOnGround = options?.startOnGround ?? false;
    const startSpeed = options?.startSpeedMs ?? (startOnGround ? 0 : 235);
    const startPos = options?.startPos?.clone() ?? new THREE.Vector3(0, startOnGround ? 3.2 : 1800, 0);
    const heading = options?.startHeadingRad ?? 0;

    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), heading);
    const forwardVec = new THREE.Vector3(0, 0, -1).applyQuaternion(q);

    this.state = {
      position: startPos,
      velocity: forwardVec.multiplyScalar(startSpeed),
      quaternion: q,
      angularVelocity: new THREE.Vector3(),
      airspeedMs: startSpeed,
      indicatedAirspeedKts: startSpeed * 1.94384,
      mach: startSpeed / 340.29,
      altitudeM: startPos.y,
      radarAltitudeM: startPos.y,
      verticalSpeedMs: 0,
      aoaDeg: 0,
      sideslipDeg: 0,
      gForce: 1.0,
      maxGReached: 1.0,
      liftN: 0,
      dragN: 0,
      thrustN: 0,
      airDensityKgM3: RHO_SEA_LEVEL,
      throttle: startOnGround ? 0.0 : 0.72,
      afterburner: false,
      engineRunning: options?.engineRunning ?? true,
      engineRpmPct: options?.engineRunning === false ? 0 : startOnGround ? 62 : 88,
      fuelKg: totalFuel,
      maxFuelKg: totalFuel,
      currentMassKg: this.spec.emptyMassKg + totalFuel + this.loadoutMassKg,
      gearDown: startOnGround,
      gearTransition: startOnGround ? 1 : 0,
      flapsDown: startOnGround,
      flapsTransition: startOnGround ? 1 : 0,
      airbrakeActive: false,
      tailhookDown: options?.startOnCarrier ?? false,
      hookEngaged: false,
      onGround: startOnGround,
      onCarrier: options?.startOnCarrier ?? false,
      stalling: false,
      supersonic: false,
      justCrossedMach1: false,
      vaporConeIntensity: 0,
      gLocBlackout: 0,
      redOutIntensity: 0,
      gStrainLevel: 0,
      hullIntegrity: 100,
      headingDeg: THREE.MathUtils.radToDeg(-heading + Math.PI * 2) % 360,
      pitchDeg: 0,
      rollDeg: 0,
    };

    this.prevMach = this.state.mach;
  }

  public setOptions(realisticStall: boolean, gLocEnabled: boolean): void {
    this.realisticStall = realisticStall;
    this.gLocEnabled = gLocEnabled;
  }

  public removeWeaponMass(weapon: WeaponType): void {
    const wSpec = WEAPON_CATALOG[weapon];
    this.loadoutMassKg = Math.max(0, this.loadoutMassKg - wSpec.massKg);
    this.loadoutDragIndex = Math.max(0, this.loadoutDragIndex - wSpec.dragIndex);
  }

  public toggleEngine(): boolean {
    this.state.engineRunning = !this.state.engineRunning;
    if (!this.state.engineRunning) {
      this.state.afterburner = false;
    }
    return this.state.engineRunning;
  }

  public toggleGear(): boolean {
    if (this.state.onGround && this.state.gearDown) return true;
    this.state.gearDown = !this.state.gearDown;
    return this.state.gearDown;
  }

  public toggleFlaps(): boolean {
    this.state.flapsDown = !this.state.flapsDown;
    return this.state.flapsDown;
  }

  public toggleTailhook(): boolean {
    this.state.tailhookDown = !this.state.tailhookDown;
    if (!this.state.tailhookDown) {
      this.state.hookEngaged = false;
    }
    return this.state.tailhookDown;
  }

  public applyDamage(amount: number): void {
    this.state.hullIntegrity = Math.max(0, this.state.hullIntegrity - amount);
  }

  public step(
    dtRaw: number,
    inputs: ControlInputs,
    terrainHeightAt: (x: number, z: number) => number,
    carrier?: CarrierDeckBounds,
    windTurbulence?: THREE.Vector3
  ): void {
    const dt = Math.min(dtRaw, 0.05);
    if (dt <= 0) return;

    const s = this.state;

    // 1. Update mechanical transitions (gear, flaps, engine spool)
    s.gearTransition = THREE.MathUtils.damp(s.gearTransition, s.gearDown ? 1 : 0, 3.2, dt);
    s.flapsTransition = THREE.MathUtils.damp(s.flapsTransition, s.flapsDown ? 1 : 0, 4.0, dt);
    s.airbrakeActive = inputs.airbrake;

    // Throttle control
    if (typeof inputs.setThrottle === 'number') {
      s.throttle = THREE.MathUtils.clamp(inputs.setThrottle, 0, 1);
    } else if (inputs.throttleDelta !== 0) {
      s.throttle = THREE.MathUtils.clamp(s.throttle + inputs.throttleDelta * 0.55 * dt, 0, 1);
    }

    if (!s.engineRunning || s.fuelKg <= 0) {
      s.engineRpmPct = THREE.MathUtils.damp(s.engineRpmPct, 0, 1.1, dt);
      s.afterburner = false;
    } else {
      const targetRpm = 58 + s.throttle * 46;
      s.engineRpmPct = THREE.MathUtils.damp(s.engineRpmPct, targetRpm, 2.8, dt);
      s.afterburner = s.throttle > 0.85 && s.fuelKg > 1;
    }

    // 2. Atmospheric properties at altitude (ISA approximation)
    const alt = Math.max(0, s.position.y);
    const tempK = Math.max(216.65, 288.15 - 0.0065 * Math.min(alt, 11000));
    const speedOfSound = Math.sqrt(1.4 * 287.05 * tempK);
    const rho = RHO_SEA_LEVEL * Math.exp(-alt / 8500);
    s.airDensityKgM3 = rho;

    // 3. Basis vectors of aircraft
    _forward.set(0, 0, -1).applyQuaternion(s.quaternion).normalize();
    _up.set(0, 1, 0).applyQuaternion(s.quaternion).normalize();
    _right.set(1, 0, 0).applyQuaternion(s.quaternion).normalize();

    // Velocity relative to air (including wind turbulence)
    _localVel.copy(s.velocity);
    if (windTurbulence) {
      _localVel.sub(windTurbulence);
    }
    const speed = _localVel.length();
    s.airspeedMs = speed;
    s.mach = speed / speedOfSound;
    s.indicatedAirspeedKts = speed * Math.sqrt(rho / RHO_SEA_LEVEL) * 1.94384;

    // Sonic boom & vapor cone detection
    s.supersonic = s.mach >= 1.0;
    s.justCrossedMach1 = this.prevMach < 1.0 && s.mach >= 1.0;
    this.prevMach = s.mach;

    const transonicProximity = 1 - Math.min(1, Math.abs(s.mach - 1.0) / 0.14);
    const targetVapor = s.mach >= 0.92 && s.mach <= 1.14 ? transonicProximity * 0.95 : 0;
    s.vaporConeIntensity = THREE.MathUtils.damp(s.vaporConeIntensity, targetVapor, 8, dt);

    // 4. Local velocity components for AoA & Sideslip
    const vForward = _localVel.dot(_forward);
    const vUp = _localVel.dot(_up);
    const vRight = _localVel.dot(_right);

    const aoaRad = speed > 4 ? Math.atan2(-vUp, Math.max(1, Math.abs(vForward))) : 0;
    const betaRad = speed > 4 ? Math.atan2(vRight, Math.max(1, Math.abs(vForward))) : 0;
    s.aoaDeg = THREE.MathUtils.radToDeg(aoaRad);
    s.sideslipDeg = THREE.MathUtils.radToDeg(betaRad);

    // 5. Fuel & Mass calculation
    if (s.engineRunning && s.fuelKg > 0) {
      const baseFlow = this.spec.twinEngine ? 1.85 : 1.05;
      const abMultiplier = s.afterburner ? 3.8 : 0.25 + s.throttle * 0.85;
      const altitudeSavings = Math.max(0.45, rho / RHO_SEA_LEVEL);
      const burnKg = baseFlow * abMultiplier * altitudeSavings * dt;
      s.fuelKg = Math.max(0, s.fuelKg - burnKg);
    }
    s.currentMassKg = this.spec.emptyMassKg + s.fuelKg + this.loadoutMassKg;

    // 6. Aerodynamic Lift & Drag equations
    const qDyn = 0.5 * rho * speed * speed; // Dynamic pressure (Pa)
    const critAoaDeg = this.spec.thrustVectoring ? 26 : 19;
    const absAoaDeg = Math.abs(s.aoaDeg);

    // Stall detection (only airborne)
    s.stalling = this.realisticStall && !s.onGround && speed > 12 && absAoaDeg > critAoaDeg;

    // Lift coefficient CL(alpha) with stall drop-off
    let cl = 0;
    if (!s.stalling) {
      cl = 0.14 + 4.85 * aoaRad + s.flapsTransition * 0.48;
    } else {
      const excess = (absAoaDeg - critAoaDeg) / 18;
      const stallFactor = Math.max(0.28, 1 - excess * 0.72);
      cl = (0.14 + 4.85 * Math.sign(aoaRad) * THREE.MathUtils.degToRad(critAoaDeg)) * stallFactor;
    }
    cl = THREE.MathUtils.clamp(cl, -1.4, 2.15);

    const liftN = qDyn * this.spec.wingAreaM2 * cl;
    s.liftN = liftN;

    // Drag coefficient CD: parasite + induced + wave drag + devices
    const cd0Base = this.spec.id === 'E-22' ? 0.017 : 0.021;
    const cdDevices =
      s.gearTransition * 0.026 +
      s.flapsTransition * 0.038 +
      (s.airbrakeActive ? 0.068 : 0) +
      this.loadoutDragIndex;

    // Transonic wave drag spike around Mach 0.92 - 1.25
    let cdWave = 0;
    if (s.mach > 0.88) {
      const mDiff = s.mach - 1.03;
      cdWave = 0.036 * Math.exp(-(mDiff * mDiff) / 0.028) + (s.mach > 1.05 ? 0.012 : 0);
    }

    const kInduced = 0.072;
    const cd = cd0Base + cdDevices + cdWave + kInduced * cl * cl + (s.stalling ? 0.25 : 0);
    const dragN = qDyn * this.spec.wingAreaM2 * cd;
    s.dragN = dragN;

    // 7. Thrust calculation (decreases gently with altitude, increases slightly via ram air)
    let thrustN = 0;
    if (s.engineRunning && s.fuelKg > 0) {
      const spoolRatio = THREE.MathUtils.clamp((s.engineRpmPct - 30) / 74, 0, 1);
      const altThrustFactor = Math.pow(rho / RHO_SEA_LEVEL, 0.62);
      const machRamFactor = 1 + Math.min(0.28, s.mach * 0.14);
      if (s.afterburner) {
        const abBlend = (s.throttle - 0.85) / 0.15;
        thrustN = THREE.MathUtils.lerp(this.spec.maxThrustMilN, this.spec.maxThrustAbN, abBlend);
      } else {
        thrustN = this.spec.maxThrustMilN * (s.throttle / 0.85);
      }
      thrustN *= spoolRatio * altThrustFactor * machRamFactor;
      // Soft cap near aircraft max Mach
      if (s.mach > this.spec.maxMach) {
        thrustN *= Math.max(0.25, 1 - (s.mach - this.spec.maxMach) * 2.5);
      }
    }
    s.thrustN = thrustN;

    // 8. Control authority & angular dynamics (with G-LOC impairment)
    const pilotEfficiency = s.gLocBlackout > 0.72 ? 0.22 : 1.0;
    const controlAuthority = THREE.MathUtils.clamp(qDyn / 9500, 0.12, 1.35) * pilotEfficiency;
    const tvBonus = this.spec.thrustVectoring && s.engineRunning ? 0.42 : 0;

    const maxPitchRate = (this.spec.id === 'E-22' ? 1.55 : this.spec.id === 'E-16' ? 1.42 : 1.24) * (controlAuthority + tvBonus);
    const maxRollRate = (this.spec.id === 'E-16' ? 3.5 : this.spec.id === 'E-22' ? 3.3 : 2.85) * (controlAuthority + tvBonus * 0.5);
    const maxYawRate = 0.68 * (controlAuthority + tvBonus * 0.6);

    let targetPitchRate = inputs.pitch * maxPitchRate;
    let targetRollRate = -inputs.roll * maxRollRate;
    let targetYawRate = -inputs.yaw * maxYawRate;

    // Stall nose-drop & wing-drop torque
    if (s.stalling) {
      targetPitchRate -= 0.48;
      targetRollRate += Math.sin(performance.now() * 0.004) * 0.85;
    }

    // Natural weathervane stability (reduces sideslip)
    targetYawRate -= betaRad * 1.6;
    targetPitchRate -= aoaRad * (s.stalling ? 0.65 : 0.22);

    // Ground handling: disable roll while wheels are planted, use nosewheel steering
    if (s.onGround) {
      targetRollRate = 0;
      targetYawRate = -inputs.yaw * Math.min(0.95, 0.35 + speed * 0.012);
      if (speed < 48) {
        targetPitchRate = Math.max(0, targetPitchRate * 0.15);
      }
    }

    s.angularVelocity.x = THREE.MathUtils.damp(s.angularVelocity.x, targetPitchRate, 6.2, dt);
    s.angularVelocity.y = THREE.MathUtils.damp(s.angularVelocity.y, targetYawRate, 5.5, dt);
    s.angularVelocity.z = THREE.MathUtils.damp(s.angularVelocity.z, targetRollRate, 8.5, dt);

    // Apply local rotation deltas
    _rotDelta.setFromAxisAngle(_axisX, s.angularVelocity.x * dt);
    s.quaternion.multiply(_rotDelta);
    _rotDelta.setFromAxisAngle(_axisY, s.angularVelocity.y * dt);
    s.quaternion.multiply(_rotDelta);
    _rotDelta.setFromAxisAngle(_axisZ, s.angularVelocity.z * dt);
    s.quaternion.multiply(_rotDelta);
    s.quaternion.normalize();

    // 9. Sum Forces & Integrate Velocity
    _gravityForce.set(0, -s.currentMassKg * GRAVITY, 0);
    _thrustForce.copy(_forward).multiplyScalar(thrustN);
    _liftForce.copy(_up).multiplyScalar(liftN);

    if (speed > 0.2) {
      _dragForce.copy(_localVel).normalize().multiplyScalar(-dragN);
    } else {
      _dragForce.set(0, 0, 0);
    }

    // Side force damping (keel/fuselage lateral resistance so jet flies like an airplane, not a space pod)
    const sideForceN = -vRight * rho * speed * this.spec.wingAreaM2 * 0.85;
    _sideForce.copy(_right).multiplyScalar(sideForceN);

    _totalForce
      .copy(_gravityForce)
      .add(_thrustForce)
      .add(_liftForce)
      .add(_dragForce)
      .add(_sideForce);

    // Acceleration
    const accelX = _totalForce.x / s.currentMassKg;
    const accelY = _totalForce.y / s.currentMassKg;
    const accelZ = _totalForce.z / s.currentMassKg;

    // G-Force experienced by pilot along aircraft vertical axis (+1G = level flight)
    const netAeroForceUp = (_liftForce.dot(_up) + _thrustForce.dot(_up) + _dragForce.dot(_up)) / s.currentMassKg;
    const centrifugalG = (s.angularVelocity.x * vForward) / GRAVITY;
    const instantG = netAeroForceUp / GRAVITY + centrifugalG * 0.35;
    s.gForce = THREE.MathUtils.damp(s.gForce, THREE.MathUtils.clamp(instantG, -4.5, 11.5), 10, dt);
    if (Math.abs(s.gForce) > s.maxGReached) {
      s.maxGReached = Math.abs(s.gForce);
    }

    // G-LOC & Red-Out physiology
    if (this.gLocEnabled && !s.onGround) {
      if (s.gForce > 6.2) {
        const rate = (s.gForce - 6.2) * 0.16;
        s.gStrainLevel = Math.min(1, s.gStrainLevel + rate * dt);
      } else {
        s.gStrainLevel = Math.max(0, s.gStrainLevel - 0.32 * dt);
      }
      const targetBlackout = s.gStrainLevel > 0.3 ? (s.gStrainLevel - 0.3) / 0.7 : 0;
      s.gLocBlackout = THREE.MathUtils.damp(s.gLocBlackout, targetBlackout, 4.5, dt);

      const targetRed = s.gForce < -2.0 ? Math.min(0.85, (-s.gForce - 2.0) * 0.35) : 0;
      s.redOutIntensity = THREE.MathUtils.damp(s.redOutIntensity, targetRed, 5.5, dt);
    } else {
      s.gStrainLevel = 0;
      s.gLocBlackout = THREE.MathUtils.damp(s.gLocBlackout, 0, 5, dt);
      s.redOutIntensity = THREE.MathUtils.damp(s.redOutIntensity, 0, 5, dt);
    }

    s.velocity.x += accelX * dt;
    s.velocity.y += accelY * dt;
    s.velocity.z += accelZ * dt;

    // 10. Ground, Terrain & Aircraft Carrier Deck Contact Physics
    const groundY = terrainHeightAt(s.position.x, s.position.z);
    let surfaceHeight = groundY;
    let overCarrierDeck = false;

    if (carrier) {
      _relCarrier.copy(s.position).sub(carrier.position);
      const along = _relCarrier.dot(carrier.forward);
      const across = _relCarrier.dot(carrier.right);
      if (
        Math.abs(along) <= carrier.length * 0.5 &&
        Math.abs(across) <= carrier.width * 0.5
      ) {
        overCarrierDeck = true;
        if (carrier.deckHeight > surfaceHeight) {
          surfaceHeight = carrier.deckHeight;
        }
      }
    }

    const gearClearance = s.gearTransition > 0.5 ? 2.6 : 1.1;
    const nextY = s.position.y + s.velocity.y * dt;

    if (nextY <= surfaceHeight + gearClearance) {
      const impactRate = -s.velocity.y;
      s.position.y = surfaceHeight + gearClearance;

      if (!s.onGround && impactRate > 12 && (!s.gearDown || impactRate > 22)) {
        // Hard crash / belly scrape damage
        this.applyDamage(Math.min(45, (impactRate - 10) * 2.4));
      }

      if (s.velocity.y < 0) s.velocity.y = 0;
      s.onGround = true;
      s.onCarrier = overCarrierDeck;

      // Flatten roll & pitch slowly on deck/runway
      _eulerScratch.setFromQuaternion(s.quaternion, 'YXZ');
      _eulerScratch.z = THREE.MathUtils.damp(_eulerScratch.z, 0, 9, dt);
      _eulerScratch.x = THREE.MathUtils.clamp(
        THREE.MathUtils.damp(_eulerScratch.x, Math.max(-0.04, _eulerScratch.x), 4, dt),
        -0.06,
        0.24
      );
      s.quaternion.setFromEuler(_eulerScratch);

      // Carrier Arresting Hook engagement
      if (overCarrierDeck && carrier && s.tailhookDown && !s.hookEngaged && speed > 18) {
        _relCarrier.copy(s.position).sub(carrier.position);
        const along = _relCarrier.dot(carrier.forward);
        if (along > -carrier.length * 0.42 && along < carrier.length * 0.15) {
          s.hookEngaged = true;
        }
      }

      if (s.hookEngaged && carrier) {
        // Rapid arresting wire deceleration relative to carrier speed
        const relVelZ = s.velocity.length();
        const decel = Math.max(0, relVelZ - carrier.speedMs);
        if (decel > 1.5 && s.throttle < 0.7) {
          const brakeFactor = Math.exp(-3.4 * dt);
          s.velocity.multiplyScalar(brakeFactor);
        } else if (s.throttle >= 0.85) {
          // Bolter / Catapult release
          s.hookEngaged = false;
        }
      }

      // Wheel brakes & rolling friction
      if (inputs.wheelBrake) {
        s.velocity.multiplyScalar(Math.exp(-2.2 * dt));
      } else {
        s.velocity.multiplyScalar(Math.exp(-0.08 * dt));
      }

      // Carrier catapult launch boost when on deck & throttle > 80%
      if (overCarrierDeck && carrier && s.throttle > 0.8 && !s.hookEngaged && speed < 85) {
        s.velocity.addScaledVector(_forward, 38 * dt);
      }
    } else {
      s.onGround = false;
      s.onCarrier = false;
      s.hookEngaged = false;
      s.position.y = nextY;
    }

    s.position.x += s.velocity.x * dt;
    s.position.z += s.velocity.z * dt;

    // World bounds soft turnback (35km x 35km theater)
    const maxRange = 17500;
    if (Math.abs(s.position.x) > maxRange) {
      s.position.x = Math.sign(s.position.x) * maxRange;
      s.velocity.x *= -0.5;
    }
    if (Math.abs(s.position.z) > maxRange) {
      s.position.z = Math.sign(s.position.z) * maxRange;
      s.velocity.z *= -0.5;
    }
    if (s.position.y > 16500) {
      s.position.y = 16500;
      if (s.velocity.y > 0) s.velocity.y = 0;
    }

    // 11. Telemetry readouts
    s.altitudeM = Math.max(0, s.position.y);
    s.radarAltitudeM = Math.max(0, s.position.y - surfaceHeight);
    s.verticalSpeedMs = s.velocity.y;

    _eulerScratch.setFromQuaternion(s.quaternion, 'YXZ');
    s.pitchDeg = THREE.MathUtils.radToDeg(_eulerScratch.x);
    s.rollDeg = THREE.MathUtils.radToDeg(_eulerScratch.z);
    let hdg = THREE.MathUtils.radToDeg(-_eulerScratch.y) % 360;
    if (hdg < 0) hdg += 360;
    s.headingDeg = hdg;
  }
}
