import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Cpu,
  Droplets,
  Fish,
  FlaskConical,
  RotateCcw,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AquariumScene3D } from '../components/three/AquariumScene3D';
import { useAquaTrack } from '../context/AquaTrackContext';
import { PARAMETER_RANGES_BY_CATEGORY } from '../data/waterChemistry';
import { djangoApi } from '../services/api';
import {
  Selected3DObject,
  WaterParameterKey,
  WaterTestRecord,
} from '../types/aquatrack';
import {
  computeAquariumHealthScore,
  deriveTwinConditionState,
  getBaselineDefaultsForCategory,
  sortWaterTestsAsc,
} from '../utils/aquariumIntelligence';

interface SimParams {
  ph: number;
  temperature: number;
  nitrate: number;
  phosphate: number;
  alkalinity: number;
  salinity: number;
}

function buildInitialSimParams(
  category: 'freshwater' | 'saltwater' | 'reef',
  latest: WaterTestRecord | null
): SimParams {
  const defaults = getBaselineDefaultsForCategory(category);
  return {
    ph: latest?.ph ?? defaults.ph ?? 8.1,
    temperature: latest?.temperature ?? defaults.temperature ?? 25.0,
    nitrate: latest?.nitrate ?? defaults.nitrate ?? 10,
    phosphate: latest?.phosphate ?? defaults.phosphate ?? 0.06,
    alkalinity: latest?.alkalinity ?? defaults.alkalinity ?? 8.2,
    salinity: latest?.salinity ?? defaults.salinity ?? 1.0255,
  };
}

export function DigitalTwinPage() {
  const {
    mode,
    aquariums,
    selectedAquarium,
    setSelectedAquariumId,
    waterTests,
    livestock,
    maintenanceTasks,
    equipment,
  } = useAquaTrack();

  const [isSimMode, setIsSimMode] = useState(false);
  const [selected3DObj, setSelected3DObj] = useState<Selected3DObject | null>(null);
  const [chartParam, setChartParam] = useState<WaterParameterKey>('nitrate');
  const [backendTwinMeta, setBackendTwinMeta] = useState<{
    health_score?: number;
    latest_tested_at?: string | null;
  } | null>(null);

  const tankTests = useMemo(() => {
    if (!selectedAquarium) return [];
    return sortWaterTestsAsc(waterTests.filter((w) => w.aquarium_id === selectedAquarium.id));
  }, [waterTests, selectedAquarium]);

  const latestTest = tankTests[tankTests.length - 1] ?? null;

  const tankLivestock = useMemo(
    () => (selectedAquarium ? livestock.filter((l) => l.aquarium_id === selectedAquarium.id) : []),
    [livestock, selectedAquarium]
  );

  const tankTasks = useMemo(
    () =>
      selectedAquarium ? maintenanceTasks.filter((t) => t.aquarium_id === selectedAquarium.id) : [],
    [maintenanceTasks, selectedAquarium]
  );

  const tankEquipment = useMemo(
    () => (selectedAquarium ? equipment.filter((e) => e.aquarium_id === selectedAquarium.id) : []),
    [equipment, selectedAquarium]
  );

  const [simParams, setSimParams] = useState<SimParams>(() =>
    buildInitialSimParams(selectedAquarium?.category ?? 'reef', latestTest)
  );

  useEffect(() => {
    if (!selectedAquarium) return;
    setSimParams(buildInitialSimParams(selectedAquarium.category, latestTest));
    setSelected3DObj(null);
    setChartParam(selectedAquarium.category === 'freshwater' ? 'nitrate' : 'alkalinity');

    if (mode === 'django_live') {
      djangoApi
        .getDigitalTwin(selectedAquarium.id)
        .then((res) => {
          setBackendTwinMeta(res.data ?? null);
        })
        .catch(() => {
          setBackendTwinMeta(null);
        });
    } else {
      setBackendTwinMeta(null);
    }
  }, [selectedAquarium, latestTest, mode]);

  const simulatedTestRecord = useMemo<WaterTestRecord | null>(() => {
    if (!selectedAquarium) return null;
    return {
      id: 'twin-sim-preview',
      aquarium_id: selectedAquarium.id,
      tested_at: new Date().toISOString(),
      ph: simParams.ph,
      temperature: simParams.temperature,
      temperature_unit: 'C',
      ammonia: latestTest?.ammonia ?? 0,
      nitrite: latestTest?.nitrite ?? 0,
      nitrate: simParams.nitrate,
      salinity: selectedAquarium.category === 'freshwater' ? null : simParams.salinity,
      salinity_unit: 'SG',
      alkalinity: simParams.alkalinity,
      calcium: latestTest?.calcium ?? (selectedAquarium.category === 'reef' ? 420 : null),
      magnesium: latestTest?.magnesium ?? (selectedAquarium.category === 'reef' ? 1320 : null),
      phosphate: simParams.phosphate,
      notes: 'What-If Digital Twin Overlay',
    };
  }, [selectedAquarium, simParams, latestTest]);

  const actualHealth = useMemo(() => {
    if (!selectedAquarium) return null;
    return computeAquariumHealthScore(
      selectedAquarium,
      tankTests,
      tankLivestock,
      tankTasks,
      tankEquipment
    );
  }, [selectedAquarium, tankTests, tankLivestock, tankTasks, tankEquipment]);

  const simHealth = useMemo(() => {
    if (!selectedAquarium || !simulatedTestRecord) return null;
    return computeAquariumHealthScore(
      selectedAquarium,
      tankTests,
      tankLivestock,
      tankTasks,
      tankEquipment,
      simulatedTestRecord
    );
  }, [selectedAquarium, tankTests, tankLivestock, tankTasks, tankEquipment, simulatedTestRecord]);

  const activeHealth = isSimMode ? simHealth : actualHealth;

  const conditionState = useMemo(() => {
    if (!selectedAquarium) return undefined;
    return deriveTwinConditionState(
      selectedAquarium,
      isSimMode ? simulatedTestRecord : latestTest,
      tankEquipment,
      isSimMode
    );
  }, [selectedAquarium, isSimMode, simulatedTestRecord, latestTest, tankEquipment]);

  const trendSeries = useMemo(
    () =>
      tankTests.map((t) => ({
        date: new Date(t.tested_at).toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
        }),
        value: t[chartParam],
      })),
    [tankTests, chartParam]
  );

  if (!selectedAquarium || !actualHealth || !activeHealth) {
    return (
      <div className="ocean-panel rounded-2xl p-8 text-center space-y-3">
        <h1 className="font-display text-2xl font-bold text-[#F3FAFA]">
          No Aquarium Selected for Digital Twin
        </h1>
        <p className="text-sm text-[#75E6DA]/80">
          Create an aquarium profile first to initialize its 3D Digital Twin.
        </p>
        <Link
          to="/app/aquariums"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#27D6C5] text-[#061B2B] text-xs font-semibold"
        >
          Manage Aquariums
        </Link>
      </div>
    );
  }

  const ranges = PARAMETER_RANGES_BY_CATEGORY[selectedAquarium.category];
  const compareKeys: WaterParameterKey[] =
    selectedAquarium.category === 'freshwater'
      ? ['ph', 'temperature', 'nitrate', 'phosphate', 'alkalinity']
      : ['ph', 'temperature', 'nitrate', 'phosphate', 'alkalinity', 'salinity'];

  const totalLivestockCount = tankLivestock.reduce((acc, l) => acc + l.quantity, 0);

  return (
    <div className="space-y-6">
      {/* Header + Mode Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#75E6DA]">
            Aquarium Digital Twin · {selectedAquarium.category.toUpperCase()} · {selectedAquarium.volume_liters} L ·{' '}
            {latestTest
              ? `Synced to test on ${new Date(latestTest.tested_at).toLocaleDateString()}`
              : 'No water tests logged yet'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F3FAFA]">
            {selectedAquarium.name}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Select aquarium for Digital Twin"
            value={selectedAquarium.id}
            onChange={(e) => setSelectedAquariumId(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#092D42] border border-[#75E6DA]/25 text-xs text-[#F3FAFA] focus:outline-none focus:border-[#27D6C5]"
          >
            {aquariums.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({a.volume_liters} L)
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-lg bg-[#092D42] border border-[#75E6DA]/20 p-1">
            <button
              type="button"
              onClick={() => setIsSimMode(false)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                !isSimMode
                  ? 'bg-[#27D6C5] text-[#061B2B]'
                  : 'text-[#F3FAFA]/80 hover:text-[#F3FAFA]'
              }`}
            >
              Actual Recorded State
            </button>
            <button
              type="button"
              onClick={() => setIsSimMode(true)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                isSimMode
                  ? 'bg-[#FF927E] text-[#061B2B]'
                  : 'text-[#F3FAFA]/80 hover:text-[#F3FAFA]'
              }`}
            >
              What-If Overlay
            </button>
          </div>
        </div>
      </div>

      {/* Data Provenance Integrity Notice */}
      <div
        className={`rounded-xl px-4 py-3 border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${
          isSimMode
            ? 'bg-[#FF927E]/10 border-[#FF927E]/30 text-[#F3FAFA]'
            : 'bg-[#092D42]/80 border-[#75E6DA]/20 text-[#F3FAFA]/85'
        }`}
      >
        <div className="flex items-center gap-2">
          <ShieldCheck className={`w-4 h-4 shrink-0 ${isSimMode ? 'text-[#FF927E]' : 'text-[#27D6C5]'}`} />
          <span>
            {isSimMode
              ? 'What-If Simulation Overlay Active — Visual haze, coral tip glow, and thermal tint reflect hypothetical parameters. Actual records are untouched.'
              : latestTest
              ? `Driven strictly by logged database records (${tankTests.length} water test(s), ${totalLivestockCount} livestock specimens, ${tankEquipment.length} equipment units). Zero fabricated live sensors.`
              : 'No water test records exist yet. Showing structural livestock and equipment twin; log a water test to unlock chemistry-driven health scoring.'}
          </span>
        </div>
        {backendTwinMeta?.health_score !== undefined && mode === 'django_live' && (
          <span className="font-mono tabular-nums text-[11px] text-[#75E6DA] shrink-0">
            API Score: {backendTwinMeta.health_score}/100
          </span>
        )}
      </div>

      {/* Main Digital Twin Viewport + Health Score Column */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive 3D Twin + Live Condition Strip */}
        <div className="xl:col-span-7 space-y-4">
          <AquariumScene3D
            category={selectedAquarium.category}
            tankName={selectedAquarium.name}
            heightClass="h-[460px]"
            conditionState={conditionState}
            livestockItems={tankLivestock}
            equipmentItems={tankEquipment}
            onObjectSelect={setSelected3DObj}
          />

          {/* Dynamic Physical Condition Indicators */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="ocean-panel rounded-xl p-3.5">
              <p className="text-[11px] text-[#75E6DA]/75">Water Clarity</p>
              <p className="font-display text-sm font-semibold text-[#F3FAFA] mt-1">
                {conditionState && conditionState.nutrientLoadIndex > 0.55
                  ? 'Elevated Nutrient Haze'
                  : conditionState && conditionState.nutrientLoadIndex > 0.28
                  ? 'Mild Nutrient Tint'
                  : 'Crystal Clear'}
              </p>
              <p className="text-[11px] font-mono tabular-nums text-[#27D6C5] mt-0.5">
                NO₃ {conditionState?.nitratePpm ?? 'N/A'} ppm
              </p>
            </div>

            <div className="ocean-panel rounded-xl p-3.5">
              <p className="text-[11px] text-[#75E6DA]/75">Thermal Regime</p>
              <p className="font-display text-sm font-semibold text-[#F3FAFA] mt-1 capitalize">
                {conditionState?.thermalStress ?? 'unknown'}
              </p>
              <p className="text-[11px] font-mono tabular-nums text-[#27D6C5] mt-0.5">
                {conditionState?.temperatureC !== null && conditionState?.temperatureC !== undefined
                  ? `${conditionState.temperatureC.toFixed(1)} °C`
                  : 'Not Logged'}
              </p>
            </div>

            <div className="ocean-panel rounded-xl p-3.5">
              <p className="text-[11px] text-[#75E6DA]/75">
                {selectedAquarium.category === 'freshwater' ? 'KH Buffering' : 'Calcification Glow'}
              </p>
              <p className="font-display text-sm font-semibold text-[#F3FAFA] mt-1 capitalize">
                {conditionState?.alkalinityStress ?? 'unknown'}
              </p>
              <p className="text-[11px] font-mono tabular-nums text-[#27D6C5] mt-0.5">
                {conditionState?.alkalinityDkh !== null && conditionState?.alkalinityDkh !== undefined
                  ? `${conditionState.alkalinityDkh.toFixed(1)} dKH`
                  : 'Not Logged'}
              </p>
            </div>

            <div className="ocean-panel rounded-xl p-3.5">
              <p className="text-[11px] text-[#75E6DA]/75">Oxygenation / Flow</p>
              <p className="font-display text-sm font-semibold text-[#F3FAFA] mt-1">
                {Math.round((conditionState?.oxygenationLevel ?? 0.45) * 100)}% Active
              </p>
              <p className="text-[11px] font-mono tabular-nums text-[#75E6DA]/80 mt-0.5">
                {tankEquipment.filter((e) => e.status === 'active').length}/{tankEquipment.length} units active
              </p>
            </div>
          </div>

          {selected3DObj && (
            <div className="ocean-panel rounded-xl p-4 flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#27D6C5] uppercase tracking-wide">
                  3D Object Inspector · {selected3DObj.type}
                </p>
                <p className="font-display text-base font-semibold text-[#F3FAFA] mt-0.5">
                  {selected3DObj.name} · <span className="text-[#75E6DA] font-normal">{selected3DObj.subtitle}</span>
                </p>
                <p className="text-xs text-[#F3FAFA]/80 mt-1">{selected3DObj.details}</p>
              </div>
              {selected3DObj.metricValue && (
                <div className="text-right shrink-0">
                  <p className="text-[11px] text-[#75E6DA]/75">{selected3DObj.metricLabel}</p>
                  <p className="text-sm font-mono tabular-nums text-[#27D6C5]">{selected3DObj.metricValue}</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Transparent Explainable Health Score + What-If Controls */}
        <div className="xl:col-span-5 space-y-4">
          <div className="ocean-panel rounded-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#75E6DA]">
                  Transparent Health Index · {isSimMode ? 'Simulated Preview' : 'Recorded Baseline'}
                </p>
                <div className="flex items-baseline gap-3 mt-1">
                  <span className="font-display text-4xl font-bold tabular-nums text-[#F3FAFA]">
                    {activeHealth.overallScore}
                  </span>
                  <span className="text-sm text-[#75E6DA]/70 font-mono">/ 100</span>
                  <span
                    className={`text-sm font-semibold ${
                      activeHealth.overallScore >= 85
                        ? 'text-[#27D6C5]'
                        : activeHealth.overallScore >= 68
                        ? 'text-[#75E6DA]'
                        : 'text-[#FF927E]'
                    }`}
                  >
                    · {activeHealth.grade}
                  </span>
                </div>
                {isSimMode && actualHealth.hasRecordedTests && (
                  <p className="text-xs font-mono tabular-nums text-[#FF927E] mt-1">
                    Baseline {actualHealth.overallScore} → Simulated {activeHealth.overallScore} (
                    {activeHealth.overallScore - actualHealth.overallScore >= 0 ? '+' : ''}
                    {activeHealth.overallScore - actualHealth.overallScore} pts)
                  </p>
                )}
              </div>

              <div className="text-right text-xs">
                <p className="text-[#75E6DA]/75">Confidence</p>
                <p className="font-semibold text-[#F3FAFA] capitalize">{activeHealth.confidence}</p>
                <p className="font-mono tabular-nums text-[11px] text-[#27D6C5]">
                  {activeHealth.dataCompletenessPct}% fields
                </p>
              </div>
            </div>

            <p className="text-xs text-[#F3FAFA]/85 leading-relaxed">{activeHealth.summary}</p>

            {/* 4 Weighted Factors */}
            <div className="space-y-3 pt-1">
              {activeHealth.factors.map((f) => {
                const pct = Math.round((f.score / f.maxScore) * 100);
                return (
                  <div key={f.key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#F3FAFA]">{f.label}</span>
                      <span className="font-mono tabular-nums text-[#75E6DA]">
                        {f.score}/{f.maxScore}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#061B2B] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          f.status === 'optimal'
                            ? 'bg-[#27D6C5]'
                            : f.status === 'watch'
                            ? 'bg-[#fbbf24]'
                            : f.status === 'alert'
                            ? 'bg-[#FF927E]'
                            : 'bg-[#75E6DA]/40'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-[#75E6DA]/75">{f.detail}</p>
                  </div>
                );
              })}
            </div>

            {/* Deductions Breakdown */}
            {activeHealth.deductions.length > 0 && (
              <div className="pt-3 border-t border-[#75E6DA]/15 space-y-2">
                <p className="text-xs font-semibold text-[#FF927E] flex items-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5" />
                  Score Deduction Explanations ({activeHealth.deductions.length})
                </p>
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {activeHealth.deductions.map((d, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg bg-[#061B2B]/70 border border-[#75E6DA]/10 px-3 py-2 text-xs flex items-start justify-between gap-3"
                    >
                      <span className="text-[#F3FAFA]/85">{d.reason}</span>
                      <span className="font-mono tabular-nums text-[#FF927E] shrink-0">
                        -{d.points}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Interactive What-If Overlay Controls */}
          <div className="ocean-panel rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#27D6C5]" />
                <h2 className="font-display text-base font-semibold text-[#F3FAFA]">
                  What-If Twin Controls
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSimParams(buildInitialSimParams(selectedAquarium.category, latestTest));
                  setIsSimMode(false);
                }}
                className="text-xs text-[#75E6DA] hover:text-[#F3FAFA] inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <label className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#75E6DA]">Nitrate (ppm)</span>
                  <span className="font-mono tabular-nums text-[#F3FAFA]">{simParams.nitrate}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={60}
                  step={0.5}
                  value={simParams.nitrate}
                  onChange={(e) => {
                    setIsSimMode(true);
                    setSimParams((p) => ({ ...p, nitrate: Number(e.target.value) }));
                  }}
                  className="w-full accent-[#27D6C5]"
                />
              </label>

              <label className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#75E6DA]">Alkalinity (dKH)</span>
                  <span className="font-mono tabular-nums text-[#F3FAFA]">{simParams.alkalinity}</span>
                </div>
                <input
                  type="range"
                  min={selectedAquarium.category === 'freshwater' ? 1 : 5}
                  max={13}
                  step={0.1}
                  value={simParams.alkalinity}
                  onChange={(e) => {
                    setIsSimMode(true);
                    setSimParams((p) => ({ ...p, alkalinity: Number(e.target.value) }));
                  }}
                  className="w-full accent-[#27D6C5]"
                />
              </label>

              <label className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#75E6DA]">Temperature (°C)</span>
                  <span className="font-mono tabular-nums text-[#F3FAFA]">{simParams.temperature}</span>
                </div>
                <input
                  type="range"
                  min={18}
                  max={30}
                  step={0.2}
                  value={simParams.temperature}
                  onChange={(e) => {
                    setIsSimMode(true);
                    setSimParams((p) => ({ ...p, temperature: Number(e.target.value) }));
                  }}
                  className="w-full accent-[#27D6C5]"
                />
              </label>

              <label className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#75E6DA]">pH Level</span>
                  <span className="font-mono tabular-nums text-[#F3FAFA]">{simParams.ph}</span>
                </div>
                <input
                  type="range"
                  min={5.8}
                  max={8.8}
                  step={0.05}
                  value={simParams.ph}
                  onChange={(e) => {
                    setIsSimMode(true);
                    setSimParams((p) => ({ ...p, ph: Number(e.target.value) }));
                  }}
                  className="w-full accent-[#27D6C5]"
                />
              </label>

              <label className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#75E6DA]">Phosphate (ppm)</span>
                  <span className="font-mono tabular-nums text-[#F3FAFA]">{simParams.phosphate}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1.5}
                  step={0.01}
                  value={simParams.phosphate}
                  onChange={(e) => {
                    setIsSimMode(true);
                    setSimParams((p) => ({ ...p, phosphate: Number(e.target.value) }));
                  }}
                  className="w-full accent-[#27D6C5]"
                />
              </label>

              {selectedAquarium.category !== 'freshwater' && (
                <label className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-[#75E6DA]">Salinity (SG)</span>
                    <span className="font-mono tabular-nums text-[#F3FAFA]">
                      {simParams.salinity.toFixed(4)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1.018}
                    max={1.03}
                    step={0.0005}
                    value={simParams.salinity}
                    onChange={(e) => {
                      setIsSimMode(true);
                      setSimParams((p) => ({ ...p, salinity: Number(e.target.value) }));
                    }}
                    className="w-full accent-[#27D6C5]"
                  />
                </label>
              )}
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
              <Link
                to="/app/what-if-lab"
                className="text-xs font-medium text-[#27D6C5] hover:text-[#75E6DA] inline-flex items-center gap-1"
              >
                <FlaskConical className="w-3.5 h-3.5" />
                Open Full Mass-Balance What-If Lab
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                to="/app/early-warning"
                className="text-xs font-medium text-[#75E6DA] hover:text-[#F3FAFA] inline-flex items-center gap-1"
              >
                View Early Warnings
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Grid: Current vs Simulated Table + Historical Trend + Livestock/Equipment Manifest */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Current vs Simulated Parameter Comparison */}
        <div className="lg:col-span-6 ocean-panel rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Droplets className="w-4 h-4 text-[#27D6C5]" />
              <h2 className="font-display text-lg font-semibold text-[#F3FAFA]">
                Current vs. Simulated Chemistry
              </h2>
            </div>
            <span className="text-xs text-[#75E6DA]/75">{selectedAquarium.category.toUpperCase()} Targets</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-[#75E6DA]/15 text-[#75E6DA]/80 text-left">
                  <th className="py-2 pr-3 font-medium">Parameter</th>
                  <th className="py-2 pr-3 font-medium">Actual</th>
                  <th className="py-2 pr-3 font-medium">Simulated</th>
                  <th className="py-2 font-medium">Target</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#75E6DA]/10">
                {compareKeys.map((key) => {
                  const rng = ranges[key];
                  const actualVal = latestTest?.[key] ?? null;
                  const simVal =
                    key === 'ph'
                      ? simParams.ph
                      : key === 'temperature'
                      ? simParams.temperature
                      : key === 'nitrate'
                      ? simParams.nitrate
                      : key === 'phosphate'
                      ? simParams.phosphate
                      : key === 'alkalinity'
                      ? simParams.alkalinity
                      : simParams.salinity;

                  return (
                    <tr key={key}>
                      <td className="py-2.5 pr-3 font-medium text-[#F3FAFA]">{rng.label}</td>
                      <td className="py-2.5 pr-3 font-mono tabular-nums text-[#75E6DA]">
                        {actualVal !== null ? `${actualVal} ${rng.unit}` : 'Not Logged'}
                      </td>
                      <td className="py-2.5 pr-3 font-mono tabular-nums text-[#FF927E]">
                        {simVal} {rng.unit}
                      </td>
                      <td className="py-2.5 font-mono tabular-nums text-[#75E6DA]/75">
                        {rng.min}–{rng.max} {rng.unit}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Historical Water Quality Trend */}
        <div className="lg:col-span-6 ocean-panel rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#27D6C5]" />
              <h2 className="font-display text-lg font-semibold text-[#F3FAFA]">
                Historical Water-Quality Trend
              </h2>
            </div>
            <select
              aria-label="Select parameter trend"
              value={chartParam}
              onChange={(e) => setChartParam(e.target.value as WaterParameterKey)}
              className="px-2.5 py-1.5 rounded-lg bg-[#061B2B] border border-[#75E6DA]/25 text-xs text-[#F3FAFA]"
            >
              {compareKeys.map((k) => (
                <option key={k} value={k}>
                  {ranges[k].label} ({ranges[k].unit})
                </option>
              ))}
            </select>
          </div>

          {trendSeries.length >= 2 ? (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendSeries}>
                  <CartesianGrid stroke="rgba(117,230,218,0.1)" strokeDasharray="3 3" />
                  <XAxis dataKey="date" stroke="#75E6DA" fontSize={11} />
                  <YAxis stroke="#75E6DA" fontSize={11} domain={['auto', 'auto']} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#061B2B',
                      border: '1px solid rgba(117,230,218,0.25)',
                      borderRadius: '10px',
                      color: '#F3FAFA',
                      fontSize: '12px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="value"
                    name={ranges[chartParam].label}
                    stroke="#27D6C5"
                    strokeWidth={2.5}
                    dot={{ r: 3.5, fill: '#27D6C5' }}
                    connectNulls
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-60 flex flex-col items-center justify-center rounded-xl bg-[#061B2B]/50 border border-[#75E6DA]/10 p-6 text-center">
              <p className="text-sm font-medium text-[#F3FAFA]">
                {trendSeries.length === 1
                  ? '1 water test recorded — log 1 more test to plot historical curve.'
                  : 'No historical water tests recorded yet.'}
              </p>
              <Link to="/app/water-quality" className="text-xs text-[#27D6C5] mt-2 hover:underline">
                Log Water Test →
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Biological & Hardware Manifest Synced to Twin */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="ocean-panel rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Fish className="w-4 h-4 text-[#27D6C5]" />
              <h2 className="font-display text-base font-semibold text-[#F3FAFA]">
                Synced Inhabitants ({tankLivestock.length} groups · {totalLivestockCount} total)
              </h2>
            </div>
            <Link to="/app/livestock" className="text-xs text-[#75E6DA] hover:text-[#27D6C5]">
              Edit Inventory →
            </Link>
          </div>
          {tankLivestock.length === 0 ? (
            <p className="text-xs text-[#75E6DA]/75 py-4">No livestock logged for this aquarium yet.</p>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {tankLivestock.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl bg-[#061B2B]/65 border border-[#75E6DA]/12 px-3.5 py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#F3FAFA] truncate">{item.common_name}</p>
                    <p className="text-[11px] text-[#75E6DA]/75 truncate">
                      {item.scientific_name} · {item.livestock_type} · {item.quarantine_status}
                    </p>
                  </div>
                  <span className="font-mono tabular-nums text-xs text-[#27D6C5] shrink-0">
                    ×{item.quantity}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="ocean-panel rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#27D6C5]" />
              <h2 className="font-display text-base font-semibold text-[#F3FAFA]">
                Synced Hardware & Life Support ({tankEquipment.length} units)
              </h2>
            </div>
            <Link to="/app/equipment" className="text-xs text-[#75E6DA] hover:text-[#27D6C5]">
              Manage Hardware →
            </Link>
          </div>
          {tankEquipment.length === 0 ? (
            <p className="text-xs text-[#75E6DA]/75 py-4">No equipment registered for this aquarium yet.</p>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {tankEquipment.map((eq) => (
                <div
                  key={eq.id}
                  className="rounded-xl bg-[#061B2B]/65 border border-[#75E6DA]/12 px-3.5 py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#F3FAFA] truncate">{eq.name}</p>
                    <p className="text-[11px] text-[#75E6DA]/75 truncate">
                      {eq.brand} · {eq.category.replace('_', ' ')}
                      {eq.wattage ? ` · ${eq.wattage} W` : ''}
                    </p>
                  </div>
                  <span
                    className={`text-[11px] font-medium shrink-0 ${
                      eq.status === 'active'
                        ? 'text-[#27D6C5]'
                        : eq.status === 'needs_service'
                        ? 'text-[#FF927E]'
                        : 'text-[#75E6DA]/75'
                    }`}
                  >
                    {eq.status.replace('_', ' ')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
