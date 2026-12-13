import React, { useState } from 'react';
import { Bot, Send, ShieldAlert } from 'lucide-react';
import { useAquaTrack } from '../context/AquaTrackContext';
import { getAlertsForRecord } from '../data/waterChemistry';

const QUICK_PROMPTS = [
  'Explain my latest water test results and flag any unusual readings.',
  'Summarize my historical water chemistry trends over the last month.',
  'Generate a safe weekly maintenance checklist for this aquarium.',
  'What required water parameters are missing from my recent logs?',
];

export function AICopilotPage() {
  const {
    mode,
    selectedAquarium,
    waterTests,
    livestock,
    maintenanceTasks,
    aiMessagesByTank,
    sendAIMessage,
  } = useAquaTrack();
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);

  if (!selectedAquarium) return null;

  const tankTests = waterTests.filter((w) => w.aquarium_id === selectedAquarium.id);
  const latest = [...tankTests].sort(
    (a, b) => new Date(b.tested_at).getTime() - new Date(a.tested_at).getTime()
  )[0];
  const latestAlerts = latest ? getAlertsForRecord(latest, selectedAquarium.category) : [];
  const tankLivestockCount = livestock.filter((l) => l.aquarium_id === selectedAquarium.id).length;
  const tankTaskCount = maintenanceTasks.filter((t) => t.aquarium_id === selectedAquarium.id).length;

  const messages = aiMessagesByTank[selectedAquarium.id] ?? [
    {
      id: 'init',
      role: 'assistant' as const,
      content: `Ready to analyze ${selectedAquarium.name} (${selectedAquarium.category}, ${selectedAquarium.volume_liters} L). Ask about your recorded water tests, chemistry trends, or maintenance priorities.`,
      created_at: new Date().toISOString(),
      source_mode: mode === 'django_live' ? ('django_gemini' as const) : ('demo_local_analysis' as const),
    },
  ];

  const handleSend = async (promptText?: string) => {
    const query = (promptText ?? input).trim();
    if (!query || sending) return;
    setSending(true);
    setInput('');
    await sendAIMessage(selectedAquarium.id, query);
    setSending(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#75E6DA]">
            AI Aquarium Copilot · Context: {selectedAquarium.name}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F3FAFA]">
            Gemini Aquarium Assistant
          </h1>
        </div>
        <p className="text-xs text-[#75E6DA]/80">
          Engine:{' '}
          {mode === 'django_live'
            ? 'Django Server → Google GenAI Python SDK'
            : 'Demo Sandbox Local Analyzer (connect Django backend for live Gemini)'}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Context & Quick Prompts */}
        <div className="lg:col-span-4 space-y-4">
          <div className="ocean-panel rounded-xl p-5 space-y-3">
            <h2 className="font-display text-sm font-semibold text-[#F3FAFA]">Attached Aquarium Context</h2>
            <div className="space-y-2 text-xs text-[#F3FAFA]/78">
              <div className="flex justify-between">
                <span className="text-[#75E6DA]/75">Tank Category</span>
                <span className="font-medium capitalize">{selectedAquarium.category}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#75E6DA]/75">Volume</span>
                <span className="font-mono tabular-nums">{selectedAquarium.volume_liters} L</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#75E6DA]/75">Recorded Water Tests</span>
                <span className="font-mono tabular-nums">{tankTests.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#75E6DA]/75">Livestock Groups</span>
                <span className="font-mono tabular-nums">{tankLivestockCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#75E6DA]/75">Active Tasks</span>
                <span className="font-mono tabular-nums">{tankTaskCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#75E6DA]/75">Active Parameter Alerts</span>
                <span className={`font-mono tabular-nums ${latestAlerts.length > 0 ? 'text-[#FF927E]' : 'text-[#27D6C5]'}`}>
                  {latestAlerts.length}
                </span>
              </div>
            </div>
          </div>

          <div className="ocean-panel rounded-xl p-5 space-y-2.5">
            <h2 className="font-display text-sm font-semibold text-[#F3FAFA]">Suggested Inquiries</h2>
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleSend(q)}
                className="w-full text-left px-3.5 py-2.5 rounded-lg bg-[#061B2B]/70 border border-[#75E6DA]/12 text-xs text-[#F3FAFA]/85 hover:border-[#27D6C5]/45 hover:text-[#F3FAFA] transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          <div className="rounded-xl bg-[#092D42]/60 border border-[#75E6DA]/15 p-4 text-xs text-[#F3FAFA]/72 flex gap-2.5">
            <ShieldAlert className="w-4 h-4 text-[#27D6C5] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Safety Policy: AquaTrack Copilot only analyzes logged readings, never invents missing measurements, and
              never prescribes unsafe chemical dosing instructions. API keys stay strictly on the Django server.
            </p>
          </div>
        </div>

        {/* Right Chat Thread */}
        <div className="lg:col-span-8 ocean-panel rounded-xl flex flex-col h-[580px]">
          <div className="px-5 py-3.5 border-b border-[#75E6DA]/12 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-medium text-[#F3FAFA]">
              <Bot className="w-4 h-4 text-[#27D6C5]" />
              <span>Copilot Session — {selectedAquarium.name}</span>
            </div>
            <span className="text-[11px] text-[#75E6DA]/70">Context-aware</span>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user'
                      ? 'bg-[#087F8C] text-[#F3FAFA]'
                      : 'bg-[#061B2B] border border-[#75E6DA]/15 text-[#F3FAFA]/90'
                  }`}
                >
                  {m.content}
                  <p className="text-[10px] mt-2 opacity-60 font-mono">
                    {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ·{' '}
                    {m.role === 'assistant'
                      ? m.source_mode === 'django_gemini'
                        ? 'Django Gemini API'
                        : 'Demo Sandbox Analysis'
                      : 'You'}
                  </p>
                </div>
              </div>
            ))}
            {sending && (
              <div className="text-xs text-[#75E6DA] px-2">Analyzing aquarium records...</div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-4 border-t border-[#75E6DA]/12 flex items-center gap-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Ask about ${selectedAquarium.name}'s water chemistry, corals, fish, or maintenance...`}
              className="flex-1 px-4 py-2.5 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA] focus:outline-none focus:border-[#27D6C5]"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="px-4 py-2.5 rounded-lg bg-[#27D6C5] text-[#061B2B] text-xs font-semibold hover:bg-[#75E6DA] transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
