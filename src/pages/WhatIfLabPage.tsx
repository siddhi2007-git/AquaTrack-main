import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calculator,
  Droplets,
  FlaskConical,
  RotateCcw,
  ShieldCheck,
  Sigma,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAquaTrack } from '../context/AquaTrackContext';
import { PARAMETER_RANGES_BY_CATEGORY } from '../data/waterChemistry';
import { djangoApi } from '../services/api';
import { WaterParameterKey, WhatIfSimulationInput, WhatIfSimulationResult } from '../types/aquatrack';
import { runWhatIfSimulation, sortWaterTestsAsc } from '../utils/aquariumIntelligence';

function getDefaultInput(category: 'freshwater' | 'saltwater' | 'reef'): WhatIfSimulationInput {
  return {
    waterChangePct: category === 'freshwater' ? 30 : 20,
    displacementPct: category === 'freshwater' ? 10 : 15,
    sourceNitratePpm: 0,
    sourcePhosphatePpm: 0,
    sourceTempC: category === 'freshwater' ? 24.5 : 25.4,
    sourceAlkalinityDkh: category === 'freshwater' ? 4.0 : 8.5,
    sourceSalinitySg: category === 'reef' ? 1.0258 : 1.0235,
    targetPhOverride: null,
    targetTempOverride: null,
    targetNitrateOverride: null,
    targetAlkalinityOverride: null,
    targetSalinityOverride: null,
    targetPhosphateOverride: null,
  };
}

export function WhatIfLabPage() {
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

  const [input, setInput] = useState<WhatIfSimulationInput>(() =>
    getDefaultInput(selectedAquarium?.category ?? 'reef')
  );
  const [serverResult, setServerResult] = useState<WhatIfSimulationResult | null>(null);

  useEffect(() => {
    if (!selectedAquarium) return;
    setInput(getDefaultInput(selectedAquarium.category));
    setServerResult(null);
  }, [selectedAquarium?.id, selectedAquarium?.category]);

  const tankTests = useMemo(() => {
    if (!selectedAquarium) return [];
    return sortWaterTestsAsc(waterTests.filter((w) => w.aquarium_id === selectedAquarium.id));
  }, [waterTests, selectedAquarium]);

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

  const localResult = useMemo(() => {
    if (!selectedAquarium) return null;
    return runWhatIfSimulation(
      selectedAquarium,
      tankTests,
      tankLivestock,
      tankTasks,
      tankEquipment,
      input
    );
  }, [selectedAquarium, tankTests, tankLivestock, tankTasks, tankEquipment, input]);

  // Optionally validate via Django What-If API when running against live backend
  useEffect(() => {
    if (mode !== 'django_live' || !selectedAquarium) {
      setServerResult(null);
      return;
    }
    const timer = window.setTimeout(() => {
      djangoApi
        .runWhatIfSimulation({
          aquarium_id: selectedAquarium.id,
          ...input,
        })
        .then((res) => {
          if (res.data && res.data.after) {
            setServerResult(res.data as WhatIfSimulationResult);
          }
        })
        .catch(() => {
          setServerResult(null);
        });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [mode, selectedAquarium, input]);

  const result = serverResult ?? localResult;

  if (!selectedAquarium || !result) {
    return (
      <div className="ocean-panel rounded-2xl p-8 text-center space-y-3">
        <h1 className="font-display text-2xl font-bold text-[#F3FAFA]">
          No Aquarium Selected for What-If Lab
        </h1>
        <Link
          to="/app/aquariums"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#27D6C5] text-[#061B2B] text-xs font-semibold"
        >
          Add Aquarium
        </Link>
      </div>
    );
  }

  const ranges = PARAMETER_RANGES_BY_CATEGORY[selectedAquarium.category];
  const compareKeys: WaterParameterKey[] =
    selectedAquarium.category === 'freshwater'
      ? ['ph', 'temperature', 'nitrate', 'phosphate', 'alkalinity']
      : ['ph', 'temperature', 'nitrate', 'phosphate', 'alkalinity', 'salinity'];

  const chartData = [
    {
      name: 'Nitrate (ppm)',
      Before: result.before.nitrate ?? 0,
      After: result.after.nitrate ?? 0,
    },
    {
      name: 'Alkalinity (dKH)',
      Before: result.before.alkalinity ?? 0,
      After: result.after.alkalinity ?? 0,
    },
    {
      name: 'Phosphate (×10 ppm)',
      Before: Number(((result.before.phosphate ?? 0) * 10).toFixed(2)),
      After: Number(((result.after.phosphate ?? 0) * 10).toFixed(2)),
    },
    {
      name: 'Temp (°C)',
      Before: result.before.temperature ?? 0,
      After: result.after.temperature ?? 0,
    },
  ];

  const handleReset = () => {
    setInput(getDefaultInput(selectedAquarium.category));
  };

  const healthDelta = result.healthAfter.overallScore - result.healthBefore.overallScore;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#75E6DA]">
            Smart What-If Lab · {selectedAquarium.name} · {selectedAquarium.length_cm} ×{' '}
            {selectedAquarium.width_cm} × {selectedAquarium.height_cm} cm
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F3FAFA]">
            Scientific Water-Change & Chemistry Sandbox
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Select aquarium for What-If simulation"
            value={selectedAquarium.id}
            onChange={(e) => setSelectedAquariumId(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#092D42] border border-[#75E6DA]/25 text-xs text-[#F3FAFA]"
          >
            {aquariums.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({a.volume_liters} L)
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleReset}
            className="px-3.5 py-2 rounded-lg bg-[#092D42] border border-[#75E6DA]/25 text-xs font-medium text-[#75E6DA] hover:text-[#F3FAFA] inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Simulation
          </button>
        </div>
      </div>

      {/* Isolation Guarantee Banner */}
      <div className="rounded-xl px-4 py-3 bg-[#092D42]/80 border border-[#27D6C5]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#F3FAFA]/90">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#27D6C5] shrink-0" />
          <span>
            Isolated Simulation Sandbox — Hypothetical changes never overwrite or mutate actual logged water tests.
          </span>
        </div>
        <Link to="/app/digital-twin" className="text-[#27D6C5] hover:underline inline-flex items-center gap-1 shrink-0">
          Inspect 3D Twin <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      {/* Volume & Mass Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="ocean-panel rounded-xl p-4">
          <p className="text-xs text-[#75E6DA]/75">Gross Tank Volume</p>
          <p className="font-display text-2xl font-bold tabular-nums text-[#F3FAFA] mt-1">
            {result.grossVolumeLiters} L
          </p>
          <p className="text-[11px] font-mono tabular-nums text-[#75E6DA]/80 mt-1">
            {(result.grossVolumeLiters * 0.264172).toFixed(1)} US gal
          </p>
        </div>

        <div className="ocean-panel rounded-xl p-4">
          <p className="text-xs text-[#75E6DA]/75">Net Water Volume</p>
          <p className="font-display text-2xl font-bold tabular-nums text-[#27D6C5] mt-1">
            {result.netVolumeLiters} L
          </p>
          <p className="text-[11px] font-mono tabular-nums text-[#75E6DA]/80 mt-1">
            -{input.displacementPct}% rock/sand displacement
          </p>
        </div>

        <div className="ocean-panel rounded-xl p-4">
          <p className="text-xs text-[#75E6DA]/75">Replacement Volume ({input.waterChangePct}%)</p>
          <p className="font-display text-2xl font-bold tabular-nums text-[#F3FAFA] mt-1">
            {result.replaceVolumeLiters} L
          </p>
          <p className="text-[11px] font-mono tabular-nums text-[#75E6DA]/80 mt-1">
            {selectedAquarium.category === 'freshwater'
              ? `${(result.replaceVolumeLiters * 0.264172).toFixed(1)} US gal RODI/treated`
              : `${(result.saltGrams35Ppt / 1000).toFixed(2)} kg marine salt mix`}
          </p>
        </div>

        <div className="ocean-panel rounded-xl p-4">
          <p className="text-xs text-[#75E6DA]/75">Projected Health Score</p>
          <p className="font-display text-2xl font-bold tabular-nums text-[#F3FAFA] mt-1">
            {result.healthBefore.hasRecordedTests ? result.healthBefore.overallScore : 'N/A'} →{' '}
            <span className="text-[#27D6C5]">{result.healthAfter.overallScore}</span>
          </p>
          <p className="text-[11px] font-mono tabular-nums text-[#27D6C5] mt-1">
            {result.healthBefore.hasRecordedTests
              ? `${healthDelta >= 0 ? '+' : ''}${healthDelta} pt delta`
              : 'Estimated baseline'}
          </p>
        </div>
      </div>

      {/* Main Split: Controls + Before/After Charts & Table */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Controls Column */}
        <div className="xl:col-span-5 ocean-panel rounded-2xl p-5 space-y-5">
          <div className="flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-[#27D6C5]" />
            <h2 className="font-display text-lg font-semibold text-[#F3FAFA]">
              Simulation Parameters
            </h2>
          </div>

          {/* Primary Sliders */}
          <div className="space-y-4 text-xs">
            <label className="block space-y-1.5">
              <div className="flex justify-between">
                <span className="font-medium text-[#F3FAFA]">Water Replacement Percentage</span>
                <span className="font-mono tabular-nums text-[#27D6C5] font-semibold">
                  {input.waterChangePct}% ({result.replaceVolumeLiters} L)
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={80}
                step={5}
                value={input.waterChangePct}
                onChange={(e) =>
                  setInput((prev) => ({ ...prev, waterChangePct: Number(e.target.value) }))
                }
                className="w-full accent-[#27D6C5]"
              />
            </label>

            <label className="block space-y-1.5">
              <div className="flex justify-between">
                <span className="font-medium text-[#F3FAFA]">Hardscape & Substrate Displacement</span>
                <span className="font-mono tabular-nums text-[#75E6DA]">
                  {input.displacementPct}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={40}
                step={1}
                value={input.displacementPct}
                onChange={(e) =>
                  setInput((prev) => ({ ...prev, displacementPct: Number(e.target.value) }))
                }
                className="w-full accent-[#27D6C5]"
              />
            </label>
          </div>

          {/* Source Water Presets & Inputs */}
          <div className="pt-3 border-t border-[#75E6DA]/15 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[#75E6DA]">Replacement Source Water</p>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setInput((p) => ({
                      ...p,
                      sourceNitratePpm: 0,
                      sourcePhosphatePpm: 0,
                      sourceAlkalinityDkh: selectedAquarium.category === 'freshwater' ? 4.0 : 8.5,
                    }))
                  }
                  className="px-2 py-1 rounded bg-[#061B2B] border border-[#75E6DA]/20 text-[11px] text-[#75E6DA] hover:text-[#F3FAFA]"
                >
                  Pure RODI (0 ppm)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setInput((p) => ({
                      ...p,
                      sourceNitratePpm: 5,
                      sourcePhosphatePpm: 0.05,
                    }))
                  }
                  className="px-2 py-1 rounded bg-[#061B2B] border border-[#75E6DA]/20 text-[11px] text-[#75E6DA] hover:text-[#F3FAFA]"
                >
                  Tap (5 ppm NO₃)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-[#75E6DA]/80">Source NO₃ (ppm)</span>
                <input
                  type="number"
                  min={0}
                  max={50}
                  step={0.5}
                  value={input.sourceNitratePpm}
                  onChange={(e) =>
                    setInput((p) => ({ ...p, sourceNitratePpm: Number(e.target.value) || 0 }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-[#F3FAFA] font-mono tabular-nums"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#75E6DA]/80">Source PO₄ (ppm)</span>
                <input
                  type="number"
                  min={0}
                  max={2}
                  step={0.01}
                  value={input.sourcePhosphatePpm}
                  onChange={(e) =>
                    setInput((p) => ({ ...p, sourcePhosphatePpm: Number(e.target.value) || 0 }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-[#F3FAFA] font-mono tabular-nums"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#75E6DA]/80">Source Temp (°C)</span>
                <input
                  type="number"
                  min={15}
                  max={32}
                  step={0.1}
                  value={input.sourceTempC}
                  onChange={(e) =>
                    setInput((p) => ({ ...p, sourceTempC: Number(e.target.value) || 25 }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-[#F3FAFA] font-mono tabular-nums"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#75E6DA]/80">Source Alk (dKH)</span>
                <input
                  type="number"
                  min={0}
                  max={14}
                  step={0.1}
                  value={input.sourceAlkalinityDkh}
                  onChange={(e) =>
                    setInput((p) => ({ ...p, sourceAlkalinityDkh: Number(e.target.value) || 8 }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-[#F3FAFA] font-mono tabular-nums"
                />
              </label>
              {selectedAquarium.category !== 'freshwater' && (
                <label className="space-y-1 col-span-2">
                  <span className="text-[#75E6DA]/80">Source Salinity (SG)</span>
                  <input
                    type="number"
                    min={1.015}
                    max={1.032}
                    step={0.0005}
                    value={input.sourceSalinitySg}
                    onChange={(e) =>
                      setInput((p) => ({ ...p, sourceSalinitySg: Number(e.target.value) || 1.025 }))
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-[#F3FAFA] font-mono tabular-nums"
                  />
                </label>
              )}
            </div>
          </div>

          {/* Optional Direct Hypothetical Overrides */}
          <div className="pt-3 border-t border-[#75E6DA]/15 space-y-2.5">
            <p className="text-xs font-semibold text-[#75E6DA]">
              Optional Hypothetical Parameter Overrides (leave blank for pure dilution)
            </p>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-[#75E6DA]/80">Target pH</span>
                <input
                  type="number"
                  step={0.05}
                  placeholder="Auto"
                  value={input.targetPhOverride ?? ''}
                  onChange={(e) =>
                    setInput((p) => ({
                      ...p,
                      targetPhOverride: e.target.value === '' ? null : Number(e.target.value),
                    }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-[#F3FAFA] font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#75E6DA]/80">Target Alk (dKH)</span>
                <input
                  type="number"
                  step={0.1}
                  placeholder="Auto"
                  value={input.targetAlkalinityOverride ?? ''}
                  onChange={(e) =>
                    setInput((p) => ({
                      ...p,
                      targetAlkalinityOverride: e.target.value === '' ? null : Number(e.target.value),
                    }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-[#F3FAFA] font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#75E6DA]/80">Target NO₃ (ppm)</span>
                <input
                  type="number"
                  step={0.5}
                  placeholder="Auto"
                  value={input.targetNitrateOverride ?? ''}
                  onChange={(e) =>
                    setInput((p) => ({
                      ...p,
                      targetNitrateOverride: e.target.value === '' ? null : Number(e.target.value),
                    }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-[#F3FAFA] font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#75E6DA]/80">Target Temp (°C)</span>
                <input
                  type="number"
                  step={0.1}
                  placeholder="Auto"
                  value={input.targetTempOverride ?? ''}
                  onChange={(e) =>
                    setInput((p) => ({
                      ...p,
                      targetTempOverride: e.target.value === '' ? null : Number(e.target.value),
                    }))
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-[#F3FAFA] font-mono"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Comparison Chart & Table */}
        <div className="xl:col-span-7 space-y-5">
          <div className="ocean-panel rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Droplets className="w-4 h-4 text-[#27D6C5]" />
                <h2 className="font-display text-lg font-semibold text-[#F3FAFA]">
                  Before vs. After Chemistry Chart
                </h2>
              </div>
              <span className="text-xs text-[#75E6DA]/75">PO₄ scaled ×10 for readability</span>
            </div>

            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid stroke="rgba(117,230,218,0.1)" strokeDasharray="3 3" />
                  <XAxis dataKey="name" stroke="#75E6DA" fontSize={11} />
                  <YAxis stroke="#75E6DA" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#061B2B',
                      border: '1px solid rgba(117,230,218,0.25)',
                      borderRadius: '10px',
                      color: '#F3FAFA',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="Before" fill="#75E6DA" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="After" fill="#27D6C5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Numeric Comparison Table */}
          <div className="ocean-panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#F3FAFA]">
                Before vs. After Parameter Table
              </h2>
              <span className="text-xs text-[#75E6DA]/75">
                {tankTests.length > 0 ? 'Anchored to latest logged test' : 'Category baseline defaults'}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#75E6DA]/15 text-[#75E6DA]/80 text-left">
                    <th className="py-2 pr-3 font-medium">Parameter</th>
                    <th className="py-2 pr-3 font-medium">Before</th>
                    <th className="py-2 pr-3 font-medium">Simulated After</th>
                    <th className="py-2 pr-3 font-medium">Delta</th>
                    <th className="py-2 font-medium">Baseline Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#75E6DA]/10">
                  {compareKeys.map((key) => {
                    const rng = ranges[key];
                    const bVal = result.before[key];
                    const aVal = result.after[key];
                    const delta =
                      bVal !== null && aVal !== null
                        ? Number((aVal - bVal).toFixed(key === 'salinity' ? 4 : 2))
                        : null;
                    const estimated = result.isBaselineEstimated[key];

                    return (
                      <tr key={key}>
                        <td className="py-2.5 pr-3 font-medium text-[#F3FAFA]">{rng.label}</td>
                        <td className="py-2.5 pr-3 font-mono tabular-nums text-[#75E6DA]">
                          {bVal !== null ? `${bVal} ${rng.unit}` : '—'}
                        </td>
                        <td className="py-2.5 pr-3 font-mono tabular-nums text-[#27D6C5] font-semibold">
                          {aVal !== null ? `${aVal} ${rng.unit}` : '—'}
                        </td>
                        <td className="py-2.5 pr-3 font-mono tabular-nums text-[#F3FAFA]/90">
                          {delta !== null ? `${delta > 0 ? '+' : ''}${delta}` : '—'}
                        </td>
                        <td className="py-2.5 text-[11px] text-[#75E6DA]/80">
                          {estimated ? 'Category Baseline' : 'Recorded Test'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Mathematical Formulas & Assumptions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 ocean-panel rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Sigma className="w-4 h-4 text-[#27D6C5]" />
            <h2 className="font-display text-lg font-semibold text-[#F3FAFA]">
              Mathematical Equations & Live Substitutions
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {result.formulas.map((f, idx) => (
              <div
                key={idx}
                className="rounded-xl bg-[#061B2B]/70 border border-[#75E6DA]/12 p-4 space-y-1.5"
              >
                <p className="text-xs font-semibold text-[#F3FAFA]">{f.name}</p>
                <p className="text-[11px] font-mono text-[#75E6DA]">{f.equation}</p>
                <p className="text-[11px] font-mono text-[#F3FAFA]/80">{f.substituted}</p>
                <p className="text-xs font-mono font-semibold text-[#27D6C5] pt-0.5">= {f.result}</p>
                <p className="text-[11px] text-[#75E6DA]/70">{f.assumption}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 ocean-panel rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-[#27D6C5]" />
            <h2 className="font-display text-lg font-semibold text-[#F3FAFA]">
              Model Assumptions
            </h2>
          </div>
          <ul className="space-y-2.5 text-xs text-[#F3FAFA]/85">
            {result.assumptions.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2 leading-relaxed">
                <span className="text-[#27D6C5] font-mono">•</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
