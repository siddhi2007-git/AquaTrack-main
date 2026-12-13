import React, { useMemo, useState } from 'react';
import { Plus, Trash2, Upload } from 'lucide-react';
import { useAquaTrack } from '../context/AquaTrackContext';
import { JournalEntry } from '../types/aquatrack';

export function JournalPage() {
  const { selectedAquarium, journalEntries, addJournalEntry, deleteJournalEntry } = useAquaTrack();
  const [showForm, setShowForm] = useState(false);
  const [compareSplit, setCompareSplit] = useState(50);

  const [title, setTitle] = useState('');
  const [entryDate, setEntryDate] = useState(new Date().toISOString().slice(0, 10));
  const [obsType, setObsType] = useState<JournalEntry['observation_type']>('growth');
  const [content, setContent] = useState('');
  const [coralPlantNotes, setCoralPlantNotes] = useState('');
  const [photoPreview, setPhotoPreview] = useState<string>('');

  const tankEntries = useMemo(() => {
    if (!selectedAquarium) return [];
    return journalEntries
      .filter((j) => j.aquarium_id === selectedAquarium.id)
      .sort((a, b) => new Date(b.entry_date).getTime() - new Date(a.entry_date).getTime());
  }, [journalEntries, selectedAquarium]);

  if (!selectedAquarium) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await addJournalEntry({
      aquarium_id: selectedAquarium.id,
      title: title.trim(),
      entry_date: entryDate,
      observation_type: obsType,
      content: content.trim(),
      coral_or_plant_notes: coralPlantNotes.trim() || undefined,
      photo_url: photoPreview || selectedAquarium.photo_url,
    });
    setTitle('');
    setContent('');
    setCoralPlantNotes('');
    setPhotoPreview('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#75E6DA]">Aquarium Journal · {selectedAquarium.name}</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F3FAFA]">
            Growth Log, Observations & Before-After Timeline
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="px-4 py-2.5 rounded-lg bg-[#27D6C5] text-[#061B2B] text-xs font-semibold hover:bg-[#75E6DA] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          {showForm ? 'Close Form' : 'New Journal Entry'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="ocean-panel rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#F3FAFA]">Log Aquarium Observation</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-1">
              <label className="block text-xs text-[#75E6DA] mb-1">Entry Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Acropora tip encrustation update"
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Date</label>
              <input
                type="date"
                required
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Observation Focus</label>
              <select
                value={obsType}
                onChange={(e) => setObsType(e.target.value as JournalEntry['observation_type'])}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              >
                <option value="growth">Coral / Plant Growth</option>
                <option value="milestone">Tank Milestone</option>
                <option value="health">Livestock Health</option>
                <option value="aquascape">Aquascape Change</option>
                <option value="water_clarity">Water Clarity</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#75E6DA] mb-1">Detailed Notes</label>
            <textarea
              rows={3}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Document polyp extension, plant pearling, coloration shifts, or maintenance outcomes..."
              className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Coral / Plant Growth Metric (Optional)</label>
              <input
                type="text"
                value={coralPlantNotes}
                onChange={(e) => setCoralPlantNotes(e.target.value)}
                placeholder="e.g., +1.5 cm stem height; 2 new hammer heads"
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Upload Photograph</label>
              <label className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#061B2B] border border-dashed border-[#75E6DA]/30 text-xs text-[#75E6DA] cursor-pointer hover:border-[#27D6C5]">
                <Upload className="w-4 h-4" />
                <span>{photoPreview ? 'Photo ready' : 'Choose aquarium photo (JPG/PNG)'}</span>
                <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#27D6C5] text-[#061B2B] text-xs font-semibold hover:bg-[#75E6DA]"
            >
              Publish Entry
            </button>
          </div>
        </form>
      )}

      {/* Timeline Entries */}
      {tankEntries.length === 0 ? (
        <div className="ocean-panel rounded-xl p-10 text-center text-sm text-[#F3FAFA]/65">
          No journal entries recorded for {selectedAquarium.name} yet.
        </div>
      ) : (
        <div className="space-y-6">
          {tankEntries.map((entry) => (
            <article key={entry.id} className="ocean-panel rounded-xl p-6 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-[#75E6DA] font-mono tabular-nums">
                    {entry.entry_date} · {entry.observation_type.replace('_', ' ')}
                  </p>
                  <h2 className="font-display text-xl font-semibold text-[#F3FAFA] mt-1">{entry.title}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => deleteJournalEntry(entry.id)}
                  className="p-1.5 text-[#75E6DA]/70 hover:text-[#FF927E]"
                  aria-label="Delete journal entry"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {/* Interactive Before / After Comparison Slider when both images exist */}
              {entry.before_photo_url && entry.photo_url ? (
                <div className="space-y-2.5">
                  <div className="relative aspect-[16/9] max-h-[380px] w-full overflow-hidden rounded-xl border border-[#75E6DA]/18 bg-[#061B2B]">
                    <img
                      src={entry.photo_url}
                      alt={`${entry.title} — After`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div
                      className="absolute inset-0 overflow-hidden"
                      style={{ clipPath: `inset(0 ${100 - compareSplit}% 0 0)` }}
                    >
                      <img
                        src={entry.before_photo_url}
                        alt={`${entry.title} — Before`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-[#27D6C5]"
                      style={{ left: `${compareSplit}%` }}
                    />
                    <span className="absolute top-3 left-3 ocean-hud px-2.5 py-1 rounded text-[11px] text-[#F3FAFA]">
                      Before (Month 1)
                    </span>
                    <span className="absolute top-3 right-3 ocean-hud px-2.5 py-1 rounded text-[11px] text-[#27D6C5]">
                      After (Month 6)
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-[#75E6DA]">
                    <span>Slide to compare growth</span>
                    <input
                      type="range"
                      min="5"
                      max="95"
                      value={compareSplit}
                      onChange={(e) => setCompareSplit(Number(e.target.value))}
                      className="flex-1 accent-[#27D6C5]"
                    />
                  </div>
                </div>
              ) : entry.photo_url ? (
                <div className="aspect-[16/9] max-h-[340px] w-full overflow-hidden rounded-xl border border-[#75E6DA]/15 bg-[#061B2B]">
                  <img
                    src={entry.photo_url}
                    alt={entry.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : null}

              <p className="text-sm text-[#F3FAFA]/82 leading-relaxed">{entry.content}</p>
              {entry.coral_or_plant_notes && (
                <p className="text-xs font-mono text-[#27D6C5] pt-3 border-t border-[#75E6DA]/10">
                  Growth Observation: {entry.coral_or_plant_notes}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
