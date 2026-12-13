import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  ArrowRight,
  Bot,
  CalendarClock,
  Droplets,
  FlaskConical,
  Orbit,
  Plus,
  QrCode,
  ShieldAlert,
} from 'lucide-react';
import { useAquaTrack } from '../context/AquaTrackContext';
import { AquariumScene3D } from '../components/three/AquariumScene3D';
import {
  evaluateParameterStatus,
  getAlertsForRecord,
  getPrimaryParametersForCategory,
  PARAMETER_RANGES_BY_CATEGORY,
} from '../data/waterChemistry';
import {
  analyzeEarlyWarnings,
  computeAquariumHealthScore,
  deriveTwinConditionState,
} from '../utils/aquariumIntelligence';

export function DashboardPage() {
  const {
    aquariums,
    selectedAquarium,
    setSelectedAquariumId,
    waterTests,
    livestock,
    maintenanceTasks,
    maintenanceHistory,
    equipment,
    journalEntries,
  } = useAquaTrack();

  const tankTests = useMemo(() => {
    if (!selectedAquarium) return [];
    return waterTests
      .filter((w) => w.aquarium_id === selectedAquarium.id)
      .sort((a, b) => new Date(a.tested_at).getTime() - new Date(b.tested_at).getTime());
  }, [waterTests, selectedAquarium]);

  const latestTest = tankTests[tankTests.length - 1] ?? null;
  const alerts = useMemo(
    () => (latestTest && selectedAquarium ? getAlertsForRecord(latestTest, selectedAquarium.category) : []),
    [latestTest, selectedAquarium]
  );

  const tankLivestock = useMemo(
    () => (selectedAquarium ? livestock.filter((l) => l.aquarium_id === selectedAquarium.id) : []),
    [livestock, selectedAquarium]
  );
  const totalSpecimens = tankLivestock.reduce((sum, item) => sum + item.quantity, 0);

  const tankTasks = useMemo(
    () => (selectedAquarium ? maintenanceTasks.filter((t) => t.aquarium_id === selectedAquarium.id) : []),
    [maintenanceTasks, selectedAquarium]
  );
  const tankEquipment = useMemo(
    () => (selectedAquarium ? equipment.filter((e) => e.aquarium_id === selectedAquarium.id) : []),
    [equipment, selectedAquarium]
  );
  const overdueCount = tankTasks.filter((t) => t.status === 'overdue').length;
  const pendingCount = tankTasks.filter((t) => t.status !== 'completed').length;

  const twinHealth = useMemo(() => {
    if (!selectedAquarium) return null;
    return computeAquariumHealthScore(
      selectedAquarium,
      tankTests,
      tankLivestock,
      tankTasks,
      tankEquipment
    );
  }, [selectedAquarium, tankTests, tankLivestock, tankTasks, tankEquipment]);

  const warningReport = useMemo(() => {
    if (!selectedAquarium) return null;
    return analyzeEarlyWarnings(selectedAquarium, tankTests, tankLivestock);
  }, [selectedAquarium, tankTests, tankLivestock]);

  const twinCondition = useMemo(() => {
    if (!selectedAquarium) return undefined;
    return deriveTwinConditionState(selectedAquarium, latestTest, tankEquipment, false);
  }, [selectedAquarium, latestTest, tankEquipment]);

  const chartData = useMemo(
    () =>
      tankTests.map((t) => ({
        date: new Date(t.tested_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        alkalinity: t.alkalinity,
        nitrate: t.nitrate,
        ph: t.ph,
      })),
    [tankTests]
  );

  const recentActivity = useMemo(() => {
    if (!selectedAquarium) return [];
    const items: { id: string; date: string; kind: string; title: string; detail: string }[] = [];
    tankTests.slice(-3).forEach((t) =>
      items.push({
        id: t.id,
        date: t.tested_at,
        kind: 'Water Test',
        title: `Logged chemistry check (pH ${t.ph ?? '—'}, NO₃ ${t.nitrate ?? '—'} ppm)`,
        detail: t.notes || 'Routine parameter check',
      })
    );
    maintenanceHistory
      .filter((m) => m.aquarium_id === selectedAquarium.id)
      .slice(0, 3)
      .forEach((m) =>
        items.push({
          id: m.id,
          date: m.completed_at,
          kind: 'Maintenance',
          title: m.task_title,
          detail: m.notes,
        })
      );
    journalEntries
      .filter((j) => j.aquarium_id === selectedAquarium.id)
      .slice(0, 2)
      .forEach((j) =>
        items.push({
          id: j.id,
          date: j.entry_date,
          kind: 'Journal',
          title: j.title,
          detail: j.content.slice(0, 96) + (j.content.length > 96 ? '...' : ''),
        })
      );
    return items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 6);
  }, [selectedAquarium, tankTests, maintenanceHistory, journalEntries]);

  if (!selectedAquarium) {
    return (
      <div className="ocean-panel rounded-xl p-10 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#F3FAFA]">No aquariums yet</h1>
        <p className="text-sm text-[#F3FAFA]/70">Create your first freshwater, saltwater, or reef aquarium to begin tracking.</p>
        <Link
          to="/app/aquariums"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#27D6C5] text-[#061B2B] text-sm font-semibold"
        >
          <Plus className="w-4 h-4" />
          Add First Aquarium
        </Link>
      </div>
    );
  }

  const primaryParams = getPrimaryParametersForCategory(selectedAquarium.category).slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#75E6DA]">
            {selectedAquarium.category.charAt(0).toUpperCase() + selectedAquarium.category.slice(1)} Aquarium ·{' '}
            {selectedAquarium.volume_liters} L · Setup {selectedAquarium.setup_date}
            {selectedAquarium.is_demo ? ' · Sample Demo Tank' : ''}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F3FAFA] mt-1">
            {selectedAquarium.name}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/app/water-quality"
            className="px-4 py-2 rounded-lg bg-[#27D6C5] text-[#061B2B] text-xs font-semibold hover:bg-[#75E6DA] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Droplets className="w-3.5 h-3.5" />
            Log Water Test
          </Link>
          <Link
            to="/app/copilot"
            className="px-4 py-2 rounded-lg border border-[#75E6DA]/25 text-[#F3FAFA] text-xs font-medium hover:bg-[#092D42] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Bot className="w-3.5 h-3.5 text-[#27D6C5]" />
            Ask AI Copilot
          </Link>
          <Link
            to={`/app/aquariums/${selectedAquarium.id}`}
            className="px-3.5 py-2 rounded-lg text-xs font-medium text-[#75E6DA] hover:text-[#F3FAFA] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            Full Tank View
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Tank Switcher Strip */}
      <div className="flex flex-wrap items-center gap-2">
        {aquariums.map((tank) => (
          <button
            key={tank.id}
            type="button"
            onClick={() => setSelectedAquariumId(tank.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              tank.id === selectedAquarium.id
                ? 'bg-[#087F8C] text-[#F3FAFA]'
                : 'bg-[#092D42]/60 text-[#F3FAFA]/72 border border-[#75E6DA]/12 hover:text-[#F3FAFA]'
            }`}
          >
            {tank.name} · {tank.category}
          </button>
        ))}
      </div>

      {/* Primary Focal Anchor: Interactive 3D Aquarium */}
      <AquariumScene3D
        category={selectedAquarium.category}
        tankName={`${selectedAquarium.name} (${selectedAquarium.volume_liters} L)`}
        heightClass="h-[430px] lg:h-[500px]"
        conditionState={twinCondition}
        livestockItems={tankLivestock}
        equipmentItems={tankEquipment}
      />

      {/* Aquarium Intelligence Platform Quick-Launch Strip */}
      {twinHealth && warningReport && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <Link
            to="/app/digital-twin"
            className="ocean-panel rounded-xl p-4 hover:border-[#27D6C5]/45 transition-colors flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#75E6DA] inline-flex items-center gap-1.5">
                <Orbit className="w-3.5 h-3.5 text-[#27D6C5]" />
                Digital Twin Health
              </span>
              <span className="font-mono tabular-nums text-sm font-bold text-[#27D6C5]">
                {twinHealth.hasRecordedTests ? `${twinHealth.overallScore}/100` : 'N/A'}
              </span>
            </div>
            <p className="text-xs text-[#F3FAFA]/80">
              {twinHealth.grade} · What-If overlay & transparent score breakdown →
            </p>
          </Link>

          <Link
            to="/app/early-warning"
            className="ocean-panel rounded-xl p-4 hover:border-[#27D6C5]/45 transition-colors flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#75E6DA] inline-flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-[#FF927E]" />
                Early Warning AI
              </span>
              <span className="font-mono tabular-nums text-sm font-bold text-[#FF927E]">
                {warningReport.alerts.length} alert(s)
              </span>
            </div>
            <p className="text-xs text-[#F3FAFA]/80">
              Confidence: {warningReport.overallConfidence} · {warningReport.dataPointsCount} tests analyzed →
            </p>
          </Link>

          <Link
            to="/app/what-if-lab"
            className="ocean-panel rounded-xl p-4 hover:border-[#27D6C5]/45 transition-colors flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#75E6DA] inline-flex items-center gap-1.5">
                <FlaskConical className="w-3.5 h-3.5 text-[#27D6C5]" />
                Smart What-If Lab
              </span>
              <span className="font-mono tabular-nums text-xs text-[#27D6C5]">Sandbox</span>
            </div>
            <p className="text-xs text-[#F3FAFA]/80">
              Simulate water changes, mass-balance dilution & formulas →
            </p>
          </Link>

          <Link
            to="/app/passport"
            className="ocean-panel rounded-xl p-4 hover:border-[#27D6C5]/45 transition-colors flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#75E6DA] inline-flex items-center gap-1.5">
                <QrCode className="w-3.5 h-3.5 text-[#27D6C5]" />
                Aquarium Passport
              </span>
              <span className="font-mono text-xs text-[#27D6C5]">QR Ready</span>
            </div>
            <p className="text-xs text-[#F3FAFA]/80">
              Generate read-only public QR identity & privacy toggles →
            </p>
          </Link>
        </div>
      )}

      {/* 4-Column Summary Metrics Row (Clean, Unboxed Internal Hierarchy) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="ocean-panel rounded-xl p-5">
          <p className="text-xs text-[#75E6DA]/78">Active Parameter Alerts</p>
          <p className={`font-mono text-2xl font-semibold tabular-nums mt-1.5 ${alerts.length > 0 ? 'text-[#FF927E]' : 'text-[#27D6C5]'}`}>
            {alerts.length}
          </p>
          <p className="text-xs text-[#F3FAFA]/65 mt-1">
            {alerts.length > 0 ? `${alerts[0].label}: ${alerts[0].value} ${alerts[0].unit}` : 'All logged readings in target'}
          </p>
        </div>

        <div className="ocean-panel rounded-xl p-5">
          <p className="text-xs text-[#75E6DA]/78">Livestock Inhabitants</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#F3FAFA] mt-1.5">{totalSpecimens}</p>
          <p className="text-xs text-[#F3FAFA]/65 mt-1">
            Across {tankLivestock.length} species groups
          </p>
        </div>

        <div className="ocean-panel rounded-xl p-5">
          <p className="text-xs text-[#75E6DA]/78">Maintenance Queue</p>
          <p className={`font-mono text-2xl font-semibold tabular-nums mt-1.5 ${overdueCount > 0 ? 'text-[#FF927E]' : 'text-[#F3FAFA]'}`}>
            {pendingCount}
          </p>
          <p className="text-xs text-[#F3FAFA]/65 mt-1">
            {overdueCount > 0 ? `${overdueCount} overdue task requires attention` : 'All schedules on track'}
          </p>
        </div>

        <div className="ocean-panel rounded-xl p-5">
          <p className="text-xs text-[#75E6DA]/78">Water Tests Logged</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#F3FAFA] mt-1.5">{tankTests.length}</p>
          <p className="text-xs text-[#F3FAFA]/65 mt-1">
            {latestTest ? `Last tested ${new Date(latestTest.tested_at).toLocaleDateString()}` : 'No tests recorded'}
          </p>
        </div>
      </div>

      {/* Water Parameters Snapshot + Trend Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 ocean-panel rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#F3FAFA]">Latest Water Chemistry</h2>
              <p className="text-xs text-[#75E6DA]/75">
                {selectedAquarium.category.toUpperCase()} reference thresholds
              </p>
            </div>
            <Link to="/app/water-quality" className="text-xs text-[#27D6C5] hover:underline">
              Full Log
            </Link>
          </div>

          <div className="divide-y divide-[#75E6DA]/10">
            {primaryParams.map((key) => {
              const range = PARAMETER_RANGES_BY_CATEGORY[selectedAquarium.category][key];
              const val = latestTest ? latestTest[key] : null;
              const status = evaluateParameterStatus(key, val, selectedAquarium.category, latestTest ?? undefined);
              const statusLabel =
                status === 'optimal'
                  ? 'Optimal'
                  : status === 'warning'
                  ? 'Watch'
                  : status === 'critical'
                  ? 'Alert'
                  : 'Missing';
              const statusColor =
                status === 'optimal'
                  ? 'text-[#27D6C5]'
                  : status === 'warning'
                  ? 'text-[#FF927E]'
                  : status === 'critical'
                  ? 'text-red-400'
                  : 'text-[#F3FAFA]/45';

              return (
                <div key={key} className="py-3 flex items-center justify-between gap-4 text-sm">
                  <div>
                    <p className="font-medium text-[#F3FAFA]">{range.label}</p>
                    <p className="text-xs text-[#F3FAFA]/55 font-mono tabular-nums">
                      Target {range.min}–{range.max} {range.unit}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono font-semibold tabular-nums text-[#F3FAFA]">
                      {val !== null && val !== undefined ? `${val} ${range.unit}` : '—'}
                    </p>
                    <p className={`text-xs font-medium ${statusColor}`}>{statusLabel}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 ocean-panel rounded-xl p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#F3FAFA]">
                Historical Chemistry Trend
              </h2>
              <p className="text-xs text-[#75E6DA]/75">
                {selectedAquarium.category === 'freshwater'
                  ? 'Nitrate (ppm) & pH across recorded tests'
                  : 'Alkalinity (dKH) & Nitrate (ppm) across recorded tests'}
              </p>
            </div>
            <Link to="/app/analytics" className="text-xs text-[#27D6C5] hover:underline">
              Analytics Report
            </Link>
          </div>

          <div className="h-[260px] w-full">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 12, left: -10, bottom: 0 }}>
                  <defs>
                    <linearGradient id="dashTeal" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#27D6C5" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#27D6C5" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="dashCoral" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#FF927E" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#FF927E" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(117,230,218,0.1)" />
                  <XAxis dataKey="date" stroke="#75E6DA" tick={{ fontSize: 11 }} />
                  <YAxis stroke="#75E6DA" tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#061B2B',
                      border: '1px solid rgba(117,230,218,0.25)',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey={selectedAquarium.category === 'freshwater' ? 'ph' : 'alkalinity'}
                    name={selectedAquarium.category === 'freshwater' ? 'pH' : 'Alkalinity (dKH)'}
                    stroke="#27D6C5"
                    strokeWidth={2}
                    fill="url(#dashTeal)"
                  />
                  <Area
                    type="monotone"
                    dataKey="nitrate"
                    name="Nitrate (ppm)"
                    stroke="#FF927E"
                    strokeWidth={2}
                    fill="url(#dashCoral)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-[#F3FAFA]/60">
                Log at least one water test to populate historical charts.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Activity Timeline */}
      <div className="ocean-panel rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-base font-semibold text-[#F3FAFA]">Recent Aquarium Timeline</h2>
          <Link to="/app/maintenance" className="text-xs text-[#27D6C5] hover:underline inline-flex items-center gap-1">
            <CalendarClock className="w-3.5 h-3.5" />
            Manage Schedule
          </Link>
        </div>

        {recentActivity.length === 0 ? (
          <p className="text-xs text-[#F3FAFA]/60 py-4">No activities recorded for this aquarium yet.</p>
        ) : (
          <div className="divide-y divide-[#75E6DA]/10">
            {recentActivity.map((item) => (
              <div key={item.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-[#75E6DA]">
                    <span className="font-medium">{item.kind}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums text-[#F3FAFA]/60">
                      {new Date(item.date).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-[#F3FAFA] mt-0.5 truncate">{item.title}</p>
                  <p className="text-xs text-[#F3FAFA]/65 truncate">{item.detail}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
