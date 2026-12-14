import React, { useEffect, useState } from 'react';
import {
  CareerSaveData,
  FlightAcademy_SaveSystem,
} from '../engine/FlightAcademy_SaveSystem';
import { Gamepad2, RotateCcw, Sliders, Volume2, X } from 'lucide-react';

interface SettingsModalProps {
  saveSystem: FlightAcademy_SaveSystem;
  saveData: CareerSaveData;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  saveSystem,
  saveData,
  onClose,
}) => {
  const s = saveData.settings;
  const [detectedGamepad, setDetectedGamepad] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      let found: string | null = null;
      for (const p of pads) {
        if (p) {
          found = `${p.id} (${p.axes.length} Eksen, ${p.buttons.length} Tuş)`;
          break;
        }
      }
      setDetectedGamepad(found);
    }, 500);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 md:p-8">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-[#0c1119] border border-slate-800 rounded-lg overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-[#080b10]">
          <div className="flex items-center gap-2.5">
            <Sliders className="w-4 h-4 text-amber-400" />
            <h2 className="font-display text-lg font-bold text-slate-100">
              Simülasyon, HOTAS / Kontrol ve Ses Ayarları
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Kapat"
            className="p-2 text-slate-400 hover:text-white bg-slate-800/70 hover:bg-slate-700 rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Pilot Callsign & Graphics */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="p-4 rounded border border-slate-800 bg-slate-900/60 space-y-3">
              <h3 className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
                Pilot Profili ve Görünüm
              </h3>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Çağrı Kodu (Callsign)</label>
                <input
                  type="text"
                  value={saveData.callsign}
                  onChange={(e) => saveSystem.updateCallsign(e.target.value)}
                  className="w-full bg-[#080b10] border border-slate-700 rounded px-3 py-2 text-xs font-mono-tabular text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-300 mb-1">Grafik Kalitesi</label>
                <select
                  value={s.graphicsQuality}
                  onChange={(e) =>
                    saveSystem.updateSettings({
                      graphicsQuality: e.target.value as '4K_ULTRA' | 'HIGH' | 'PERFORMANCE',
                    })
                  }
                  className="w-full bg-[#080b10] border border-slate-700 rounded px-3 py-2 text-xs text-slate-100"
                >
                  <option value="4K_ULTRA">4K / Ultra (Doğal Yüksek Çözünürlük + Gölgeler)</option>
                  <option value="HIGH">Yüksek (144+ FPS Dengeli)</option>
                  <option value="PERFORMANCE">Performans (Maksimum Kare Hızı)</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">HUD Rengi</label>
                  <select
                    value={s.hudColor}
                    onChange={(e) =>
                      saveSystem.updateSettings({
                        hudColor: e.target.value as 'GREEN' | 'AMBER' | 'CYAN',
                      })
                    }
                    className="w-full bg-[#080b10] border border-slate-700 rounded px-2.5 py-2 text-xs text-slate-100"
                  >
                    <option value="GREEN">Askeri Yeşil</option>
                    <option value="AMBER">Kehribar Sarısı</option>
                    <option value="CYAN">Taktik Camgöbeği</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">
                    Görüş Açısı (FOV): {s.fieldOfView}°
                  </label>
                  <input
                    type="range"
                    min={60}
                    max={92}
                    value={s.fieldOfView}
                    onChange={(e) =>
                      saveSystem.updateSettings({ fieldOfView: Number(e.target.value) })
                    }
                    className="w-full accent-amber-500 mt-2"
                  />
                </div>
              </div>
            </div>

            {/* Audio Mixer */}
            <div className="p-4 rounded border border-slate-800 bg-slate-900/60 space-y-3">
              <h3 className="text-xs font-semibold tracking-wider text-slate-400 uppercase flex items-center gap-2">
                <Volume2 className="w-3.5 h-3.5 text-amber-400" />
                Ses Mikseri
              </h3>
              {(
                [
                  ['masterVolume', 'Ana Ses'],
                  ['engineVolume', 'Jet Motoru ve Afterburner'],
                  ['cockpitAudioVolume', 'Kokpit, RWR ve Silahlar'],
                  ['musicVolume', 'Dinamik Orkestra Müziği'],
                ] as const
              ).map(([key, label]) => (
                <div key={key}>
                  <div className="flex justify-between text-xs text-slate-300 mb-1">
                    <span>{label}</span>
                    <span className="font-mono-tabular">%{Math.round(s[key] * 100)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={s[key]}
                    onChange={(e) =>
                      saveSystem.updateSettings({ [key]: Number(e.target.value) })
                    }
                    className="w-full accent-amber-500"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Flight Realism & HOTAS / Gamepad / Keyboard */}
          <div className="p-4 rounded border border-slate-800 bg-slate-900/60 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold tracking-wider text-slate-400 uppercase flex items-center gap-2">
                <Gamepad2 className="w-4 h-4 text-sky-400" />
                Uçuş Kontrolleri, HOTAS Kalibrasyonu ve Fizik
              </h3>
              <span className="text-[11px] font-mono-tabular text-slate-400">
                {detectedGamepad
                  ? `Bağlı Cihaz: ${detectedGamepad}`
                  : 'HOTAS / Gamepad bağlı değil (Klavye + Fare aktif)'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-slate-300 mb-1">Birincil Kontrol Modu</label>
                <select
                  value={s.controls.inputMode}
                  onChange={(e) =>
                    saveSystem.updateSettings({
                      controls: {
                        ...s.controls,
                        inputMode: e.target.value as 'KEYBOARD' | 'MOUSE_STICK' | 'GAMEPAD_HOTAS',
                      },
                    })
                  }
                  className="w-full bg-[#080b10] border border-slate-700 rounded px-3 py-2 text-xs text-slate-100"
                >
                  <option value="KEYBOARD">Klavye (WASD / Yön Tuşları + Fare Kokpit)</option>
                  <option value="MOUSE_STICK">Fare Lövye + Klavye</option>
                  <option value="GAMEPAD_HOTAS">HOTAS Uçuş Kolu / Gamepad</option>
                </select>
              </div>

              <label className="flex items-center gap-2.5 text-xs text-slate-200 pt-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={s.controls.invertY}
                  onChange={(e) =>
                    saveSystem.updateSettings({
                      controls: { ...s.controls, invertY: e.target.checked },
                    })
                  }
                  className="accent-amber-500 w-4 h-4"
                />
                Yunuslama (Pitch) Eksenini Ters Çevir
              </label>

              <label className="flex items-center gap-2.5 text-xs text-slate-200 pt-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={s.gLocEnabled}
                  onChange={(e) => saveSystem.updateSettings({ gLocEnabled: e.target.checked })}
                  className="accent-amber-500 w-4 h-4"
                />
                9G G-LOC Görüş Kararması
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1">
                  <span>Pitch Hassasiyeti</span>
                  <span className="font-mono-tabular">{s.controls.pitchSensitivity.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={2.0}
                  step={0.05}
                  value={s.controls.pitchSensitivity}
                  onChange={(e) =>
                    saveSystem.updateSettings({
                      controls: { ...s.controls, pitchSensitivity: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-amber-500"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1">
                  <span>Roll Hassasiyeti</span>
                  <span className="font-mono-tabular">{s.controls.rollSensitivity.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={2.0}
                  step={0.05}
                  value={s.controls.rollSensitivity}
                  onChange={(e) =>
                    saveSystem.updateSettings({
                      controls: { ...s.controls, rollSensitivity: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-amber-500"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1">
                  <span>HOTAS Ölü Bölge</span>
                  <span className="font-mono-tabular">%{Math.round(s.controls.hotasDeadzone * 100)}</span>
                </div>
                <input
                  type="range"
                  min={0.01}
                  max={0.25}
                  step={0.01}
                  value={s.controls.hotasDeadzone}
                  onChange={(e) =>
                    saveSystem.updateSettings({
                      controls: { ...s.controls, hotasDeadzone: Number(e.target.value) },
                    })
                  }
                  className="w-full accent-amber-500"
                />
              </div>
            </div>

            {/* Keybindings Reference */}
            <div className="pt-3 border-t border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono-tabular text-slate-300">
              <span>W/S: Yunuslama (Pitch)</span>
              <span>A/D: Yatış (Roll)</span>
              <span>Q/E: Dümen (Yaw)</span>
              <span>Shift/Ctrl: Gaz (Throttle)</span>
              <span>Space: 20mm Top</span>
              <span>F / Enter: Füze / Bomba</span>
              <span>X / C: Chaff / Flare</span>
              <span>Tab: Hedef Değiştir</span>
              <span>M: Radar / HMCS Modu</span>
              <span>Y: Silah Seçimi</span>
              <span>G / L / H: Takım / Flap / Kanca</span>
              <span>V / R / N: Kamera / Bakış / NVG</span>
            </div>
          </div>

          {/* Career Reset */}
          <div className="flex items-center justify-between pt-2">
            {!confirmReset ? (
              <button
                onClick={() => setConfirmReset(true)}
                className="flex items-center gap-2 text-xs text-rose-400 hover:text-rose-300 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Kariyer İlerlemesini Sıfırla
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <span className="text-xs text-rose-400">Emin misiniz? Tüm rütbe ve görevler sıfırlanır:</span>
                <button
                  onClick={() => {
                    saveSystem.resetCareer();
                    setConfirmReset(false);
                  }}
                  className="px-3 py-1 text-xs bg-rose-600 hover:bg-rose-500 text-white rounded cursor-pointer"
                >
                  Evet, Sıfırla
                </button>
                <button
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-1 text-xs bg-slate-800 text-slate-300 rounded cursor-pointer"
                >
                  Vazgeç
                </button>
              </div>
            )}

            <button
              onClick={onClose}
              className="px-5 py-2 text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded cursor-pointer"
            >
              Ayarları Kaydet
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
