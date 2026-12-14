import React, { useState } from 'react';
import {
  MISSIONS,
  REGIONS,
  RegionId,
} from '../engine/EnemyAceAI_MissionManager';
import { CareerSaveData, FlightAcademy_SaveSystem } from '../engine/FlightAcademy_SaveSystem';
import { Play, X } from 'lucide-react';

interface MissionSelectModalProps {
  saveSystem: FlightAcademy_SaveSystem;
  saveData: CareerSaveData;
  selectedMissionId: number;
  onSelectAndLaunch: (missionId: number) => void;
  onClose: () => void;
}

const REGION_IDS: RegionId[] = [1, 2, 3, 4, 5];

export const MissionSelectModal: React.FC<MissionSelectModalProps> = ({
  saveSystem,
  saveData,
  selectedMissionId,
  onSelectAndLaunch,
  onClose,
}) => {
  const initialMission = MISSIONS.find((m) => m.id === selectedMissionId) ?? MISSIONS[0];
  const [activeRegion, setActiveRegion] = useState<RegionId>(initialMission.regionId);
  const [focusedId, setFocusedId] = useState<number>(initialMission.id);

  const highestUnlocked = saveSystem.getHighestUnlockedMission();
  const regionInfo = REGIONS[activeRegion];
  const regionMissions = MISSIONS.filter((m) => m.regionId === activeRegion);
  const focusedMission = MISSIONS.find((m) => m.id === focusedId) ?? regionMissions[0];
  const focusedRecord = saveData.missionRecords[focusedMission.id];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 md:p-8">
      <div className="w-full max-w-5xl max-h-[90vh] flex flex-col bg-[#0c1119] border border-slate-800 rounded-lg overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-[#080b10]">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-100">
              Harekat Bölgeleri ve Operasyon Brifingi (15 Tam Operasyon)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 font-mono-tabular">
              Tamamlanan Harekat: {saveSystem.getCompletedMissionCount()} / 15 · Açık Seviye: OP-
              {highestUnlocked.toString().padStart(2, '0')}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Kapat"
            className="p-2 text-slate-400 hover:text-white bg-slate-800/70 hover:bg-slate-700 rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Region Tabs */}
        <div className="flex overflow-x-auto gap-1 px-6 py-3 border-b border-slate-800 bg-[#0a0e15]">
          {REGION_IDS.map((rid) => {
            const reg = REGIONS[rid];
            const active = activeRegion === rid;
            return (
              <button
                key={rid}
                onClick={() => {
                  setActiveRegion(rid);
                  const firstInReg = MISSIONS.find((m) => m.regionId === rid);
                  if (firstInReg) setFocusedId(firstInReg.id);
                }}
                className={`px-3.5 py-2 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {rid}. Bölge · {reg.name.split(' ')[0]}
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Mission List */}
          <div className="md:col-span-6 space-y-3">
            <div className="mb-2">
              <h3 className="font-display text-base font-bold text-amber-400">
                {regionInfo.name}
              </h3>
              <p className="text-xs text-slate-400">{regionInfo.subtitle}</p>
            </div>

            {regionMissions.map((m) => {
              const rec = saveData.missionRecords[m.id];
              const isSelected = focusedMission.id === m.id;
              const isRecommendedUnlocked = m.id <= highestUnlocked;
              return (
                <button
                  key={m.id}
                  onClick={() => setFocusedId(m.id)}
                  className={`w-full text-left p-4 rounded border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-slate-800/90 border-amber-500'
                      : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular text-xs text-amber-400 font-semibold">
                      {m.code}
                    </span>
                    <span className="font-mono-tabular text-xs text-slate-400">
                      {rec?.completed
                        ? `TAMAMLANDI · NOT: ${rec.grade}`
                        : isRecommendedUnlocked
                        ? 'AKTİF GÖREV'
                        : 'SERBEST DENEME / İLERİ OPERASYON'}
                    </span>
                  </div>
                  <div className="font-display text-sm font-bold text-slate-100 mt-1">
                    {m.title}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">{m.objectiveSummary}</div>
                </button>
              );
            })}
          </div>

          {/* Selected Mission Briefing */}
          <div className="md:col-span-6 p-5 rounded border border-slate-800 bg-slate-900/60 flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <div>
                <div className="text-xs font-mono-tabular text-amber-400">
                  {focusedMission.code} · {REGIONS[focusedMission.regionId].name}
                </div>
                <h3 className="font-display text-xl font-bold text-slate-100 mt-1">
                  {focusedMission.title}
                </h3>
              </div>

              <p className="text-sm text-slate-300 leading-relaxed">{focusedMission.briefing}</p>

              <div className="pt-3 border-t border-slate-800 space-y-2 text-xs font-mono-tabular text-slate-300">
                <div className="flex justify-between">
                  <span className="text-slate-400">Ana Hedef:</span>
                  <span className="text-slate-100">{focusedMission.objectiveSummary}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Önerilen Jet:</span>
                  <span className="text-sky-400">{focusedMission.recommendedAircraft}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Düşman Kuvvetleri:</span>
                  <span>
                    {focusedMission.enemyFighters} Avcı · {focusedMission.enemyBombers} Bombardıman ·{' '}
                    {focusedMission.enemySams} SAM
                    {focusedMission.enemyShips > 0 ? ` · ${focusedMission.enemyShips} Gemi` : ''}
                    {focusedMission.hasFlyingFortress ? ' · Uçan Kale' : ''}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">En Yüksek Skor:</span>
                  <span className="text-amber-400">
                    {focusedRecord?.bestScore ? `${focusedRecord.bestScore} (${focusedRecord.grade})` : 'Henüz Yok'}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 flex items-center justify-between gap-4">
              <span className="text-xs text-slate-400">
                Aktif Jet: <strong className="text-slate-200">{saveData.selectedAircraft}</strong>
              </span>
              <button
                onClick={() => onSelectAndLaunch(focusedMission.id)}
                className="flex items-center gap-2 px-6 py-2.5 text-sm font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded transition-colors cursor-pointer whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current" />
                Görevi Başlat
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
