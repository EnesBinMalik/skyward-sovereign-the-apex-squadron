/**
 * EnemyAceAI_MissionManager.ts
 * SKYWARD SOVEREIGN: THE APEX SQUADRON — E-Studios (Enes Öztürk)
 * 5 Büyük Coğrafya Bölgesi, 15 Tam Operasyon, Akıllı Düşman Pilot Yapay Zekası,
 * SAM Hava Savunma Bataryaları ve Büyük Final Uçan Komuta Kalesi.
 */

import * as THREE from 'three';
import { TargetEntity, Weapons_Radar_Countermeasures } from './Weapons_Radar_Countermeasures';
import { CarrierDeckBounds } from './Aerodynamics_Physics';

export type RegionId = 1 | 2 | 3 | 4 | 5;

export type WeatherCondition =
  | 'DAWN_CLEAR'
  | 'MARITIME_HAZE'
  | 'CANYON_FOG'
  | 'NIGHT_THUNDERSTORM'
  | 'ARCTIC_TWILIGHT';

export interface RegionInfo {
  id: RegionId;
  name: string;
  subtitle: string;
  weather: WeatherCondition;
  fogColorHex: number;
  skyTopHex: number;
  skyHorizonHex: number;
  terrainPalette: 'TOROS' | 'MEDITERRANEAN' | 'CANYON' | 'NIGHT_FRONT' | 'NORTH_PEAK';
}

export const REGIONS: Record<RegionId, RegionInfo> = {
  1: {
    id: 1,
    name: 'Toros ve Aladağlar Hava Sahası',
    subtitle: 'Eğitim, Alçak İrtifa Vadi Uçuşu ve Sınır Devriyesi',
    weather: 'DAWN_CLEAR',
    fogColorHex: 0xc97b54,
    skyTopHex: 0x162447,
    skyHorizonHex: 0xe07a5f,
    terrainPalette: 'TOROS',
  },
  2: {
    id: 2,
    name: 'Akdeniz Açık Deniz ve Uçak Gemisi Filosu',
    subtitle: 'Katapult Kalkışı, Deniz Savunması ve Güverte İnişi',
    weather: 'MARITIME_HAZE',
    fogColorHex: 0x6b8cae,
    skyTopHex: 0x1e3a5f,
    skyHorizonHex: 0x89abc7,
    terrainPalette: 'MEDITERRANEAN',
  },
  3: {
    id: 3,
    name: 'Sisli Kanyon ve Baraj Geçidi',
    subtitle: 'Süpersonik Vadi Sızması, SAM Baskılama ve Baraj Taarruzu',
    weather: 'CANYON_FOG',
    fogColorHex: 0x7c848c,
    skyTopHex: 0x2b3440,
    skyHorizonHex: 0x8d959e,
    terrainPalette: 'CANYON',
  },
  4: {
    id: 4,
    name: 'Gece Fırtınası ve Bulut Üstü Cephesi',
    subtitle: 'Şimşek Fırtınası, Türbülans ve Gece Görüş Önleme Harekatı',
    weather: 'NIGHT_THUNDERSTORM',
    fogColorHex: 0x0b1322,
    skyTopHex: 0x04070d,
    skyHorizonHex: 0x132036,
    terrainPalette: 'NIGHT_FRONT',
  },
  5: {
    id: 5,
    name: 'Kuzey Zirve Hava Üssü',
    subtitle: 'Büyük Final Harekatı: As Filo ve Uçan Komuta Kalesi',
    weather: 'ARCTIC_TWILIGHT',
    fogColorHex: 0x3b4863,
    skyTopHex: 0x0e1526,
    skyHorizonHex: 0x616d8a,
    terrainPalette: 'NORTH_PEAK',
  },
};

export interface MissionDefinition {
  id: number;
  regionId: RegionId;
  code: string;
  title: string;
  briefing: string;
  objectiveSummary: string;
  startOnGround?: boolean;
  startOnCarrier?: boolean;
  requiresCarrierLanding?: boolean;
  requiresLowAltUnderM?: number;
  waypointCount?: number;
  enemyFighters: number;
  enemyBombers: number;
  enemySams: number;
  enemyShips: number;
  damNodes: number;
  hasFlyingFortress?: boolean;
  aceSkill: number; // 0.3..1.0
  recommendedAircraft: 'E-16' | 'E-15' | 'E-22';
}

export const MISSIONS: MissionDefinition[] = [
  // Bölge 1: Toros ve Aladağlar
  {
    id: 1,
    regionId: 1,
    code: 'OP-01',
    title: 'Akademi Sınavı: Alçak İrtifa Geçidi',
    briefing:
      'Anatolia-Kartal Hava Üssü pistinden kalkış yapın. Toros vadileri boyunca yerleştirilen 5 taktik rota kapısından yüksek hızla geçerek radar altı uçuş kalibrasyonunu tamamlayın.',
    objectiveSummary: 'Pistten kalk ve 5 vadi rota noktasından geç',
    startOnGround: true,
    waypointCount: 5,
    enemyFighters: 0,
    enemyBombers: 0,
    enemySams: 0,
    enemyShips: 0,
    damNodes: 0,
    aceSkill: 0.3,
    recommendedAircraft: 'E-16',
  },
  {
    id: 2,
    regionId: 1,
    code: 'OP-02',
    title: 'Sınır İhlali: İlk Temas',
    briefing:
      'Doğu Toros sektöründe iki düşman devriye avcısı hava sahamızı ihlal etti. BVR veya HMCS kask vizörüyle kilit atıp hedefleri etkisiz hale getirin.',
    objectiveSummary: '2 düşman avcı uçağını düşür',
    enemyFighters: 2,
    enemyBombers: 0,
    enemySams: 0,
    enemyShips: 0,
    damNodes: 0,
    aceSkill: 0.42,
    recommendedAircraft: 'E-16',
  },
  {
    id: 3,
    regionId: 1,
    code: 'OP-03',
    title: 'Aladağlar Zirve Kalkanı',
    briefing:
      'Zirvelere konuşlanmış 2 SAM hava savunma bataryası ve onlara eskortluk eden 3 düşman avcısı tespit edildi. Chaff & Flare karşı tedbirlerinizi aktif kullanın.',
    objectiveSummary: '3 avcı uçağını ve 2 SAM bataryasını imha et',
    enemyFighters: 3,
    enemyBombers: 0,
    enemySams: 2,
    enemyShips: 0,
    damNodes: 0,
    aceSkill: 0.52,
    recommendedAircraft: 'E-16',
  },

  // Bölge 2: Akdeniz Açık Deniz ve Uçak Gemisi
  {
    id: 4,
    regionId: 2,
    code: 'OP-04',
    title: 'Mavi Vatan: Güverte İnişi ve Kalkışı',
    briefing:
      'TCG Anadolu-Kartal uçak gemisi güvertesinden katapultla kalkış yapın, deniz üstü 2 rota kontrolünden geçin ve yakalama kancasını (H) indirerek gemi güvertesine inin.',
    objectiveSummary: 'Katapult kalkışı, 2 deniz rotası ve gemiye Tailhook inişi',
    startOnGround: true,
    startOnCarrier: true,
    requiresCarrierLanding: true,
    waypointCount: 2,
    enemyFighters: 1,
    enemyBombers: 0,
    enemySams: 0,
    enemyShips: 0,
    damNodes: 0,
    aceSkill: 0.45,
    recommendedAircraft: 'E-16',
  },
  {
    id: 5,
    regionId: 2,
    code: 'OP-05',
    title: 'Akdeniz Konvoy Taarruzu',
    briefing:
      'Uçak gemisi filomuza yaklaşan 3 düşman hücumbotu ve hava örtüsü sağlayan 2 önleme uçağına karşı deniz üstü taarruz gerçekleştirin.',
    objectiveSummary: '3 düşman gemisini ve 2 avcı uçağını yok et',
    startOnGround: true,
    startOnCarrier: true,
    enemyFighters: 2,
    enemyBombers: 0,
    enemySams: 0,
    enemyShips: 3,
    damNodes: 0,
    aceSkill: 0.58,
    recommendedAircraft: 'E-15',
  },
  {
    id: 6,
    regionId: 2,
    code: 'OP-06',
    title: 'Filo Hava Şemsiyesi',
    briefing:
      'Düşman donanma bombardıman kolu uçak gemimize seyir füzesi taarruzu başlatıyor. Gemimiz batmadan önce tüm bombardıman ve eskort kolunu önleyin.',
    objectiveSummary: '2 bombardıman uçağını, 3 eskortu ve 2 gemiyi imha et',
    enemyFighters: 3,
    enemyBombers: 2,
    enemySams: 0,
    enemyShips: 2,
    damNodes: 0,
    aceSkill: 0.65,
    recommendedAircraft: 'E-15',
  },

  // Bölge 3: Sisli Kanyon ve Baraj Geçidi
  {
    id: 7,
    regionId: 3,
    code: 'OP-07',
    title: 'Hayalet Süzülüş: Kanyon Koridoru',
    briefing:
      'Yoğun sis altındaki dar kanyon duvarlarının içinden 450 metre irtifa altında süzülerek 4 kanyon kontrol noktasını geçin ve devriye uçaklarını bertaraf edin.',
    objectiveSummary: '4 kanyon noktasından geç ve 2 devriye avcısını düşür',
    requiresLowAltUnderM: 650,
    waypointCount: 4,
    enemyFighters: 2,
    enemyBombers: 0,
    enemySams: 1,
    enemyShips: 0,
    damNodes: 0,
    aceSkill: 0.65,
    recommendedAircraft: 'E-16',
  },
  {
    id: 8,
    regionId: 3,
    code: 'OP-08',
    title: 'SEAD: Kanyon Hava Savunma Çöküşü',
    briefing:
      'Baraj çevresini koruyan 4 adet SAM radar bataryası kilit menzilini kaplamış durumda. Lazer güdümlü akıllı bombalarla bataryaları susturun.',
    objectiveSummary: '4 SAM bataryasını ve 2 koruma avcısını yok et',
    enemyFighters: 2,
    enemyBombers: 0,
    enemySams: 4,
    enemyShips: 0,
    damNodes: 0,
    aceSkill: 0.72,
    recommendedAircraft: 'E-15',
  },
  {
    id: 9,
    regionId: 3,
    code: 'OP-09',
    title: 'Kızıl Baraj Hassas Taarruzu',
    briefing:
      'Stratejik hidroelektrik baraj kompleksinin 3 güç türbin kapısı ağır koruma altında. Kanyondan dalış yapıp lazer bombalarla baraj düğümlerini vurun.',
    objectiveSummary: '3 baraj hedefini, 2 SAM bataryasını ve 3 avcıyı imha et',
    enemyFighters: 3,
    enemyBombers: 0,
    enemySams: 2,
    enemyShips: 0,
    damNodes: 3,
    aceSkill: 0.78,
    recommendedAircraft: 'E-15',
  },

  // Bölge 4: Gece Fırtınası ve Bulut Üstü Cephesi
  {
    id: 10,
    regionId: 4,
    code: 'OP-10',
    title: 'Yıldırım Hattı: Gece Devriyesi',
    briefing:
      'Şiddetli şimşek fırtınası ve türbülans altında Gece Görüş Vizörünü (N) ve MFD radarını kullanarak karanlıktaki 3 düşman avcısını avlayın.',
    objectiveSummary: 'Fırtınada 3 düşman avcısını önle',
    enemyFighters: 3,
    enemyBombers: 0,
    enemySams: 1,
    enemyShips: 0,
    damNodes: 0,
    aceSkill: 0.8,
    recommendedAircraft: 'E-15',
  },
  {
    id: 11,
    regionId: 4,
    code: 'OP-11',
    title: 'Bulut Üstü Ağır Bombardıman Önleme',
    briefing:
      'Yüksek irtifada Mach 1+ hızla ilerleyen 4 ağır bombardıman uçağı cephe hattımıza yaklaşıyor. BVR füzeleriyle dalgayı kırın.',
    objectiveSummary: '4 bombardıman ve 3 eskort avcısını düşür',
    enemyFighters: 3,
    enemyBombers: 4,
    enemySams: 0,
    enemyShips: 0,
    damNodes: 0,
    aceSkill: 0.84,
    recommendedAircraft: 'E-22',
  },
  {
    id: 12,
    regionId: 4,
    code: 'OP-12',
    title: 'Fırtınanın Kalbinde İt Dalaşı',
    briefing:
      'Düşmanın gece operasyon asları radar karıştırma altında saldırıya geçti. 5 çevik avcı uçağına karşı üstünlük kurun.',
    objectiveSummary: '5 düşman as avcısını imha et',
    enemyFighters: 5,
    enemyBombers: 0,
    enemySams: 2,
    enemyShips: 0,
    damNodes: 0,
    aceSkill: 0.88,
    recommendedAircraft: 'E-22',
  },

  // Bölge 5: Kuzey Zirve Hava Üssü (Büyük Final)
  {
    id: 13,
    regionId: 5,
    code: 'OP-13',
    title: 'Kuzey Duvarını Yarma',
    briefing:
      'Buzul zirvelerle çevrili Kuzey Üssü savunma hattını yarmak için 4 SAM radarını ve 4 önleme avcısını ortadan kaldırın.',
    objectiveSummary: '4 SAM bataryasını ve 4 avcıyı yok et',
    enemyFighters: 4,
    enemyBombers: 0,
    enemySams: 4,
    enemyShips: 0,
    damNodes: 0,
    aceSkill: 0.9,
    recommendedAircraft: 'E-22',
  },
  {
    id: 14,
    regionId: 5,
    code: 'OP-14',
    title: 'Seçkin Filo: Gölge Kanat',
    briefing:
      'Düşmanın efsanevi "Gölge Kanat" filo lideri ve 5 seçkin pilotu sizi yüksek irtifada bekliyor. İtiş vektörlü manevralarla hepsini alt edin.',
    objectiveSummary: '6 seçkin düşman as uçağını düşür',
    enemyFighters: 6,
    enemyBombers: 0,
    enemySams: 0,
    enemyShips: 0,
    damNodes: 0,
    aceSkill: 0.95,
    recommendedAircraft: 'E-22',
  },
  {
    id: 15,
    regionId: 5,
    code: 'OP-15',
    title: 'Büyük Final: Demir Kartal Komuta Kalesi',
    briefing:
      'Son harekat! Kuzey Zirve üzerinde süzülen devasa uçan komuta kalesi "Demir Kartal"ı, eskort filosunu ve son savunma hatlarını imha ederek göklerin mutlak egemeni olun.',
    objectiveSummary: 'Uçan Komuta Kalesi ve tüm eskortlarını yok et',
    enemyFighters: 4,
    enemyBombers: 2,
    enemySams: 2,
    enemyShips: 0,
    damNodes: 0,
    hasFlyingFortress: true,
    aceSkill: 1.0,
    recommendedAircraft: 'E-22',
  },
];

interface AiAgentInternal {
  entity: TargetEntity;
  aiState: 'PATROL' | 'INTERCEPT' | 'DOGFIGHT' | 'EVADE';
  quaternion: THREE.Quaternion;
  fireCooldown: number;
  evadeTimer: number;
  samLockProgress: number;
  wingColor: number;
}

const _aiDir = new THREE.Vector3();
const _aiDesired = new THREE.Vector3();
const _aiTargetPos = new THREE.Vector3();

export class EnemyAceAI_MissionManager {
  public mission: MissionDefinition;
  public region: RegionInfo;
  public targets: TargetEntity[] = [];
  public aiAgents: AiAgentInternal[] = [];
  public carrierBounds: CarrierDeckBounds | undefined;
  public carrierVelocity = new THREE.Vector3(0, 0, -14); // 27 knots forward

  public waypointsPassed = 0;
  public totalWaypoints = 0;
  public airKills = 0;
  public groundKills = 0;
  public score = 0;
  public elapsedSec = 0;
  public carrierLanded = false;
  public missionComplete = false;
  public missionFailed = false;
  public failReason = '';
  public radioFeed: { sender: string; text: string; timeSec: number }[] = [];

  private enemyIdSeq = 1;

  constructor(missionId: number, terrainHeightAt: (x: number, z: number, region: RegionId) => number) {
    this.mission = MISSIONS.find((m) => m.id === missionId) ?? MISSIONS[0];
    this.region = REGIONS[this.mission.regionId];
    this.populateMission(terrainHeightAt);
  }

  public pushRadio(sender: string, text: string): void {
    this.radioFeed.unshift({ sender, text, timeSec: this.elapsedSec });
    if (this.radioFeed.length > 5) this.radioFeed.pop();
  }

  private getHeight(x: number, z: number, terrainHeightAt: (x: number, z: number, r: RegionId) => number): number {
    return terrainHeightAt(x, z, this.mission.regionId);
  }

  private populateMission(terrainHeightAt: (x: number, z: number, r: RegionId) => number): void {
    const m = this.mission;

    // Carrier setup for Region 2
    if (m.regionId === 2) {
      this.carrierBounds = {
        position: new THREE.Vector3(0, 0, -1200),
        forward: new THREE.Vector3(0, 0, -1),
        right: new THREE.Vector3(1, 0, 0),
        deckHeight: 19,
        length: 265,
        width: 52,
        speedMs: 14,
      };
    }

    // Waypoints
    this.totalWaypoints = m.waypointCount ?? 0;
    for (let i = 0; i < this.totalWaypoints; i++) {
      const z = -2200 - i * 2100;
      const x = Math.sin(i * 1.4) * 1400;
      const gH = this.getHeight(x, z, terrainHeightAt);
      const y = m.regionId === 2 ? 320 : Math.max(gH + 220, 420);
      const wp: TargetEntity = {
        id: `WP_${i + 1}`,
        callsign: `ROTA-${i + 1}`,
        kind: 'WAYPOINT',
        isHostile: false,
        isAirborne: true,
        position: new THREE.Vector3(x, y, z),
        velocity: new THREE.Vector3(),
        hp: 100,
        maxHp: 100,
        radarCrossSection: 1,
        alive: i === 0, // reveal sequentially via alive flag for HUD/target clarity
      };
      // Keep all waypoints in targets, mark first active, others waiting
      if (i > 0) wp.alive = false;
      this.targets.push(wp);
    }

    // Enemy Fighters (Aces)
    for (let i = 0; i < m.enemyFighters; i++) {
      const angle = (i / Math.max(1, m.enemyFighters)) * Math.PI * 1.2 - 0.6;
      const dist = 5200 + i * 950;
      const x = Math.sin(angle) * dist * 0.7;
      const z = -dist;
      const y = 1750 + (i % 3) * 450;
      const entity: TargetEntity = {
        id: `FTR_${this.enemyIdSeq++}`,
        callsign: m.id === 14 ? `GÖLGE-${i + 1}` : `HAYDUT-${i + 1}`,
        kind: 'FIGHTER',
        isHostile: true,
        isAirborne: true,
        position: new THREE.Vector3(x, y, z),
        velocity: new THREE.Vector3(0, 0, 210),
        hp: 85 + m.aceSkill * 40,
        maxHp: 85 + m.aceSkill * 40,
        radarCrossSection: 1.0,
        alive: true,
      };
      this.targets.push(entity);
      this.aiAgents.push({
        entity,
        aiState: 'INTERCEPT',
        quaternion: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI),
        fireCooldown: 4 + i * 2.5,
        evadeTimer: 0,
        samLockProgress: 0,
        wingColor: m.id >= 13 ? 0x991b1b : 0x475569,
      });
    }

    // Enemy Bombers
    for (let i = 0; i < m.enemyBombers; i++) {
      const x = (i - (m.enemyBombers - 1) / 2) * 1100;
      const z = -7600 - i * 650;
      const y = 2600 + (i % 2) * 350;
      const entity: TargetEntity = {
        id: `BMB_${this.enemyIdSeq++}`,
        callsign: `BOMBARDIMAN-${i + 1}`,
        kind: 'BOMBER',
        isHostile: true,
        isAirborne: true,
        position: new THREE.Vector3(x, y, z),
        velocity: new THREE.Vector3(0, 0, 165),
        hp: 185,
        maxHp: 185,
        radarCrossSection: 2.4,
        alive: true,
      };
      this.targets.push(entity);
      this.aiAgents.push({
        entity,
        aiState: 'PATROL',
        quaternion: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI),
        fireCooldown: 8,
        evadeTimer: 0,
        samLockProgress: 0,
        wingColor: 0x334155,
      });
    }

    // Enemy SAM Sites
    for (let i = 0; i < m.enemySams; i++) {
      const x = (i % 2 === 0 ? -1 : 1) * (900 + i * 650);
      const z = -4200 - i * 1450;
      const y = this.getHeight(x, z, terrainHeightAt) + 6;
      const entity: TargetEntity = {
        id: `SAM_${this.enemyIdSeq++}`,
        callsign: `SAM-BAT-${i + 1}`,
        kind: 'SAM',
        isHostile: true,
        isAirborne: false,
        position: new THREE.Vector3(x, y, z),
        velocity: new THREE.Vector3(),
        hp: 110,
        maxHp: 110,
        radarCrossSection: 1.5,
        alive: true,
      };
      this.targets.push(entity);
      this.aiAgents.push({
        entity,
        aiState: 'PATROL',
        quaternion: new THREE.Quaternion(),
        fireCooldown: 6 + i * 3,
        evadeTimer: 0,
        samLockProgress: 0,
        wingColor: 0xb91c1c,
      });
    }

    // Enemy Ships (Region 2)
    for (let i = 0; i < m.enemyShips; i++) {
      const x = (i - (m.enemyShips - 1) / 2) * 1200;
      const z = -6200 - i * 800;
      const entity: TargetEntity = {
        id: `SHP_${this.enemyIdSeq++}`,
        callsign: `KORVET-${i + 1}`,
        kind: 'SHIP',
        isHostile: true,
        isAirborne: false,
        position: new THREE.Vector3(x, 8, z),
        velocity: new THREE.Vector3(0, 0, 12),
        hp: 210,
        maxHp: 210,
        radarCrossSection: 3.0,
        alive: true,
      };
      this.targets.push(entity);
      this.aiAgents.push({
        entity,
        aiState: 'PATROL',
        quaternion: new THREE.Quaternion(),
        fireCooldown: 7 + i * 2,
        evadeTimer: 0,
        samLockProgress: 0,
        wingColor: 0x334155,
      });
    }

    // Strategic Dam Nodes (Op 9)
    for (let i = 0; i < m.damNodes; i++) {
      const x = (i - 1) * 320;
      const z = -7200;
      const y = this.getHeight(x, z, terrainHeightAt) + 45;
      const entity: TargetEntity = {
        id: `DAM_${this.enemyIdSeq++}`,
        callsign: `BARAJ-TÜRBİN-${i + 1}`,
        kind: 'DAM_NODE',
        isHostile: true,
        isAirborne: false,
        position: new THREE.Vector3(x, y, z),
        velocity: new THREE.Vector3(),
        hp: 130,
        maxHp: 130,
        radarCrossSection: 2.0,
        alive: true,
      };
      this.targets.push(entity);
    }

    // Final Mission 15: Massive Flying Command Fortress
    if (m.hasFlyingFortress) {
      const fortress: TargetEntity = {
        id: 'FORTRESS_ALPHA',
        callsign: 'DEMİR KARTAL KALESİ',
        kind: 'FORTRESS',
        isHostile: true,
        isAirborne: true,
        position: new THREE.Vector3(0, 2900, -9500),
        velocity: new THREE.Vector3(0, 0, 85),
        hp: 1150,
        maxHp: 1150,
        radarCrossSection: 6.0,
        alive: true,
      };
      this.targets.push(fortress);
      this.aiAgents.push({
        entity: fortress,
        aiState: 'PATROL',
        quaternion: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI),
        fireCooldown: 3.5,
        evadeTimer: 0,
        samLockProgress: 0,
        wingColor: 0x1e293b,
      });
    }

    this.pushRadio('KONTROL', `${m.code} — ${m.title}. ${m.objectiveSummary}.`);
  }

  public getRemainingObjectives(): {
    waypointsRemaining: number;
    hostilesRemaining: number;
    needsCarrierLanding: boolean;
    nextObjectivePos: THREE.Vector3 | null;
    nextObjectiveLabel: string;
  } {
    const waypointsRemaining = Math.max(0, this.totalWaypoints - this.waypointsPassed);
    const activeHostiles = this.targets.filter((t) => t.isHostile && t.alive);
    const activeWp = this.targets.find((t) => t.kind === 'WAYPOINT' && t.alive);

    let nextPos: THREE.Vector3 | null = null;
    let nextLabel = '';
    if (activeWp) {
      nextPos = activeWp.position;
      nextLabel = activeWp.callsign;
    } else if (activeHostiles.length > 0) {
      nextPos = activeHostiles[0].position;
      nextLabel = activeHostiles[0].callsign;
    } else if (this.mission.requiresCarrierLanding && this.carrierBounds && !this.carrierLanded) {
      nextPos = this.carrierBounds.position.clone().setY(this.carrierBounds.deckHeight + 5);
      nextLabel = 'TCG ANADOLU-KARTAL GÜVERTESİ';
    }

    return {
      waypointsRemaining,
      hostilesRemaining: activeHostiles.length,
      needsCarrierLanding: Boolean(this.mission.requiresCarrierLanding && !this.carrierLanded),
      nextObjectivePos: nextPos,
      nextObjectiveLabel: nextLabel,
    };
  }

  public registerKill(target: TargetEntity): void {
    if (!target.alive) return;
    target.alive = false;
    if (target.isAirborne) {
      this.airKills += 1;
      this.score += target.kind === 'FORTRESS' ? 2500 : target.kind === 'BOMBER' ? 500 : 380;
      this.pushRadio('SOVEREIGN-1', `${target.callsign} düşürüldü! Hedef imha.`);
    } else {
      this.groundKills += 1;
      this.score += target.kind === 'DAM_NODE' ? 600 : target.kind === 'SHIP' ? 520 : 320;
      this.pushRadio('SOVEREIGN-1', `${target.callsign} yer hedefi imha edildi.`);
    }
  }

  public update(
    dtRaw: number,
    playerPos: THREE.Vector3,
    playerOnCarrierStopped: boolean,
    playerStealthFactor: number,
    playerHullIntegrity: number,
    weapons: Weapons_Radar_Countermeasures,
    terrainHeightAt: (x: number, z: number, r: RegionId) => number
  ): void {
    const dt = Math.min(dtRaw, 0.05);
    if (this.missionComplete || this.missionFailed) return;
    this.elapsedSec += dt;

    // Failure check
    if (playerHullIntegrity <= 0) {
      this.missionFailed = true;
      this.failReason = 'Uçak gövde bütünlüğü kritik hasar sonucu kaybedildi.';
      return;
    }

    // Move aircraft carrier slowly forward along -Z
    if (this.carrierBounds) {
      this.carrierBounds.position.addScaledVector(this.carrierVelocity, dt);
      if (this.carrierBounds.position.z < -9000) {
        this.carrierBounds.position.z = -1200;
      }
    }

    // Waypoint progression
    const activeWpIdx = this.targets.findIndex((t) => t.kind === 'WAYPOINT' && t.alive);
    if (activeWpIdx !== -1) {
      const wp = this.targets[activeWpIdx];
      if (playerPos.distanceTo(wp.position) < 260) {
        wp.alive = false;
        this.waypointsPassed += 1;
        this.score += 220;
        this.pushRadio('KONTROL', `${wp.callsign} geçildi.`);
        const nextWp = this.targets.find((t, idx) => idx > activeWpIdx && t.kind === 'WAYPOINT');
        if (nextWp) nextWp.alive = true;
      }
    }

    // Carrier landing completion check (after waypoints & hostiles cleared)
    const remainingHostiles = this.targets.filter((t) => t.isHostile && t.alive).length;
    if (
      this.mission.requiresCarrierLanding &&
      this.waypointsPassed >= this.totalWaypoints &&
      remainingHostiles === 0 &&
      playerOnCarrierStopped
    ) {
      this.carrierLanded = true;
      this.score += 1200;
      this.pushRadio('KULE', 'Yakalama kancası tuttu! Güverteye mükemmel iniş, Komutan.');
    }

    // Incoming player missiles -> trigger Enemy Ace EVADE state
    const activePlayerMissiles = weapons.projectiles.filter(
      (p) => p.isPlayer && (p.guidance === 'IR' || p.guidance === 'RADAR')
    );

    // Update AI agents
    for (const agent of this.aiAgents) {
      const e = agent.entity;
      if (!e.alive) continue;

      const distToPlayer = e.position.distanceTo(playerPos);

      if (!e.isAirborne) {
        // Ships move forward gently
        if (e.kind === 'SHIP') {
          e.position.addScaledVector(e.velocity, dt);
        }
        // SAM / Ship surface-to-air lock & missile launch
        if (distToPlayer < 8800 && playerPos.y > 90) {
          const lockRate = (0.28 + this.mission.aceSkill * 0.22) * playerStealthFactor;
          agent.samLockProgress += lockRate * dt;
          agent.fireCooldown -= dt;
          if (agent.samLockProgress >= 1.0 && agent.fireCooldown <= 0) {
            agent.samLockProgress = 0;
            agent.fireCooldown = 11 - this.mission.aceSkill * 3.5;
            weapons.spawnEnemyMissile(
              e.position.clone().add(new THREE.Vector3(0, 12, 0)),
              playerPos,
              'SAM_MISSILE',
              e.id
            );
            this.pushRadio('RWR-İKAZ', `${e.callsign} SAM füzesi ateşlendi! Chaff atın!`);
          }
        } else {
          agent.samLockProgress = Math.max(0, agent.samLockProgress - 0.3 * dt);
        }
        continue;
      }

      // Airborne AI: Check if threatened by player missile
      const threatened = activePlayerMissiles.some(
        (m) => m.targetId === e.id && m.position.distanceTo(e.position) < 2400
      );
      if (threatened && e.kind === 'FIGHTER') {
        agent.aiState = 'EVADE';
        agent.evadeTimer = 3.0;
      } else if (agent.evadeTimer > 0) {
        agent.evadeTimer -= dt;
      } else {
        agent.aiState = distToPlayer < 4500 ? 'DOGFIGHT' : 'INTERCEPT';
      }

      // Compute desired flight direction
      if (e.kind === 'FORTRESS') {
        // Large circular orbit over Northern Peak
        const orbitAngle = this.elapsedSec * 0.045;
        _aiTargetPos.set(Math.cos(orbitAngle) * 3200, 2900, -7500 + Math.sin(orbitAngle) * 2400);
      } else if (e.kind === 'BOMBER') {
        // Steady flight toward carrier/base at Z=0
        _aiTargetPos.set(Math.sin(this.elapsedSec * 0.15 + e.position.x * 0.001) * 1500, 2650, 2500);
        if (e.position.z > 2000) e.position.z = -8500;
      } else if (agent.aiState === 'EVADE') {
        // High-G barrel roll & notch perpendicular to player
        const notchAngle = this.elapsedSec * 2.2;
        _aiTargetPos
          .copy(e.position)
          .add(new THREE.Vector3(Math.cos(notchAngle) * 900, Math.sin(notchAngle * 1.4) * 500, Math.sin(notchAngle) * 900));
      } else {
        // Intercept / Dogfight pursuit
        const leadOffset = distToPlayer > 1400 ? 0 : Math.sin(this.elapsedSec * 0.8 + e.position.x) * 450;
        _aiTargetPos.copy(playerPos).add(new THREE.Vector3(leadOffset, 120, leadOffset));
      }

      // Ground avoidance safety floor for AI
      const terrainH = terrainHeightAt(e.position.x, e.position.z, this.mission.regionId);
      const minSafeAlt = terrainH + 340;
      if (_aiTargetPos.y < minSafeAlt) _aiTargetPos.y = minSafeAlt;

      _aiDesired.copy(_aiTargetPos).sub(e.position).normalize();
      _aiDir.copy(e.velocity).normalize();
      const maxTurn =
        e.kind === 'FORTRESS' ? 0.16 : e.kind === 'BOMBER' ? 0.35 : 0.72 + this.mission.aceSkill * 0.55;
      _aiDir.lerp(_aiDesired, Math.min(1, maxTurn * dt)).normalize();

      const cruiseSpeed =
        e.kind === 'FORTRESS'
          ? 92
          : e.kind === 'BOMBER'
          ? 172
          : agent.aiState === 'EVADE'
          ? 275
          : 225 + this.mission.aceSkill * 55;

      e.velocity.copy(_aiDir).multiplyScalar(cruiseSpeed);
      e.position.addScaledVector(e.velocity, dt);
      if (e.position.y < minSafeAlt) {
        e.position.y = minSafeAlt;
        e.velocity.y = Math.max(0, e.velocity.y);
      }

      // Compute visual quaternion with realistic bank angle in turns
      const bank = THREE.MathUtils.clamp((_aiDesired.x - _aiDir.x) * 2.5, -1.1, 1.1);
      const lookQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, -1), _aiDir);
      const bankQuat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), bank);
      agent.quaternion.slerp(lookQuat.multiply(bankQuat), Math.min(1, 5 * dt));

      // Enemy fighter / fortress weapon fire
      agent.fireCooldown -= dt * (1 / Math.max(0.35, playerStealthFactor));
      if (agent.fireCooldown <= 0 && distToPlayer < 7200) {
        const forwardDot = _aiDir.dot(playerPos.clone().sub(e.position).normalize());
        if (forwardDot > 0.45 || e.kind === 'FORTRESS') {
          const weaponKind =
            distToPlayer > 3600 ? 'AIM120_AMRAAM' : 'AIM9X_IR';
          weapons.spawnEnemyMissile(e.position, playerPos, weaponKind, e.id);
          agent.fireCooldown = e.kind === 'FORTRESS' ? 6.5 : 10.5 - this.mission.aceSkill * 4.0;
          this.pushRadio('RWR-İKAZ', `${e.callsign} füze ateşledi!`);
        }
      }
    }

    // Check Mission Victory!
    const allHostilesCleared = this.targets.every((t) => !t.isHostile || !t.alive);
    const allWaypointsCleared = this.waypointsPassed >= this.totalWaypoints;
    const carrierCheck = !this.mission.requiresCarrierLanding || this.carrierLanded;

    if (allHostilesCleared && allWaypointsCleared && carrierCheck) {
      this.missionComplete = true;
      this.score += Math.round(playerHullIntegrity * 8);
    }
  }
}
