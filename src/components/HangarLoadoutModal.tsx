import React, { useRef, useState } from 'react';
import {
  AIRCRAFT_SPECS,
  AircraftId,
  CareerSaveData,
  FlightAcademy_SaveSystem,
  WEAPON_CATALOG,
  WeaponType,
} from '../engine/FlightAcademy_SaveSystem';
import { Download, Shield, Upload, Wrench, X } from 'lucide-react';

interface HangarLoadoutModalProps {
  saveSystem: FlightAcademy_SaveSystem;
  saveData: CareerSaveData;
  onClose: () => void;
}

const AIRCRAFT_IDS: AircraftId[] = ['E-16', 'E-15', 'E-22'];
const WEAPON_KEYS: WeaponType[] = [
  'AIM9X_IR',
  'AIM120_AMRAAM',
  'GBU38_LASER',
  'EXT_FUEL_TANK',
  'EMPTY',
];

export const HangarLoadoutModal: React.FC<HangarLoadoutModalProps> = ({
  saveSystem,
  saveData,
  onClose,
}) => {
  const [feedback, setFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const selectedId = saveData.selectedAircraft;
  const spec = AIRCRAFT_SPECS[selectedId];
  const hangarState = saveData.aircraftStates[selectedId];
  const rank = saveSystem.getCurrentRank();

  const totalLoadoutMass = hangarState.loadout.reduce(
    (sum, w) => sum + WEAPON_CATALOG[w].massKg,
    0
  );
  const extraFuel = hangarState.loadout.filter((w) => w === 'EXT_FUEL_TANK').length * 1400;

  const handleAircraftClick = (id: AircraftId) => {
    const st = saveData.aircraftStates[id];
    if (st.unlocked) {
      saveSystem.selectAircraft(id);
      setFeedback(`${AIRCRAFT_SPECS[id].name} aktif uçuşa hazırlandı.`);
    } else {
      const res = saveSystem.unlockAircraft(id);
      if (res.ok) {
        setFeedback(`${AIRCRAFT_SPECS[id].name} filoya katıldı!`);
      } else {
        setFeedback(res.reason || 'Kredi yetersiz.');
      }
    }
  };

  const handleMaintenance = () => {
    const res = saveSystem.performMaintenance(selectedId);
    if (res.cost === 0) {
      setFeedback('Uçak bakımı zaten %100 durumunda.');
    } else if (res.ok) {
      setFeedback(`Bakım tamamlandı (${res.cost} Kredi). Gövde ve motor %100.`);
    } else {
      setFeedback(`Bakım için ${res.cost} Kredi gerekiyor.`);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const res = await saveSystem.importEnesskyFile(file);
    if (res.ok) {
      setFeedback('.enessky kariyer dosyası doğrulandı ve yüklendi.');
    } else {
      setFeedback(res.error || 'Dosya okunamadı.');
    }
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 md:p-8">
      <div className="w-full max-w-6xl max-h-[90vh] flex flex-col bg-[#0c1119] border border-slate-800 rounded-lg overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-[#080b10]">
          <div>
            <h2 className="font-display text-xl font-bold tracking-wide text-slate-100">
              Anatolia-Kartal Hangar ve Mühimmat Yönetimi
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 font-mono-tabular">
              {rank.title} {saveData.pilotName} ({saveData.callsign}) · Filo Kredisi:{' '}
              <span className="text-amber-400 font-semibold">{saveData.credits} CR</span> ·
              Hava/Yer İmha: {saveData.airKills}/{saveData.groundKills}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => saveSystem.exportEnesskyFile()}
              className="flex items-center gap-2 px-3 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 rounded transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-amber-400" />
              .enessky Dışa Aktar
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 px-3 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 rounded transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5 text-sky-400" />
              .enessky Yükle
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".enessky"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              onClick={onClose}
              aria-label="Kapat"
              className="p-2 text-slate-400 hover:text-white bg-slate-800/70 hover:bg-slate-700 rounded transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: 3 Jet Selection & Maintenance */}
          <div className="lg:col-span-5 space-y-4">
            <h3 className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
              Filo Envanteri (3 Süpersonik Jet)
            </h3>

            <div className="space-y-3">
              {AIRCRAFT_IDS.map((id) => {
                const s = AIRCRAFT_SPECS[id];
                const st = saveData.aircraftStates[id];
                const isSelected = selectedId === id;
                return (
                  <button
                    key={id}
                    onClick={() => handleAircraftClick(id)}
                    className={`w-full text-left p-4 rounded border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-slate-800/90 border-amber-500/80'
                        : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-base font-bold text-slate-100">
                        {s.name}
                      </span>
                      <span className="text-xs font-mono-tabular text-amber-400">
                        {st.unlocked
                          ? isSelected
                            ? 'AKTİF SEÇİM'
                            : 'HAZIR'
                          : `KİLİT AÇ: ${s.unlockCost} CR`}
                      </span>
                    </div>
                    <p className="text-xs text-sky-400 mt-1">{s.role}</p>
                    <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                      {s.description}
                    </p>
                    <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-mono-tabular text-slate-300">
                      <span>Mach {s.maxMach.toFixed(2)}</span>
                      <span>·</span>
                      <span>Max {s.maxG}G</span>
                      <span>·</span>
                      <span>Radar {s.radarRangeKm} km</span>
                      <span>·</span>
                      <span>{s.twinEngine ? 'Çift Motor' : 'Tek Motor'}</span>
                      {s.stealthFactor < 0.5 && (
                        <>
                          <span>·</span>
                          <span className="text-amber-400">Stealth</span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Maintenance & Telemetry */}
            <div className="p-4 rounded border border-slate-800 bg-slate-900/60 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-200 flex items-center gap-2">
                  <Shield className="w-4 h-4 text-sky-400" />
                  {spec.name} Bakım Durumu
                </span>
                <button
                  onClick={handleMaintenance}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-amber-500 hover:bg-amber-400 text-slate-950 rounded transition-colors cursor-pointer"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  Tam Bakım Yap
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs font-mono-tabular">
                <div>
                  <div className="flex justify-between text-slate-400 mb-1">
                    <span>Gövde Bütünlüğü</span>
                    <span className="text-slate-100">%{hangarState.airframeIntegrity}</span>
                  </div>
                  <div className="h-1.5 bg-slate-800 rounded overflow-hidden">
                    <div
                      className="h-full bg-emerald-500"
                      style={{ width: `${hangarState.airframeIntegrity}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-slate-400 mb-1">
                    <span>Türbin / Motor</span>
                    <span className="text-slate-100">%{hangarState.engineWear}</span>
                  </div>
                  <div className="h-1.5 bg-slate-800 rounded overflow-hidden">
                    <div
                      className="h-full bg-sky-400"
                      style={{ width: `${hangarState.engineWear}%` }}
                    />
                  </div>
                </div>
              </div>
              <div className="text-[11px] font-mono-tabular text-slate-400 flex justify-between pt-1">
                <span>Boş Ağırlık: {spec.emptyMassKg} kg</span>
                <span>Mühimmat: +{totalLoadoutMass} kg</span>
                <span>Yakıt: {spec.internalFuelKg + extraFuel} kg</span>
              </div>
            </div>
          </div>

          {/* Right Column: Hardpoint Loadout & Weapon Tech Unlocks */}
          <div className="lg:col-span-7 space-y-5">
            <div>
              <h3 className="text-xs font-semibold tracking-wider text-slate-400 uppercase mb-3">
                Kanat Altı & Gövde İçi İstasyon Yüklemesi ({spec.hardpointCount} Pilon)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {hangarState.loadout.map((equipped, slotIdx) => (
                  <div
                    key={slotIdx}
                    className="p-3 rounded border border-slate-800 bg-slate-900/70 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs font-mono-tabular">
                      <span className="text-slate-400">İSTASYON-{slotIdx + 1}</span>
                      <span className="text-slate-300">
                        {WEAPON_CATALOG[equipped].massKg} kg
                      </span>
                    </div>
                    <select
                      value={equipped}
                      onChange={(e) =>
                        saveSystem.setHardpointWeapon(
                          selectedId,
                          slotIdx,
                          e.target.value as WeaponType
                        )
                      }
                      className="w-full bg-[#080b10] border border-slate-700 text-slate-100 text-xs rounded px-2.5 py-2 focus:outline-none focus:border-amber-500"
                    >
                      {WEAPON_KEYS.map((wk) => {
                        const unlocked = saveData.unlockedWeapons.includes(wk);
                        return (
                          <option key={wk} value={wk} disabled={!unlocked}>
                            {WEAPON_CATALOG[wk].name}
                            {!unlocked ? ` (Kilitli - ${WEAPON_CATALOG[wk].unlockCost} CR)` : ''}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                ))}
              </div>
            </div>

            {/* Weapon Technology Catalog */}
            <div>
              <h3 className="text-xs font-semibold tracking-wider text-slate-400 uppercase mb-3">
                Mühimmat Teknolojisi Geliştirme
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {WEAPON_KEYS.filter((k) => k !== 'EMPTY').map((wk) => {
                  const w = WEAPON_CATALOG[wk];
                  const unlocked = saveData.unlockedWeapons.includes(wk);
                  return (
                    <div
                      key={wk}
                      className="p-3.5 rounded border border-slate-800 bg-slate-900/50 flex flex-col justify-between gap-2"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-100">{w.name}</span>
                          <span className="text-[11px] font-mono-tabular text-slate-400">
                            {w.rangeKm > 0 ? `${w.rangeKm} km` : '+1400 kg'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1">{w.description}</p>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-slate-800/70">
                        <span className="text-[11px] font-mono-tabular text-slate-400">
                          Ağırlık: {w.massKg} kg
                        </span>
                        {unlocked ? (
                          <span className="text-[11px] font-mono-tabular text-emerald-400">
                            ERİŞİM AÇIK
                          </span>
                        ) : (
                          <button
                            onClick={() => {
                              const res = saveSystem.unlockWeapon(wk);
                              setFeedback(
                                res.ok
                                  ? `${w.shortName} teknolojisi açıldı!`
                                  : res.reason || 'Kredi yetersiz.'
                              );
                            }}
                            className="px-2.5 py-1 text-[11px] font-medium bg-amber-500 hover:bg-amber-400 text-slate-950 rounded cursor-pointer"
                          >
                            Geliştir ({w.unlockCost} CR)
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Feedback */}
        <div className="px-6 py-3 border-t border-slate-800 bg-[#080b10] flex items-center justify-between">
          <span className="text-xs text-amber-400">
            {feedback ?? 'Tüm değişiklikler yerel .enessky profilinize otomatik kaydedilir.'}
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded transition-colors cursor-pointer"
          >
            Tamamla ve Dön
          </button>
        </div>
      </div>
    </div>
  );
};
