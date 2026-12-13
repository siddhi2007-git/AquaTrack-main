import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  Calculator,
  CalendarClock,
  Cpu,
  Droplets,
  Fish,
  FlaskConical,
  GitCompare,
  LayoutDashboard,
  LogOut,
  Menu,
  Orbit,
  QrCode,
  Receipt,
  Settings,
  ShieldAlert,
  Waves,
  X,
} from 'lucide-react';
import { useAquaTrack } from '../../context/AquaTrackContext';

const INTELLIGENCE_ITEMS = [
  { to: '/app/digital-twin', label: 'Digital Twin', icon: Orbit },
  { to: '/app/early-warning', label: 'Early Warning', icon: ShieldAlert },
  { to: '/app/what-if-lab', label: 'What-If Lab', icon: FlaskConical },
  { to: '/app/passport', label: 'Passport & QR', icon: QrCode },
];

const NAV_ITEMS = [
  { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/app/aquariums', label: 'Aquariums', icon: Waves },
  { to: '/app/water-quality', label: 'Water Quality', icon: Droplets },
  { to: '/app/copilot', label: 'AI Copilot', icon: Bot },
  { to: '/app/livestock', label: 'Livestock', icon: Fish },
  { to: '/app/compatibility', label: 'Compatibility', icon: GitCompare },
  { to: '/app/maintenance', label: 'Maintenance', icon: CalendarClock },
  { to: '/app/calculators', label: 'Calculators', icon: Calculator },
  { to: '/app/equipment', label: 'Equipment', icon: Cpu },
  { to: '/app/expenses', label: 'Expenses', icon: Receipt },
  { to: '/app/journal', label: 'Journal', icon: BookOpen },
  { to: '/app/analytics', label: 'Analytics', icon: BarChart3 },
];

export function AppShell() {
  const navigate = useNavigate();
  const {
    mode,
    user,
    aquariums,
    selectedAquariumId,
    setSelectedAquariumId,
    notifications,
    markNotificationRead,
    toastMessage,
    logout,
  } = useAquaTrack();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  return (
    <div className="min-h-screen bg-[#061B2B] text-[#F3FAFA] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-60 shrink-0 bg-[#051522] border-r border-[#75E6DA]/12 no-print">
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#75E6DA]/10">
          <Link to="/" className="font-display text-lg font-bold tracking-tight text-[#F3FAFA]">
            AquaTrack
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
          <div className="space-y-0.5">
            <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#27D6C5]/80">
              Intelligence Suite
            </p>
            {INTELLIGENCE_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-[#087F8C]/35 text-[#27D6C5]'
                        : 'text-[#F3FAFA]/78 hover:text-[#F3FAFA] hover:bg-white/5'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </NavLink>
              );
            })}
          </div>

          <div className="space-y-0.5">
            <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#75E6DA]/60">
              Workspace Modules
            </p>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-[#087F8C]/30 text-[#27D6C5]'
                        : 'text-[#F3FAFA]/72 hover:text-[#F3FAFA] hover:bg-white/5'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        </nav>

        <div className="p-3 border-t border-[#75E6DA]/10 space-y-1">
          <NavLink
            to="/app/profile"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                isActive ? 'bg-[#087F8C]/30 text-[#27D6C5]' : 'text-[#F3FAFA]/75 hover:bg-white/5'
              }`
            }
          >
            <Settings className="w-4 h-4 shrink-0" />
            <span className="truncate">{user ? `${user.first_name} ${user.last_name}` : 'Profile'}</span>
          </NavLink>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium text-[#F3FAFA]/65 hover:text-[#FF927E] hover:bg-white/5 transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-64 max-w-[82vw] bg-[#051522] border-r border-[#75E6DA]/15 flex flex-col">
            <div className="h-16 px-5 flex items-center justify-between border-b border-[#75E6DA]/10">
              <span className="font-display text-lg font-bold text-[#F3FAFA]">AquaTrack</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-1.5 text-[#75E6DA] hover:text-[#F3FAFA]"
                aria-label="Close navigation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
              <div className="space-y-1">
                <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#27D6C5]/80">
                  Intelligence Suite
                </p>
                {INTELLIGENCE_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium ${
                          isActive ? 'bg-[#087F8C]/35 text-[#27D6C5]' : 'text-[#F3FAFA]/78 hover:bg-white/5'
                        }`
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>

              <div className="space-y-1">
                <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#75E6DA]/60">
                  Workspace Modules
                </p>
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium ${
                          isActive ? 'bg-[#087F8C]/30 text-[#27D6C5]' : 'text-[#F3FAFA]/75 hover:bg-white/5'
                        }`
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </div>
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Contextual Workspace Header */}
        <header className="sticky top-0 z-30 h-16 bg-[#061B2B]/95 border-b border-[#75E6DA]/12 px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#75E6DA] hover:bg-white/5"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Active Aquarium Selector */}
            <div className="flex items-center gap-2 min-w-0">
              <label htmlFor="active-tank-select" className="hidden sm:inline text-xs text-[#75E6DA]/80 shrink-0">
                Active Tank
              </label>
              <select
                id="active-tank-select"
                value={selectedAquariumId}
                onChange={(e) => setSelectedAquariumId(e.target.value)}
                className="max-w-[220px] sm:max-w-xs truncate px-3 py-1.5 rounded-lg bg-[#092D42] border border-[#75E6DA]/20 text-xs sm:text-sm font-medium text-[#F3FAFA] focus:outline-none focus:border-[#27D6C5]"
              >
                {aquariums.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.category})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            {/* Explicit Demo vs Django Live indicator (clean unboxed text) */}
            <Link
              to="/auth"
              className="hidden md:inline text-xs text-[#75E6DA]/85 hover:text-[#27D6C5] transition-colors whitespace-nowrap"
            >
              {mode === 'django_live' ? 'Django API · Authenticated' : 'Sample Demo Sandbox · Connect Django'}
            </Link>

            {/* Notifications Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative p-2 rounded-lg text-[#F3FAFA]/80 hover:text-[#27D6C5] hover:bg-white/5 transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#FF927E] text-[#061B2B] text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl ocean-panel-solid shadow-2xl p-4 z-50">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-display text-sm font-semibold text-[#F3FAFA]">Aquarium Alerts</h3>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-[#75E6DA] hover:text-[#F3FAFA]"
                    >
                      Close
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-[#F3FAFA]/60 py-4 text-center">No active alerts.</p>
                  ) : (
                    <div className="space-y-2 max-h-72 overflow-y-auto">
                      {notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`p-3 rounded-lg border text-xs ${
                            n.read
                              ? 'bg-[#061B2B]/50 border-[#75E6DA]/10 text-[#F3FAFA]/65'
                              : 'bg-[#061B2B] border-[#FF927E]/30 text-[#F3FAFA]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-medium">
                              {n.severity === 'alert' ? 'Alert: ' : n.severity === 'warning' ? 'Warning: ' : 'Note: '}
                              {n.title}
                            </p>
                            {!n.read && (
                              <button
                                type="button"
                                onClick={() => markNotificationRead(n.id)}
                                className="text-[11px] text-[#27D6C5] hover:underline shrink-0"
                              >
                                Mark read
                              </button>
                            )}
                          </div>
                          <p className="mt-1 text-[#F3FAFA]/70 leading-relaxed">{n.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main View */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Transient Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 ocean-hud rounded-xl px-4 py-3 text-xs font-medium text-[#F3FAFA] shadow-xl max-w-sm no-print"
        >
          <span
            className={
              toastMessage.tone === 'warning'
                ? 'text-[#FF927E]'
                : toastMessage.tone === 'success'
                ? 'text-[#27D6C5]'
                : 'text-[#75E6DA]'
            }
          >
            {toastMessage.tone === 'warning' ? 'Alert · ' : toastMessage.tone === 'success' ? 'Saved · ' : 'Info · '}
          </span>
          {toastMessage.text}
        </div>
      )}
    </div>
  );
}
