/**
 * App.tsx
 * SKYWARD SOVEREIGN: THE APEX SQUADRON
 * Yapımcı, Baş Mimar, Yönetmen & Tek Sahibi: Enes Öztürk (E-Studios)
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AIRCRAFT_SPECS,
  CareerSaveData,
  FlightAcademy_SaveSystem,
} from './engine/FlightAcademy_SaveSystem';
import { MISSIONS } from './engine/EnemyAceAI_MissionManager';
import { AviationAudio_Weather } from './engine/AviationAudio_Weather';
import { FlightHudSummary, FlightViewport3D } from './components/FlightViewport3D';
import { HangarLoadoutModal } from './components/HangarLoadoutModal';
import { SettingsModal } from './components/SettingsModal';
import { MissionSelectModal } from './components/MissionSelectModal';
import { EndingCinematic } from './components/EndingCinematic';
import {
  Crosshair,
  Map as MapIcon,
  Pause,
  Play,
  RotateCcw,
  Sliders,
  Wrench,
} from 'lucide-react';

type AppScreen = 'HANGAR_MENU' | 'FLIGHT' | 'DEBRIEF' | 'ENDING_CREDITS';

interface DebriefData {
  missionId: number;
  victory: boolean;
  reason?: string;
  score: number;
  durationSec: number;
  airKills: number;
  groundKills: number;
  hullRemainingPct: number;
  creditsEarned: number;
  xpEarned: number;
  grade: 'S' | 'A' | 'B' | 'C';
}

export default function App() {
  const saveSystem = useMemo(() => new FlightAcademy_SaveSystem(), []);
  const audio = useMemo(() => new AviationAudio_Weather(), []);
  const [saveData, setSaveData] = useState<CareerSaveData>(() => saveSystem.getData());

  const [screen, setScreen] = useState<AppScreen>('HANGAR_MENU');
  const [activeMissionId, setActiveMissionId] = useState<number>(() =>
    saveSystem.getHighestUnlockedMission()
  );
  const [paused, setPaused] = useState(false);

  const [openModal, setOpenModal] = useState<'NONE' | 'HANGAR' | 'MISSIONS' | 'SETTINGS'>('NONE');
  const [debrief, setDebrief] = useState<DebriefData | null>(null);
  const [controlsCollapsed, setControlsCollapsed] = useState(false);

  const [hud, setHud] = useState<FlightHudSummary | null>(null);

  const audioSyncedRef = useRef(false);
  useEffect(() => {
    audio.applySettings(saveData.settings);
    const unsub = saveSystem.subscribe((next) => {
      setSaveData({ ...next });
      audio.applySettings(next.settings);
    });
    return unsub;
  }, [saveSystem, audio]);

  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.code === 'Escape' && screen === 'FLIGHT') {
        setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [screen]);

  const handleStartAudio = () => {
    if (!audioSyncedRef.current) {
      audio.ensureInitialized();
      audio.applySettings(saveData.settings);
      audioSyncedRef.current = true;
    }
  };

  const launchMission = (missionId: number) => {
    handleStartAudio();
    setActiveMissionId(missionId);
    setOpenModal('NONE');
    setPaused(false);
    setDebrief(null);
    setScreen('FLIGHT');
  };

  const handleMissionEnd = (result: {
    victory: boolean;
    reason?: string;
    score: number;
    durationSec: number;
    airKills: number;
    groundKills: number;
    hullRemainingPct: number;
  }) => {
    const rewards = saveSystem.recordSortieOutcome({
      missionId: activeMissionId,
      aircraftId: saveData.selectedAircraft,
      victory: result.victory,
      score: result.score,
      durationSec: result.durationSec,
      airKills: result.airKills,
      groundKills: result.groundKills,
      hullRemainingPct: result.hullRemainingPct,
    });

    if (result.victory && activeMissionId === 15) {
      setDebrief({
        missionId: activeMissionId,
        ...result,
        ...rewards,
      });
      setScreen('ENDING_CREDITS');
      return;
    }

    setDebrief({
      missionId: activeMissionId,
      ...result,
      ...rewards,
    });
    setScreen('DEBRIEF');
  };

  const currentRank = saveSystem.getCurrentRank();
  const currentMission = MISSIONS.find((m) => m.id === activeMissionId) ?? MISSIONS[0];
  const currentJet = AIRCRAFT_SPECS[saveData.selectedAircraft];

  return (
    <div
      className="relative w-full h-full overflow-hidden bg-[#080B10] text-slate-100"
      onPointerDown={handleStartAudio}
    >
      {/* Persistent 3D WebGL Viewport */}
      <FlightViewport3D
        mode={screen === 'FLIGHT' ? 'FLIGHT' : 'HANGAR'}
        saveData={saveData}
        activeMissionId={activeMissionId}
        paused={paused}
        audio={audio}
        onHudUpdate={setHud}
        onMissionEnd={handleMissionEnd}
      />

      {/* HANGAR MAIN MENU OVERLAY */}
      {screen === 'HANGAR_MENU' && (
        <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-6 md:p-8">
          {/* Top Signature & 3-Zone Bar */}
          <header className="pointer-events-auto flex flex-wrap items-center justify-between gap-6 pb-4 border-b border-white/15 bg-gradient-to-b from-black/75 via-black/40 to-transparent -mx-6 -mt-6 px-6 pt-5 md:-mx-8 md:-mt-8 md:px-8">
            <div className="whitespace-nowrap shrink-0">
              <div className="text-[11px] font-mono-tabular tracking-[0.22em] text-amber-400">
                ENES ÖZTÜRK SUNAR — E-STUDIOS
              </div>
              <h1 className="font-display text-xl md:text-2xl font-bold tracking-wide text-white">
                SKYWARD SOVEREIGN: THE APEX SQUADRON
              </h1>
            </div>

            <nav className="flex items-center gap-6 text-sm font-medium text-slate-200">
              <button
                onClick={() => setOpenModal('MISSIONS')}
                className="hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Operasyonlar (15)
              </button>
              <button
                onClick={() => setOpenModal('HANGAR')}
                className="hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Hangar ve Mühimmat
              </button>
              <button
                onClick={() => setOpenModal('SETTINGS')}
                className="hover:text-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                HOTAS ve Ayarlar
              </button>
            </nav>

            <div className="flex items-center gap-4 shrink-0">
              <div className="hidden sm:block text-right text-xs font-mono-tabular text-slate-300">
                <div>
                  {currentRank.title} {saveData.pilotName}
                </div>
                <div className="text-amber-400">{saveData.credits} CR</div>
              </div>
              <button
                onClick={() => launchMission(activeMissionId)}
                className="flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Sortiye Çık
              </button>
            </div>
          </header>

          {/* Bottom Unified Dock (Keeps center 3D Hangar & Jet 100% Unobstructed) */}
          <div className="pointer-events-auto mx-auto w-full max-w-4xl">
            <div className="bg-[#080B10]/90 border border-slate-700/80 rounded-lg px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-2xl">
              <div className="space-y-1">
                <div className="text-xs font-mono-tabular text-amber-400">
                  {currentMission.code} · {currentJet.name} · Anatolia-Kartal Hava Üssü
                </div>
                <div className="font-display text-base font-bold text-slate-100">
                  {currentMission.title}
                </div>
                <div className="text-xs text-slate-400">{currentMission.objectiveSummary}</div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  onClick={() => setOpenModal('HANGAR')}
                  className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Wrench className="w-3.5 h-3.5 text-amber-400" />
                  Mühimmat &amp; Jet
                </button>
                <button
                  onClick={() => setOpenModal('MISSIONS')}
                  className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded transition-colors cursor-pointer whitespace-nowrap"
                >
                  <MapIcon className="w-3.5 h-3.5 text-sky-400" />
                  Bölge Seç
                </button>
                <button
                  onClick={() => setOpenModal('SETTINGS')}
                  className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Sliders className="w-3.5 h-3.5 text-slate-300" />
                  Kontroller
                </button>
                <button
                  onClick={() => launchMission(activeMissionId)}
                  className="flex items-center gap-2 px-5 py-2 text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Kalkış
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* IN-FLIGHT PHYSIOLOGICAL & MINIMAL TACTICAL OVERLAY */}
      {screen === 'FLIGHT' && hud && (
        <>
          {/* NVG Green Phosphor Filter */}
          {hud.nvgActive && (
            <div
              className="fixed inset-0 z-10 pointer-events-none"
              style={{
                background:
                  'radial-gradient(circle, rgba(16, 185, 129, 0.12) 45%, rgba(2, 44, 34, 0.72) 100%)',
                mixBlendMode: 'screen',
              }}
            />
          )}

          {/* 9G G-LOC Blackout Tunnel Vision */}
          {hud.gLocBlackout > 0.02 && (
            <div
              className="fixed inset-0 z-20 pointer-events-none"
              style={{
                background: `radial-gradient(circle, rgba(0,0,0,${(hud.gLocBlackout * 0.45).toFixed(
                  2
                )}) 20%, rgba(0,0,0,${Math.min(0.98, hud.gLocBlackout * 1.15).toFixed(2)}) 72%)`,
              }}
            />
          )}

          {/* Negative-G Red-Out */}
          {hud.redOutIntensity > 0.02 && (
            <div
              className="fixed inset-0 z-20 pointer-events-none"
              style={{
                backgroundColor: `rgba(185, 28, 28, ${(hud.redOutIntensity * 0.65).toFixed(2)})`,
              }}
            />
          )}

          {/* Minimal Corner Tactical Overlay (Center HUD & 3D MFD screens remain 100% primary) */}
          <div className="fixed inset-0 z-30 pointer-events-none flex flex-col justify-between p-4">
            <div className="flex items-start justify-between gap-4">
              {/* Top-Left Mission Objective */}
              <div className="bg-[#080B10]/80 border border-slate-700/70 rounded px-3.5 py-2.5 max-w-sm">
                <div className="text-[11px] font-mono-tabular text-amber-400">
                  {hud.missionCode} · {hud.missionTitle}
                </div>
                <div className="text-xs text-slate-200 mt-0.5">{hud.objectiveSummary}</div>
                <div className="text-[11px] font-mono-tabular text-slate-400 mt-1 flex items-center gap-2">
                  <span>Hedef: {hud.nextObjectiveLabel || 'Tamamlanıyor'}</span>
                  {hud.nextObjectiveDistKm > 0 && (
                    <>
                      <span>·</span>
                      <span className="text-sky-400">{hud.nextObjectiveDistKm.toFixed(1)} km</span>
                    </>
                  )}
                  <span>·</span>
                  <span>Skor: {hud.score}</span>
                </div>
              </div>

              {/* Top-Center Event Banner */}
              {hud.statusBanner && (
                <div className="bg-[#080B10]/85 border border-amber-500/60 px-4 py-1.5 rounded text-xs font-mono-tabular text-amber-300 tracking-wide">
                  {hud.statusBanner}
                </div>
              )}

              {/* Top-Right Pause Button & Radio Feed */}
              <div className="flex flex-col items-end gap-2">
                <div className="pointer-events-auto flex items-center gap-2">
                  <button
                    onClick={() => setControlsCollapsed((c) => !c)}
                    className="px-3 py-1.5 text-[11px] font-mono-tabular bg-[#080B10]/80 hover:bg-slate-800 border border-slate-700/80 rounded text-slate-300 cursor-pointer"
                  >
                    {controlsCollapsed ? 'Tuş Yardımını Aç' : 'Tuş Yardımını Gizle'}
                  </button>
                  <button
                    onClick={() => setPaused(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#080B10]/85 hover:bg-slate-800 border border-slate-700/80 rounded text-slate-100 cursor-pointer"
                  >
                    <Pause className="w-3.5 h-3.5" />
                    Duraklat (ESC)
                  </button>
                </div>

                {/* Radio Feed */}
                <div className="space-y-1 max-w-xs text-right">
                  {hud.radioFeed.slice(0, 3).map((msg, idx) => (
                    <div
                      key={idx}
                      className="bg-[#080B10]/75 border border-slate-800 px-2.5 py-1 rounded text-[11px] text-slate-300"
                    >
                      <span className="font-mono-tabular text-amber-400">{msg.sender}:</span>{' '}
                      {msg.text}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Bottom Center Hover Tooltip & Collapsible Quick Controls Bar */}
            <div className="flex flex-col items-center gap-2">
              {hud.hoveredSwitchLabel && (
                <div className="bg-amber-500 text-slate-950 px-3 py-1 rounded text-xs font-semibold flex items-center gap-1.5 shadow">
                  <Crosshair className="w-3.5 h-3.5" />
                  Kokpit Şalteri: {hud.hoveredSwitchLabel}
                </div>
              )}

              {!controlsCollapsed && (
                <div className="bg-[#080B10]/80 border border-slate-800 rounded px-4 py-1.5 text-[11px] font-mono-tabular text-slate-300 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
                  <span>W/S/A/D: Uçuş</span>
                  <span>·</span>
                  <span>Shift/Ctrl: Gaz</span>
                  <span>·</span>
                  <span>Space: 20mm Top</span>
                  <span>·</span>
                  <span>F: Füze/Bomba</span>
                  <span>·</span>
                  <span>X/C: Chaff/Flare</span>
                  <span>·</span>
                  <span>Tab: Hedef</span>
                  <span>·</span>
                  <span>G/L/H: Takım/Flap/Kanca</span>
                  <span>·</span>
                  <span>V: Kamera</span>
                  <span>·</span>
                  <span>Sağ Tık / R: Kokpit Bakışı</span>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* PAUSE MODAL */}
      {screen === 'FLIGHT' && paused && (
        <div className="fixed inset-0 z-40 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#0c1119] border border-slate-800 rounded-lg p-6 space-y-4 text-center">
            <h2 className="font-display text-xl font-bold text-slate-100">Uçuş Duraklatıldı</h2>
            <p className="text-xs text-slate-400">
              {currentMission.code} — {currentMission.title}
            </p>
            <div className="space-y-2.5 pt-2">
              <button
                onClick={() => setPaused(false)}
                className="w-full py-2.5 text-sm font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded cursor-pointer"
              >
                Uçuşa Devam Et
              </button>
              <button
                onClick={() => setOpenModal('SETTINGS')}
                className="w-full py-2.5 text-sm font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded cursor-pointer"
              >
                Kontrol ve Ses Ayarları
              </button>
              <button
                onClick={() => launchMission(activeMissionId)}
                className="w-full py-2.5 text-sm font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded cursor-pointer"
              >
                Operasyonu Yeniden Başlat
              </button>
              <button
                onClick={() => {
                  setPaused(false);
                  audio.silenceFlightLoops();
                  setScreen('HANGAR_MENU');
                }}
                className="w-full py-2.5 text-sm font-medium bg-rose-950/70 hover:bg-rose-900 text-rose-200 border border-rose-800/50 rounded cursor-pointer"
              >
                Anatolia-Kartal Hangarına Dön
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MISSION DEBRIEF SCREEN */}
      {screen === 'DEBRIEF' && debrief && (
        <div className="fixed inset-0 z-40 bg-black/85 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#0c1119] border border-slate-800 rounded-lg p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <div
                  className={`text-xs font-mono-tabular font-semibold ${
                    debrief.victory ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {debrief.victory ? 'OPERASYON BAŞARILI' : 'OPERASYON BAŞARISIZ'}
                </div>
                <h2 className="font-display text-2xl font-bold text-slate-100 mt-0.5">
                  {currentMission.code}: {currentMission.title}
                </h2>
              </div>
              {debrief.victory && (
                <div className="font-display text-4xl font-bold text-amber-400">
                  {debrief.grade}
                </div>
              )}
            </div>

            {!debrief.victory && debrief.reason && (
              <p className="text-sm text-rose-300 bg-rose-950/40 border border-rose-800/40 rounded p-3">
                {debrief.reason}
              </p>
            )}

            <div className="grid grid-cols-2 gap-3 text-xs font-mono-tabular">
              <div className="p-3 bg-slate-900/70 rounded border border-slate-800">
                <div className="text-slate-400">HAVA / YER İMHA</div>
                <div className="text-base text-slate-100 font-semibold mt-1">
                  {debrief.airKills} / {debrief.groundKills}
                </div>
              </div>
              <div className="p-3 bg-slate-900/70 rounded border border-slate-800">
                <div className="text-slate-400">OPERASYON SÜRESİ</div>
                <div className="text-base text-slate-100 font-semibold mt-1">
                  {Math.floor(debrief.durationSec / 60)}:
                  {Math.round(debrief.durationSec % 60)
                    .toString()
                    .padStart(2, '0')}
                </div>
              </div>
              <div className="p-3 bg-slate-900/70 rounded border border-slate-800">
                <div className="text-slate-400">KAZANILAN KREDİ / XP</div>
                <div className="text-base text-amber-400 font-semibold mt-1">
                  +{debrief.creditsEarned} CR · +{debrief.xpEarned} XP
                </div>
              </div>
              <div className="p-3 bg-slate-900/70 rounded border border-slate-800">
                <div className="text-slate-400">GÖVDE KALAN</div>
                <div className="text-base text-sky-400 font-semibold mt-1">
                  %{Math.round(debrief.hullRemainingPct)}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setScreen('HANGAR_MENU')}
                className="px-4 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 rounded cursor-pointer"
              >
                Hangara Dön
              </button>
              <button
                onClick={() => launchMission(activeMissionId)}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 rounded cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Tekrar Uç
              </button>
              {debrief.victory && activeMissionId < 15 && (
                <button
                  onClick={() => launchMission(activeMissionId + 1)}
                  className="flex items-center gap-1.5 px-5 py-2 text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Sonraki Operasyon
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* FINAL ENDING CINEMATIC (OP-15 VICTORY) */}
      {screen === 'ENDING_CREDITS' && debrief && (
        <EndingCinematic
          saveData={saveData}
          finalScore={debrief.score}
          onReturnToBase={() => setScreen('HANGAR_MENU')}
        />
      )}

      {/* MODALS */}
      {openModal === 'HANGAR' && (
        <HangarLoadoutModal
          saveSystem={saveSystem}
          saveData={saveData}
          onClose={() => setOpenModal('NONE')}
        />
      )}
      {openModal === 'MISSIONS' && (
        <MissionSelectModal
          saveSystem={saveSystem}
          saveData={saveData}
          selectedMissionId={activeMissionId}
          onSelectAndLaunch={launchMission}
          onClose={() => setOpenModal('NONE')}
        />
      )}
      {openModal === 'SETTINGS' && (
        <SettingsModal
          saveSystem={saveSystem}
          saveData={saveData}
          onClose={() => setOpenModal('NONE')}
        />
      )}
    </div>
  );
}
