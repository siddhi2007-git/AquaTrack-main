import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Cpu,
  Fish,
  Lock,
  Ruler,
  ShieldCheck,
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
import { PublicPassportPayload } from '../types/aquatrack';

export function PublicPassportPage() {
  const { token = '' } = useParams<{ token: string }>();
  const { getPublicPassportSnapshot } = useAquaTrack();
  const [loading, setLoading] = useState(true);
  const [passport, setPassport] = useState<PublicPassportPayload | null>(null);
  const [visualMode, setVisualMode] = useState<'3d' | 'photo'>('3d');

  useEffect(() => {
    let active = true;
    setLoading(true);
    getPublicPassportSnapshot(token)
      .then((res) => {
        if (!active) return;
        setPassport(res.ok && res.data ? res.data : null);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setPassport(null);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, getPublicPassportSnapshot]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#061B2B] flex flex-col items-center justify-center p-6 text-[#F3FAFA]">
        <div className="w-10 h-10 rounded-full border-2 border-[#27D6C5]/30 border-t-[#27D6C5] animate-spin mb-3" />
        <p className="text-sm text-[#75E6DA]">Verifying Aquarium Passport...</p>
      </div>
    );
  }

  if (!passport) {
    return (
      <div className="min-h-screen bg-[#061B2B] flex items-center justify-center p-6">
        <div className="max-w-md w-full ocean-panel rounded-2xl p-8 text-center space-y-4">
          <Lock className="w-10 h-10 text-[#FF927E] mx-auto" />
          <h1 className="font-display text-2xl font-bold text-[#F3FAFA]">
            Aquarium Passport Unavailable
          </h1>
          <p className="text-sm text-[#75E6DA]/80 leading-relaxed">
            This Aquarium Passport link is either set to private by its owner or the share token has been rotated.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#27D6C5] text-[#061B2B] text-xs font-semibold"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Return to AquaTrack
          </Link>
        </div>
      </div>
    );
  }

  const { aquarium, health, privacy, water_tests, livestock, maintenance_history, equipment } =
    passport;
  const chartData = water_tests.map((t) => ({
    date: new Date(t.tested_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    nitrate: t.nitrate,
    alkalinity: t.alkalinity,
    ph: t.ph,
  }));

  return (
    <div className="min-h-screen bg-[#061B2B] text-[#F3FAFA]">
      {/* Clean Public Read-Only Top Bar */}
      <header className="border-b border-[#75E6DA]/15 bg-[#061B2B]/95 px-5 sm:px-8 py-4">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-[#27D6C5]" />
            <div>
              <p className="text-xs text-[#27D6C5] font-mono">
                AQUARIUM PASSPORT · READ-ONLY PUBLIC PROFILE · {passport.passport_token}
              </p>
              <p className="text-xs text-[#75E6DA]/80">
                Verified specification & husbandry snapshot generated{' '}
                {new Date(passport.generated_at).toLocaleDateString()}
              </p>
            </div>
          </div>

          <Link
            to="/"
            className="px-3.5 py-2 rounded-lg bg-[#092D42] border border-[#75E6DA]/25 text-xs font-medium text-[#75E6DA] hover:text-[#F3FAFA]"
          >
            AquaTrack Platform
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-8">
        {/* Hero Profile + Health Score */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs text-[#75E6DA]">
                  {aquarium.category.toUpperCase()} · {aquarium.volume_liters} L · Established{' '}
                  {aquarium.setup_date}
                  {aquarium.owner_display_name ? ` · Steward: ${aquarium.owner_display_name}` : ''}
                  {aquarium.location ? ` · ${aquarium.location}` : ''}
                </p>
                <h1 className="font-display text-3xl font-bold text-[#F3FAFA] mt-1">
                  {aquarium.name}
                </h1>
              </div>

              <div className="inline-flex rounded-lg bg-[#092D42] border border-[#75E6DA]/20 p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setVisualMode('3d')}
                  className={`px-3 py-1 rounded-md ${
                    visualMode === '3d' ? 'bg-[#27D6C5] text-[#061B2B] font-semibold' : 'text-[#75E6DA]'
                  }`}
                >
                  3D Twin
                </button>
                <button
                  type="button"
                  onClick={() => setVisualMode('photo')}
                  className={`px-3 py-1 rounded-md ${
                    visualMode === 'photo' ? 'bg-[#27D6C5] text-[#061B2B] font-semibold' : 'text-[#75E6DA]'
                  }`}
                >
                  Photo
                </button>
              </div>
            </div>

            {visualMode === '3d' ? (
              <AquariumScene3D
                category={aquarium.category}
                tankName={aquarium.name}
                heightClass="h-[380px]"
                livestockItems={privacy.show_livestock ? livestock : undefined}
                equipmentItems={privacy.show_equipment ? equipment : undefined}
              />
            ) : (
              <div className="h-[380px] rounded-xl overflow-hidden border border-[#75E6DA]/15 bg-[#092D42]">
                <img
                  src={aquarium.photo_url}
                  alt={aquarium.name}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <p className="text-sm text-[#F3FAFA]/85 leading-relaxed">{aquarium.description}</p>
          </div>

          <div className="lg:col-span-5 space-y-4">
            {/* Specifications Card */}
            <div className="ocean-panel rounded-2xl p-5 space-y-3">
              <h2 className="font-display text-base font-semibold text-[#F3FAFA] flex items-center gap-2">
                <Ruler className="w-4 h-4 text-[#27D6C5]" />
                Tank Specifications
              </h2>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-[#061B2B]/65 p-3">
                  <p className="text-[#75E6DA]/75">Dimensions</p>
                  <p className="font-mono tabular-nums text-[#F3FAFA] font-semibold mt-0.5">
                    {aquarium.length_cm} × {aquarium.width_cm} × {aquarium.height_cm} cm
                  </p>
                </div>
                <div className="rounded-xl bg-[#061B2B]/65 p-3">
                  <p className="text-[#75E6DA]/75">Volume</p>
                  <p className="font-mono tabular-nums text-[#27D6C5] font-semibold mt-0.5">
                    {aquarium.volume_liters} L ({(aquarium.volume_liters * 0.264172).toFixed(1)} gal)
                  </p>
                </div>
                <div className="rounded-xl bg-[#061B2B]/65 p-3">
                  <p className="text-[#75E6DA]/75">Biome Category</p>
                  <p className="text-[#F3FAFA] font-semibold capitalize mt-0.5">{aquarium.category}</p>
                </div>
                <div className="rounded-xl bg-[#061B2B]/65 p-3">
                  <p className="text-[#75E6DA]/75">Established</p>
                  <p className="font-mono tabular-nums text-[#F3FAFA] font-semibold mt-0.5">
                    {aquarium.setup_date}
                  </p>
                </div>
              </div>
            </div>

            {/* Verified Health Summary */}
            <div className="ocean-panel rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-[#F3FAFA]">
                  Verified Health Index
                </h2>
                <span className="font-mono tabular-nums text-xl font-bold text-[#27D6C5]">
                  {health.hasRecordedTests ? `${health.overallScore}/100` : 'Insufficient Data'}
                </span>
              </div>
              <p className="text-xs text-[#F3FAFA]/80 leading-relaxed">{health.summary}</p>
              <div className="space-y-2 pt-1">
                {health.factors.map((f) => (
                  <div key={f.key} className="flex items-center justify-between text-xs">
                    <span className="text-[#75E6DA]/85">{f.label}</span>
                    <span className="font-mono tabular-nums text-[#F3FAFA]">
                      {f.score}/{f.maxScore}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Privacy-Gated Sections */}
        {privacy.show_water_history && (
          <section className="ocean-panel rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-[#F3FAFA] flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#27D6C5]" />
                Water-Quality History ({water_tests.length} test(s))
              </h2>
            </div>

            {chartData.length >= 2 && (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid stroke="rgba(117,230,218,0.1)" strokeDasharray="3 3" />
                    <XAxis dataKey="date" stroke="#75E6DA" fontSize={11} />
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
                    <Line type="monotone" dataKey="nitrate" name="Nitrate (ppm)" stroke="#27D6C5" strokeWidth={2} connectNulls />
                    <Line type="monotone" dataKey="alkalinity" name="Alkalinity (dKH)" stroke="#FF927E" strokeWidth={2} connectNulls />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}

            {water_tests.length === 0 ? (
              <p className="text-xs text-[#75E6DA]/75">No water tests logged yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#75E6DA]/15 text-[#75E6DA]/80 text-left">
                      <th className="py-2 pr-3 font-medium">Date</th>
                      <th className="py-2 pr-3 font-medium">pH</th>
                      <th className="py-2 pr-3 font-medium">Temp</th>
                      <th className="py-2 pr-3 font-medium">NH₃</th>
                      <th className="py-2 pr-3 font-medium">NO₂</th>
                      <th className="py-2 pr-3 font-medium">NO₃</th>
                      <th className="py-2 pr-3 font-medium">Alk</th>
                      <th className="py-2 font-medium">PO₄</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#75E6DA]/10">
                    {[...water_tests].reverse().slice(0, 8).map((t) => (
                      <tr key={t.id}>
                        <td className="py-2 pr-3 font-mono text-[#75E6DA]">
                          {new Date(t.tested_at).toLocaleDateString()}
                        </td>
                        <td className="py-2 pr-3 font-mono tabular-nums">{t.ph ?? '—'}</td>
                        <td className="py-2 pr-3 font-mono tabular-nums">
                          {t.temperature !== null ? `${t.temperature}°${t.temperature_unit}` : '—'}
                        </td>
                        <td className="py-2 pr-3 font-mono tabular-nums">{t.ammonia ?? '—'}</td>
                        <td className="py-2 pr-3 font-mono tabular-nums">{t.nitrite ?? '—'}</td>
                        <td className="py-2 pr-3 font-mono tabular-nums">{t.nitrate ?? '—'}</td>
                        <td className="py-2 pr-3 font-mono tabular-nums">{t.alkalinity ?? '—'}</td>
                        <td className="py-2 font-mono tabular-nums">{t.phosphate ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {privacy.show_livestock && (
            <section className="ocean-panel rounded-2xl p-6 space-y-3">
              <h2 className="font-display text-lg font-semibold text-[#F3FAFA] flex items-center gap-2">
                <Fish className="w-4 h-4 text-[#27D6C5]" />
                Species & Livestock Inventory ({livestock.length})
              </h2>
              {livestock.length === 0 ? (
                <p className="text-xs text-[#75E6DA]/75">No livestock entries shared.</p>
              ) : (
                <div className="space-y-2">
                  {livestock.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl bg-[#061B2B]/65 border border-[#75E6DA]/12 px-3.5 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#F3FAFA] truncate">{item.common_name}</p>
                        <p className="text-[11px] text-[#75E6DA]/75 truncate">
                          {item.scientific_name} · {item.livestock_type}
                        </p>
                      </div>
                      <span className="font-mono tabular-nums text-xs text-[#27D6C5] shrink-0">
                        ×{item.quantity}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {privacy.show_equipment && (
            <section className="ocean-panel rounded-2xl p-6 space-y-3">
              <h2 className="font-display text-lg font-semibold text-[#F3FAFA] flex items-center gap-2">
                <Cpu className="w-4 h-4 text-[#27D6C5]" />
                Equipment & Life Support ({equipment.length})
              </h2>
              {equipment.length === 0 ? (
                <p className="text-xs text-[#75E6DA]/75">No equipment entries shared.</p>
              ) : (
                <div className="space-y-2">
                  {equipment.map((eq) => (
                    <div
                      key={eq.id}
                      className="rounded-xl bg-[#061B2B]/65 border border-[#75E6DA]/12 px-3.5 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#F3FAFA] truncate">{eq.name}</p>
                        <p className="text-[11px] text-[#75E6DA]/75 truncate">
                          {eq.brand} · {eq.category.replace('_', ' ')}
                        </p>
                      </div>
                      <span className="text-[11px] text-[#27D6C5] shrink-0">
                        {eq.status.replace('_', ' ')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>

        {privacy.show_maintenance && (
          <section className="ocean-panel rounded-2xl p-6 space-y-3">
            <h2 className="font-display text-lg font-semibold text-[#F3FAFA] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#27D6C5]" />
              Completed Maintenance Records ({maintenance_history.length})
            </h2>
            {maintenance_history.length === 0 ? (
              <p className="text-xs text-[#75E6DA]/75">No completed maintenance history logged yet.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {maintenance_history.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-xl bg-[#061B2B]/65 border border-[#75E6DA]/12 p-3.5 flex items-start gap-3"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#27D6C5] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#F3FAFA]">{log.task_title}</p>
                      <p className="text-[11px] text-[#75E6DA]/80 mt-0.5">
                        {new Date(log.completed_at).toLocaleDateString()} · {log.category.replace('_', ' ')}
                      </p>
                      {log.notes && (
                        <p className="text-[11px] text-[#F3FAFA]/75 mt-1">{log.notes}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
