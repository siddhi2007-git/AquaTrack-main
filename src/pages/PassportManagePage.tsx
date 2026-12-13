import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  QrCode,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { QRCodeCard } from '../components/common/QRCodeSvg';
import { useAquaTrack } from '../context/AquaTrackContext';
import { PassportPrivacySettings } from '../types/aquatrack';
import {
  computeAquariumHealthScore,
  DEFAULT_PASSPORT_PRIVACY,
  sortWaterTestsAsc,
} from '../utils/aquariumIntelligence';

const PRIVACY_OPTIONS: {
  key: keyof PassportPrivacySettings;
  label: string;
  description: string;
}[] = [
  {
    key: 'is_public',
    label: 'Enable Public Read-Only Passport',
    description: 'Master toggle. Disabling immediately makes the QR URL private and inaccessible.',
  },
  {
    key: 'show_water_history',
    label: 'Share Water-Quality History',
    description: 'Include chronological parameter logs and stability trend charts on public view.',
  },
  {
    key: 'show_livestock',
    label: 'Share Livestock & Coral/Plant Inventory',
    description: 'Display common names, scientific names, quantities, and health observations.',
  },
  {
    key: 'show_maintenance',
    label: 'Share Maintenance Record Log',
    description: 'Publish completed water changes, filter cleanings, and care discipline history.',
  },
  {
    key: 'show_equipment',
    label: 'Share Hardware & Life Support',
    description: 'List aquarium lighting, pumps, skimmers, and filtration models.',
  },
  {
    key: 'show_owner_name',
    label: 'Show Steward Display Name',
    description: 'Display your first & last name only (email and account details stay hidden).',
  },
  {
    key: 'show_location',
    label: 'Show Room / Location Label',
    description: 'Include the room label (e.g., Living Room Gallery Wall) on the public card.',
  },
];

export function PassportManagePage() {
  const {
    aquariums,
    selectedAquarium,
    setSelectedAquariumId,
    waterTests,
    livestock,
    maintenanceTasks,
    equipment,
    updatePassportPrivacy,
    regeneratePassportToken,
    showToast,
  } = useAquaTrack();

  const [copied, setCopied] = useState(false);
  const [confirmRegen, setConfirmRegen] = useState(false);

  const health = useMemo(() => {
    if (!selectedAquarium) return null;
    const tests = sortWaterTestsAsc(waterTests.filter((w) => w.aquarium_id === selectedAquarium.id));
    const lv = livestock.filter((l) => l.aquarium_id === selectedAquarium.id);
    const tasks = maintenanceTasks.filter((t) => t.aquarium_id === selectedAquarium.id);
    const eq = equipment.filter((e) => e.aquarium_id === selectedAquarium.id);
    return computeAquariumHealthScore(selectedAquarium, tests, lv, tasks, eq);
  }, [selectedAquarium, waterTests, livestock, maintenanceTasks, equipment]);

  if (!selectedAquarium || !health) {
    return (
      <div className="ocean-panel rounded-2xl p-8 text-center space-y-3">
        <h1 className="font-display text-2xl font-bold text-[#F3FAFA]">
          No Aquarium Selected for Passport
        </h1>
        <Link
          to="/app/aquariums"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#27D6C5] text-[#061B2B] text-xs font-semibold"
        >
          Add Aquarium
        </Link>
      </div>
    );
  }

  const token = selectedAquarium.passport_token || `aqp-${selectedAquarium.id}`;
  const privacy = selectedAquarium.passport_privacy ?? DEFAULT_PASSPORT_PRIVACY;
  const publicPath = `/passport/${token}`;
  const shareUrl = `${window.location.origin}${publicPath}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      showToast('Public Aquarium Passport URL copied.', 'success');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Copy the URL directly from the share field.', 'info');
    }
  };

  const handleRegenerate = async () => {
    await regeneratePassportToken(selectedAquarium.id);
    setConfirmRegen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#75E6DA]">
            Aquarium Passport · Verified Digital Identity & Read-Only QR Sharing
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F3FAFA]">
            {selectedAquarium.name} Passport
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Select aquarium for passport"
            value={selectedAquarium.id}
            onChange={(e) => {
              setSelectedAquariumId(e.target.value);
              setConfirmRegen(false);
            }}
            className="px-3 py-2 rounded-lg bg-[#092D42] border border-[#75E6DA]/25 text-xs text-[#F3FAFA]"
          >
            {aquariums.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>

          <Link
            to={publicPath}
            className="px-4 py-2 rounded-lg bg-[#27D6C5] text-[#061B2B] text-xs font-semibold hover:bg-[#75E6DA] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Open Public Passport
          </Link>
        </div>
      </div>

      {/* Security Guarantee Notice */}
      <div className="rounded-xl px-4 py-3 bg-[#092D42]/80 border border-[#27D6C5]/25 flex items-center gap-2.5 text-xs text-[#F3FAFA]/90">
        <Lock className="w-4 h-4 text-[#27D6C5] shrink-0" />
        <span>
          Public QR profiles are strictly read-only. Financial expense records, owner emails, and account credentials are never exposed.
        </span>
      </div>

      {/* Main Split: QR Identity Card + Owner Privacy Controls */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Digital Identity & Scannable QR */}
        <div className="xl:col-span-5 ocean-panel rounded-2xl p-6 space-y-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-[#27D6C5] font-mono">TOKEN: {token}</p>
              <h2 className="font-display text-xl font-bold text-[#F3FAFA] mt-1">
                {selectedAquarium.name}
              </h2>
              <p className="text-xs text-[#75E6DA]/80 mt-0.5">
                {selectedAquarium.category.toUpperCase()} · {selectedAquarium.volume_liters} L ·{' '}
                {selectedAquarium.length_cm} × {selectedAquarium.width_cm} × {selectedAquarium.height_cm} cm
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-[11px] text-[#75E6DA]/75">Verified Health</p>
              <p className="font-display text-xl font-bold tabular-nums text-[#27D6C5]">
                {health.hasRecordedTests ? `${health.overallScore}/100` : 'N/A'}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-center py-2">
            <QRCodeCard
              value={shareUrl}
              size={196}
              fileName={`${selectedAquarium.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-passport-qr.png`}
            />
            <p className="text-[11px] text-[#75E6DA]/80 mt-3 text-center">
              Scan with any mobile camera to inspect the read-only Aquarium Passport.
            </p>
          </div>

          {/* Share URL & Token Controls */}
          <div className="space-y-3 pt-2 border-t border-[#75E6DA]/15">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#75E6DA]">Shareable Public Link</span>
              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  aria-label="Public passport URL"
                  className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-xs font-mono text-[#F3FAFA]"
                />
                <button
                  type="button"
                  onClick={handleCopy}
                  className="px-3 py-2 rounded-lg bg-[#087F8C] text-[#F3FAFA] hover:bg-[#27D6C5] hover:text-[#061B2B] transition-colors text-xs font-medium inline-flex items-center gap-1.5 shrink-0"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            </label>

            <div className="flex items-center justify-between gap-2 pt-1">
              {!confirmRegen ? (
                <button
                  type="button"
                  onClick={() => setConfirmRegen(true)}
                  className="text-xs text-[#75E6DA] hover:text-[#FF927E] inline-flex items-center gap-1.5 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Regenerate QR Token
                </button>
              ) : (
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-[#FF927E]">Invalidate old QR links?</span>
                  <button
                    type="button"
                    onClick={handleRegenerate}
                    className="px-2.5 py-1 rounded bg-[#FF927E] text-[#061B2B] font-semibold"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmRegen(false)}
                    className="px-2 py-1 text-[#75E6DA]"
                  >
                    Cancel
                  </button>
                </div>
              )}

              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#27D6C5]">
                {privacy.is_public ? (
                  <>
                    <Eye className="w-3.5 h-3.5" /> Public Active
                  </>
                ) : (
                  <>
                    <EyeOff className="w-3.5 h-3.5 text-[#FF927E]" />{' '}
                    <span className="text-[#FF927E]">Private</span>
                  </>
                )}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Owner Privacy Controls */}
        <div className="xl:col-span-7 ocean-panel rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#27D6C5]" />
              <div>
                <h2 className="font-display text-lg font-semibold text-[#F3FAFA]">
                  Owner Privacy Controls
                </h2>
                <p className="text-xs text-[#75E6DA]/80">
                  Choose exactly which verified sections appear on the public QR passport.
                </p>
              </div>
            </div>
            <QrCode className="w-5 h-5 text-[#75E6DA]/50" />
          </div>

          <div className="divide-y divide-[#75E6DA]/12">
            {PRIVACY_OPTIONS.map((opt) => {
              const checked = privacy[opt.key];
              const disabled = opt.key !== 'is_public' && !privacy.is_public;
              return (
                <label
                  key={opt.key}
                  className={`py-3.5 flex items-start justify-between gap-4 cursor-pointer ${
                    disabled ? 'opacity-50' : ''
                  }`}
                >
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium text-[#F3FAFA]">{opt.label}</p>
                    <p className="text-xs text-[#75E6DA]/75">{opt.description}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={disabled}
                    onChange={(e) =>
                      updatePassportPrivacy(selectedAquarium.id, {
                        [opt.key]: e.target.checked,
                      })
                    }
                    className="mt-1 h-4 w-4 accent-[#27D6C5] rounded cursor-pointer shrink-0"
                  />
                </label>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
