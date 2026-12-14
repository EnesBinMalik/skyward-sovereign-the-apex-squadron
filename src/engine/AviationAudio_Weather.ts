/**
 * AviationAudio_Weather.ts
 * SKYWARD SOVEREIGN: THE APEX SQUADRON — E-Studios (Enes Öztürk)
 * Prosedürel Web Audio API ses motoru (Jet türbin, Afterburner, Sonic Boom,
 * RWR ikazları, M61 top, füze, rüzgar türbülansı, dinamik orkestra müziği)
 * ve 5 bölge için deterministik arazi yüksekliği + hava durumu/şimşek sistemi.
 */

import * as THREE from 'three';
import { RegionId, WeatherCondition } from './EnemyAceAI_MissionManager';
import { GameSettings } from './FlightAcademy_SaveSystem';

/**
 * Deterministik arazi yükseklik fonksiyonu — fizik, yapay zeka ve 3D arazi geometrisi
 * tarafından birebir aynı şekilde kullanılır.
 */
export function terrainHeightAt(x: number, z: number, region: RegionId): number {
  if (region === 2) {
    // Akdeniz Açık Deniz + Uzak Kıyı Adaları
    const distFromCenter = Math.hypot(x, z + 3500);
    if (distFromCenter > 9500) {
      return Math.max(0, Math.sin(x * 0.0005) * Math.cos(z * 0.0005) * 420);
    }
    return 0;
  }

  // Pist koridoru düzlüğü (Anatolia-Kartal Üssü Z: -1800..+1200, X: -260..+260)
  const inRunwayZone = Math.abs(x) < 320 && z > -2000 && z < 1500;

  if (region === 1) {
    // Toros ve Aladağlar: Merkezde vadi/pist koridoru, yanlarda sarp dağlar
    const ridge =
      Math.sin(x * 0.00042) * Math.cos(z * 0.00038) * 680 +
      Math.sin(x * 0.0011 + 1.2) * Math.sin(z * 0.00095) * 260;
    const valleyMask = THREE.MathUtils.smoothstep(Math.abs(x), 380, 2600);
    let h = Math.max(0, (Math.abs(ridge) + 120) * valleyMask);
    if (inRunwayZone) h = 0;
    return h;
  }

  if (region === 3) {
    // Sisli Kanyon ve Baraj Geçidi: Dar kanyon duvarları (X: +-450m)
    const canyonWiggle = Math.sin(z * 0.0007) * 520;
    const distFromCanyonCenter = Math.abs(x - canyonWiggle);
    const wallFactor = THREE.MathUtils.smoothstep(distFromCanyonCenter, 340, 1450);
    const crags =
      Math.abs(Math.sin(x * 0.0013) * Math.cos(z * 0.0011)) * 450 + 650;
    let h = wallFactor * crags;
    // Baraj duvarı Z = -7200 civarı
    if (Math.abs(z + 7200) < 180 && Math.abs(x) < 620) {
      h = Math.max(h, 190);
    }
    return h;
  }

  if (region === 4) {
    // Gece Fırtınası ve Bulut Üstü Cephesi: Dalgalı dağ platosu
    const hills =
      Math.sin(x * 0.00035) * Math.cos(z * 0.0004) * 520 +
      Math.cos(x * 0.0009) * 180 +
      260;
    return Math.max(10, hills);
  }

  // Bölge 5: Kuzey Zirve (Sert buzul zirveler)
  const peaks =
    Math.pow(Math.abs(Math.sin(x * 0.00045) * Math.cos(z * 0.00042)), 1.25) * 1650 +
    Math.abs(Math.sin(x * 0.0012)) * 220;
  const centerClear = THREE.MathUtils.smoothstep(Math.hypot(x, z), 600, 2400);
  return Math.max(0, peaks * centerClear);
}

export class AviationAudio_Weather {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineGain: GainNode | null = null;
  private cockpitGain: GainNode | null = null;
  private musicGain: GainNode | null = null;

  private turbineOsc: OscillatorNode | null = null;
  private jetNoiseGain: GainNode | null = null;
  private jetFilter: BiquadFilterNode | null = null;
  private abGain: GainNode | null = null;

  private initialized = false;
  private rwrBeepTimer = 0;
  private lockBeepTimer = 0;
  private stallBeepTimer = 0;
  private musicStepTimer = 0;
  private musicStepIndex = 0;
  private breathTimer = 0;

  // Weather state
  public lightningIntensity = 0;
  private lightningCooldown = 4.5;
  public windTurbulence = new THREE.Vector3();

  private volumes = {
    master: 0.78,
    engine: 0.82,
    cockpit: 0.88,
    music: 0.55,
  };

  public ensureInitialized(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volumes.master;
      this.masterGain.connect(this.ctx.destination);

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = this.volumes.engine * 0.45;
      this.engineGain.connect(this.masterGain);

      this.cockpitGain = this.ctx.createGain();
      this.cockpitGain.gain.value = this.volumes.cockpit * 0.55;
      this.cockpitGain.connect(this.masterGain);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.volumes.music * 0.25;
      this.musicGain.connect(this.masterGain);

      // Continuous jet turbine oscillator
      this.turbineOsc = this.ctx.createOscillator();
      this.turbineOsc.type = 'sawtooth';
      this.turbineOsc.frequency.value = 110;
      const turbineGain = this.ctx.createGain();
      turbineGain.gain.value = 0.08;
      const turbineFilter = this.ctx.createBiquadFilter();
      turbineFilter.type = 'lowpass';
      turbineFilter.frequency.value = 480;
      this.turbineOsc.connect(turbineFilter);
      turbineFilter.connect(turbineGain);
      turbineGain.connect(this.engineGain);
      this.turbineOsc.start();

      // Continuous jet exhaust noise buffer
      const bufferSize = this.ctx.sampleRate * 2;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const whiteNoise = this.ctx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;

      this.jetFilter = this.ctx.createBiquadFilter();
      this.jetFilter.type = 'bandpass';
      this.jetFilter.frequency.value = 340;
      this.jetFilter.Q.value = 0.7;

      this.jetNoiseGain = this.ctx.createGain();
      this.jetNoiseGain.gain.value = 0.0;

      whiteNoise.connect(this.jetFilter);
      this.jetFilter.connect(this.jetNoiseGain);
      this.jetNoiseGain.connect(this.engineGain);

      // Afterburner sub-rumble
      const abFilter = this.ctx.createBiquadFilter();
      abFilter.type = 'lowpass';
      abFilter.frequency.value = 145;
      this.abGain = this.ctx.createGain();
      this.abGain.gain.value = 0.0;
      whiteNoise.connect(abFilter);
      abFilter.connect(this.abGain);
      this.abGain.connect(this.engineGain);

      whiteNoise.start();
      this.initialized = true;
    } catch {
      // Audio blocked or unsupported
    }
  }

  public applySettings(settings: GameSettings): void {
    this.volumes.master = settings.masterVolume;
    this.volumes.engine = settings.engineVolume;
    this.volumes.cockpit = settings.cockpitAudioVolume;
    this.volumes.music = settings.musicVolume;

    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(settings.masterVolume, t, 0.05);
    if (this.engineGain) this.engineGain.gain.setTargetAtTime(settings.engineVolume * 0.45, t, 0.05);
    if (this.cockpitGain) this.cockpitGain.gain.setTargetAtTime(settings.cockpitAudioVolume * 0.55, t, 0.05);
    if (this.musicGain) this.musicGain.gain.setTargetAtTime(settings.musicVolume * 0.25, t, 0.05);
  }

  public silenceFlightLoops(): void {
    if (!this.ctx || !this.jetNoiseGain || !this.abGain || !this.turbineOsc) return;
    const t = this.ctx.currentTime;
    this.jetNoiseGain.gain.setTargetAtTime(0, t, 0.1);
    this.abGain.gain.setTargetAtTime(0, t, 0.1);
    this.turbineOsc.frequency.setTargetAtTime(60, t, 0.1);
  }

  public updateFlightAudio(
    dt: number,
    params: {
      engineRunning: boolean;
      rpmPct: number;
      afterburner: boolean;
      airspeedMs: number;
      rwrStatus: 'CLEAR' | 'LOCK' | 'MISSILE_LAUNCH';
      lockToneActive: boolean;
      stalling: boolean;
      gStrainLevel: number;
      combatIntensity: number; // 0..1
      inCockpit: boolean;
    }
  ): void {
    if (!this.initialized || !this.ctx) return;
    const t = this.ctx.currentTime;

    // Engine & Afterburner
    if (this.turbineOsc && this.jetNoiseGain && this.jetFilter && this.abGain) {
      if (!params.engineRunning) {
        this.jetNoiseGain.gain.setTargetAtTime(0.01, t, 0.15);
        this.abGain.gain.setTargetAtTime(0, t, 0.1);
        this.turbineOsc.frequency.setTargetAtTime(55, t, 0.2);
      } else {
        const rpmNorm = THREE.MathUtils.clamp(params.rpmPct / 104, 0, 1);
        const cockpitDamp = params.inCockpit ? 0.65 : 1.0;
        this.turbineOsc.frequency.setTargetAtTime(95 + rpmNorm * 190, t, 0.08);
        this.jetFilter.frequency.setTargetAtTime(220 + rpmNorm * 680 + (params.afterburner ? 350 : 0), t, 0.08);
        this.jetNoiseGain.gain.setTargetAtTime((0.12 + rpmNorm * 0.32) * cockpitDamp, t, 0.08);
        this.abGain.gain.setTargetAtTime((params.afterburner ? 0.55 : 0) * cockpitDamp, t, 0.06);
      }
    }

    // RWR Warning Tones
    this.rwrBeepTimer -= dt;
    if (params.rwrStatus === 'MISSILE_LAUNCH' && this.rwrBeepTimer <= 0) {
      this.playTone(1380, 0.08, 'square', 0.22);
      this.rwrBeepTimer = 0.16;
    } else if (params.rwrStatus === 'LOCK' && this.rwrBeepTimer <= 0) {
      this.playTone(940, 0.1, 'sawtooth', 0.14);
      this.rwrBeepTimer = 0.65;
    }

    // Target Lock Growl (AIM-9/BVR tone)
    this.lockBeepTimer -= dt;
    if (params.lockToneActive && this.lockBeepTimer <= 0) {
      this.playTone(1680, 0.07, 'sine', 0.12);
      this.lockBeepTimer = 0.18;
    }

    // Stall Warning
    this.stallBeepTimer -= dt;
    if (params.stalling && this.stallBeepTimer <= 0) {
      this.playTone(520, 0.14, 'triangle', 0.2);
      this.stallBeepTimer = 0.42;
    }

    // Pilot heavy breathing under high-G
    this.breathTimer -= dt;
    if (params.gStrainLevel > 0.35 && this.breathTimer <= 0) {
      this.playNoiseBurst(0.22, 650, 0.12 * params.gStrainLevel);
      this.breathTimer = 0.9;
    }

    // Dynamic Orchestra/Synth Score
    this.updateMusic(dt, params.combatIntensity);
  }

  public updateMenuMusic(dt: number): void {
    if (!this.initialized || !this.ctx) return;
    this.updateMusic(dt, 0.18);
  }

  private updateMusic(dt: number, intensity: number): void {
    if (!this.ctx || !this.musicGain) return;
    this.musicStepTimer -= dt;
    if (this.musicStepTimer > 0) return;

    const tempoSec = intensity > 0.5 ? 0.36 : 0.58;
    this.musicStepTimer = tempoSec;

    // Minor heroic progression (D minor / A minor / Bb / C)
    const bassNotes = [73.42, 73.42, 87.31, 65.41, 58.27, 65.41, 73.42, 55.0];
    const leadNotes = [293.66, 349.23, 440.0, 392.0, 349.23, 329.63, 293.66, 261.63];

    const idx = this.musicStepIndex % bassNotes.length;
    this.musicStepIndex++;

    // Warm string/brass pad bass
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = bassNotes[idx];
    filter.type = 'lowpass';
    filter.frequency.value = 320 + intensity * 450;

    const now = this.ctx.currentTime;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, now + tempoSec * 1.4);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + tempoSec * 1.5);

    if (intensity > 0.3 || idx % 2 === 0) {
      const lead = this.ctx.createOscillator();
      const lg = this.ctx.createGain();
      lead.type = 'triangle';
      lead.frequency.value = leadNotes[idx];
      lg.gain.setValueAtTime(0.001, now);
      lg.gain.linearRampToValueAtTime(0.11 + intensity * 0.08, now + 0.05);
      lg.gain.exponentialRampToValueAtTime(0.001, now + tempoSec * 0.9);
      lead.connect(lg);
      lg.connect(this.musicGain);
      lead.start(now);
      lead.stop(now + tempoSec);
    }
  }

  private playTone(freq: number, duration: number, type: OscillatorType, vol: number): void {
    if (!this.ctx || !this.cockpitGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(g);
    g.connect(this.cockpitGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoiseBurst(duration: number, filterFreq: number, vol: number): void {
    if (!this.ctx || !this.cockpitGain) return;
    const size = Math.floor(this.ctx.sampleRate * duration);
    const buf = this.ctx.createBuffer(1, size, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;

    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    const now = this.ctx.currentTime;
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(f);
    f.connect(g);
    g.connect(this.cockpitGain);
    src.start(now);
  }

  public playSwitchClick(): void {
    this.ensureInitialized();
    this.playTone(1250, 0.035, 'square', 0.16);
  }

  public playCannonShot(): void {
    this.playNoiseBurst(0.05, 1400, 0.22);
    this.playTone(145, 0.045, 'sawtooth', 0.18);
  }

  public playMissileLaunch(): void {
    this.playNoiseBurst(0.55, 1900, 0.38);
    this.playTone(320, 0.3, 'sawtooth', 0.16);
  }

  public playCountermeasure(): void {
    this.playNoiseBurst(0.12, 2400, 0.24);
    this.playTone(680, 0.08, 'triangle', 0.14);
  }

  public playSonicBoom(): void {
    this.playNoiseBurst(0.65, 210, 0.65);
    this.playTone(62, 0.45, 'sine', 0.45);
  }

  public playExplosion(): void {
    this.playNoiseBurst(0.75, 420, 0.55);
    this.playTone(74, 0.5, 'sawtooth', 0.32);
  }

  public updateWeather(dt: number, weather: WeatherCondition, timeSec: number): void {
    // Wind & Turbulence vectors
    let turbAmp = 1.5;
    if (weather === 'CANYON_FOG') turbAmp = 4.5;
    else if (weather === 'NIGHT_THUNDERSTORM') turbAmp = 10.5;
    else if (weather === 'MARITIME_HAZE') turbAmp = 3.2;

    this.windTurbulence.set(
      Math.sin(timeSec * 1.3) * turbAmp + Math.cos(timeSec * 3.1) * turbAmp * 0.4,
      Math.sin(timeSec * 2.4) * turbAmp * 0.55,
      Math.cos(timeSec * 1.1) * turbAmp
    );

    if (weather === 'NIGHT_THUNDERSTORM') {
      this.lightningIntensity = Math.max(0, this.lightningIntensity - dt * 3.8);
      this.lightningCooldown -= dt;
      if (this.lightningCooldown <= 0) {
        this.lightningIntensity = 1.0;
        this.lightningCooldown = 3.5 + Math.random() * 6.5;
        this.playNoiseBurst(0.9, 180, 0.28);
      }
    } else {
      this.lightningIntensity = 0;
    }
  }
}
