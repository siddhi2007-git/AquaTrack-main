import React, { useState } from 'react';
import { useAquaTrack } from '../context/AquaTrackContext';
import { UserProfile } from '../types/aquatrack';

export function ProfilePage() {
  const { user, mode, updateProfile, enterDemoMode } = useAquaTrack();
  const [firstName, setFirstName] = useState(user?.first_name ?? '');
  const [lastName, setLastName] = useState(user?.last_name ?? '');
  const [experience, setExperience] = useState<UserProfile['experience_level']>(
    user?.experience_level ?? 'intermediate'
  );
  const [tempUnit, setTempUnit] = useState<'C' | 'F'>(user?.preferred_temp_unit ?? 'C');
  const [volUnit, setVolUnit] = useState<'L' | 'gal'>(user?.preferred_volume_unit ?? 'L');
  const [budget, setBudget] = useState(String(user?.monthly_budget ?? 250));
  const [bio, setBio] = useState(user?.bio ?? '');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({
      first_name: firstName,
      last_name: lastName,
      experience_level: experience,
      preferred_temp_unit: tempUnit,
      preferred_volume_unit: volUnit,
      monthly_budget: Number(budget) || 0,
      bio,
    });
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <p className="text-xs text-[#75E6DA]">Account & Preferences</p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F3FAFA]">Aquarist Profile</h1>
        <p className="text-sm text-[#F3FAFA]/70 mt-1">
          Session mode: {mode === 'django_live' ? 'Authenticated Django REST API' : 'Hackathon Demo Sandbox (isolated sample data)'}
        </p>
      </div>

      <form onSubmit={handleSave} className="ocean-panel rounded-xl p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-[#75E6DA] mb-1.5">First Name</label>
            <input
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#75E6DA] mb-1.5">Last Name</label>
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-[#75E6DA] mb-1.5">Experience Level</label>
            <select
              value={experience}
              onChange={(e) => setExperience(e.target.value as UserProfile['experience_level'])}
              className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
              <option value="reef_specialist">Reef Specialist</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#75E6DA] mb-1.5">Temperature Unit</label>
            <select
              value={tempUnit}
              onChange={(e) => setTempUnit(e.target.value as 'C' | 'F')}
              className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
            >
              <option value="C">Celsius (°C)</option>
              <option value="F">Fahrenheit (°F)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#75E6DA] mb-1.5">Volume Unit</label>
            <select
              value={volUnit}
              onChange={(e) => setVolUnit(e.target.value as 'L' | 'gal')}
              className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
            >
              <option value="L">Liters (L)</option>
              <option value="gal">US Gallons (gal)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs text-[#75E6DA] mb-1.5">Monthly Aquarium Budget (USD)</label>
          <input
            type="number"
            min="0"
            step="10"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            className="w-full max-w-xs px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm font-mono tabular-nums text-[#F3FAFA]"
          />
        </div>

        <div>
          <label className="block text-xs text-[#75E6DA] mb-1.5">Aquarist Bio</label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="submit"
            className="px-5 py-2.5 rounded-lg bg-[#27D6C5] text-[#061B2B] text-sm font-semibold hover:bg-[#75E6DA] transition-colors"
          >
            Save Profile Preferences
          </button>

          {mode === 'demo' && (
            <button
              type="button"
              onClick={enterDemoMode}
              className="px-4 py-2 rounded-lg border border-[#75E6DA]/25 text-xs text-[#75E6DA] hover:bg-white/5 transition-colors"
            >
              Reset Demo Dataset
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
