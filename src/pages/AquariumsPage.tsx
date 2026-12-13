import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Edit3, Plus, Search, Trash2 } from 'lucide-react';
import { useAquaTrack } from '../context/AquaTrackContext';
import { Aquarium, AquariumCategory } from '../types/aquatrack';
import { DEMO_IMAGES } from '../data/demoData';

export function AquariumsPage() {
  const { aquariums, addAquarium, updateAquarium, deleteAquarium, setSelectedAquariumId } = useAquaTrack();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<'all' | AquariumCategory>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<AquariumCategory>('reef');
  const [lengthCm, setLengthCm] = useState('100');
  const [widthCm, setWidthCm] = useState('50');
  const [heightCm, setHeightCm] = useState('50');
  const [setupDate, setSetupDate] = useState(new Date().toISOString().slice(0, 10));
  const [location, setLocation] = useState('Living Room');
  const [description, setDescription] = useState('');

  const calculatedLiters = Math.round(
    ((Number(lengthCm) || 0) * (Number(widthCm) || 0) * (Number(heightCm) || 0)) / 1000
  );

  const filtered = useMemo(() => {
    return aquariums.filter((a) => {
      const matchesCat = catFilter === 'all' || a.category === catFilter;
      const matchesSearch =
        !search.trim() ||
        a.name.toLowerCase().includes(search.toLowerCase()) ||
        a.location.toLowerCase().includes(search.toLowerCase()) ||
        a.description.toLowerCase().includes(search.toLowerCase());
      return matchesCat && matchesSearch;
    });
  }, [aquariums, catFilter, search]);

  const openCreate = () => {
    setEditingId(null);
    setName('');
    setCategory('reef');
    setLengthCm('100');
    setWidthCm('50');
    setHeightCm('50');
    setSetupDate(new Date().toISOString().slice(0, 10));
    setLocation('Living Room');
    setDescription('');
    setFormOpen(true);
  };

  const openEdit = (tank: Aquarium) => {
    setEditingId(tank.id);
    setName(tank.name);
    setCategory(tank.category);
    setLengthCm(String(tank.length_cm));
    setWidthCm(String(tank.width_cm));
    setHeightCm(String(tank.height_cm));
    setSetupDate(tank.setup_date);
    setLocation(tank.location);
    setDescription(tank.description);
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const defaultPhoto =
      category === 'freshwater'
        ? DEMO_IMAGES.freshwater
        : category === 'saltwater'
        ? DEMO_IMAGES.saltwater
        : DEMO_IMAGES.reef;

    const payload = {
      name: name.trim(),
      category,
      length_cm: Number(lengthCm),
      width_cm: Number(widthCm),
      height_cm: Number(heightCm),
      volume_liters: Math.max(1, calculatedLiters),
      setup_date: setupDate,
      location: location.trim(),
      description: description.trim(),
      photo_url: defaultPhoto,
    };

    if (editingId) {
      await updateAquarium(editingId, payload);
    } else {
      await addAquarium(payload);
    }
    setFormOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#75E6DA]">Aquarium Management</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F3FAFA]">Your Aquariums</h1>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="px-4 py-2.5 rounded-lg bg-[#27D6C5] text-[#061B2B] text-xs font-semibold hover:bg-[#75E6DA] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          New Aquarium
        </button>
      </div>

      {/* Search & Category Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#75E6DA]/60 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by tank name, room, or notes..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#092D42] border border-[#75E6DA]/18 text-sm text-[#F3FAFA] focus:outline-none focus:border-[#27D6C5]"
          />
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#092D42] border border-[#75E6DA]/15">
          {(['all', 'reef', 'freshwater', 'saltwater'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCatFilter(cat)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                catFilter === cat ? 'bg-[#27D6C5] text-[#061B2B]' : 'text-[#F3FAFA]/72 hover:text-[#F3FAFA]'
              }`}
            >
              {cat === 'all' ? 'All Tanks' : cat.charAt(0).toUpperCase() + cat.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Create / Edit Form Drawer */}
      {formOpen && (
        <form onSubmit={handleSubmit} className="ocean-panel rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#F3FAFA]">
              {editingId ? 'Edit Aquarium' : 'Create New Aquarium'}
            </h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="text-xs text-[#75E6DA] hover:text-[#F3FAFA]"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Aquarium Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Indo-Pacific 250L Reef"
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as AquariumCategory)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              >
                <option value="reef">Reef (Corals & Marine)</option>
                <option value="freshwater">Freshwater</option>
                <option value="saltwater">Saltwater (FOWLR)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Setup Date</label>
              <input
                type="date"
                required
                value={setupDate}
                onChange={(e) => setSetupDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Length (cm)</label>
              <input
                type="number"
                min="10"
                required
                value={lengthCm}
                onChange={(e) => setLengthCm(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm font-mono tabular-nums text-[#F3FAFA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Width (cm)</label>
              <input
                type="number"
                min="10"
                required
                value={widthCm}
                onChange={(e) => setWidthCm(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm font-mono tabular-nums text-[#F3FAFA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Height (cm)</label>
              <input
                type="number"
                min="10"
                required
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm font-mono tabular-nums text-[#F3FAFA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Calculated Volume</label>
              <div className="px-3 py-2 rounded-lg bg-[#061B2B]/60 border border-[#75E6DA]/15 text-sm font-mono tabular-nums text-[#27D6C5]">
                {calculatedLiters} L ({(calculatedLiters * 0.264172).toFixed(1)} gal)
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Room / Location</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Description & Aquascape Notes</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Filtration, lighting, livestock focus..."
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#27D6C5] text-[#061B2B] text-xs font-semibold hover:bg-[#75E6DA] transition-colors"
            >
              {editingId ? 'Save Changes' : 'Create Aquarium'}
            </button>
          </div>
        </form>
      )}

      {/* Aquarium Grid */}
      {filtered.length === 0 ? (
        <div className="ocean-panel rounded-xl p-10 text-center text-sm text-[#F3FAFA]/65">
          No aquariums match your search filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filtered.map((tank) => (
            <article key={tank.id} className="ocean-panel rounded-xl overflow-hidden flex flex-col justify-between">
              <div>
                <div className="relative aspect-video bg-[#061B2B] overflow-hidden">
                  <img
                    src={tank.photo_url}
                    alt={tank.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#061B2B]/85 via-transparent to-transparent" />
                </div>

                <div className="p-5">
                  <p className="text-xs text-[#75E6DA]">
                    {tank.category.charAt(0).toUpperCase() + tank.category.slice(1)} · {tank.volume_liters} L ·{' '}
                    {tank.location || 'Display'}
                    {tank.is_demo ? ' · Sample' : ''}
                  </p>
                  <h2 className="font-display text-lg font-semibold text-[#F3FAFA] mt-1">{tank.name}</h2>
                  <p className="text-xs text-[#F3FAFA]/72 mt-2 line-clamp-2 leading-relaxed">{tank.description}</p>

                  <div className="mt-4 pt-3 border-t border-[#75E6DA]/10 flex items-center justify-between text-xs font-mono tabular-nums text-[#F3FAFA]/65">
                    <span>
                      {tank.length_cm} × {tank.width_cm} × {tank.height_cm} cm
                    </span>
                    <span>Since {tank.setup_date}</span>
                  </div>
                </div>
              </div>

              <div className="px-5 py-3.5 border-t border-[#75E6DA]/10 flex items-center justify-between gap-2">
                <Link
                  to={`/app/aquariums/${tank.id}`}
                  onClick={() => setSelectedAquariumId(tank.id)}
                  className="text-xs font-semibold text-[#27D6C5] hover:text-[#75E6DA] inline-flex items-center gap-1"
                >
                  Inspect Tank & 3D
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(tank)}
                    className="p-1.5 rounded-md text-[#75E6DA]/75 hover:text-[#F3FAFA] hover:bg-white/5"
                    aria-label={`Edit ${tank.name}`}
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteAquarium(tank.id)}
                    className="p-1.5 rounded-md text-[#75E6DA]/75 hover:text-[#FF927E] hover:bg-white/5"
                    aria-label={`Delete ${tank.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
