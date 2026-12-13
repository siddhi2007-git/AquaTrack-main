import React, { useState } from 'react';
import { useAquaTrack } from '../context/AquaTrackContext';
import { AquariumCategory } from '../types/aquatrack';

type CalcTab = 'volume' | 'water_change' | 'units' | 'salinity' | 'equipment' | 'stocking';

export function CalculatorsPage() {
  const { selectedAquarium } = useAquaTrack();
  const [tab, setTab] = useState<CalcTab>('volume');

  // 1. Volume
  const [lengthCm, setLengthCm] = useState(String(selectedAquarium?.length_cm ?? 120));
  const [widthCm, setWidthCm] = useState(String(selectedAquarium?.width_cm ?? 55));
  const [heightCm, setHeightCm] = useState(String(selectedAquarium?.height_cm ?? 52));
  const [displacementPct, setDisplacementPct] = useState('12');

  // 2. Water Change
  const [wcVolumeL, setWcVolumeL] = useState(String(selectedAquarium?.volume_liters ?? 340));
  const [wcPercent, setWcPercent] = useState('15');
  const [currentNitrate, setCurrentNitrate] = useState('16');

  // 3. Unit Converter
  const [unitLiters, setUnitLiters] = useState('100');
  const [unitTempC, setUnitTempC] = useState('25.5');
  const [unitDkh, setUnitDkh] = useState('8.5');

  // 4. Salinity Converter
  const [salinitySg, setSalinitySg] = useState('1.026');

  // 5. Equipment Capacity
  const [eqVolumeL, setEqVolumeL] = useState(String(selectedAquarium?.volume_liters ?? 340));
  const [eqCategory, setEqCategory] = useState<AquariumCategory>(selectedAquarium?.category ?? 'reef');
  const [tempDeltaC, setTempDeltaC] = useState('6');

  // 6. Stocking Planner
  const [stockVolumeL, setStockVolumeL] = useState(String(selectedAquarium?.volume_liters ?? 340));
  const [stockCategory, setStockCategory] = useState<AquariumCategory>(selectedAquarium?.category ?? 'reef');
  const [totalFishLengthCm, setTotalFishLengthCm] = useState('48');

  // Computations with validation
  const grossL = Math.max(0, ((Number(lengthCm) || 0) * (Number(widthCm) || 0) * (Number(heightCm) || 0)) / 1000);
  const netL = grossL * (1 - Math.min(50, Math.max(0, Number(displacementPct) || 0)) / 100);

  const wcLiters = Math.max(0, (Number(wcVolumeL) || 0) * (Math.min(90, Math.max(1, Number(wcPercent) || 0)) / 100));
  const saltGrams35ppt = wcLiters * 38.2; // ~38.2g marine salt mix per liter for 35 ppt
  const projectedNitrate = Math.max(0, (Number(currentNitrate) || 0) * (1 - (Number(wcPercent) || 0) / 100));

  const sgVal = Math.min(1.035, Math.max(1.0, Number(salinitySg) || 1.0));
  const pptVal = (sgVal - 1.0) / 0.000754;
  const conductivityMs = pptVal * 1.514;

  const turnoverMult = eqCategory === 'reef' ? 25 : eqCategory === 'saltwater' ? 12 : 6;
  const recommendedFlowLph = (Number(eqVolumeL) || 0) * turnoverMult;
  const recommendedHeaterW = Math.round(((Number(eqVolumeL) || 0) * (Number(tempDeltaC) || 5)) / 5.5);

  const cmPerLiterCap = stockCategory === 'freshwater' ? 0.45 : stockCategory === 'reef' ? 0.22 : 0.28;
  const maxRecommendedFishCm = Math.max(1, (Number(stockVolumeL) || 0) * cmPerLiterCap);
  const stockingLoadPct = Math.round(((Number(totalFishLengthCm) || 0) / maxRecommendedFishCm) * 100);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs text-[#75E6DA]">Aquarium Engineering Calculators</p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F3FAFA]">
          Volume, Salinity, Water Change & Stocking Tools
        </h1>
      </div>

      {/* Calculator Selector Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#092D42] border border-[#75E6DA]/15">
        {(
          [
            ['volume', 'Volume'],
            ['water_change', 'Water Change'],
            ['units', 'Unit Converter'],
            ['salinity', 'Salinity'],
            ['equipment', 'Equipment Capacity'],
            ['stocking', 'Stocking Planner'],
          ] as [CalcTab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              tab === key ? 'bg-[#27D6C5] text-[#061B2B]' : 'text-[#F3FAFA]/72 hover:text-[#F3FAFA]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'volume' && (
        <div className="ocean-panel rounded-xl p-6 space-y-5 max-w-3xl">
          <h2 className="font-display text-lg font-semibold text-[#F3FAFA]">Aquarium Volume Calculator</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Length (cm)</label>
              <input
                type="number"
                min="1"
                value={lengthCm}
                onChange={(e) => setLengthCm(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm font-mono tabular-nums text-[#F3FAFA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Width (cm)</label>
              <input
                type="number"
                min="1"
                value={widthCm}
                onChange={(e) => setWidthCm(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm font-mono tabular-nums text-[#F3FAFA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Height (cm)</label>
              <input
                type="number"
                min="1"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm font-mono tabular-nums text-[#F3FAFA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Rock/Sand Displacement (%)</label>
              <input
                type="number"
                min="0"
                max="50"
                value={displacementPct}
                onChange={(e) => setDisplacementPct(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm font-mono tabular-nums text-[#F3FAFA]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#75E6DA]/12">
            <div>
              <p className="text-xs text-[#75E6DA]/80">Gross Volume</p>
              <p className="font-mono text-2xl font-bold tabular-nums text-[#F3FAFA] mt-1">
                {grossL.toFixed(1)} L
              </p>
              <p className="text-xs font-mono text-[#F3FAFA]/60">{(grossL * 0.264172).toFixed(1)} US gal</p>
            </div>
            <div>
              <p className="text-xs text-[#75E6DA]/80">Estimated Net Water Volume</p>
              <p className="font-mono text-2xl font-bold tabular-nums text-[#27D6C5] mt-1">{netL.toFixed(1)} L</p>
              <p className="text-xs font-mono text-[#F3FAFA]/60">{(netL * 0.264172).toFixed(1)} US gal</p>
            </div>
            <div>
              <p className="text-xs text-[#75E6DA]/80">Approximate Water Mass</p>
              <p className="font-mono text-2xl font-bold tabular-nums text-[#F3FAFA] mt-1">
                {(netL * 1.025).toFixed(0)} kg
              </p>
              <p className="text-xs text-[#F3FAFA]/60">Excludes glass & stand weight</p>
            </div>
          </div>

          <p className="text-xs text-[#F3FAFA]/68 leading-relaxed">
            Formula: Gross Volume = (Length × Width × Height) / 1,000. Net water volume subtracts hardscape and
            substrate displacement (typically 10–15% for live rock or aquasoil) for accurate water changes.
          </p>
        </div>
      )}

      {tab === 'water_change' && (
        <div className="ocean-panel rounded-xl p-6 space-y-5 max-w-3xl">
          <h2 className="font-display text-lg font-semibold text-[#F3FAFA]">Water Change & Nitrate Dilution Calculator</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Net Tank Volume (L)</label>
              <input
                type="number"
                min="1"
                value={wcVolumeL}
                onChange={(e) => setWcVolumeL(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm font-mono tabular-nums text-[#F3FAFA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Water Change (%)</label>
              <input
                type="number"
                min="1"
                max="80"
                value={wcPercent}
                onChange={(e) => setWcPercent(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm font-mono tabular-nums text-[#F3FAFA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Current Nitrate (ppm)</label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={currentNitrate}
                onChange={(e) => setCurrentNitrate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm font-mono tabular-nums text-[#F3FAFA]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#75E6DA]/12">
            <div>
              <p className="text-xs text-[#75E6DA]/80">Water to Replace</p>
              <p className="font-mono text-2xl font-bold tabular-nums text-[#27D6C5] mt-1">{wcLiters.toFixed(1)} L</p>
              <p className="text-xs font-mono text-[#F3FAFA]/60">{(wcLiters * 0.264172).toFixed(1)} US gal</p>
            </div>
            <div>
              <p className="text-xs text-[#75E6DA]/80">Marine Salt Mix (35 ppt est.)</p>
              <p className="font-mono text-2xl font-bold tabular-nums text-[#F3FAFA] mt-1">
                {(saltGrams35ppt / 1000).toFixed(2)} kg
              </p>
              <p className="text-xs text-[#F3FAFA]/60">Verify with calibrated refractometer</p>
            </div>
            <div>
              <p className="text-xs text-[#75E6DA]/80">Projected Nitrate After Change</p>
              <p className="font-mono text-2xl font-bold tabular-nums text-[#F3FAFA] mt-1">
                {projectedNitrate.toFixed(1)} ppm
              </p>
              <p className="text-xs text-[#F3FAFA]/60">Assumes 0 ppm source RODI water</p>
            </div>
          </div>
        </div>
      )}

      {tab === 'units' && (
        <div className="ocean-panel rounded-xl p-6 space-y-5 max-w-3xl">
          <h2 className="font-display text-lg font-semibold text-[#F3FAFA]">Aquarium Unit Converter</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="space-y-2">
              <label className="block text-xs text-[#75E6DA]">Volume (Liters)</label>
              <input
                type="number"
                value={unitLiters}
                onChange={(e) => setUnitLiters(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm font-mono tabular-nums text-[#F3FAFA]"
              />
              <p className="text-xs font-mono text-[#27D6C5]">
                = {((Number(unitLiters) || 0) * 0.264172).toFixed(2)} US gal ·{' '}
                {((Number(unitLiters) || 0) * 0.219969).toFixed(2)} UK gal
              </p>
            </div>

            <div className="space-y-2">
              <label className="block text-xs text-[#75E6DA]">Temperature (°C)</label>
              <input
                type="number"
                step="0.1"
                value={unitTempC}
                onChange={(e) => setUnitTempC(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm font-mono tabular-nums text-[#F3FAFA]"
              />
              <p className="text-xs font-mono text-[#27D6C5]">
                = {((Number(unitTempC) || 0) * (9 / 5) + 32).toFixed(1)} °F
              </p>
            </div>

            <div className="space-y-2">
              <label className="block text-xs text-[#75E6DA]">Alkalinity (dKH)</label>
              <input
                type="number"
                step="0.1"
                value={unitDkh}
                onChange={(e) => setUnitDkh(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm font-mono tabular-nums text-[#F3FAFA]"
              />
              <p className="text-xs font-mono text-[#27D6C5]">
                = {((Number(unitDkh) || 0) / 2.8).toFixed(2)} meq/L · {((Number(unitDkh) || 0) * 17.85).toFixed(0)} ppm
              </p>
            </div>
          </div>
        </div>
      )}

      {tab === 'salinity' && (
        <div className="ocean-panel rounded-xl p-6 space-y-5 max-w-3xl">
          <h2 className="font-display text-lg font-semibold text-[#F3FAFA]">Marine Salinity Converter (at 25 °C)</h2>
          <div className="max-w-xs">
            <label className="block text-xs text-[#75E6DA] mb-1">Specific Gravity (SG)</label>
            <input
              type="number"
              step="0.0005"
              min="1.000"
              max="1.035"
              value={salinitySg}
              onChange={(e) => setSalinitySg(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm font-mono tabular-nums text-[#F3FAFA]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#75E6DA]/12">
            <div>
              <p className="text-xs text-[#75E6DA]/80">Salinity (ppt / PSU)</p>
              <p className="font-mono text-2xl font-bold tabular-nums text-[#27D6C5] mt-1">{pptVal.toFixed(1)} ppt</p>
            </div>
            <div>
              <p className="text-xs text-[#75E6DA]/80">Conductivity</p>
              <p className="font-mono text-2xl font-bold tabular-nums text-[#F3FAFA] mt-1">
                {conductivityMs.toFixed(1)} mS/cm
              </p>
            </div>
            <div>
              <p className="text-xs text-[#75E6DA]/80">Biome Classification</p>
              <p className="text-sm font-semibold text-[#F3FAFA] mt-2">
                {sgVal < 1.005
                  ? 'Freshwater'
                  : sgVal < 1.02
                  ? 'Brackish'
                  : sgVal < 1.0245
                  ? 'Saltwater FOWLR'
                  : 'Natural Reef Seawater'}
              </p>
            </div>
          </div>
        </div>
      )}

      {tab === 'equipment' && (
        <div className="ocean-panel rounded-xl p-6 space-y-5 max-w-3xl">
          <h2 className="font-display text-lg font-semibold text-[#F3FAFA]">Equipment Capacity Estimator</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Aquarium Volume (L)</label>
              <input
                type="number"
                min="10"
                value={eqVolumeL}
                onChange={(e) => setEqVolumeL(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm font-mono tabular-nums text-[#F3FAFA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Biome Category</label>
              <select
                value={eqCategory}
                onChange={(e) => setEqCategory(e.target.value as AquariumCategory)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              >
                <option value="freshwater">Freshwater (6× turnover)</option>
                <option value="saltwater">Saltwater FOWLR (12× turnover)</option>
                <option value="reef">Coral Reef (25× combined flow)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Ambient Temp Lift (°C)</label>
              <input
                type="number"
                min="1"
                max="15"
                value={tempDeltaC}
                onChange={(e) => setTempDeltaC(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm font-mono tabular-nums text-[#F3FAFA]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#75E6DA]/12">
            <div>
              <p className="text-xs text-[#75E6DA]/80">Recommended Total Circulation</p>
              <p className="font-mono text-2xl font-bold tabular-nums text-[#27D6C5] mt-1">
                {recommendedFlowLph.toLocaleString()} L/hr
              </p>
              <p className="text-xs text-[#F3FAFA]/65 mt-1">
                Target {turnoverMult}× tank volume per hour for {eqCategory} gas exchange & detritus suspension.
              </p>
            </div>
            <div>
              <p className="text-xs text-[#75E6DA]/80">Recommended Total Heater Wattage</p>
              <p className="font-mono text-2xl font-bold tabular-nums text-[#F3FAFA] mt-1">{recommendedHeaterW} W</p>
              <p className="text-xs text-[#F3FAFA]/65 mt-1">
                Consider splitting across two redundant heaters ({Math.ceil(recommendedHeaterW / 2)} W each) with a
                controller.
              </p>
            </div>
          </div>
        </div>
      )}

      {tab === 'stocking' && (
        <div className="ocean-panel rounded-xl p-6 space-y-5 max-w-3xl">
          <h2 className="font-display text-lg font-semibold text-[#F3FAFA]">Conservative Bioload Stocking Planner</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Net Volume (L)</label>
              <input
                type="number"
                min="10"
                value={stockVolumeL}
                onChange={(e) => setStockVolumeL(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm font-mono tabular-nums text-[#F3FAFA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Ecosystem Type</label>
              <select
                value={stockCategory}
                onChange={(e) => setStockCategory(e.target.value as AquariumCategory)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              >
                <option value="freshwater">Freshwater</option>
                <option value="saltwater">Saltwater FOWLR</option>
                <option value="reef">Coral Reef</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Combined Adult Fish Length (cm)</label>
              <input
                type="number"
                min="1"
                value={totalFishLengthCm}
                onChange={(e) => setTotalFishLengthCm(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm font-mono tabular-nums text-[#F3FAFA]"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#75E6DA]/12 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#75E6DA]">Estimated Stocking Load</span>
              <span
                className={`font-mono font-semibold tabular-nums ${
                  stockingLoadPct > 90 ? 'text-[#FF927E]' : 'text-[#27D6C5]'
                }`}
              >
                {stockingLoadPct}% ({totalFishLengthCm} cm / {Math.round(maxRecommendedFishCm)} cm reference cap)
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-[#061B2B] overflow-hidden">
              <div
                className={`h-full transition-all ${stockingLoadPct > 90 ? 'bg-[#FF927E]' : 'bg-[#27D6C5]'}`}
                style={{ width: `${Math.min(100, stockingLoadPct)}%` }}
              />
            </div>
            <p className="text-xs text-[#F3FAFA]/68">
              Marine reef systems carry lower dissolved oxygen saturation than freshwater and require wider swimming
              territory per adult centimeter.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
