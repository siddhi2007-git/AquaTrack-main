import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useAquaTrack } from '../context/AquaTrackContext';
import { LivestockType, QuarantineStatus } from '../types/aquatrack';

export function LivestockPage() {
  const { selectedAquarium, livestock, addLivestock, deleteLivestock } = useAquaTrack();
  const [typeFilter, setTypeFilter] = useState<'all' | LivestockType>('all');
  const [showForm, setShowForm] = useState(false);

  const [livestockType, setLivestockType] = useState<LivestockType>('fish');
  const [commonName, setCommonName] = useState('');
  const [scientificName, setScientificName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [dateIntroduced, setDateIntroduced] = useState(new Date().toISOString().slice(0, 10));
  const [feedingSchedule, setFeedingSchedule] = useState('Twice daily');
  const [careLevel, setCareLevel] = useState<'easy' | 'moderate' | 'expert'>('moderate');
  const [quarantineStatus, setQuarantineStatus] = useState<QuarantineStatus>('display');
  const [healthObservations, setHealthObservations] = useState('Active, healthy coloration');
  const [careNotes, setCareNotes] = useState('');

  const tankLivestock = useMemo(() => {
    if (!selectedAquarium) return [];
    return livestock.filter(
      (l) => l.aquarium_id === selectedAquarium.id && (typeFilter === 'all' || l.livestock_type === typeFilter)
    );
  }, [livestock, selectedAquarium, typeFilter]);

  if (!selectedAquarium) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await addLivestock({
      aquarium_id: selectedAquarium.id,
      livestock_type: livestockType,
      common_name: commonName.trim(),
      scientific_name: scientificName.trim(),
      quantity: Math.max(1, Number(quantity) || 1),
      date_introduced: dateIntroduced,
      feeding_schedule: feedingSchedule.trim(),
      care_level: careLevel,
      quarantine_status: quarantineStatus,
      health_observations: healthObservations.trim(),
      care_notes: careNotes.trim(),
    });
    setCommonName('');
    setScientificName('');
    setCareNotes('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#75E6DA]">Livestock Management · {selectedAquarium.name}</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F3FAFA]">
            Fish, Corals, Plants & Invertebrates
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="px-4 py-2.5 rounded-lg bg-[#27D6C5] text-[#061B2B] text-xs font-semibold hover:bg-[#75E6DA] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          {showForm ? 'Close Form' : 'Add Livestock'}
        </button>
      </div>

      {/* Category Filter Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#092D42] border border-[#75E6DA]/15">
        {(['all', 'fish', 'coral', 'plant', 'invertebrate'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTypeFilter(t)}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              typeFilter === t ? 'bg-[#27D6C5] text-[#061B2B]' : 'text-[#F3FAFA]/72 hover:text-[#F3FAFA]'
            }`}
          >
            {t === 'all' ? 'All Inhabitants' : t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="ocean-panel rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#F3FAFA]">Add New Specimen Group</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Type</label>
              <select
                value={livestockType}
                onChange={(e) => setLivestockType(e.target.value as LivestockType)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              >
                <option value="fish">Fish</option>
                <option value="coral">Coral</option>
                <option value="plant">Aquatic Plant</option>
                <option value="invertebrate">Invertebrate</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Common Name</label>
              <input
                type="text"
                required
                value={commonName}
                onChange={(e) => setCommonName(e.target.value)}
                placeholder="e.g., Royal Gramma"
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Scientific Name</label>
              <input
                type="text"
                value={scientificName}
                onChange={(e) => setScientificName(e.target.value)}
                placeholder="e.g., Gramma loreto"
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Quantity</label>
              <input
                type="number"
                min="1"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm font-mono tabular-nums text-[#F3FAFA]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Date Introduced</label>
              <input
                type="date"
                required
                value={dateIntroduced}
                onChange={(e) => setDateIntroduced(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Quarantine Status</label>
              <select
                value={quarantineStatus}
                onChange={(e) => setQuarantineStatus(e.target.value as QuarantineStatus)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              >
                <option value="display">Display Tank</option>
                <option value="quarantine">Quarantine</option>
                <option value="acclimating">Acclimating</option>
                <option value="hospital">Hospital Tank</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Care Level</label>
              <select
                value={careLevel}
                onChange={(e) => setCareLevel(e.target.value as 'easy' | 'moderate' | 'expert')}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              >
                <option value="easy">Easy</option>
                <option value="moderate">Moderate</option>
                <option value="expert">Expert</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Feeding Schedule</label>
              <input
                type="text"
                value={feedingSchedule}
                onChange={(e) => setFeedingSchedule(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Health Observations</label>
              <input
                type="text"
                value={healthObservations}
                onChange={(e) => setHealthObservations(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Care Notes & Flow / Lighting</label>
              <input
                type="text"
                value={careNotes}
                onChange={(e) => setCareNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-lg border border-[#75E6DA]/20 text-xs text-[#F3FAFA]/80"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#27D6C5] text-[#061B2B] text-xs font-semibold hover:bg-[#75E6DA]"
            >
              Save Livestock
            </button>
          </div>
        </form>
      )}

      {tankLivestock.length === 0 ? (
        <div className="ocean-panel rounded-xl p-10 text-center text-sm text-[#F3FAFA]/65">
          No livestock records match this filter for {selectedAquarium.name}.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {tankLivestock.map((item) => (
            <article key={item.id} className="ocean-panel rounded-xl p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#75E6DA]">
                      {item.livestock_type.charAt(0).toUpperCase() + item.livestock_type.slice(1)} · Qty{' '}
                      <span className="font-mono tabular-nums">{item.quantity}</span> · {item.quarantine_status} ·{' '}
                      {item.care_level} care
                    </p>
                    <h2 className="font-display text-lg font-semibold text-[#F3FAFA] mt-1">{item.common_name}</h2>
                    {item.scientific_name && (
                      <p className="text-xs italic text-[#F3FAFA]/60">{item.scientific_name}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteLivestock(item.id)}
                    className="p-1.5 rounded text-[#75E6DA]/70 hover:text-[#FF927E]"
                    aria-label={`Remove ${item.common_name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-[#F3FAFA]/80">
                  <p>
                    <span className="text-[#75E6DA]/75">Feeding:</span> {item.feeding_schedule}
                  </p>
                  <p>
                    <span className="text-[#75E6DA]/75">Health:</span> {item.health_observations}
                  </p>
                  {item.care_notes && (
                    <p>
                      <span className="text-[#75E6DA]/75">Care Notes:</span> {item.care_notes}
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-[#75E6DA]/10 text-[11px] font-mono text-[#F3FAFA]/55">
                Introduced {item.date_introduced}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
