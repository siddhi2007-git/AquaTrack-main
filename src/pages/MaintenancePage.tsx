import React, { useMemo, useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { useAquaTrack } from '../context/AquaTrackContext';
import { MaintenanceCategory, RecurrencePattern } from '../types/aquatrack';

export function MaintenancePage() {
  const {
    selectedAquarium,
    maintenanceTasks,
    maintenanceHistory,
    addMaintenanceTask,
    completeMaintenanceTask,
    deleteMaintenanceTask,
  } = useAquaTrack();

  const [filter, setFilter] = useState<'all' | 'pending' | 'overdue' | 'completed'>('all');
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<MaintenanceCategory>('water_change');
  const [recurrence, setRecurrence] = useState<RecurrencePattern>('weekly');
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');

  const tankTasks = useMemo(() => {
    if (!selectedAquarium) return [];
    return maintenanceTasks.filter(
      (t) => t.aquarium_id === selectedAquarium.id && (filter === 'all' || t.status === filter)
    );
  }, [maintenanceTasks, selectedAquarium, filter]);

  const tankHistory = useMemo(() => {
    if (!selectedAquarium) return [];
    return maintenanceHistory.filter((h) => h.aquarium_id === selectedAquarium.id);
  }, [maintenanceHistory, selectedAquarium]);

  if (!selectedAquarium) return null;

  const overdueTasks = maintenanceTasks.filter(
    (t) => t.aquarium_id === selectedAquarium.id && t.status === 'overdue'
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await addMaintenanceTask({
      aquarium_id: selectedAquarium.id,
      title: title.trim(),
      category,
      recurrence,
      due_date: dueDate,
      status: 'pending',
      notes: notes.trim(),
    });
    setTitle('');
    setNotes('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#75E6DA]">Maintenance Management · {selectedAquarium.name}</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F3FAFA]">
            Care Schedule & Completion History
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="px-4 py-2.5 rounded-lg bg-[#27D6C5] text-[#061B2B] text-xs font-semibold hover:bg-[#75E6DA] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          {showForm ? 'Close Form' : 'Add Maintenance Task'}
        </button>
      </div>

      {overdueTasks.length > 0 && (
        <div className="rounded-xl bg-[#FF927E]/10 border border-[#FF927E]/30 px-5 py-3.5 text-xs text-[#FF927E]">
          Overdue Reminder: {overdueTasks.length} scheduled task(s) past due for {selectedAquarium.name} (
          {overdueTasks.map((t) => t.title).join(', ')}).
        </div>
      )}

      {/* Filter Bar */}
      <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#092D42] border border-[#75E6DA]/15">
        {(['all', 'overdue', 'pending', 'completed'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              filter === f ? 'bg-[#27D6C5] text-[#061B2B]' : 'text-[#F3FAFA]/72 hover:text-[#F3FAFA]'
            }`}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="ocean-panel rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#F3FAFA]">Schedule Maintenance Task</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="lg:col-span-2">
              <label className="block text-xs text-[#75E6DA] mb-1">Task Title</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., 15% Water Change & Glass Scrape"
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as MaintenanceCategory)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              >
                <option value="water_change">Water Change</option>
                <option value="filter_cleaning">Filter Cleaning</option>
                <option value="equipment_service">Equipment Maintenance</option>
                <option value="glass_cleaning">Glass Cleaning</option>
                <option value="substrate_cleaning">Substrate Cleaning</option>
                <option value="dosing_check">Dosing Check</option>
                <option value="custom">Custom Task</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Recurrence</label>
              <select
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value as RecurrencePattern)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              >
                <option value="once">One-time</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="biweekly">Biweekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Due Date</label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs text-[#75E6DA] mb-1">Procedure Notes</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Salinity matching, siphon steps, media replacement..."
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#27D6C5] text-[#061B2B] text-xs font-semibold hover:bg-[#75E6DA]"
            >
              Save Task
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Scheduled Tasks */}
        <div className="lg:col-span-7 ocean-panel rounded-xl p-6">
          <h2 className="font-display text-base font-semibold text-[#F3FAFA] mb-4">
            Scheduled Tasks ({tankTasks.length})
          </h2>
          {tankTasks.length === 0 ? (
            <p className="text-xs text-[#F3FAFA]/60 py-6 text-center">No tasks match this filter.</p>
          ) : (
            <div className="divide-y divide-[#75E6DA]/10">
              {tankTasks.map((task) => (
                <div key={task.id} className="py-4 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs text-[#75E6DA]/80">
                      {task.category.replace('_', ' ')} · {task.recurrence} · Due{' '}
                      <span className="font-mono tabular-nums">{task.due_date}</span> ·{' '}
                      <span
                        className={
                          task.status === 'overdue'
                            ? 'text-[#FF927E] font-semibold'
                            : task.status === 'completed'
                            ? 'text-[#27D6C5]'
                            : 'text-[#F3FAFA]/80'
                        }
                      >
                        {task.status}
                      </span>
                    </p>
                    <p className="text-sm font-semibold text-[#F3FAFA] mt-1">{task.title}</p>
                    {task.notes && <p className="text-xs text-[#F3FAFA]/70 mt-1">{task.notes}</p>}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {task.status !== 'completed' && (
                      <button
                        type="button"
                        onClick={() => completeMaintenanceTask(task.id)}
                        className="px-3 py-1.5 rounded-lg bg-[#27D6C5]/15 border border-[#27D6C5]/40 text-[#27D6C5] text-xs font-medium hover:bg-[#27D6C5] hover:text-[#061B2B] transition-colors inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Complete
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteMaintenanceTask(task.id)}
                      className="p-1.5 rounded text-[#75E6DA]/70 hover:text-[#FF927E]"
                      aria-label="Delete task"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Completion History */}
        <div className="lg:col-span-5 ocean-panel rounded-xl p-6">
          <h2 className="font-display text-base font-semibold text-[#F3FAFA] mb-4">
            Maintenance History ({tankHistory.length})
          </h2>
          {tankHistory.length === 0 ? (
            <p className="text-xs text-[#F3FAFA]/60 py-6 text-center">No completed logs yet.</p>
          ) : (
            <div className="divide-y divide-[#75E6DA]/10">
              {tankHistory.map((h) => (
                <div key={h.id} className="py-3">
                  <p className="text-xs font-mono text-[#75E6DA]/75">
                    {new Date(h.completed_at).toLocaleDateString()} · {h.category.replace('_', ' ')}
                  </p>
                  <p className="text-sm font-medium text-[#F3FAFA] mt-0.5">{h.task_title}</p>
                  <p className="text-xs text-[#F3FAFA]/65 mt-0.5">{h.notes}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
