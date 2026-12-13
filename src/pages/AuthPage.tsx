import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, KeyRound, Lock, Mail, User, Waves } from 'lucide-react';
import { useAquaTrack } from '../context/AquaTrackContext';
import { API_BASE_URL, API_PREFIX_URL, djangoApi, IS_API_CONFIGURED } from '../services/api';

type AuthTab = 'login' | 'register' | 'reset';

export function AuthPage() {
  const navigate = useNavigate();
  const { loginWithDjango, registerWithDjango, enterDemoMode } = useAquaTrack();
  const [tab, setTab] = useState<AuthTab>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [experience, setExperience] = useState<'beginner' | 'intermediate' | 'advanced' | 'reef_specialist'>(
    'intermediate'
  );

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    const res = await loginWithDjango(username.trim(), password);
    setLoading(false);
    if (res.ok) {
      navigate('/app/dashboard');
    } else {
      setError(res.error || 'Authentication failed.');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setLoading(true);
    const res = await registerWithDjango({
      username: username.trim(),
      email: email.trim(),
      password,
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      experience_level: experience,
    });
    setLoading(false);
    if (res.ok) {
      navigate('/app/dashboard');
    } else {
      setError(res.error || 'Registration failed.');
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!IS_API_CONFIGURED) {
      setError('Backend API URL is not configured (set VITE_API_BASE_URL) — use Demo Mode to explore without a server.');
      return;
    }
    setLoading(true);
    try {
      await djangoApi.requestPasswordReset(email.trim());
      setInfo('If an account exists for that email on your Django server, a reset link has been queued.');
    } catch {
      setError(
        `Could not reach Django password reset endpoint (${API_PREFIX_URL}/auth/password-reset/). Verify backend deployment or use Demo Mode.`
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = () => {
    enterDemoMode();
    navigate('/app/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#061B2B] text-[#F3FAFA] flex flex-col justify-between p-6">
      <div className="max-w-5xl w-full mx-auto">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-[#75E6DA] hover:text-[#F3FAFA] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to AquaTrack
        </Link>
      </div>

      <div className="max-w-md w-full mx-auto my-8 ocean-panel rounded-2xl p-7">
        <div className="mb-6">
          <div className="flex items-center gap-2.5 text-[#27D6C5] mb-2">
            <Waves className="w-5 h-5" />
            <span className="font-display text-lg font-bold text-[#F3FAFA]">AquaTrack Account</span>
          </div>
          <p className="text-xs text-[#F3FAFA]/70">
            {IS_API_CONFIGURED ? (
              <>
                Connect to your Python Django JWT backend at{' '}
                <code className="font-mono text-[#75E6DA]">{API_BASE_URL}</code>
              </>
            ) : (
              <>
                Backend URL not configured (<code className="font-mono text-[#FF927E]">VITE_API_BASE_URL</code>). Use
                Demo Mode below or configure your Django backend URL.
              </>
            )}
          </p>
        </div>

        {/* Segmented Auth Mode Tabs */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#061B2B] border border-[#75E6DA]/12 mb-6">
          {(['login', 'register', 'reset'] as AuthTab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setTab(t);
                setError(null);
                setInfo(null);
              }}
              className={`py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                tab === t ? 'bg-[#087F8C] text-[#F3FAFA]' : 'text-[#F3FAFA]/70 hover:text-[#F3FAFA]'
              }`}
            >
              {t === 'login' ? 'Sign In' : t === 'register' ? 'Register' : 'Reset'}
            </button>
          ))}
        </div>

        {error && (
          <div className="mb-4 rounded-lg bg-[#FF927E]/12 border border-[#FF927E]/35 px-3.5 py-2.5 text-xs text-[#FF927E]">
            {error}
          </div>
        )}
        {info && (
          <div className="mb-4 rounded-lg bg-[#27D6C5]/12 border border-[#27D6C5]/35 px-3.5 py-2.5 text-xs text-[#75E6DA]">
            {info}
          </div>
        )}

        {tab === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1.5">Username</label>
              <div className="relative">
                <User className="w-4 h-4 text-[#75E6DA]/60 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="aquarist_username"
                  className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA] focus:outline-none focus:border-[#27D6C5]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#75E6DA]/60 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA] focus:outline-none focus:border-[#27D6C5]"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-[#27D6C5] text-[#061B2B] text-sm font-semibold hover:bg-[#75E6DA] transition-colors disabled:opacity-50"
            >
              {loading ? 'Authenticating...' : 'Sign In with JWT'}
            </button>
          </form>
        )}

        {tab === 'register' && (
          <form onSubmit={handleRegister} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#75E6DA] mb-1">First Name</label>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA] focus:outline-none focus:border-[#27D6C5]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#75E6DA] mb-1">Last Name</label>
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA] focus:outline-none focus:border-[#27D6C5]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Username</label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA] focus:outline-none focus:border-[#27D6C5]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA] focus:outline-none focus:border-[#27D6C5]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Experience Level</label>
              <select
                value={experience}
                onChange={(e) => setExperience(e.target.value as typeof experience)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA] focus:outline-none focus:border-[#27D6C5]"
              >
                <option value="beginner">Beginner Hobbyist</option>
                <option value="intermediate">Intermediate Aquarist</option>
                <option value="advanced">Advanced Aquascaper</option>
                <option value="reef_specialist">Reef Specialist</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1">Password (min 8 chars)</label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA] focus:outline-none focus:border-[#27D6C5]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-[#27D6C5] text-[#061B2B] text-sm font-semibold hover:bg-[#75E6DA] transition-colors disabled:opacity-50"
            >
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>
        )}

        {tab === 'reset' && (
          <form onSubmit={handleReset} className="space-y-4">
            <div>
              <label className="block text-xs text-[#75E6DA] mb-1.5">Account Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#75E6DA]/60 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-[#061B2B] border border-[#75E6DA]/20 text-sm text-[#F3FAFA] focus:outline-none focus:border-[#27D6C5]"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-lg bg-[#27D6C5] text-[#061B2B] text-sm font-semibold hover:bg-[#75E6DA] transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <KeyRound className="w-4 h-4" />
              {loading ? 'Sending...' : 'Request Password Reset'}
            </button>
          </form>
        )}

        {/* Clearly separated Hackathon Demo Mode button */}
        <div className="mt-6 pt-5 border-t border-[#75E6DA]/12">
          <p className="text-xs text-[#F3FAFA]/68 mb-3">
            Evaluating without a local PostgreSQL / Django server running? Launch the isolated Hackathon Demo Sandbox
            with clearly labeled sample tanks.
          </p>
          <button
            type="button"
            onClick={handleDemo}
            className="w-full py-2.5 rounded-lg border border-[#27D6C5]/40 text-[#27D6C5] text-sm font-medium hover:bg-[#27D6C5]/10 transition-colors"
          >
            Open Hackathon Demo Sandbox
          </button>
        </div>
      </div>

      <div className="text-center text-xs text-[#F3FAFA]/50">
        JWT tokens are stored strictly in memory · Django backend source included in <code className="font-mono">aquatrack_backend/</code>
      </div>
    </div>
  );
}
