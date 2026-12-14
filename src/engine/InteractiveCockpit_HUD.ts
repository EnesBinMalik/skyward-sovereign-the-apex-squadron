/**
 * InteractiveCockpit_HUD.ts
 * SKYWARD SOVEREIGN: THE APEX SQUADRON — E-Studios (Enes Öztürk)
 * Tam Tıklanabilir 3D Kokpit:
 * - Gerçek zamanlı HUD Camı (Pitch Ladder, Hız/İrtifa Bantları, Kilit Kutusu, Mach, G, AoA)
 * - 3 Adet Canlı MFD Ekranı (MFD-1 Radar/RWR, MFD-2 Taktik Harita, MFD-3 Silah/Yakıt/Motor)
 * - Fiziksel Tıklanabilir Şalterler (Motor, Master Arm, İniş Takımı, Flap, Tailhook, Kokpit Işığı, NVG)
 * - Oyuncu girdileriyle birebir senkronize 3D Gaz Kolu, Lövye ve Pilot Elleri
 */

import * as THREE from 'three';
import { PhysicsState } from './Aerodynamics_Physics';
import { WeaponsState } from './Weapons_Radar_Countermeasures';
import { WEAPON_CATALOG } from './FlightAcademy_SaveSystem';

export type CockpitControlId =
  | 'ENGINE_START'
  | 'MASTER_ARM'
  | 'GEAR_LEVER'
  | 'FLAP_LEVER'
  | 'TAILHOOK_LEVER'
  | 'COCKPIT_LIGHT'
  | 'NVG_SWITCH'
  | 'MFD_LEFT'
  | 'MFD_CENTER'
  | 'MFD_RIGHT';

export interface CockpitControlMeta {
  controlId: CockpitControlId;
  label: string;
}

export class InteractiveCockpit_HUD {
  public root: THREE.Group;
  public clickables: THREE.Object3D[] = [];
  public cockpitFloodLight: THREE.PointLight;

  // Dynamic articulated 3D parts
  private stickPivot: THREE.Group;
  private throttlePivot: THREE.Group;
  private switchMeshes: Map<CockpitControlId, THREE.Mesh> = new Map();

  // Canvases & Textures
  private hudCanvas: HTMLCanvasElement;
  private hudCtx: CanvasRenderingContext2D;
  private hudTex: THREE.CanvasTexture;

  private mfdLeftCanvas: HTMLCanvasElement;
  private mfdLeftCtx: CanvasRenderingContext2D;
  private mfdLeftTex: THREE.CanvasTexture;

  private mfdCenterCanvas: HTMLCanvasElement;
  private mfdCenterCtx: CanvasRenderingContext2D;
  private mfdCenterTex: THREE.CanvasTexture;

  private mfdRightCanvas: HTMLCanvasElement;
  private mfdRightCtx: CanvasRenderingContext2D;
  private mfdRightTex: THREE.CanvasTexture;

  private cockpitLightOn = true;
  private nvgOn = false;

  constructor() {
    this.root = new THREE.Group();

    const dashMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.72,
      metalness: 0.35,
    });
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.45,
      metalness: 0.72,
    });
    const suitMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.85,
      metalness: 0.1,
    });
    const gloveMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.7,
      metalness: 0.2,
    });

    // Cockpit interior flood light
    this.cockpitFloodLight = new THREE.PointLight(0x38bdf8, 0.9, 3.2);
    this.cockpitFloodLight.position.set(0, 0.52, -0.35);
    this.root.add(this.cockpitFloodLight);

    // 1. Tub / Glareshield / Side Consoles
    const frontDash = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.28, 0.52), dashMat);
    frontDash.position.set(0, 0.08, -0.78);
    frontDash.rotation.x = 0.14;
    this.root.add(frontDash);

    const glareShield = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.05, 0.32), frameMat);
    glareShield.position.set(0, 0.24, -0.76);
    this.root.add(glareShield);

    const leftConsole = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.92), dashMat);
    leftConsole.position.set(-0.42, -0.14, -0.25);
    this.root.add(leftConsole);

    const rightConsole = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.92), dashMat);
    rightConsole.position.set(0.42, -0.14, -0.25);
    this.root.add(rightConsole);

    // Canopy Arch Bow & Side Rails (clean unobstructed forward view)
    const archGeo = new THREE.TorusGeometry(0.62, 0.028, 8, 28, Math.PI * 1.05);
    const canopyArch = new THREE.Mesh(archGeo, frameMat);
    canopyArch.position.set(0, 0.18, -0.68);
    canopyArch.rotation.z = -0.08;
    canopyArch.rotation.x = 0.22;
    this.root.add(canopyArch);

    const railGeo = new THREE.BoxGeometry(0.035, 0.035, 1.0);
    const railL = new THREE.Mesh(railGeo, frameMat);
    railL.position.set(-0.54, 0.16, -0.22);
    this.root.add(railL);
    const railR = new THREE.Mesh(railGeo, frameMat);
    railR.position.set(0.54, 0.16, -0.22);
    this.root.add(railR);

    // 2. Real-Time Glass HUD Combiner
    this.hudCanvas = document.createElement('canvas');
    this.hudCanvas.width = 768;
    this.hudCanvas.height = 768;
    this.hudCtx = this.hudCanvas.getContext('2d')!;
    this.hudTex = new THREE.CanvasTexture(this.hudCanvas);
    this.hudTex.colorSpace = THREE.SRGBColorSpace;

    const hudGlassMat = new THREE.MeshBasicMaterial({
      map: this.hudTex,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const hudGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), hudGlassMat);
    hudGlass.position.set(0, 0.43, -0.66);
    hudGlass.rotation.x = -0.12;
    hudGlass.renderOrder = 20;
    this.root.add(hudGlass);

    // HUD Frame Struts
    const hudStrutGeo = new THREE.BoxGeometry(0.015, 0.4, 0.02);
    const strutL = new THREE.Mesh(hudStrutGeo, frameMat);
    strutL.position.set(-0.21, 0.41, -0.66);
    strutL.rotation.x = -0.12;
    this.root.add(strutL);
    const strutR = new THREE.Mesh(hudStrutGeo, frameMat);
    strutR.position.set(0.21, 0.41, -0.66);
    strutR.rotation.x = -0.12;
    this.root.add(strutR);

    // 3. Three Live MFD Displays (Left, Center-Lower, Right)
    this.mfdLeftCanvas = document.createElement('canvas');
    this.mfdLeftCanvas.width = 512;
    this.mfdLeftCanvas.height = 512;
    this.mfdLeftCtx = this.mfdLeftCanvas.getContext('2d')!;
    this.mfdLeftTex = new THREE.CanvasTexture(this.mfdLeftCanvas);
    this.mfdLeftTex.colorSpace = THREE.SRGBColorSpace;

    this.mfdCenterCanvas = document.createElement('canvas');
    this.mfdCenterCanvas.width = 512;
    this.mfdCenterCanvas.height = 512;
    this.mfdCenterCtx = this.mfdCenterCanvas.getContext('2d')!;
    this.mfdCenterTex = new THREE.CanvasTexture(this.mfdCenterCanvas);
    this.mfdCenterTex.colorSpace = THREE.SRGBColorSpace;

    this.mfdRightCanvas = document.createElement('canvas');
    this.mfdRightCanvas.width = 512;
    this.mfdRightCanvas.height = 512;
    this.mfdRightCtx = this.mfdRightCanvas.getContext('2d')!;
    this.mfdRightTex = new THREE.CanvasTexture(this.mfdRightCanvas);
    this.mfdRightTex.colorSpace = THREE.SRGBColorSpace;

    this.addMfdScreen('MFD_LEFT', 'Radar / RWR Modu (Tıkla)', this.mfdLeftTex, new THREE.Vector3(-0.26, 0.14, -0.53));
    this.addMfdScreen('MFD_CENTER', 'Hedef Değiştir (Tıkla)', this.mfdCenterTex, new THREE.Vector3(0, 0.09, -0.54));
    this.addMfdScreen('MFD_RIGHT', 'Silah Seçimi (Tıkla)', this.mfdRightTex, new THREE.Vector3(0.26, 0.14, -0.53));

    // 4. Physical Clickable Switches & Levers
    this.addSwitch('ENGINE_START', 'Motor Çalıştır / Durdur', new THREE.Vector3(-0.37, 0.0, -0.35), 0x22c55e, 0.045);
    this.addSwitch('MASTER_ARM', 'Ana Silah Kilidi (Master Arm)', new THREE.Vector3(-0.15, 0.23, -0.58), 0xef4444, 0.038);
    this.addSwitch('GEAR_LEVER', 'İniş Takımı Kolu (G)', new THREE.Vector3(-0.36, 0.12, -0.52), 0xf59e0b, 0.045);
    this.addSwitch('FLAP_LEVER', 'Kanat Flapları (L)', new THREE.Vector3(-0.37, 0.0, -0.18), 0x38bdf8, 0.04);
    this.addSwitch('TAILHOOK_LEVER', 'Yakalama Kancası (H)', new THREE.Vector3(0.36, 0.12, -0.52), 0xeab308, 0.045);
    this.addSwitch('COCKPIT_LIGHT', 'Kokpit Aydınlatma', new THREE.Vector3(0.37, 0.0, -0.35), 0x60a5fa, 0.036);
    this.addSwitch('NVG_SWITCH', 'Gece Görüş Vizörü (N)', new THREE.Vector3(0.15, 0.23, -0.58), 0x10b981, 0.038);

    // 5. Articulated Joystick + Pilot Right Hand/Forearm
    this.stickPivot = new THREE.Group();
    this.stickPivot.position.set(0.25, -0.14, -0.22);
    const stickShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.022, 0.2, 10),
      frameMat
    );
    stickShaft.position.y = 0.1;
    this.stickPivot.add(stickShaft);
    const stickGrip = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.075, 0.045), gloveMat);
    stickGrip.position.y = 0.21;
    this.stickPivot.add(stickGrip);

    // Right Forearm & Gloved Hand
    const rightForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.045, 0.28, 10), suitMat);
    rightForearm.rotation.x = Math.PI / 2.3;
    rightForearm.rotation.z = -0.15;
    rightForearm.position.set(0.04, 0.16, 0.14);
    this.stickPivot.add(rightForearm);
    this.root.add(this.stickPivot);

    // 6. Articulated Throttle Lever + Pilot Left Hand/Forearm
    this.throttlePivot = new THREE.Group();
    this.throttlePivot.position.set(-0.34, -0.03, -0.24);
    const thrTrack = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.24), frameMat);
    this.throttlePivot.add(thrTrack);

    const thrHandleGroup = new THREE.Group();
    const thrLever = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, 0.055), gloveMat);
    thrLever.position.y = 0.04;
    thrHandleGroup.add(thrLever);

    const leftForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.045, 0.28, 10), suitMat);
    leftForearm.rotation.x = Math.PI / 2.2;
    leftForearm.rotation.z = 0.15;
    leftForearm.position.set(-0.04, 0.03, 0.14);
    thrHandleGroup.add(leftForearm);

    thrHandleGroup.name = 'THROTTLE_GRIP';
    this.throttlePivot.add(thrHandleGroup);
    this.root.add(this.throttlePivot);
  }

  private addMfdScreen(
    id: CockpitControlId,
    label: string,
    tex: THREE.CanvasTexture,
    pos: THREE.Vector3
  ): void {
    const bezel = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.21, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.65 })
    );
    bezel.position.copy(pos);
    bezel.rotation.x = -0.18;
    this.root.add(bezel);

    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.19, 0.185),
      new THREE.MeshBasicMaterial({ map: tex })
    );
    screen.position.copy(pos).add(new THREE.Vector3(0, 0, 0.012));
    screen.rotation.x = -0.18;
    screen.userData = { controlId: id, label } satisfies CockpitControlMeta;
    this.root.add(screen);
    this.clickables.push(screen);
  }

  private addSwitch(
    id: CockpitControlId,
    label: string,
    pos: THREE.Vector3,
    colorHex: number,
    size: number
  ): void {
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(size * 1.4, size * 0.6, size * 1.4),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.7 })
    );
    base.position.copy(pos);
    this.root.add(base);

    const toggle = new THREE.Mesh(
      new THREE.CylinderGeometry(size * 0.28, size * 0.32, size * 1.6, 10),
      new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.35,
        roughness: 0.35,
        metalness: 0.5,
      })
    );
    toggle.position.copy(pos).add(new THREE.Vector3(0, size * 0.6, 0));
    toggle.userData = { controlId: id, label } satisfies CockpitControlMeta;
    this.root.add(toggle);
    this.clickables.push(toggle);
    this.switchMeshes.set(id, toggle);
  }

  public setCockpitLight(on: boolean): void {
    this.cockpitLightOn = on;
    this.cockpitFloodLight.intensity = on ? 0.95 : 0.12;
  }

  public isCockpitLightOn(): boolean {
    return this.cockpitLightOn;
  }

  public setNvg(on: boolean): void {
    this.nvgOn = on;
  }

  public isNvgOn(): boolean {
    return this.nvgOn;
  }

  public update(params: {
    dt: number;
    pitchInput: number;
    rollInput: number;
    physics: PhysicsState;
    weapons: WeaponsState;
    hudColor: 'GREEN' | 'AMBER' | 'CYAN';
    camera: THREE.Camera;
    objectiveLabel: string;
    objectivePos: THREE.Vector3 | null;
    lockedTargetScreenPos: { x: number; y: number; visible: boolean; distM: number; callsign: string } | null;
  }): void {
    const {
      dt,
      pitchInput,
      rollInput,
      physics,
      weapons,
      hudColor,
      objectiveLabel,
      objectivePos,
      lockedTargetScreenPos,
    } = params;

    // 1. Animate 3D Joystick & Throttle in sync with pilot inputs
    this.stickPivot.rotation.x = THREE.MathUtils.damp(this.stickPivot.rotation.x, -pitchInput * 0.28, 14, dt);
    this.stickPivot.rotation.z = THREE.MathUtils.damp(this.stickPivot.rotation.z, -rollInput * 0.32, 14, dt);

    const thrGrip = this.throttlePivot.getObjectByName('THROTTLE_GRIP');
    if (thrGrip) {
      const targetZ = 0.09 - physics.throttle * 0.18;
      thrGrip.position.z = THREE.MathUtils.damp(thrGrip.position.z, targetZ, 12, dt);
    }

    // 2. Animate physical toggle switches
    this.animateSwitch('ENGINE_START', physics.engineRunning);
    this.animateSwitch('MASTER_ARM', weapons.masterArm);
    this.animateSwitch('GEAR_LEVER', physics.gearDown);
    this.animateSwitch('FLAP_LEVER', physics.flapsDown);
    this.animateSwitch('TAILHOOK_LEVER', physics.tailhookDown);
    this.animateSwitch('COCKPIT_LIGHT', this.cockpitLightOn);
    this.animateSwitch('NVG_SWITCH', this.nvgOn);

    // 3. Draw Glass HUD
    this.drawHud(physics, weapons, hudColor, lockedTargetScreenPos);
    this.hudTex.needsUpdate = true;

    // 4. Draw 3 MFD Screens
    this.drawMfdLeftRadar(physics, weapons);
    this.mfdLeftTex.needsUpdate = true;

    this.drawMfdCenterMap(physics, weapons, objectivePos, objectiveLabel);
    this.mfdCenterTex.needsUpdate = true;

    this.drawMfdRightSystems(physics, weapons);
    this.mfdRightTex.needsUpdate = true;
  }

  private animateSwitch(id: CockpitControlId, active: boolean): void {
    const mesh = this.switchMeshes.get(id);
    if (!mesh) return;
    mesh.rotation.x = active ? -0.45 : 0.45;
    const mat = mesh.material as THREE.MeshStandardMaterial;
    mat.emissiveIntensity = active ? 0.65 : 0.12;
  }

  private getHudColorStr(hudColor: 'GREEN' | 'AMBER' | 'CYAN'): string {
    if (hudColor === 'AMBER') return '#f59e0b';
    if (hudColor === 'CYAN') return '#22d3ee';
    return '#4ade80';
  }

  private drawHud(
    p: PhysicsState,
    w: WeaponsState,
    hudColor: 'GREEN' | 'AMBER' | 'CYAN',
    lockedTargetScreen: { x: number; y: number; visible: boolean; distM: number; callsign: string } | null
  ): void {
    const ctx = this.hudCtx;
    const W = 768;
    const H = 768;
    const cx = W / 2;
    const cy = H / 2;
    const col = this.getHudColorStr(hudColor);

    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = col;
    ctx.fillStyle = col;
    ctx.lineWidth = 3;
    ctx.font = 'bold 24px "JetBrains Mono", monospace';

    // Center Bore Cross
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy);
    ctx.lineTo(cx - 5, cy);
    ctx.moveTo(cx + 5, cy);
    ctx.lineTo(cx + 16, cy);
    ctx.moveTo(cx, cy - 16);
    ctx.lineTo(cx, cy - 5);
    ctx.stroke();

    // Pitch Ladder (rotated by roll, shifted by pitch)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(THREE.MathUtils.degToRad(p.rollDeg));
    const pxPerDeg = 9;
    for (let deg = -40; deg <= 40; deg += 10) {
      const yOff = (p.pitchDeg - deg) * pxPerDeg;
      if (Math.abs(yOff) > 210) continue;
      ctx.beginPath();
      if (deg === 0) {
        // Horizon Line
        ctx.moveTo(-165, yOff);
        ctx.lineTo(-42, yOff);
        ctx.moveTo(42, yOff);
        ctx.lineTo(165, yOff);
      } else {
        if (deg < 0) ctx.setLineDash([8, 6]);
        else ctx.setLineDash([]);
        ctx.moveTo(-95, yOff);
        ctx.lineTo(-35, yOff);
        ctx.lineTo(-35, yOff + (deg > 0 ? 10 : -10));
        ctx.moveTo(95, yOff);
        ctx.lineTo(35, yOff);
        ctx.lineTo(35, yOff + (deg > 0 ? 10 : -10));
        ctx.font = 'bold 18px "JetBrains Mono", monospace';
        ctx.fillText(`${deg}`, -135, yOff + 6);
        ctx.fillText(`${deg}`, 103, yOff + 6);
      }
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();

    // Velocity Vector (Flight Path Marker)
    const fpmX = THREE.MathUtils.clamp(cx + p.sideslipDeg * 8, 180, W - 180);
    const fpmY = THREE.MathUtils.clamp(cy + p.aoaDeg * 8, 180, H - 180);
    ctx.beginPath();
    ctx.arc(fpmX, fpmY, 13, 0, Math.PI * 2);
    ctx.moveTo(fpmX - 24, fpmY);
    ctx.lineTo(fpmX - 13, fpmY);
    ctx.moveTo(fpmX + 13, fpmY);
    ctx.lineTo(fpmX + 24, fpmY);
    ctx.moveTo(fpmX, fpmY - 13);
    ctx.lineTo(fpmX, fpmY - 22);
    ctx.stroke();

    // Left Airspeed Box (Knots & Mach)
    ctx.font = 'bold 26px "JetBrains Mono", monospace';
    ctx.strokeRect(58, cy - 26, 118, 48);
    ctx.fillText(`${Math.round(p.indicatedAirspeedKts)}`, 72, cy + 7);
    ctx.font = 'bold 20px "JetBrains Mono", monospace';
    ctx.fillText(`M ${p.mach.toFixed(2)}`, 62, cy + 52);
    ctx.fillText(`G ${p.gForce.toFixed(1)}`, 62, cy + 82);
    ctx.fillText(`AOA ${p.aoaDeg.toFixed(1)}°`, 62, cy + 112);

    // Right Altitude Box (Meters & VSI)
    ctx.font = 'bold 26px "JetBrains Mono", monospace';
    ctx.strokeRect(W - 184, cy - 26, 126, 48);
    ctx.fillText(`${Math.round(p.altitudeM)}m`, W - 172, cy + 7);
    ctx.font = 'bold 20px "JetBrains Mono", monospace';
    ctx.fillText(`R ${Math.round(p.radarAltitudeM)}m`, W - 180, cy + 52);
    ctx.fillText(`VS ${p.verticalSpeedMs >= 0 ? '+' : ''}${Math.round(p.verticalSpeedMs)}`, W - 180, cy + 82);

    // Top Heading Tape
    ctx.strokeRect(cx - 56, 56, 112, 38);
    ctx.font = 'bold 24px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.round(p.headingDeg).toString().padStart(3, '0')}°`, cx, 83);
    ctx.textAlign = 'left';

    // Bottom Left: Master Arm & Selected Weapon
    ctx.font = 'bold 20px "JetBrains Mono", monospace';
    ctx.fillText(w.masterArm ? 'ARM: AKTİF' : 'ARM: GÜVENLİ', 58, H - 110);
    const selLabel =
      w.selectedWeapon === 'CANNON'
        ? `TOP 20MM (${w.cannonAmmo})`
        : `${WEAPON_CATALOG[w.selectedWeapon].shortName} (${w.stations.filter((s) => s === w.selectedWeapon).length})`;
    ctx.fillText(selLabel, 58, H - 78);
    ctx.fillText(`MOD: ${w.radarMode === 'DOGFIGHT_HMCS' ? 'HMCS' : w.radarMode}`, 58, H - 46);

    // Bottom Right: Gear / Flaps / Hook / Fuel
    ctx.textAlign = 'right';
    ctx.fillText(`YAKIT ${Math.round(p.fuelKg)}kg`, W - 58, H - 110);
    ctx.fillText(`CHF ${w.chaffCount} / FLR ${w.flareCount}`, W - 58, H - 78);
    const states: string[] = [];
    if (p.gearDown) states.push('İNİŞ TAK.');
    if (p.flapsDown) states.push('FLAP');
    if (p.tailhookDown) states.push('KANCA');
    if (p.afterburner) states.push('AB');
    ctx.fillText(states.join(' · ') || 'TEMİZ', W - 58, H - 46);
    ctx.textAlign = 'left';

    // Target Lock Reticle on HUD
    if (lockedTargetScreen && lockedTargetScreen.visible) {
      const tx = THREE.MathUtils.clamp(lockedTargetScreen.x * W, 90, W - 90);
      const ty = THREE.MathUtils.clamp(lockedTargetScreen.y * H, 90, H - 90);
      ctx.save();
      ctx.strokeStyle = w.lockProgress >= 0.92 ? '#ef4444' : '#f59e0b';
      ctx.fillStyle = ctx.strokeStyle;
      ctx.lineWidth = 3;
      const boxS = 26;
      ctx.strokeRect(tx - boxS, ty - boxS, boxS * 2, boxS * 2);
      if (w.lockProgress >= 0.92) {
        ctx.beginPath();
        ctx.arc(tx, ty, 34, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.font = 'bold 18px "JetBrains Mono", monospace';
      ctx.fillText(`${lockedTargetScreen.callsign}`, tx + 34, ty - 6);
      ctx.fillText(`${(lockedTargetScreen.distM / 1000).toFixed(1)} km`, tx + 34, ty + 16);
      ctx.restore();
    }

    // Critical HUD Alerts
    ctx.textAlign = 'center';
    if (w.rwrStatus === 'MISSILE_LAUNCH') {
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 30px "JetBrains Mono", monospace';
      ctx.fillText('FÜZE KİLİDİ — CHAFF / FLARE!', cx, 145);
    } else if (p.stalling) {
      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 28px "JetBrains Mono", monospace';
      ctx.fillText('STALL — BURUN BAS!', cx, 145);
    } else if (p.radarAltitudeM < 120 && !p.onGround && !p.gearDown) {
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 28px "JetBrains Mono", monospace';
      ctx.fillText('ALÇAK İRTİFA — YÜKSEL!', cx, 145);
    }
    ctx.textAlign = 'left';
  }

  private drawMfdLeftRadar(p: PhysicsState, w: WeaponsState): void {
    const ctx = this.mfdLeftCtx;
    const S = 512;
    const cx = S / 2;
    const cy = S / 2;

    ctx.fillStyle = '#050b10';
    ctx.fillRect(0, 0, S, S);

    // Header
    ctx.fillStyle = '#22c55e';
    ctx.font = 'bold 20px "JetBrains Mono", monospace';
    ctx.fillText(`RADAR · ${w.radarMode === 'DOGFIGHT_HMCS' ? 'HMCS' : w.radarMode}`, 20, 32);
    ctx.fillText(`RWR: ${w.rwrStatus}`, 290, 32);

    // Range Rings
    ctx.strokeStyle = 'rgba(34, 197, 94, 0.28)';
    ctx.lineWidth = 2;
    for (const r of [70, 140, 210]) {
      ctx.beginPath();
      ctx.arc(cx, cy + 20, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Scan Cone
    ctx.strokeStyle = 'rgba(34, 197, 94, 0.45)';
    ctx.beginPath();
    ctx.moveTo(cx, cy + 20);
    ctx.lineTo(cx - 125, cy - 160);
    ctx.moveTo(cx, cy + 20);
    ctx.lineTo(cx + 125, cy - 160);
    ctx.stroke();

    // Radar Contacts
    const maxRange = 20000;
    for (const c of w.radarContacts) {
      const normDist = Math.min(1, c.distanceM / maxRange) * 205;
      const sx = cx + Math.sin(c.bearingRad) * normDist;
      const sy = cy + 20 - Math.cos(c.bearingRad) * normDist;
      const isLocked = c.target.id === w.lockedTargetId;

      ctx.fillStyle = !c.target.isHostile
        ? '#38bdf8'
        : isLocked
        ? '#ef4444'
        : '#f59e0b';
      if (c.target.isAirborne) {
        ctx.fillRect(sx - 6, sy - 6, 12, 12);
      } else {
        ctx.beginPath();
        ctx.moveTo(sx, sy - 7);
        ctx.lineTo(sx + 7, sy + 6);
        ctx.lineTo(sx - 7, sy + 6);
        ctx.closePath();
        ctx.fill();
      }
      if (isLocked) {
        ctx.strokeStyle = '#ef4444';
        ctx.strokeRect(sx - 12, sy - 12, 24, 24);
      }
    }

    // RWR Threats on outer circle
    for (const thr of w.rwrThreats) {
      const rx = cx + Math.sin(thr.bearingRad) * 195;
      const ry = cy + 20 - Math.cos(thr.bearingRad) * 195;
      ctx.fillStyle = thr.status === 'LAUNCH' ? '#ef4444' : '#f59e0b';
      ctx.font = 'bold 16px "JetBrains Mono", monospace';
      ctx.fillText(thr.label, rx - 14, ry + 5);
    }

    // Own Aircraft Icon
    ctx.strokeStyle = '#4ade80';
    ctx.beginPath();
    ctx.moveTo(cx, cy + 8);
    ctx.lineTo(cx - 10, cy + 28);
    ctx.lineTo(cx + 10, cy + 28);
    ctx.closePath();
    ctx.stroke();

    ctx.fillStyle = 'rgba(148, 163, 184, 0.8)';
    ctx.font = '16px "JetBrains Mono", monospace';
    ctx.fillText(`HDG ${Math.round(p.headingDeg)}° · KİLİT %${Math.round(w.lockProgress * 100)}`, 20, S - 18);
  }

  private drawMfdCenterMap(
    p: PhysicsState,
    w: WeaponsState,
    objectivePos: THREE.Vector3 | null,
    objectiveLabel: string
  ): void {
    const ctx = this.mfdCenterCtx;
    const S = 512;
    const cx = S / 2;
    const cy = S / 2;

    ctx.fillStyle = '#07111a';
    ctx.fillRect(0, 0, S, S);

    // Tactical Grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i <= S; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, S);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(S, i);
      ctx.stroke();
    }

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 20px "JetBrains Mono", monospace';
    ctx.fillText('TAKTİK HARİTA (HSD)', 20, 32);

    // Draw contacts in world top-down relative to player
    const scale = 200 / 16000;
    for (const c of w.radarContacts) {
      const dx = (c.target.position.x - p.position.x) * scale;
      const dz = (c.target.position.z - p.position.z) * scale;
      const px = cx + dx;
      const py = cy + dz;
      if (px < 20 || px > S - 20 || py < 50 || py > S - 50) continue;

      ctx.fillStyle = c.target.isHostile ? '#ef4444' : '#22d3ee';
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Objective Vector Line
    if (objectivePos) {
      const ox = cx + THREE.MathUtils.clamp((objectivePos.x - p.position.x) * scale, -210, 210);
      const oy = cy + THREE.MathUtils.clamp((objectivePos.z - p.position.z) * scale, -180, 180);
      ctx.strokeStyle = '#f59e0b';
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(ox, oy);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(ox - 7, oy - 7, 14, 14);
    }

    // Player Heading Triangle
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(THREE.MathUtils.degToRad(p.headingDeg));
    ctx.fillStyle = '#4ade80';
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(10, 12);
    ctx.lineTo(-10, 12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '16px "JetBrains Mono", monospace';
    ctx.fillText(`HEDEF: ${objectiveLabel.slice(0, 28)}`, 20, S - 20);
  }

  private drawMfdRightSystems(p: PhysicsState, w: WeaponsState): void {
    const ctx = this.mfdRightCtx;
    const S = 512;

    ctx.fillStyle = '#090d14';
    ctx.fillRect(0, 0, S, S);

    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 20px "JetBrains Mono", monospace';
    ctx.fillText('SİLAH & MOTOR TELEMETRİ', 20, 32);

    // Hull & Engine Bars
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '18px "JetBrains Mono", monospace';
    ctx.fillText(`GÖVDE BÜTÜNLÜĞÜ: %${Math.round(p.hullIntegrity)}`, 24, 78);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(24, 90, 460, 18);
    ctx.fillStyle = p.hullIntegrity > 50 ? '#22c55e' : '#ef4444';
    ctx.fillRect(24, 90, 4.6 * p.hullIntegrity, 18);

    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(`MOTOR RPM: %${Math.round(p.engineRpmPct)} ${p.afterburner ? '[AFTERBURNER]' : ''}`, 24, 144);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(24, 156, 460, 18);
    ctx.fillStyle = p.afterburner ? '#f97316' : '#38bdf8';
    ctx.fillRect(24, 156, Math.min(460, 4.4 * p.engineRpmPct), 18);

    const fuelPct = (p.fuelKg / Math.max(1, p.maxFuelKg)) * 100;
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(`YAKIT: ${Math.round(p.fuelKg)} / ${Math.round(p.maxFuelKg)} kg`, 24, 210);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(24, 222, 460, 18);
    ctx.fillStyle = fuelPct > 20 ? '#eab308' : '#ef4444';
    ctx.fillRect(24, 222, 4.6 * fuelPct, 18);

    // Hardpoint Stations
    ctx.fillStyle = '#f59e0b';
    ctx.fillText('İSTASYON MÜHİMMAT DURUMU:', 24, 278);
    ctx.font = '17px "JetBrains Mono", monospace';
    w.stations.forEach((st, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 24 + col * 235;
      const y = 312 + row * 34;
      ctx.fillStyle = st === 'EMPTY' ? '#475569' : st === w.selectedWeapon ? '#4ade80' : '#e2e8f0';
      ctx.fillText(`ST-${idx + 1}: ${WEAPON_CATALOG[st].shortName}`, x, y);
    });

    ctx.fillStyle = '#94a3b8';
    ctx.fillText(`TOPLAM AĞIRLIK: ${Math.round(p.currentMassKg)} kg`, 24, S - 24);
  }

  public dispose(): void {
    this.hudTex.dispose();
    this.mfdLeftTex.dispose();
    this.mfdCenterTex.dispose();
    this.mfdRightTex.dispose();
  }
}
