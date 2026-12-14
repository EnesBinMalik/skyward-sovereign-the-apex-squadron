import React from 'react';
import { CareerSaveData } from '../engine/FlightAcademy_SaveSystem';
import { Award } from 'lucide-react';

interface EndingCinematicProps {
  saveData: CareerSaveData;
  finalScore: number;
  onReturnToBase: () => void;
}

export const EndingCinematic: React.FC<EndingCinematicProps> = ({
  saveData,
  finalScore,
  onReturnToBase,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-[#05080f] flex flex-col items-center justify-center p-8 text-center">
      <div className="max-w-2xl space-y-6">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-400 mx-auto">
          <Award className="w-8 h-8" />
        </div>

        <p className="text-xs font-mono-tabular tracking-[0.28em] text-amber-400 uppercase">
          15. Operasyon Tamamlandı · Göklerin Mutlak Egemeni
        </p>

        <h1 className="font-display text-4xl md:text-5xl font-bold text-slate-100 tracking-tight text-balance">
          SKYWARD SOVEREIGN: THE APEX SQUADRON
        </h1>

        <p className="text-sm md:text-base text-slate-300 leading-relaxed">
          Kuzey Zirve üzerindeki devasa uçan komuta kalesi Demir Kartal ve seçkin düşman filosu
          etkisiz hale getirildi. Anatolia-Kartal Hava Üssü filosunun tüm göklerdeki hakimiyeti
          kesinleşti.
        </p>

        <div className="grid grid-cols-3 gap-4 py-4 border-y border-slate-800 text-xs font-mono-tabular">
          <div>
            <div className="text-slate-400">FİLO KOMUTANI</div>
            <div className="text-slate-100 font-semibold mt-1">{saveData.pilotName}</div>
          </div>
          <div>
            <div className="text-slate-400">TOPLAM İMHA (HAVA / YER)</div>
            <div className="text-amber-400 font-semibold mt-1">
              {saveData.airKills} / {saveData.groundKills}
            </div>
          </div>
          <div>
            <div className="text-slate-400">FİNAL SKORU</div>
            <div className="text-emerald-400 font-semibold mt-1">{finalScore}</div>
          </div>
        </div>

        <div className="pt-2 space-y-1.5">
          <p className="font-display text-lg font-bold tracking-wider text-amber-400">
            Yönetmen ve Baş Mimar: Enes Öztürk
          </p>
          <p className="text-xs font-mono-tabular tracking-widest text-slate-400">
            E-STUDIOS · TEK SAHİBİ VE BAŞ MİMARI ENES ÖZTÜRK TARAFINDAN GELİŞTİRİLMİŞTİR
          </p>
        </div>

        <div className="pt-4">
          <button
            onClick={onReturnToBase}
            className="px-7 py-3 text-sm font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded transition-colors cursor-pointer"
          >
            Anatolia-Kartal Hangarına Dön
          </button>
        </div>
      </div>
    </div>
  );
};
