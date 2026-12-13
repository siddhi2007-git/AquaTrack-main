import React, { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useAquaTrack } from '../context/AquaTrackContext';
import { EquipmentCategory, EquipmentItem } from '../types/aquatrack';

export function EquipmentPage() {
  const { selectedAquarium, equipment, addEquipment, updateEquipmentStatus, deleteEquipment } = useAquaTrack();
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [modelNumber, setModelNumber] = useState('');
  const [category, setCategory] = useState<EquipmentCategory>('filter');
  const [wattage, setWattage] = useState('25');
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().slice(0, 10));
  const [warrantyExpiry, setWarrantyExpiry] = useState('');
  const [intervalDays, setIntervalDays] = useState('30');
  const [notes, setNotes] = useState('');

  const tankEquipment = useMemo(() => {
    if (!selectedAquarium) return [];
    return equipment.filter((e) => e.aquarium_id === selectedAquarium.id);
  }, [equipment, selectedAquarium]);

  if (!selectedAquarium) return null;

  const totalWatts = tankEquipment
    .filter((e) => e.status === 'active')
    .reduce((sum, e) => sum + (e.wattage ?? 0), 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await addEquipment({
      aquarium_id: selectedAquarium.id,
      name: name.trim(),
      brand: brand.trim(),
      model_number: modelNumber.trim(),
      category,
      wattage: wattage ? Number(wattage) : null,
      purchase_date: purchaseDate,
      warranty_expiry: warrantyExpiry || null,
      maintenance_interval_days: Math.max(1, Number(intervalDays) || 30),
      last_serviced_date: purchaseDate,
      status: 'active',
      notes: notes.trim(),
    });
    setName('');
    setBrand('');
    setModelNumber('');
    setNotes('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#75E6DA]">
            Equipment Registry · {selectedAquarium.name} · Active Load{' '}
            <span className="font-mono tabular-nums">{totalWatts} W</span>
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F3FAFA]">
            Hardware, Warranties & Service Cycles
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="px-4 py-2.5 rounded-lg bg-[#27D6C5] text-[#061B2B] text-xs font-semibold hover:bg-[#75E6DA] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          {showForm ? 'Close Form' : 'Add Equipment'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="ocean-panel rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#F3FAFA]">Register Aquarium Equipment</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Equipment Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Return Pump DC-6000"
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Brand</label>
              <input
                type="text"
                required
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Model Number</label>
              <input
                type="text"
                value={modelNumber}
                onChange={(e) => setModelNumber(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as EquipmentCategory)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              >
                <option value="filter">Filter</option>
                <option value="heater">Heater</option>
                <option value="lighting">Lighting</option>
                <option value="pump">Pump / Wave Maker</option>
                <option value="protein_skimmer">Protein Skimmer</option>
                <option value="dosing_pump">Dosing Pump</option>
                <option value="test_kit">Test Kit</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Wattage (W)</label>
              <input
                type="number"
                min="0"
                value={wattage}
                onChange={(e) => setWattage(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm font-mono tabular-nums text-[#F3FAFA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Purchase Date</label>
              <input
                type="date"
                required
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Warranty Expiry</label>
              <input
                type="date"
                value={warrantyExpiry}
                onChange={(e) => setWarrantyExpiry(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Service Every (days)</label>
              <input
                type="number"
                min="1"
                value={intervalDays}
                onChange={(e) => setIntervalDays(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm font-mono tabular-nums text-[#F3FAFA]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#75E6DA] mb-1">Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#27D6C5] text-[#061B2B] text-xs font-semibold hover:bg-[#75E6DA]"
            >
              Save Equipment
            </button>
          </div>
        </form>
      )}

      {tankEquipment.length === 0 ? (
        <div className="ocean-panel rounded-xl p-10 text-center text-sm text-[#F3FAFA]/65">
          No equipment registered for {selectedAquarium.name} yet.
        </div>
      ) : (
        <div className="ocean-panel rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#061B2B]/60 text-[#75E6DA]/80 border-b border-[#75E6DA]/12">
                <tr>
                  <th className="py-3 px-4 font-medium">Equipment</th>
                  <th className="py-3 px-3 font-medium">Category</th>
                  <th className="py-3 px-3 font-medium text-right">Power</th>
                  <th className="py-3 px-3 font-medium">Purchased / Warranty</th>
                  <th className="py-3 px-3 font-medium">Service Cycle</th>
                  <th className="py-3 px-3 font-medium">Status</th>
                  <th className="py-3 px-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#75E6DA]/10">
                {tankEquipment.map((eq) => (
                  <tr key={eq.id} className="hover:bg-white/[0.02]">
                    <td className="py-3.5 px-4">
                      <p className="text-sm font-medium text-[#F3FAFA]">{eq.name}</p>
                      <p className="text-[#F3FAFA]/60">
                        {eq.brand} {eq.model_number ? `· ${eq.model_number}` : ''}
                      </p>
                      {eq.notes && <p className="text-[#75E6DA]/70 mt-0.5">{eq.notes}</p>}
                    </td>
                    <td className="py-3.5 px-3 capitalize text-[#F3FAFA]/80">{eq.category.replace('_', ' ')}</td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#F3FAFA]">
                      {eq.wattage ? `${eq.wattage} W` : '—'}
                    </td>
                    <td className="py-3.5 px-3 font-mono tabular-nums text-[#F3FAFA]/75">
                      <p>{eq.purchase_date}</p>
                      <p className="text-[#75E6DA]/70">War: {eq.warranty_expiry || 'None'}</p>
                    </td>
                    <td className="py-3.5 px-3 font-mono tabular-nums text-[#F3FAFA]/75">
                      Every {eq.maintenance_interval_days}d
                    </td>
                    <td className="py-3.5 px-3">
                      <select
                        value={eq.status}
                        onChange={(e) => updateEquipmentStatus(eq.id, e.target.value as EquipmentItem['status'])}
                        className="px-2 py-1 rounded bg-[#061B2B] border border-[#75E6DA]/20 text-xs text-[#F3FAFA]"
                      >
                        <option value="active">Active</option>
                        <option value="needs_service">Needs Service</option>
                        <option value="backup">Backup</option>
                        <option value="retired">Retired</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => deleteEquipment(eq.id)}
                        className="p-1.5 text-[#75E6DA]/70 hover:text-[#FF927E]"
                        aria-label={`Delete ${eq.name}`}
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
      )}
    </div>
  );
}
