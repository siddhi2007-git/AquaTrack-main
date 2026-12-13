import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { AlertTriangle, Plus, Trash2 } from 'lucide-react';
import { useAquaTrack } from '../context/AquaTrackContext';
import {
  evaluateParameterStatus,
  getAlertsForRecord,
  getPrimaryParametersForCategory,
  PARAMETER_RANGES_BY_CATEGORY,
} from '../data/waterChemistry';
import { WaterParameterKey } from '../types/aquatrack';

export function WaterQualityPage() {
  const { selectedAquarium, waterTests, addWaterTest, deleteWaterTest } = useAquaTrack();
  const [showForm, setShowForm] = useState(false);

  const tankTests = useMemo(() => {
    if (!selectedAquarium) return [];
    return waterTests
      .filter((w) => w.aquarium_id === selectedAquarium.id)
      .sort((a, b) => new Date(a.tested_at).getTime() - new Date(b.tested_at).getTime());
  }, [waterTests, selectedAquarium]);

  const latest = tankTests[tankTests.length - 1] ?? null;
  const primaryKeys = selectedAquarium ? getPrimaryParametersForCategory(selectedAquarium.category) : [];

  const [compareA, setCompareA] = useState<WaterParameterKey>('alkalinity');
  const [compareB, setCompareB] = useState<WaterParameterKey>('nitrate');

  // Form fields
  const [testedAt, setTestedAt] = useState(new Date().toISOString().slice(0, 16));
  const [tempUnit, setTempUnit] = useState<'C' | 'F'>('C');
  const [salinityUnit, setSalinityUnit] = useState<'SG' | 'ppt'>('SG');
  const [values, setValues] = useState<Record<WaterParameterKey, string>>({
    ph: '8.2',
    temperature: '25.4',
    ammonia: '0',
    nitrite: '0',
    nitrate: '10.5',
    salinity: '1.0258',
    alkalinity: '8.4',
    calcium: '425',
    magnesium: '1335',
    phosphate: '0.06',
  });
  const [notes, setNotes] = useState('');

  if (!selectedAquarium) return null;

  const alerts = latest ? getAlertsForRecord(latest, selectedAquarium.category) : [];
  const missingParams = latest
    ? primaryKeys.filter((k) => latest[k] === null || latest[k] === undefined)
    : [];

  const chartSeries = tankTests.map((t) => ({
    date: new Date(t.tested_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    [compareA]: t[compareA],
    [compareB]: t[compareB],
  }));

  const parseNum = (s: string) => {
    const trimmed = s.trim();
    if (!trimmed) return null;
    const n = Number(trimmed);
    return Number.isFinite(n) ? n : null;
  };

  const handleAddTest = async (e: React.FormEvent) => {
    e.preventDefault();
    await addWaterTest({
      aquarium_id: selectedAquarium.id,
      tested_at: new Date(testedAt).toISOString(),
      temperature_unit: tempUnit,
      salinity_unit: salinityUnit,
      ph: parseNum(values.ph),
      temperature: parseNum(values.temperature),
      ammonia: parseNum(values.ammonia),
      nitrite: parseNum(values.nitrite),
      nitrate: parseNum(values.nitrate),
      salinity: selectedAquarium.category === 'freshwater' ? null : parseNum(values.salinity),
      alkalinity: parseNum(values.alkalinity),
      calcium: selectedAquarium.category === 'freshwater' ? null : parseNum(values.calcium),
      magnesium: selectedAquarium.category === 'freshwater' ? null : parseNum(values.magnesium),
      phosphate: parseNum(values.phosphate),
      notes: notes.trim(),
    });
    setNotes('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#75E6DA]">
            Water Quality Monitoring · {selectedAquarium.name} ({selectedAquarium.category.toUpperCase()} Ranges)
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F3FAFA]">
            Chemistry Logs & Parameter Trends
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="px-4 py-2.5 rounded-lg bg-[#27D6C5] text-[#061B2B] text-xs font-semibold hover:bg-[#75E6DA] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          {showForm ? 'Close Form' : 'Add Water Test'}
        </button>
      </div>

      {/* Unusual Reading Alerts & Missing Data Indicators */}
      {(alerts.length > 0 || missingParams.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {alerts.length > 0 && (
            <div className="rounded-xl bg-[#FF927E]/10 border border-[#FF927E]/30 p-4 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#FF927E]">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                Unusual Readings Detected ({selectedAquarium.category} thresholds)
              </div>
              {alerts.map((a) => (
                <p key={a.key} className="text-xs text-[#F3FAFA]/85 font-mono tabular-nums">
                  {a.label}: {a.value} {a.unit} (recommended {a.rangeText})
                </p>
              ))}
            </div>
          )}
          {missingParams.length > 0 && (
            <div className="rounded-xl bg-[#092D42] border border-[#75E6DA]/25 p-4 space-y-1.5">
              <p className="text-xs font-semibold text-[#75E6DA]">Missing Data in Latest Test</p>
              <p className="text-xs text-[#F3FAFA]/80">
                Not recorded on {latest ? new Date(latest.tested_at).toLocaleDateString() : ''}:{' '}
                {missingParams.map((k) => PARAMETER_RANGES_BY_CATEGORY[selectedAquarium.category][k].label).join(', ')}.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Add Water Test Form */}
      {showForm && (
        <form onSubmit={handleAddTest} className="ocean-panel rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-display text-lg font-semibold text-[#F3FAFA]">
              Record Water Test — {selectedAquarium.name}
            </h2>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="flex items-center gap-1.5 text-[#75E6DA]">
                Timestamp
                <input
                  type="datetime-local"
                  value={testedAt}
                  onChange={(e) => setTestedAt(e.target.value)}
                  className="px-2.5 py-1.5 rounded-md bg-[#061B2B] border border-[#75E6DA]/20 text-[#F3FAFA]"
                />
              </label>
              <select
                value={tempUnit}
                onChange={(e) => setTempUnit(e.target.value as 'C' | 'F')}
                className="px-2.5 py-1.5 rounded-md bg-[#061B2B] border border-[#75E6DA]/20 text-[#F3FAFA]"
              >
                <option value="C">Temp: °C</option>
                <option value="F">Temp: °F</option>
              </select>
              {selectedAquarium.category !== 'freshwater' && (
                <select
                  value={salinityUnit}
                  onChange={(e) => setSalinityUnit(e.target.value as 'SG' | 'ppt')}
                  className="px-2.5 py-1.5 rounded-md bg-[#061B2B] border border-[#75E6DA]/20 text-[#F3FAFA]"
                >
                  <option value="SG">Salinity: SG</option>
                  <option value="ppt">Salinity: ppt</option>
                </select>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
            {primaryKeys.map((key) => {
              const range = PARAMETER_RANGES_BY_CATEGORY[selectedAquarium.category][key];
              const displayUnit =
                key === 'temperature' ? `°${tempUnit}` : key === 'salinity' ? salinityUnit : range.unit;
              return (
                <div key={key}>
                  <label className="block text-xs text-[#75E6DA] mb-1">
                    {range.label} ({displayUnit})
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={values[key]}
                    onChange={(e) => setValues((prev) => ({ ...prev, [key]: e.target.value }))}
                    placeholder={`${range.min}–${range.max}`}
                    className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm font-mono tabular-nums text-[#F3FAFA]"
                  />
                  <p className="text-[11px] text-[#F3FAFA]/50 mt-0.5 font-mono">
                    Ref {range.min}–{range.max}
                  </p>
                </div>
              );
            })}
          </div>

          <div>
            <label className="block text-xs text-[#75E6DA] mb-1">Test Kit & Observation Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Tested with Hanna checker before weekly water change"
              className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-lg border border-[#75E6DA]/20 text-xs text-[#F3FAFA]/80 hover:bg-white/5"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#27D6C5] text-[#061B2B] text-xs font-semibold hover:bg-[#75E6DA]"
            >
              Save Water Test Record
            </button>
          </div>
        </form>
      )}

      {/* Interactive Dual-Parameter Comparison Chart */}
      <div className="ocean-panel rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="font-display text-base font-semibold text-[#F3FAFA]">Parameter Comparison Chart</h2>
            <p className="text-xs text-[#75E6DA]/75">Overlay any two parameters to correlate water chemistry shifts</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={compareA}
              onChange={(e) => setCompareA(e.target.value as WaterParameterKey)}
              className="px-3 py-1.5 rounded-lg bg-[#061B2B] border border-[#27D6C5]/40 text-[#F3FAFA]"
            >
              {primaryKeys.map((k) => (
                <option key={k} value={k}>
                  Series A: {PARAMETER_RANGES_BY_CATEGORY[selectedAquarium.category][k].label}
                </option>
              ))}
            </select>
            <select
              value={compareB}
              onChange={(e) => setCompareB(e.target.value as WaterParameterKey)}
              className="px-3 py-1.5 rounded-lg bg-[#061B2B] border border-[#FF927E]/40 text-[#F3FAFA]"
            >
              {primaryKeys.map((k) => (
                <option key={k} value={k}>
                  Series B: {PARAMETER_RANGES_BY_CATEGORY[selectedAquarium.category][k].label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="h-[300px] w-full">
          {chartSeries.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartSeries} margin={{ top: 8, right: 16, left: -8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(117,230,218,0.1)" />
                <XAxis dataKey="date" stroke="#75E6DA" tick={{ fontSize: 11 }} />
                <YAxis yAxisId="left" stroke="#27D6C5" tick={{ fontSize: 11 }} />
                <YAxis yAxisId="right" orientation="right" stroke="#FF927E" tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#061B2B',
                    border: '1px solid rgba(117,230,218,0.25)',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  yAxisId="left"
                  type="monotone"
                  dataKey={compareA}
                  name={PARAMETER_RANGES_BY_CATEGORY[selectedAquarium.category][compareA].label}
                  stroke="#27D6C5"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#27D6C5' }}
                  connectNulls
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey={compareB}
                  name={PARAMETER_RANGES_BY_CATEGORY[selectedAquarium.category][compareB].label}
                  stroke="#FF927E"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#FF927E' }}
                  connectNulls
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-[#F3FAFA]/60">
              No water test records yet for this aquarium.
            </div>
          )}
        </div>
      </div>

      {/* Testing History Table */}
      <div className="ocean-panel rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#75E6DA]/12 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-[#F3FAFA]">Testing History ({tankTests.length})</h2>
          <span className="text-xs text-[#75E6DA]/70">Category-validated readings</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#061B2B]/60 text-[#75E6DA]/80 border-b border-[#75E6DA]/10">
              <tr>
                <th className="py-3 px-4 font-medium">Date</th>
                {primaryKeys.map((k) => (
                  <th key={k} className="py-3 px-3 font-medium text-right whitespace-nowrap">
                    {PARAMETER_RANGES_BY_CATEGORY[selectedAquarium.category][k].label.split(' ')[0]}
                  </th>
                ))}
                <th className="py-3 px-4 font-medium">Notes</th>
                <th className="py-3 px-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#75E6DA]/10">
              {[...tankTests].reverse().map((row) => (
                <tr key={row.id} className="hover:bg-white/[0.02]">
                  <td className="py-3 px-4 font-mono tabular-nums text-[#F3FAFA] whitespace-nowrap">
                    {new Date(row.tested_at).toLocaleDateString()}
                  </td>
                  {primaryKeys.map((k) => {
                    const val = row[k];
                    const status = evaluateParameterStatus(k, val, selectedAquarium.category, row);
                    return (
                      <td
                        key={k}
                        className={`py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap ${
                          status === 'critical'
                            ? 'text-red-400 font-semibold'
                            : status === 'warning'
                            ? 'text-[#FF927E] font-medium'
                            : status === 'missing'
                            ? 'text-[#F3FAFA]/35'
                            : 'text-[#F3FAFA]/90'
                        }`}
                      >
                        {val !== null && val !== undefined ? val : '—'}
                      </td>
                    );
                  })}
                  <td className="py-3 px-4 text-[#F3FAFA]/70 max-w-xs truncate">{row.notes || '—'}</td>
                  <td className="py-3 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => deleteWaterTest(row.id)}
                      className="p-1.5 rounded text-[#75E6DA]/70 hover:text-[#FF927E]"
                      aria-label="Delete water test"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
