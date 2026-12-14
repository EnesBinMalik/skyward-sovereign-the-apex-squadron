/**
 * FlightAcademy_SaveSystem.ts
 * SKYWARD SOVEREIGN: THE APEX SQUADRON — E-Studios (Enes Öztürk)
 * Ana menü, HOTAS/Gamepad/Klavye kontrol profilleri, uçuş filosu bakımı,
 * mühimmat teknolojisi ve şifreli .enessky kariyer kayıt sistemi.
 */

export type AircraftId = 'E-16' | 'E-15' | 'E-22';

export type WeaponType =
  | 'EMPTY'
  | 'AIM9X_IR'
  | 'AIM120_AMRAAM'
  | 'GBU38_LASER'
  | 'EXT_FUEL_TANK';

export interface WeaponSpec {
  id: WeaponType;
  name: string;
  shortName: string;
  category: 'AA_IR' | 'AA_BVR' | 'AG_SMART' | 'FUEL' | 'NONE';
  massKg: number;
  dragIndex: number;
  rangeKm: number;
  damage: number;
  unlockCost: number;
  description: string;
}

export const WEAPON_CATALOG: Record<WeaponType, WeaponSpec> = {
  EMPTY: {
    id: 'EMPTY',
    name: 'Boş İstasyon',
    shortName: 'BOŞ',
    category: 'NONE',
    massKg: 0,
    dragIndex: 0,
    rangeKm: 0,
    damage: 0,
    unlockCost: 0,
    description: 'Sürüklenmeyi ve ağırlığı azaltmak için yüksüz pilon.',
  },
  AIM9X_IR: {
    id: 'AIM9X_IR',
    name: 'Kısa Menzil Isı Güdümlü Füze (IR-X)',
    shortName: 'IR-9X',
    category: 'AA_IR',
    massKg: 85,
    dragIndex: 0.0022,
    rangeKm: 18,
    damage: 65,
    unlockCost: 0,
    description: 'HMCS kask vizörüyle kilitlenebilen yüksek manevralı it dalaşı füzesi.',
  },
  AIM120_AMRAAM: {
    id: 'AIM120_AMRAAM',
    name: 'Uzun Menzil Aktif Radar Füzesi (BVR-120)',
    shortName: 'BVR-120',
    category: 'AA_BVR',
    massKg: 152,
    dragIndex: 0.0032,
    rangeKm: 65,
    damage: 85,
    unlockCost: 600,
    description: 'Görüş ötesi (BVR) aktif radar arayıcı başlıklı uzun menzilli önleme füzesi.',
  },
  GBU38_LASER: {
    id: 'GBU38_LASER',
    name: 'Lazer Güdümlü Akıllı Bomba (LGB-38)',
    shortName: 'LGB-38',
    category: 'AG_SMART',
    massKg: 230,
    dragIndex: 0.0045,
    rangeKm: 14,
    damage: 140,
    unlockCost: 450,
    description: 'SAM bataryaları, baraj kapakları ve stratejik yer hedeflerini hassas vurur.',
  },
  EXT_FUEL_TANK: {
    id: 'EXT_FUEL_TANK',
    name: 'Ek Yakıt Tankı (1400L)',
    shortName: 'YAKIT',
    category: 'FUEL',
    massKg: 480,
    dragIndex: 0.0055,
    rangeKm: 0,
    damage: 0,
    unlockCost: 300,
    description: 'Uzun menzilli cephe görevleri için +1400 kg ilave JP-8 yakıt sağlar.',
  },
};

export interface AircraftSpec {
  id: AircraftId;
  name: string;
  role: string;
  description: string;
  unlockCost: number;
  emptyMassKg: number;
  internalFuelKg: number;
  wingAreaM2: number;
  maxThrustMilN: number;
  maxThrustAbN: number;
  maxMach: number;
  maxG: number;
  stealthFactor: number; // 1.0 = normal, 0.25 = stealth (düşman kilit süresini uzatır)
  thrustVectoring: boolean;
  twinEngine: boolean;
  radarRangeKm: number;
  cannonAmmo: number;
  chaffMax: number;
  flareMax: number;
  hardpointCount: number;
  defaultLoadout: WeaponType[];
  baseColorHex: number;
  accentColorHex: number;
}

export const AIRCRAFT_SPECS: Record<AircraftId, AircraftSpec> = {
  'E-16': {
    id: 'E-16',
    name: 'E-16 Viper',
    role: 'Çok Rollü Çevik Avcı Uçağı',
    description:
      'Yüksek ani dönüş hızı, kabarcık kanopi görüşü ve it dalaşı ile hassas yer taarruzu için dengelenmiş başlangıç jeti.',
    unlockCost: 0,
    emptyMassKg: 8570,
    internalFuelKg: 3200,
    wingAreaM2: 27.87,
    maxThrustMilN: 79000,
    maxThrustAbN: 129000,
    maxMach: 2.05,
    maxG: 9.0,
    stealthFactor: 1.0,
    thrustVectoring: false,
    twinEngine: false,
    radarRangeKm: 75,
    cannonAmmo: 510,
    chaffMax: 30,
    flareMax: 30,
    hardpointCount: 6,
    defaultLoadout: [
      'AIM9X_IR',
      'AIM9X_IR',
      'AIM120_AMRAAM',
      'AIM120_AMRAAM',
      'GBU38_LASER',
      'GBU38_LASER',
    ],
    baseColorHex: 0x4b5563,
    accentColorHex: 0xd97706,
  },
  'E-15': {
    id: 'E-15',
    name: 'E-15 Strike Eagle',
    role: 'Ağır Çift Motorlu Taarruz ve Önleme Jeti',
    description:
      'Çift art yakıcılı yüksek tırmanma gücü (Mach 2.5+), geniş mühimmat kapasitesi ve uzun menzilli BVR radar sistemi.',
    unlockCost: 1400,
    emptyMassKg: 14300,
    internalFuelKg: 5900,
    wingAreaM2: 56.5,
    maxThrustMilN: 158000,
    maxThrustAbN: 258000,
    maxMach: 2.55,
    maxG: 9.0,
    stealthFactor: 1.15,
    thrustVectoring: false,
    twinEngine: true,
    radarRangeKm: 110,
    cannonAmmo: 650,
    chaffMax: 45,
    flareMax: 45,
    hardpointCount: 8,
    defaultLoadout: [
      'AIM9X_IR',
      'AIM9X_IR',
      'AIM120_AMRAAM',
      'AIM120_AMRAAM',
      'AIM120_AMRAAM',
      'AIM120_AMRAAM',
      'GBU38_LASER',
      'GBU38_LASER',
    ],
    baseColorHex: 0x334155,
    accentColorHex: 0x0ea5e9,
  },
  'E-22': {
    id: 'E-22',
    name: 'E-22 Sovereign Raptor',
    role: '5. Nesil Hayalet (Stealth) Hava Üstünlük Jeti',
    description:
      'Radara yakalanmayan gövde geometrisi, gövde içi gizli silah yuvaları ve itiş vektörlü (Thrust Vectoring) süper manevra kabiliyeti.',
    unlockCost: 3200,
    emptyMassKg: 19700,
    internalFuelKg: 8200,
    wingAreaM2: 78.04,
    maxThrustMilN: 232000,
    maxThrustAbN: 312000,
    maxMach: 2.35,
    maxG: 10.5,
    stealthFactor: 0.24,
    thrustVectoring: true,
    twinEngine: true,
    radarRangeKm: 140,
    cannonAmmo: 480,
    chaffMax: 60,
    flareMax: 60,
    hardpointCount: 6,
    defaultLoadout: [
      'AIM9X_IR',
      'AIM9X_IR',
      'AIM120_AMRAAM',
      'AIM120_AMRAAM',
      'AIM120_AMRAAM',
      'GBU38_LASER',
    ],
    baseColorHex: 0x1e293b,
    accentColorHex: 0xf59e0b,
  },
};

export interface AircraftHangarState {
  unlocked: boolean;
  airframeIntegrity: number; // 0..100
  engineWear: number; // 0..100 (100 = mükemmel)
  sorties: number;
  loadout: WeaponType[];
}

export interface ControlProfile {
  inputMode: 'KEYBOARD' | 'MOUSE_STICK' | 'GAMEPAD_HOTAS';
  invertY: boolean;
  pitchSensitivity: number; // 0.5..2.0
  rollSensitivity: number; // 0.5..2.0
  yawSensitivity: number; // 0.5..2.0
  hotasDeadzone: number; // 0.01..0.25
  hotasThrottleAxis: number; // Gamepad axis index (default 2 or 3)
  hotasPitchAxis: number; // default 1
  hotasRollAxis: number; // default 0
  hotasYawAxis: number; // default 3 or 2
}

export interface GameSettings {
  graphicsQuality: '4K_ULTRA' | 'HIGH' | 'PERFORMANCE';
  masterVolume: number;
  engineVolume: number;
  cockpitAudioVolume: number;
  musicVolume: number;
  hudColor: 'GREEN' | 'AMBER' | 'CYAN';
  fieldOfView: number; // 60..90
  gLocEnabled: boolean;
  realisticStall: boolean;
  controls: ControlProfile;
}

export interface MissionRecord {
  missionId: number;
  completed: boolean;
  bestScore: number;
  grade: 'S' | 'A' | 'B' | 'C' | '-';
  bestTimeSec: number;
}

export interface CareerSaveData {
  version: number;
  signature: string;
  pilotName: string;
  callsign: string;
  studio: string;
  xp: number;
  credits: number;
  airKills: number;
  groundKills: number;
  flightSeconds: number;
  selectedAircraft: AircraftId;
  unlockedWeapons: WeaponType[];
  aircraftStates: Record<AircraftId, AircraftHangarState>;
  missionRecords: Record<number, MissionRecord>;
  settings: GameSettings;
  lastSavedIso: string;
}

export interface RankInfo {
  title: string;
  minXp: number;
  insigniaCode: string;
}

export const RANKS: RankInfo[] = [
  { title: 'Teğmen', minXp: 0, insigniaCode: 'LT-1' },
  { title: 'Üsteğmen', minXp: 800, insigniaCode: 'LT-2' },
  { title: 'Yüzbaşı', minXp: 2200, insigniaCode: 'CPT' },
  { title: 'Binbaşı', minXp: 4500, insigniaCode: 'MAJ' },
  { title: 'Yarbay', minXp: 7500, insigniaCode: 'LTC' },
  { title: 'Albay', minXp: 11500, insigniaCode: 'COL' },
  { title: 'Filo Komutanı', minXp: 16500, insigniaCode: 'CMD' },
];

const STORAGE_KEY = 'skyward_sovereign_enessky_v1';
const CIPHER_SALT = 'E-STUDIOS::ENES_OZTURK::SKYWARD_SOVEREIGN_2026';

export class FlightAcademy_SaveSystem {
  private data: CareerSaveData;
  private listeners: Set<(data: CareerSaveData) => void> = new Set();

  constructor() {
    this.data = this.loadFromLocalStorage();
  }

  public static createDefaultSave(): CareerSaveData {
    const missionRecords: Record<number, MissionRecord> = {};
    for (let i = 1; i <= 15; i++) {
      missionRecords[i] = {
        missionId: i,
        completed: false,
        bestScore: 0,
        grade: '-',
        bestTimeSec: 0,
      };
    }

    return {
      version: 1,
      signature: 'ENES ÖZTÜRK — E-STUDIOS',
      pilotName: 'Enes Öztürk',
      callsign: 'SOVEREIGN-1',
      studio: 'E-STUDIOS',
      xp: 0,
      credits: 1200,
      airKills: 0,
      groundKills: 0,
      flightSeconds: 0,
      selectedAircraft: 'E-16',
      unlockedWeapons: ['EMPTY', 'AIM9X_IR', 'AIM120_AMRAAM', 'GBU38_LASER'],
      aircraftStates: {
        'E-16': {
          unlocked: true,
          airframeIntegrity: 100,
          engineWear: 100,
          sorties: 0,
          loadout: [...AIRCRAFT_SPECS['E-16'].defaultLoadout],
        },
        'E-15': {
          unlocked: false,
          airframeIntegrity: 100,
          engineWear: 100,
          sorties: 0,
          loadout: [...AIRCRAFT_SPECS['E-15'].defaultLoadout],
        },
        'E-22': {
          unlocked: false,
          airframeIntegrity: 100,
          engineWear: 100,
          sorties: 0,
          loadout: [...AIRCRAFT_SPECS['E-22'].defaultLoadout],
        },
      },
      missionRecords,
      settings: {
        graphicsQuality: '4K_ULTRA',
        masterVolume: 0.78,
        engineVolume: 0.82,
        cockpitAudioVolume: 0.88,
        musicVolume: 0.55,
        hudColor: 'GREEN',
        fieldOfView: 72,
        gLocEnabled: true,
        realisticStall: true,
        controls: {
          inputMode: 'KEYBOARD',
          invertY: false,
          pitchSensitivity: 1.0,
          rollSensitivity: 1.1,
          yawSensitivity: 1.0,
          hotasDeadzone: 0.06,
          hotasThrottleAxis: 2,
          hotasPitchAxis: 1,
          hotasRollAxis: 0,
          hotasYawAxis: 3,
        },
      },
      lastSavedIso: new Date().toISOString(),
    };
  }

  public getData(): CareerSaveData {
    return this.data;
  }

  public subscribe(fn: (data: CareerSaveData) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private notify(): void {
    this.listeners.forEach((fn) => fn(this.data));
  }

  public getCurrentRank(): RankInfo {
    let rank = RANKS[0];
    for (const r of RANKS) {
      if (this.data.xp >= r.minXp) rank = r;
    }
    return rank;
  }

  public getHighestUnlockedMission(): number {
    let highest = 1;
    for (let i = 1; i <= 15; i++) {
      if (this.data.missionRecords[i]?.completed) {
        highest = Math.min(15, i + 1);
      } else {
        break;
      }
    }
    return highest;
  }

  public getCompletedMissionCount(): number {
    let count = 0;
    for (let i = 1; i <= 15; i++) {
      if (this.data.missionRecords[i]?.completed) count++;
    }
    return count;
  }

  public selectAircraft(id: AircraftId): boolean {
    if (!this.data.aircraftStates[id]?.unlocked) return false;
    this.data.selectedAircraft = id;
    this.save();
    return true;
  }

  public unlockAircraft(id: AircraftId): { ok: boolean; reason?: string } {
    const spec = AIRCRAFT_SPECS[id];
    const state = this.data.aircraftStates[id];
    if (state.unlocked) return { ok: true };
    if (this.data.credits < spec.unlockCost) {
      return { ok: false, reason: 'Yetersiz Filo Kredisi' };
    }
    this.data.credits -= spec.unlockCost;
    state.unlocked = true;
    this.data.selectedAircraft = id;
    this.save();
    return { ok: true };
  }

  public unlockWeapon(weapon: WeaponType): { ok: boolean; reason?: string } {
    if (this.data.unlockedWeapons.includes(weapon)) return { ok: true };
    const spec = WEAPON_CATALOG[weapon];
    if (this.data.credits < spec.unlockCost) {
      return { ok: false, reason: 'Yetersiz Filo Kredisi' };
    }
    this.data.credits -= spec.unlockCost;
    this.data.unlockedWeapons.push(weapon);
    this.save();
    return { ok: true };
  }

  public setHardpointWeapon(aircraftId: AircraftId, slotIndex: number, weapon: WeaponType): boolean {
    if (!this.data.unlockedWeapons.includes(weapon)) return false;
    const state = this.data.aircraftStates[aircraftId];
    if (!state || slotIndex < 0 || slotIndex >= state.loadout.length) return false;
    state.loadout[slotIndex] = weapon;
    this.save();
    return true;
  }

  public performMaintenance(aircraftId: AircraftId): { ok: boolean; cost: number } {
    const state = this.data.aircraftStates[aircraftId];
    const missing = Math.max(0, 100 - state.airframeIntegrity) + Math.max(0, 100 - state.engineWear);
    const cost = Math.round(missing * 4);
    if (cost === 0) return { ok: true, cost: 0 };
    if (this.data.credits < cost) return { ok: false, cost };
    this.data.credits -= cost;
    state.airframeIntegrity = 100;
    state.engineWear = 100;
    this.save();
    return { ok: true, cost };
  }

  public recordSortieOutcome(params: {
    missionId: number;
    aircraftId: AircraftId;
    victory: boolean;
    score: number;
    durationSec: number;
    airKills: number;
    groundKills: number;
    hullRemainingPct: number;
  }): { creditsEarned: number; xpEarned: number; grade: 'S' | 'A' | 'B' | 'C' } {
    const { missionId, aircraftId, victory, score, durationSec, airKills, groundKills, hullRemainingPct } = params;
    const state = this.data.aircraftStates[aircraftId];
    state.sorties += 1;
    state.airframeIntegrity = Math.max(15, Math.min(100, Math.round(hullRemainingPct)));
    state.engineWear = Math.max(25, Math.round(state.engineWear - (victory ? 4 : 9)));

    this.data.airKills += airKills;
    this.data.groundKills += groundKills;
    this.data.flightSeconds += Math.round(durationSec);

    let grade: 'S' | 'A' | 'B' | 'C' = 'C';
    if (victory) {
      if (score >= 3000 && hullRemainingPct >= 80) grade = 'S';
      else if (score >= 1800) grade = 'A';
      else if (score >= 900) grade = 'B';
    }

    const xpEarned = victory ? Math.round(320 + score * 0.25) : Math.round(80 + score * 0.1);
    const creditsEarned = victory ? Math.round(450 + score * 0.35) : Math.round(100 + score * 0.1);

    this.data.xp += xpEarned;
    this.data.credits += creditsEarned;

    const existing = this.data.missionRecords[missionId] || {
      missionId,
      completed: false,
      bestScore: 0,
      grade: '-',
      bestTimeSec: 0,
    };

    if (victory) {
      existing.completed = true;
      if (score >= existing.bestScore) {
        existing.bestScore = score;
        existing.grade = grade;
      }
      if (existing.bestTimeSec === 0 || durationSec < existing.bestTimeSec) {
        existing.bestTimeSec = Math.round(durationSec);
      }
      this.data.missionRecords[missionId] = existing;
    }

    this.save();
    return { creditsEarned, xpEarned, grade };
  }

  public updateSettings(partial: Partial<GameSettings>): void {
    this.data.settings = {
      ...this.data.settings,
      ...partial,
      controls: {
        ...this.data.settings.controls,
        ...(partial.controls || {}),
      },
    };
    this.save();
  }

  public updateCallsign(callsign: string): void {
    const trimmed = callsign.trim().slice(0, 18);
    if (trimmed.length >= 2) {
      this.data.callsign = trimmed.toUpperCase();
      this.save();
    }
  }

  public resetCareer(): void {
    const fresh = FlightAcademy_SaveSystem.createDefaultSave();
    fresh.settings = this.data.settings;
    this.data = fresh;
    this.save();
  }

  // --- Şifreli .enessky Dosya Formatı (XOR Stream + Integrity Hash) ---
  private computeIntegrityHash(payload: string): string {
    let h1 = 0x811c9dc5;
    let h2 = 0x9e3779b9;
    const full = CIPHER_SALT + '::' + payload;
    for (let i = 0; i < full.length; i++) {
      const ch = full.charCodeAt(i);
      h1 ^= ch;
      h1 = Math.imul(h1, 0x01000193);
      h2 ^= (ch + i) & 0xff;
      h2 = Math.imul(h2, 0x85ebca6b);
    }
    return ((h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0')).toUpperCase();
  }

  public encryptToEnessky(data: CareerSaveData = this.data): string {
    const json = JSON.stringify(data);
    const bytes = new TextEncoder().encode(json);
    const keyBytes = new TextEncoder().encode(CIPHER_SALT);
    const encrypted = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i++) {
      const k = keyBytes[i % keyBytes.length];
      encrypted[i] = (bytes[i] ^ k ^ ((i * 31) & 0xff)) & 0xff;
    }
    let bin = '';
    for (let i = 0; i < encrypted.length; i++) {
      bin += String.fromCharCode(encrypted[i]);
    }
    const b64 = btoa(bin);
    const mac = this.computeIntegrityHash(b64);
    return `ENESSKY1|${mac}|${b64}`;
  }

  public decryptFromEnessky(rawText: string): CareerSaveData {
    const trimmed = rawText.trim();
    const parts = trimmed.split('|');
    if (parts.length !== 3 || parts[0] !== 'ENESSKY1') {
      throw new Error('Geçersiz .enessky dosya biçimi.');
    }
    const [, mac, b64] = parts;
    const expectedMac = this.computeIntegrityHash(b64);
    if (mac !== expectedMac) {
      throw new Error('.enessky dosya bütünlük doğrulaması başarısız (bozuk veya değiştirilmiş dosya).');
    }
    const bin = atob(b64);
    const encrypted = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      encrypted[i] = bin.charCodeAt(i);
    }
    const keyBytes = new TextEncoder().encode(CIPHER_SALT);
    const decrypted = new Uint8Array(encrypted.length);
    for (let i = 0; i < encrypted.length; i++) {
      const k = keyBytes[i % keyBytes.length];
      decrypted[i] = (encrypted[i] ^ k ^ ((i * 31) & 0xff)) & 0xff;
    }
    const json = new TextDecoder().decode(decrypted);
    const parsed = JSON.parse(json) as CareerSaveData;
    if (!parsed || typeof parsed.version !== 'number' || !parsed.aircraftStates) {
      throw new Error('.enessky kariyer verisi eksik.');
    }
    return parsed;
  }

  public exportEnesskyFile(): void {
    this.save();
    const content = this.encryptToEnessky(this.data);
    const blob = new Blob([content], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Sovereign_${this.data.callsign}_Kariyer.enessky`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  public async importEnesskyFile(file: File): Promise<{ ok: boolean; error?: string }> {
    try {
      const text = await file.text();
      const loaded = this.decryptFromEnessky(text);
      const defaults = FlightAcademy_SaveSystem.createDefaultSave();
      this.data = {
        ...defaults,
        ...loaded,
        settings: {
          ...defaults.settings,
          ...(loaded.settings || {}),
          controls: {
            ...defaults.settings.controls,
            ...(loaded.settings?.controls || {}),
          },
        },
      };
      this.save();
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Dosya yüklenemedi.',
      };
    }
  }

  public save(): void {
    this.data.lastSavedIso = new Date().toISOString();
    try {
      const encoded = this.encryptToEnessky(this.data);
      localStorage.setItem(STORAGE_KEY, encoded);
    } catch {
      // Fallback if localStorage quota exceeded
    }
    this.notify();
  }

  private loadFromLocalStorage(): CareerSaveData {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const loaded = this.decryptFromEnessky(raw);
        const defaults = FlightAcademy_SaveSystem.createDefaultSave();
        return {
          ...defaults,
          ...loaded,
          settings: {
            ...defaults.settings,
            ...(loaded.settings || {}),
            controls: {
              ...defaults.settings.controls,
              ...(loaded.settings?.controls || {}),
            },
          },
        };
      }
    } catch {
      // Corrupt or first launch
    }
    return FlightAcademy_SaveSystem.createDefaultSave();
  }
}
