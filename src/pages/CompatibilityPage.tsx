import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, HelpCircle } from 'lucide-react';
import { evaluateSpeciesCompatibility, SPECIES_DATABASE } from '../data/speciesDatabase';

export function CompatibilityPage() {
  const [speciesAId, setSpeciesAId] = useState(SPECIES_DATABASE[0].id);
  const [speciesBId, setSpeciesBId] = useState(SPECIES_DATABASE[3].id); // Clownfish vs Flame Angel by default
  const [customSpeciesQuery, setCustomSpeciesQuery] = useState('');

  const speciesA = SPECIES_DATABASE.find((s) => s.id === speciesAId) ?? SPECIES_DATABASE[0];
  const speciesB = SPECIES_DATABASE.find((s) => s.id === speciesBId) ?? SPECIES_DATABASE[1];

  const comparison = useMemo(() => {
    if (customSpeciesQuery.trim()) {
      return null;
    }
    return evaluateSpeciesCompatibility(speciesA, speciesB);
  }, [speciesA, speciesB, customSpeciesQuery]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs text-[#75E6DA]">Species Compatibility Matrix</p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F3FAFA]">
          Habitat, Water Chemistry & Aggression Checker
        </h1>
        <p className="text-sm text-[#F3FAFA]/72 mt-1 max-w-2xl">
          Compare temperature, salinity, pH, reef safety, habitat zones, and documented conflicts before introducing new
          inhabitants.
        </p>
      </div>

      {/* Selector Row */}
      <div className="ocean-panel rounded-xl p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs text-[#75E6DA] mb-1.5">Species A</label>
            <select
              value={speciesAId}
              onChange={(e) => {
                setSpeciesAId(e.target.value);
                setCustomSpeciesQuery('');
              }}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
            >
              {SPECIES_DATABASE.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.common_name} ({s.scientific_name}) — {s.water_type}
                </option>
              ))}
            </select>
            <p className="text-xs text-[#F3FAFA]/65 mt-2 font-mono tabular-nums">
              {speciesA.temp_min_c}–{speciesA.temp_max_c}°C · pH {speciesA.ph_min}–{speciesA.ph_max} · Min{' '}
              {speciesA.min_tank_liters} L · {speciesA.temperament}
            </p>
          </div>

          <div>
            <label className="block text-xs text-[#75E6DA] mb-1.5">Species B</label>
            <select
              value={speciesBId}
              onChange={(e) => {
                setSpeciesBId(e.target.value);
                setCustomSpeciesQuery('');
              }}
              className="w-full px-3.5 py-2.5 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
            >
              {SPECIES_DATABASE.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.common_name} ({s.scientific_name}) — {s.water_type}
                </option>
              ))}
            </select>
            <p className="text-xs text-[#F3FAFA]/65 mt-2 font-mono tabular-nums">
              {speciesB.temp_min_c}–{speciesB.temp_max_c}°C · pH {speciesB.ph_min}–{speciesB.ph_max} · Min{' '}
              {speciesB.min_tank_liters} L · {speciesB.temperament}
            </p>
          </div>
        </div>

        {/* Unlisted Species Check (Demonstrates Insufficient Information Guardrail) */}
        <div className="pt-4 border-t border-[#75E6DA]/12 flex flex-col sm:flex-row sm:items-center gap-3">
          <label className="text-xs text-[#75E6DA]/80 shrink-0">
            Test unlisted species name:
          </label>
          <input
            type="text"
            value={customSpeciesQuery}
            onChange={(e) => setCustomSpeciesQuery(e.target.value)}
            placeholder="Type an uncataloged species to verify Insufficient Information handling..."
            className="flex-1 px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/18 text-xs text-[#F3FAFA]"
          />
          {customSpeciesQuery && (
            <button
              type="button"
              onClick={() => setCustomSpeciesQuery('')}
              className="text-xs text-[#27D6C5] hover:underline shrink-0"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Verdict Output */}
      {!comparison ? (
        <div className="ocean-panel rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2.5 text-[#75E6DA]">
            <HelpCircle className="w-5 h-5" />
            <h2 className="font-display text-lg font-semibold">Insufficient Information</h2>
          </div>
          <p className="text-sm text-[#F3FAFA]/80 leading-relaxed">
            &ldquo;{customSpeciesQuery}&rdquo; does not have verified parameter and temperament records in the current
            species reference database. AquaTrack refuses to guess compatibility without verified environmental and
            behavioral data. Verify temperature, salinity, adult size, and diet via FishBase or SeriouslyFish before
            introducing.
          </p>
        </div>
      ) : (
        <div className="ocean-panel rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#75E6DA]/12">
            <div className="flex items-center gap-3">
              {comparison.verdict === 'compatible' ? (
                <CheckCircle2 className="w-6 h-6 text-[#27D6C5] shrink-0" />
              ) : (
                <AlertTriangle className="w-6 h-6 text-[#FF927E] shrink-0" />
              )}
              <div>
                <h2 className="font-display text-xl font-bold text-[#F3FAFA]">
                  {comparison.verdict === 'compatible' ? 'Compatible' : 'Potential Conflict'}
                </h2>
                <p className="text-xs text-[#75E6DA]/80">
                  {comparison.speciesA.common_name} compared with {comparison.speciesB.common_name}
                </p>
              </div>
            </div>
            <p className="text-xs text-[#F3FAFA]/65">
              Sources: {comparison.sources.join(' · ')}
            </p>
          </div>

          <div className="divide-y divide-[#75E6DA]/10">
            {comparison.reasons.map((r) => (
              <div key={r.factor} className="py-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div className="sm:w-56 shrink-0">
                  <p className="text-sm font-medium text-[#F3FAFA]">{r.factor}</p>
                  <p
                    className={`text-xs font-medium mt-0.5 ${
                      r.status === 'pass'
                        ? 'text-[#27D6C5]'
                        : r.status === 'warning'
                        ? 'text-[#FF927E]'
                        : 'text-red-400'
                    }`}
                  >
                    {r.status === 'pass' ? 'Compatible' : r.status === 'warning' ? 'Caution' : 'Conflict'}
                  </p>
                </div>
                <p className="text-sm text-[#F3FAFA]/80 leading-relaxed flex-1">{r.detail}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
