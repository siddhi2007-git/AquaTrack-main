import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Download, Printer } from 'lucide-react';
import { useAquaTrack } from '../context/AquaTrackContext';
import { getAlertsForRecord } from '../data/waterChemistry';

function escapeCsvCell(val: unknown): string {
  const s = val === null || val === undefined ? '' : String(val);
  if (/[",\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function AnalyticsPage() {
  const {
    selectedAquarium,
    waterTests,
    maintenanceTasks,
    maintenanceHistory,
    expenses,
    journalEntries,
  } = useAquaTrack();

  const tankTests = useMemo(() => {
    if (!selectedAquarium) return [];
    return waterTests
      .filter((w) => w.aquarium_id === selectedAquarium.id)
      .sort((a, b) => new Date(a.tested_at).getTime() - new Date(b.tested_at).getTime());
  }, [waterTests, selectedAquarium]);

  const tankTasks = useMemo(
    () => (selectedAquarium ? maintenanceTasks.filter((t) => t.aquarium_id === selectedAquarium.id) : []),
    [maintenanceTasks, selectedAquarium]
  );

  const tankHistory = useMemo(
    () => (selectedAquarium ? maintenanceHistory.filter((h) => h.aquarium_id === selectedAquarium.id) : []),
    [maintenanceHistory, selectedAquarium]
  );

  const tankExpenses = useMemo(
    () => (selectedAquarium ? expenses.filter((e) => e.aquarium_id === selectedAquarium.id) : []),
    [expenses, selectedAquarium]
  );

  const tankJournal = useMemo(
    () => (selectedAquarium ? journalEntries.filter((j) => j.aquarium_id === selectedAquarium.id) : []),
    [journalEntries, selectedAquarium]
  );

  if (!selectedAquarium) return null;

  const totalAlertsAcrossHistory = tankTests.reduce(
    (sum, r) => sum + getAlertsForRecord(r, selectedAquarium.category).length,
    0
  );
  const completedTasksCount = tankHistory.length;
  const overdueTasksCount = tankTasks.filter((t) => t.status === 'overdue').length;
  const totalTankSpend = tankExpenses.reduce((sum, e) => sum + e.amount, 0);

  const chartData = tankTests.map((t) => ({
    date: new Date(t.tested_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    ph: t.ph,
    nitrate: t.nitrate,
    alkalinity: t.alkalinity,
  }));

  const exportCsv = () => {
    const headers = [
      'Date',
      'Aquarium',
      'Category',
      'pH',
      'Temp',
      'Ammonia',
      'Nitrite',
      'Nitrate',
      'Salinity',
      'Alkalinity',
      'Calcium',
      'Magnesium',
      'Phosphate',
      'Notes',
    ];
    const rows = tankTests.map((r) => [
      r.tested_at,
      selectedAquarium.name,
      selectedAquarium.category,
      r.ph,
      r.temperature,
      r.ammonia,
      r.nitrite,
      r.nitrate,
      r.salinity,
      r.alkalinity,
      r.calcium,
      r.magnesium,
      r.phosphate,
      r.notes,
    ]);
    const csv = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aquatrack-${selectedAquarium.name.toLowerCase().replace(/\s+/g, '-')}-water-tests.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#75E6DA]">Analytics & Reports · {selectedAquarium.name}</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F3FAFA]">
            Aquarium Performance & Exportable Reports
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={exportCsv}
            className="px-4 py-2 rounded-lg border border-[#75E6DA]/25 text-xs font-medium text-[#F3FAFA] hover:bg-[#092D42] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5 text-[#27D6C5]" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-lg bg-[#27D6C5] text-[#061B2B] text-xs font-semibold hover:bg-[#75E6DA] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            Export PDF Report
          </button>
        </div>
      </div>

      {/* Real Recorded Statistics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="ocean-panel rounded-xl p-5">
          <p className="text-xs text-[#75E6DA]/80">Logged Water Tests</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#F3FAFA] mt-1">{tankTests.length}</p>
          <p className="text-xs text-[#F3FAFA]/60 mt-1">{totalAlertsAcrossHistory} historical range alerts</p>
        </div>
        <div className="ocean-panel rounded-xl p-5">
          <p className="text-xs text-[#75E6DA]/80">Maintenance Completions</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#27D6C5] mt-1">{completedTasksCount}</p>
          <p className="text-xs text-[#F3FAFA]/60 mt-1">{overdueTasksCount} currently overdue</p>
        </div>
        <div className="ocean-panel rounded-xl p-5">
          <p className="text-xs text-[#75E6DA]/80">Recorded Tank Spend</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#F3FAFA] mt-1">
            ${totalTankSpend.toFixed(2)}
          </p>
          <p className="text-xs text-[#F3FAFA]/60 mt-1">{tankExpenses.length} tracked receipts</p>
        </div>
        <div className="ocean-panel rounded-xl p-5">
          <p className="text-xs text-[#75E6DA]/80">Journal Observations</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#F3FAFA] mt-1">{tankJournal.length}</p>
          <p className="text-xs text-[#F3FAFA]/60 mt-1">Documented milestones</p>
        </div>
      </div>

      {/* Parameter Stability Chart */}
      <div className="ocean-panel rounded-xl p-6">
        <h2 className="font-display text-base font-semibold text-[#F3FAFA] mb-1">
          Multi-Test Nitrate & Alkalinity Trend
        </h2>
        <p className="text-xs text-[#75E6DA]/75 mb-4">
          Derived directly from your recorded test entries for {selectedAquarium.name}
        </p>
        <div className="h-[280px] w-full">
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 16, left: -8, bottom: 0 }}>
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
                <Area type="monotone" dataKey="nitrate" name="Nitrate (ppm)" stroke="#FF927E" fill="#FF927E" fillOpacity={0.18} />
                <Area type="monotone" dataKey="alkalinity" name="Alkalinity (dKH)" stroke="#27D6C5" fill="#27D6C5" fillOpacity={0.2} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-[#F3FAFA]/60">
              No historical test records to chart yet.
            </div>
          )}
        </div>
      </div>

      {/* Monthly Executive Summary */}
      <div className="ocean-panel rounded-xl p-6 space-y-3">
        <h2 className="font-display text-base font-semibold text-[#F3FAFA]">Monthly Aquarium Summary</h2>
        <p className="text-sm text-[#F3FAFA]/80 leading-relaxed">
          {selectedAquarium.name} ({selectedAquarium.category}, {selectedAquarium.volume_liters} L) currently has{' '}
          {tankTests.length} logged chemistry tests, {completedTasksCount} completed maintenance events, and $
          {totalTankSpend.toFixed(2)} in documented expenses. Use the Export CSV button for spreadsheet analysis or
          Export PDF Report to save a print-formatted summary.
        </p>
      </div>
    </div>
  );
}
