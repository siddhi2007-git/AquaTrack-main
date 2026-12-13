import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Bot, CalendarClock, Droplets } from 'lucide-react';
import { useAquaTrack } from '../context/AquaTrackContext';
import { AquariumScene3D } from '../components/three/AquariumScene3D';
import {
  evaluateParameterStatus,
  getPrimaryParametersForCategory,
  PARAMETER_RANGES_BY_CATEGORY,
} from '../data/waterChemistry';

export function AquariumDetailPage() {
  const { id } = useParams<{ id: string }>();
  const {
    aquariums,
    setSelectedAquariumId,
    waterTests,
    livestock,
    maintenanceTasks,
    maintenanceHistory,
    equipment,
  } = useAquaTrack();
  const [viewMode, setViewMode] = useState<'3d' | 'photo'>('3d');

  const tank = aquariums.find((a) => a.id === id) ?? aquariums[0];

  useEffect(() => {
    if (tank) setSelectedAquariumId(tank.id);
  }, [tank, setSelectedAquariumId]);

  if (!tank) {
    return (
      <div className="ocean-panel rounded-xl p-8 text-center">
        <p className="text-sm text-[#F3FAFA]/75">Aquarium not found.</p>
        <Link to="/app/aquariums" className="text-xs text-[#27D6C5] underline mt-2 inline-block">
          Return to Aquariums
        </Link>
      </div>
    );
  }

  const tankTests = waterTests
    .filter((w) => w.aquarium_id === tank.id)
    .sort((a, b) => new Date(b.tested_at).getTime() - new Date(a.tested_at).getTime());
  const latest = tankTests[0] ?? null;
  const tankLivestock = livestock.filter((l) => l.aquarium_id === tank.id);
  const tankTasks = maintenanceTasks.filter((t) => t.aquarium_id === tank.id);
  const tankHistory = maintenanceHistory.filter((h) => h.aquarium_id === tank.id);
  const tankEquipment = equipment.filter((e) => e.aquarium_id === tank.id);

  const paramKeys = getPrimaryParametersForCategory(tank.category);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <Link
            to="/app/aquariums"
            className="inline-flex items-center gap-1.5 text-xs text-[#75E6DA] hover:text-[#F3FAFA] mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            All Aquariums
          </Link>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F3FAFA]">{tank.name}</h1>
          <p className="text-xs text-[#75E6DA]/85 mt-1 font-mono tabular-nums">
            {tank.category.toUpperCase()} · {tank.volume_liters} L ({(tank.volume_liters * 0.264172).toFixed(1)} gal) ·{' '}
            {tank.length_cm}×{tank.width_cm}×{tank.height_cm} cm · Setup {tank.setup_date}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-lg bg-[#092D42] border border-[#75E6DA]/15">
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                viewMode === '3d' ? 'bg-[#27D6C5] text-[#061B2B]' : 'text-[#F3FAFA]/75'
              }`}
            >
              3D Visualization
            </button>
            <button
              type="button"
              onClick={() => setViewMode('photo')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                viewMode === 'photo' ? 'bg-[#27D6C5] text-[#061B2B]' : 'text-[#F3FAFA]/75'
              }`}
            >
              Tank Photo
            </button>
          </div>
          <Link
            to="/app/water-quality"
            className="px-3.5 py-2 rounded-lg bg-[#27D6C5] text-[#061B2B] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Droplets className="w-3.5 h-3.5" />
            Add Test
          </Link>
          <Link
            to="/app/copilot"
            className="px-3.5 py-2 rounded-lg border border-[#75E6DA]/25 text-xs font-medium text-[#F3FAFA] hover:bg-[#092D42] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Bot className="w-3.5 h-3.5 text-[#27D6C5]" />
            Ask Copilot
          </Link>
        </div>
      </div>

      {/* Full Aquarium 3D or Photo View */}
      {viewMode === '3d' ? (
        <AquariumScene3D category={tank.category} tankName={tank.name} heightClass="h-[460px]" />
      ) : (
        <div className="relative h-[460px] rounded-xl overflow-hidden border border-[#75E6DA]/15 bg-[#061B2B]">
          <img
            src={tank.photo_url}
            alt={tank.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      )}

      {/* Description */}
      <div className="ocean-panel rounded-xl p-5">
        <p className="text-xs text-[#75E6DA] mb-1">Aquarium Overview · {tank.location}</p>
        <p className="text-sm text-[#F3FAFA]/82 leading-relaxed">{tank.description}</p>
      </div>

      {/* Water Parameter Summary */}
      <div className="ocean-panel rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-semibold text-[#F3FAFA]">
            Water Parameter Summary ({tank.category} targets)
          </h2>
          <span className="text-xs font-mono text-[#75E6DA]/75">
            {latest ? `Latest: ${new Date(latest.tested_at).toLocaleDateString()}` : 'No tests logged'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {paramKeys.map((key) => {
            const range = PARAMETER_RANGES_BY_CATEGORY[tank.category][key];
            const val = latest ? latest[key] : null;
            const status = evaluateParameterStatus(key, val, tank.category, latest ?? undefined);
            return (
              <div
                key={key}
                className="rounded-lg bg-[#061B2B]/75 border border-[#75E6DA]/12 p-3.5"
              >
                <p className="text-xs text-[#75E6DA]/80">{range.label}</p>
                <p className="font-mono text-lg font-semibold tabular-nums text-[#F3FAFA] mt-1">
                  {val !== null && val !== undefined ? val : '—'}{' '}
                  <span className="text-xs font-normal text-[#F3FAFA]/60">{range.unit}</span>
                </p>
                <p className="text-[11px] font-mono text-[#F3FAFA]/55 mt-0.5">
                  Ref {range.min}–{range.max}
                </p>
                <p
                  className={`text-[11px] font-medium mt-1 ${
                    status === 'optimal'
                      ? 'text-[#27D6C5]'
                      : status === 'warning'
                      ? 'text-[#FF927E]'
                      : status === 'critical'
                      ? 'text-red-400'
                      : 'text-[#F3FAFA]/45'
                  }`}
                >
                  {status === 'optimal'
                    ? 'In Range'
                    : status === 'warning'
                    ? 'Outside Target'
                    : status === 'critical'
                    ? 'Critical Alert'
                    : 'Not Tested'}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Livestock + Maintenance & Equipment Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="ocean-panel rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-[#F3FAFA]">
              Livestock Inventory ({tankLivestock.length})
            </h2>
            <Link to="/app/livestock" className="text-xs text-[#27D6C5] hover:underline">
              Manage Livestock
            </Link>
          </div>
          {tankLivestock.length === 0 ? (
            <p className="text-xs text-[#F3FAFA]/60">No livestock recorded for this aquarium yet.</p>
          ) : (
            <div className="divide-y divide-[#75E6DA]/10">
              {tankLivestock.map((item) => (
                <div key={item.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-[#F3FAFA]">
                      {item.common_name}{' '}
                      <span className="text-xs text-[#75E6DA]/70 font-normal">×{item.quantity}</span>
                    </p>
                    <p className="text-xs text-[#F3FAFA]/60 italic">{item.scientific_name}</p>
                  </div>
                  <div className="text-right text-xs text-[#75E6DA]/80">
                    <p>{item.livestock_type}</p>
                    <p className="text-[#F3FAFA]/55">{item.quarantine_status}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="ocean-panel rounded-xl p-6 space-y-5">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-base font-semibold text-[#F3FAFA]">
                Maintenance & Equipment
              </h2>
              <Link to="/app/maintenance" className="text-xs text-[#27D6C5] hover:underline inline-flex items-center gap-1">
                <CalendarClock className="w-3.5 h-3.5" />
                Full Schedule
              </Link>
            </div>
            {tankTasks.length === 0 ? (
              <p className="text-xs text-[#F3FAFA]/60">No scheduled tasks.</p>
            ) : (
              <div className="divide-y divide-[#75E6DA]/10">
                {tankTasks.map((t) => (
                  <div key={t.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <p className="text-sm text-[#F3FAFA] font-medium">{t.title}</p>
                      <p className="text-[#F3FAFA]/60">Due {t.due_date} · {t.recurrence}</p>
                    </div>
                    <span
                      className={
                        t.status === 'overdue'
                          ? 'text-[#FF927E] font-semibold'
                          : t.status === 'completed'
                          ? 'text-[#27D6C5]'
                          : 'text-[#75E6DA]'
                      }
                    >
                      {t.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-[#75E6DA]/10">
            <p className="text-xs text-[#75E6DA] mb-2">
              Installed Equipment ({tankEquipment.length}) · Completed Logs ({tankHistory.length})
            </p>
            <div className="space-y-1.5">
              {tankEquipment.map((eq) => (
                <div key={eq.id} className="flex items-center justify-between text-xs text-[#F3FAFA]/78">
                  <span>{eq.name} ({eq.brand})</span>
                  <span className={eq.status === 'needs_service' ? 'text-[#FF927E]' : 'text-[#27D6C5]'}>
                    {eq.status.replace('_', ' ')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
