import React, { useMemo, useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Plus, Trash2 } from 'lucide-react';
import { useAquaTrack } from '../context/AquaTrackContext';
import { ExpenseCategory } from '../types/aquatrack';

export function ExpensesPage() {
  const { selectedAquarium, user, expenses, addExpense, deleteExpense } = useAquaTrack();
  const [scope, setScope] = useState<'tank' | 'all'>('all');
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('maintenance');
  const [amount, setAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().slice(0, 10));
  const [vendor, setVendor] = useState('');
  const [notes, setNotes] = useState('');

  const scopedExpenses = useMemo(() => {
    if (scope === 'tank' && selectedAquarium) {
      return expenses.filter((e) => e.aquarium_id === selectedAquarium.id);
    }
    return expenses;
  }, [expenses, scope, selectedAquarium]);

  const totalSpend = scopedExpenses.reduce((sum, e) => sum + e.amount, 0);
  const monthlyBudget = user?.monthly_budget ?? 280;
  const currentMonthSpend = scopedExpenses
    .filter((e) => e.expense_date.startsWith('2026-12'))
    .reduce((sum, e) => sum + e.amount, 0);
  const budgetPct = Math.round((currentMonthSpend / Math.max(1, monthlyBudget)) * 100);

  const byCategory = useMemo(() => {
    const map: Record<string, number> = {};
    scopedExpenses.forEach((e) => {
      map[e.category] = (map[e.category] ?? 0) + e.amount;
    });
    return Object.entries(map).map(([cat, total]) => ({
      category: cat.charAt(0).toUpperCase() + cat.slice(1),
      total: Number(total.toFixed(2)),
    }));
  }, [scopedExpenses]);

  if (!selectedAquarium) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(amount);
    if (!Number.isFinite(numeric) || numeric <= 0) return;
    await addExpense({
      aquarium_id: selectedAquarium.id,
      title: title.trim(),
      category,
      amount: numeric,
      currency: 'USD',
      expense_date: expenseDate,
      vendor: vendor.trim(),
      notes: notes.trim(),
    });
    setTitle('');
    setAmount('');
    setVendor('');
    setNotes('');
    setShowForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#75E6DA]">Expense Tracker & Monthly Budget</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F3FAFA]">
            Aquarium Costs & Spending Breakdown
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex p-1 rounded-lg bg-[#092D42] border border-[#75E6DA]/15">
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                scope === 'all' ? 'bg-[#27D6C5] text-[#061B2B]' : 'text-[#F3FAFA]/75'
              }`}
            >
              All Tanks
            </button>
            <button
              type="button"
              onClick={() => setScope('tank')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                scope === 'tank' ? 'bg-[#27D6C5] text-[#061B2B]' : 'text-[#F3FAFA]/75'
              }`}
            >
              Active Tank
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowForm((s) => !s)}
            className="px-4 py-2 rounded-lg bg-[#27D6C5] text-[#061B2B] text-xs font-semibold hover:bg-[#75E6DA] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Log Expense
          </button>
        </div>
      </div>

      {/* Summary & Budget Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="ocean-panel rounded-xl p-5">
          <p className="text-xs text-[#75E6DA]/80">Total Recorded Spend</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#F3FAFA] mt-1">${totalSpend.toFixed(2)}</p>
          <p className="text-xs text-[#F3FAFA]/60 mt-1">{scopedExpenses.length} entries recorded</p>
        </div>
        <div className="ocean-panel rounded-xl p-5 md:col-span-2 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#75E6DA]">December Monthly Budget Utilization</span>
            <span className="font-mono tabular-nums text-[#F3FAFA]">
              ${currentMonthSpend.toFixed(2)} / ${monthlyBudget.toFixed(2)} ({budgetPct}%)
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-[#061B2B] overflow-hidden my-3">
            <div
              className={`h-full ${budgetPct > 100 ? 'bg-[#FF927E]' : 'bg-[#27D6C5]'}`}
              style={{ width: `${Math.min(100, budgetPct)}%` }}
            />
          </div>
          <p className="text-xs text-[#F3FAFA]/65">
            Includes livestock, equipment, food, maintenance supplies, and estimated electricity.
          </p>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="ocean-panel rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#F3FAFA]">Add Expense ({selectedAquarium.name})</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="lg:col-span-2">
              <label className="block text-xs text-[#75E6DA] mb-1">Description</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Reef Salt Mix 20kg"
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              >
                <option value="livestock">Fish & Coral</option>
                <option value="equipment">Equipment</option>
                <option value="food">Food & Nutrition</option>
                <option value="maintenance">Maintenance</option>
                <option value="electricity">Electricity Estimate</option>
                <option value="consumables">Consumables / Reagents</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Amount (USD)</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm font-mono tabular-nums text-[#F3FAFA]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Date</label>
              <input
                type="date"
                required
                value={expenseDate}
                onChange={(e) => setExpenseDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Vendor / Store</label>
              <input
                type="text"
                value={vendor}
                onChange={(e) => setVendor(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
              />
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
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#27D6C5] text-[#061B2B] text-xs font-semibold hover:bg-[#75E6DA]"
            >
              Save Expense
            </button>
          </div>
        </form>
      )}

      {/* Chart + Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 ocean-panel rounded-xl p-6">
          <h2 className="font-display text-base font-semibold text-[#F3FAFA] mb-4">Spend by Category (USD)</h2>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byCategory} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(117,230,218,0.1)" />
                <XAxis dataKey="category" stroke="#75E6DA" tick={{ fontSize: 11 }} />
                <YAxis stroke="#75E6DA" tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#061B2B',
                    border: '1px solid rgba(117,230,218,0.25)',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="total" name="Spend ($)" fill="#27D6C5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7 ocean-panel rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#75E6DA]/12">
            <h2 className="font-display text-base font-semibold text-[#F3FAFA]">Expense History</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#061B2B]/60 text-[#75E6DA]/80 border-b border-[#75E6DA]/10">
                <tr>
                  <th className="py-3 px-4 font-medium">Date</th>
                  <th className="py-3 px-3 font-medium">Item</th>
                  <th className="py-3 px-3 font-medium">Category</th>
                  <th className="py-3 px-3 font-medium text-right">Amount</th>
                  <th className="py-3 px-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#75E6DA]/10">
                {scopedExpenses.map((ex) => (
                  <tr key={ex.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 px-4 font-mono tabular-nums text-[#F3FAFA]/75 whitespace-nowrap">
                      {ex.expense_date}
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-medium text-[#F3FAFA]">{ex.title}</p>
                      <p className="text-[#F3FAFA]/55">{ex.vendor || ex.notes}</p>
                    </td>
                    <td className="py-3 px-3 capitalize text-[#75E6DA]/85">{ex.category}</td>
                    <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums text-[#F3FAFA]">
                      ${ex.amount.toFixed(2)}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => deleteExpense(ex.id)}
                        className="p-1 text-[#75E6DA]/70 hover:text-[#FF927E]"
                        aria-label="Delete expense"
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
    </div>
  );
}
