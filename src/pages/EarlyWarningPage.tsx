import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  FlaskConical,
  Info,
  ShieldAlert,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAquaTrack } from '../context/AquaTrackContext';
import { PARAMETER_RANGES_BY_CATEGORY } from '../data/waterChemistry';
import { djangoApi } from '../services/api';
import { EarlyWarningReport, WaterParameterKey } from '../types/aquatrack';
import { analyzeEarlyWarnings, sortWaterTestsAsc } from '../utils/aquariumIntelligence';

export function EarlyWarningPage() {
  const {
    mode,
    aquariums,
    selectedAquarium,
    setSelectedAquariumId,
    waterTests,
    livestock,
    aiMessagesByTank,
    sendAIMessage,
  } = useAquaTrack();

  const [severityFilter, setSeverityFilter] = useState<'all' | 'critical' | 'warning' | 'info'>('all');
  const [selectedParam, setSelectedParam] = useState<WaterParameterKey>('nitrate');
  const [aiLoading, setAiLoading] = useState(false);
  const [backendReport, setBackendReport] = useState<EarlyWarningReport | null>(null);

  const tankTests = useMemo(() => {
    if (!selectedAquarium) return [];
    return sortWaterTestsAsc(waterTests.filter((w) => w.aquarium_id === selectedAquarium.id));
  }, [waterTests, selectedAquarium]);

  const tankLivestock = useMemo(
    () => (selectedAquarium ? livestock.filter((l) => l.aquarium_id === selectedAquarium.id) : []),
    [livestock, selectedAquarium]
  );

  const localReport = useMemo(() => {
    if (!selectedAquarium) return null;
    return analyzeEarlyWarnings(selectedAquarium, tankTests, tankLivestock);
  }, [selectedAquarium, tankTests, tankLivestock]);

  useEffect(() => {
    if (!selectedAquarium) return;
    setSelectedParam(selectedAquarium.category === 'freshwater' ? 'nitrate' : 'alkalinity');
    if (mode === 'django_live') {
      djangoApi
        .getEarlyWarnings(selectedAquarium.id)
        .then((res) => {
          if (res.data && Array.isArray(res.data.alerts)) {
            setBackendReport(res.data as EarlyWarningReport);
          } else {
            setBackendReport(null);
          }
        })
        .catch(() => {
          setBackendReport(null);
        });
    } else {
      setBackendReport(null);
    }
  }, [selectedAquarium, mode, tankTests.length]);

  const report = backendReport ?? localReport;

  const filteredAlerts = useMemo(() => {
    if (!report) return [];
    if (severityFilter === 'all') return report.alerts;
    return report.alerts.filter((a) => a.severity === severityFilter);
  }, [report, severityFilter]);

  const chartData = useMemo(
    () =>
      tankTests.map((t) => ({
        date: new Date(t.tested_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        value: t[selectedParam],
      })),
    [tankTests, selectedParam]
  );

  if (!selectedAquarium || !report) {
    return (
      <div className="ocean-panel rounded-2xl p-8 text-center space-y-3">
        <h1 className="font-display text-2xl font-bold text-[#F3FAFA]">
          No Aquarium Available for Early Warning Analysis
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
  const activeRange = ranges[selectedParam];
  const tankMessages = aiMessagesByTank[selectedAquarium.id] ?? [];
  const latestAiReply = [...tankMessages].reverse().find((m) => m.role === 'assistant');

  const handleGenerateBriefing = async () => {
    setAiLoading(true);
    try {
      const prompt =
        `Generate a concise water-quality early warning briefing for ${selectedAquarium.name} ` +
        `based strictly on ${report.dataPointsCount} logged test(s) and ${report.alerts.length} detected warning(s). ` +
        `Explain root causes and prioritize safe, gradual corrective actions.`;
      await sendAIMessage(selectedAquarium.id, prompt);
    } finally {
      setAiLoading(false);
    }
  };

  const criticalCount = report.alerts.filter((a) => a.severity === 'critical').length;
  const warningCount = report.alerts.filter((a) => a.severity === 'warning').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#75E6DA]">
            AI Water Quality Early Warning System · {selectedAquarium.name} · {selectedAquarium.category.toUpperCase()}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F3FAFA]">
            Anomaly Detection & Trend Intelligence
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Select aquarium for early warning scan"
            value={selectedAquarium.id}
            onChange={(e) => setSelectedAquariumId(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#092D42] border border-[#75E6DA]/25 text-xs text-[#F3FAFA]"
          >
            {aquariums.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleGenerateBriefing}
            disabled={aiLoading}
            className="px-4 py-2 rounded-lg bg-[#27D6C5] text-[#061B2B] text-xs font-semibold hover:bg-[#75E6DA] transition-colors inline-flex items-center gap-1.5 disabled:opacity-60 whitespace-nowrap"
          >
            <BrainCircuit className="w-4 h-4" />
            {aiLoading ? 'Synthesizing Briefing...' : 'Generate AI Risk Briefing'}
          </button>
        </div>
      </div>

      {/* Data Availability & Confidence KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="ocean-panel rounded-xl p-4">
          <p className="text-xs text-[#75E6DA]/75">Active Warnings</p>
          <p className="font-display text-2xl font-bold tabular-nums text-[#F3FAFA] mt-1">
            {report.alerts.length}
          </p>
          <p className="text-[11px] font-mono tabular-nums text-[#FF927E] mt-1">
            {criticalCount} critical · {warningCount} warning
          </p>
        </div>

        <div className="ocean-panel rounded-xl p-4">
          <p className="text-xs text-[#75E6DA]/75">Historical Sample Size</p>
          <p className="font-display text-2xl font-bold tabular-nums text-[#F3FAFA] mt-1">
            {report.dataPointsCount} tests
          </p>
          <p className="text-[11px] font-mono tabular-nums text-[#27D6C5] mt-1">
            Spanning {report.spanDays} day(s)
          </p>
        </div>

        <div className="ocean-panel rounded-xl p-4">
          <p className="text-xs text-[#75E6DA]/75">Analysis Confidence</p>
          <p className="font-display text-2xl font-bold capitalize text-[#F3FAFA] mt-1">
            {report.overallConfidence}
          </p>
          <p className="text-[11px] text-[#75E6DA]/75 mt-1">
            {report.sufficientHistoryForTrends ? 'Regression drift active' : 'Requires >= 3 tests for slope'}
          </p>
        </div>

        <div className="ocean-panel rounded-xl p-4">
          <p className="text-xs text-[#75E6DA]/75">Trend Forecasting</p>
          <p className="font-display text-2xl font-bold text-[#F3FAFA] mt-1">
            {report.sufficientHistoryForTrends ? 'Enabled' : 'Paused'}
          </p>
          <p className="text-[11px] text-[#27D6C5] mt-1">
            {report.sufficientHistoryForTrends ? 'Verified multi-test series' : 'Insufficient history guardrail'}
          </p>
        </div>
      </div>

      {/* Explicit Data Guardrail Banner */}
      <div
        className={`rounded-xl px-4 py-3 border flex items-start gap-3 text-xs ${
          report.sufficientHistoryForTrends
            ? 'bg-[#092D42]/80 border-[#27D6C5]/25 text-[#F3FAFA]/90'
            : 'bg-[#FF927E]/10 border-[#FF927E]/30 text-[#F3FAFA]'
        }`}
      >
        <Info className={`w-4 h-4 shrink-0 mt-0.5 ${report.sufficientHistoryForTrends ? 'text-[#27D6C5]' : 'text-[#FF927E]'}`} />
        <div className="space-y-1">
          <p className="font-medium">{report.dataAvailabilityNote}</p>
          {!report.sufficientHistoryForTrends && (
            <Link to="/app/water-quality" className="text-[#27D6C5] hover:underline inline-block">
              Record additional water tests to unlock weekly slope velocity and early drift alerts →
            </Link>
          )}
        </div>
      </div>

      {/* Warning Cards & AI Briefing */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-semibold text-[#F3FAFA]">
              Explainable Warning Feed
            </h2>
            <div className="inline-flex rounded-lg bg-[#092D42] border border-[#75E6DA]/15 p-1 text-xs">
              {(['all', 'critical', 'warning', 'info'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setSeverityFilter(f)}
                  className={`px-2.5 py-1 rounded-md capitalize transition-colors ${
                    severityFilter === f
                      ? 'bg-[#27D6C5] text-[#061B2B] font-semibold'
                      : 'text-[#75E6DA] hover:text-[#F3FAFA]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {filteredAlerts.length === 0 ? (
            <div className="ocean-panel rounded-2xl p-6 flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#27D6C5] shrink-0" />
              <div>
                <p className="text-sm font-semibold text-[#F3FAFA]">
                  No {severityFilter === 'all' ? '' : severityFilter} warnings detected
                </p>
                <p className="text-xs text-[#75E6DA]/80 mt-0.5">
                  All evaluated historical tests for this filter are within safe {selectedAquarium.category} parameters.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredAlerts.map((alert) => {
                const isCrit = alert.severity === 'critical';
                const isWarn = alert.severity === 'warning';
                return (
                  <div
                    key={alert.id}
                    className={`rounded-2xl p-5 border space-y-3 ${
                      isCrit
                        ? 'bg-[#ef4444]/10 border-[#ef4444]/35'
                        : isWarn
                        ? 'bg-[#FF927E]/10 border-[#FF927E]/30'
                        : 'ocean-panel'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        {isCrit ? (
                          <ShieldAlert className="w-4 h-4 text-[#ef4444] shrink-0 mt-0.5" />
                        ) : isWarn ? (
                          <AlertTriangle className="w-4 h-4 text-[#FF927E] shrink-0 mt-0.5" />
                        ) : (
                          <Info className="w-4 h-4 text-[#75E6DA] shrink-0 mt-0.5" />
                        )}
                        <div>
                          <h3 className="font-display text-base font-semibold text-[#F3FAFA]">
                            {alert.title}
                          </h3>
                          <p className="text-[11px] text-[#75E6DA]/80 mt-0.5">
                            {alert.kind.replace('_', ' ')} · Confidence: {alert.confidence} · Target {alert.targetRange}
                          </p>
                        </div>
                      </div>
                      {alert.latestValue !== null && (
                        <span className="font-mono tabular-nums text-xs font-semibold text-[#F3FAFA]">
                          {alert.latestValue} {alert.unit}
                        </span>
                      )}
                    </div>

                    <div className="rounded-xl bg-[#061B2B]/65 border border-[#75E6DA]/12 p-3 space-y-1">
                      <p className="text-[11px] font-semibold text-[#75E6DA]">Why this warning fired</p>
                      <p className="text-xs text-[#F3FAFA]/90 leading-relaxed">{alert.explanation}</p>
                      <p className="text-[11px] font-mono text-[#75E6DA]/75 pt-0.5">{alert.trendSummary}</p>
                    </div>

                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold text-[#27D6C5]">Recommended Safe Actions</p>
                      <ul className="space-y-1 text-xs text-[#F3FAFA]/85">
                        {alert.recommendedActions.map((act, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="text-[#27D6C5] font-mono">•</span>
                            <span>{act}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-1 flex flex-wrap items-center gap-4 text-xs">
                      <Link
                        to="/app/what-if-lab"
                        className="text-[#27D6C5] hover:text-[#75E6DA] inline-flex items-center gap-1 font-medium"
                      >
                        <FlaskConical className="w-3.5 h-3.5" />
                        Simulate Corrective Water Change
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                      <Link
                        to="/app/digital-twin"
                        className="text-[#75E6DA] hover:text-[#F3FAFA] inline-flex items-center gap-1"
                      >
                        Inspect in 3D Digital Twin →
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Trend Chart with Safe Zone + AI Risk Briefing */}
        <div className="xl:col-span-5 space-y-5">
          <div className="ocean-panel rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs text-[#75E6DA]">Historical Trend & Safe Envelope</p>
                <h2 className="font-display text-base font-semibold text-[#F3FAFA]">
                  {activeRange.label} ({activeRange.min}–{activeRange.max} {activeRange.unit})
                </h2>
              </div>
              <select
                aria-label="Select parameter chart"
                value={selectedParam}
                onChange={(e) => setSelectedParam(e.target.value as WaterParameterKey)}
                className="px-2.5 py-1.5 rounded-lg bg-[#061B2B] border border-[#75E6DA]/25 text-xs text-[#F3FAFA]"
              >
                {report.parameterTrends.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            {chartData.length >= 2 ? (
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid stroke="rgba(117,230,218,0.1)" strokeDasharray="3 3" />
                    <XAxis dataKey="date" stroke="#75E6DA" fontSize={11} />
                    <YAxis stroke="#75E6DA" fontSize={11} domain={['auto', 'auto']} />
                    <ReferenceArea
                      y1={activeRange.min}
                      y2={activeRange.max}
                      fill="#27D6C5"
                      fillOpacity={0.1}
                    />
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
                      name={`${activeRange.label} (${activeRange.unit})`}
                      stroke="#27D6C5"
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: '#27D6C5' }}
                      connectNulls
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-52 flex items-center justify-center rounded-xl bg-[#061B2B]/60 border border-[#75E6DA]/10 p-4 text-center text-xs text-[#75E6DA]/80">
                At least 2 recorded tests are needed to render trend comparison charts.
              </div>
            )}
          </div>

          {/* AI Briefing Panel */}
          <div className="ocean-panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BrainCircuit className="w-4 h-4 text-[#27D6C5]" />
                <h2 className="font-display text-base font-semibold text-[#F3FAFA]">
                  AI Risk Briefing
                </h2>
              </div>
              <Link to="/app/copilot" className="text-xs text-[#75E6DA] hover:text-[#27D6C5]">
                Open Full Copilot →
              </Link>
            </div>

            {latestAiReply ? (
              <div className="rounded-xl bg-[#061B2B]/70 border border-[#75E6DA]/15 p-3.5 text-xs text-[#F3FAFA]/90 whitespace-pre-wrap leading-relaxed max-h-64 overflow-y-auto">
                {latestAiReply.content}
              </div>
            ) : (
              <p className="text-xs text-[#75E6DA]/80 leading-relaxed">
                Click &ldquo;Generate AI Risk Briefing&rdquo; above to synthesize an aquarium-specific summary across your logged water history and warnings.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Parameter Velocity Matrix */}
      <div className="ocean-panel rounded-2xl p-5 space-y-4">
        <h2 className="font-display text-lg font-semibold text-[#F3FAFA]">
          Parameter Drift Velocity & Data Availability Matrix
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-[#75E6DA]/15 text-[#75E6DA]/80 text-left">
                <th className="py-2 pr-3 font-medium">Parameter</th>
                <th className="py-2 pr-3 font-medium">Samples</th>
                <th className="py-2 pr-3 font-medium">Latest</th>
                <th className="py-2 pr-3 font-medium">Previous</th>
                <th className="py-2 pr-3 font-medium">Step Delta</th>
                <th className="py-2 pr-3 font-medium">Weekly Slope</th>
                <th className="py-2 pr-3 font-medium">Direction</th>
                <th className="py-2 font-medium">Confidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#75E6DA]/10">
              {report.parameterTrends.map((row) => (
                <tr
                  key={row.key}
                  onClick={() => setSelectedParam(row.key)}
                  className="cursor-pointer hover:bg-white/[0.03] transition-colors"
                >
                  <td className="py-2.5 pr-3 font-medium text-[#F3FAFA]">{row.label}</td>
                  <td className="py-2.5 pr-3 font-mono tabular-nums text-[#75E6DA]">{row.sampleCount}</td>
                  <td className="py-2.5 pr-3 font-mono tabular-nums text-[#F3FAFA]">
                    {row.latestValue !== null ? `${row.latestValue} ${row.unit}` : '—'}
                  </td>
                  <td className="py-2.5 pr-3 font-mono tabular-nums text-[#75E6DA]/75">
                    {row.previousValue !== null ? `${row.previousValue} ${row.unit}` : '—'}
                  </td>
                  <td className="py-2.5 pr-3 font-mono tabular-nums text-[#75E6DA]">
                    {row.deltaFromPrevious !== null
                      ? `${row.deltaFromPrevious > 0 ? '+' : ''}${row.deltaFromPrevious}`
                      : '—'}
                  </td>
                  <td className="py-2.5 pr-3 font-mono tabular-nums text-[#27D6C5]">
                    {row.weeklySlope !== null
                      ? `${row.weeklySlope > 0 ? '+' : ''}${row.weeklySlope}/wk`
                      : 'Requires >= 3'}
                  </td>
                  <td className="py-2.5 pr-3">
                    <span className="inline-flex items-center gap-1 capitalize text-[#F3FAFA]/90">
                      {row.direction === 'rising' && <TrendingUp className="w-3.5 h-3.5 text-[#FF927E]" />}
                      {row.direction === 'falling' && <TrendingDown className="w-3.5 h-3.5 text-[#75E6DA]" />}
                      {row.direction.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="py-2.5 capitalize text-[#75E6DA]">{row.confidence}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
