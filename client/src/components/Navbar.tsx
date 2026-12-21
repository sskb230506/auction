import { Link, useLocation } from 'react-router-dom';
import {
  BarChart3,
  Gavel,
  History,
  LogIn,
  LogOut,
  ShieldCheck,
  Tv,
  User,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAuction } from '../context/AuctionContext';

export function Navbar() {
  const location = useLocation();
  const { user, logout } = useAuth();
  const { connected, muted, toggleMute, snapshot, tvMode } = useAuction();

  if (tvMode) return null;

  const navItems = [
    { to: '/', label: 'Public Arena', icon: Tv, show: true },
    {
      to: '/captain',
      label: 'Captain Console',
      icon: UserCheck,
      show: !user || user.role === 'CAPTAIN',
    },
    {
      to: '/admin',
      label: 'Auctioneer Panel',
      icon: ShieldCheck,
      show: !user || user.role === 'ADMIN',
    },
    { to: '/history', label: 'History & Stats', icon: BarChart3, show: true },
  ];

  const status = snapshot?.state.status ?? 'NOT_STARTED';
  const statusBadge =
    status === 'RUNNING'
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
      : status === 'PAUSED'
        ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
        : status === 'COMPLETED'
          ? 'bg-sky-500/15 text-sky-300 border-sky-500/40'
          : 'bg-slate-800 text-slate-300 border-slate-700';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#070B14]/95 backdrop-blur-md">
      <div className="mx-auto max-w-[1600px] px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link to="/" className="flex items-center gap-2 group shrink-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center shadow-lg shadow-amber-500/20">
              <Gavel className="w-4 h-4 sm:w-5 sm:h-5 text-slate-950" />
            </div>
            <div className="min-w-0">
              <span className="font-display text-base sm:text-xl font-bold tracking-wide text-white block leading-none truncate">
                CRICKET AUCTION
              </span>
              <span className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-widest text-amber-400 block">
                Premier Arena Live
              </span>
            </div>
          </Link>

          <span
            className={`hidden sm:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${statusBadge}`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                status === 'RUNNING' ? 'bg-emerald-400 animate-ping' : 'bg-current'
              }`}
            />
            {status.replace('_', ' ')}
          </span>
        </div>

        {/* Tablet & Desktop Top Navigation */}
        <nav className="hidden md:flex items-center gap-1.5">
          {navItems
            .filter((item) => item.show)
            .map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'text-slate-300 hover:bg-slate-800/80 hover:text-white border border-transparent'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div
            title={connected ? 'Real-time Socket Connected' : 'Reconnecting...'}
            className={`inline-flex items-center gap-1.5 rounded-full px-2 sm:px-2.5 py-1 text-[10px] sm:text-[11px] font-medium border ${
              connected
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-red-500/30 bg-red-500/10 text-red-300'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-400' : 'bg-red-400'}`}
            />
            <span className="hidden sm:inline">{connected ? 'LIVE' : 'OFFLINE'}</span>
          </div>

          <button
            onClick={toggleMute}
            title={muted ? 'Unmute Sound Effects' : 'Mute Sound Effects'}
            className="rounded-xl border border-slate-700/80 bg-slate-900/90 p-2 text-slate-300 hover:text-white hover:border-slate-600 transition-colors min-w-[36px] min-h-[36px] flex items-center justify-center"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-red-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-amber-400" />
            )}
          </button>

          {user ? (
            <div className="flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/90 pl-2.5 pr-1 py-1">
              <div className="text-right hidden md:block">
                <p className="text-xs font-semibold text-white leading-none">{user.displayName}</p>
                <p className="text-[10px] text-amber-400 uppercase tracking-wider mt-0.5">
                  {user.role}
                </p>
              </div>
              <button
                onClick={logout}
                title="Sign out"
                className="inline-flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-slate-700 px-2 py-1.5 text-xs font-medium text-slate-200 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 px-2.5 sm:px-3 py-1.5 text-xs sm:text-sm font-semibold text-slate-950 transition-colors"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

export function MobileBottomNav() {
  const location = useLocation();
  const { user } = useAuth();
  const { tvMode } = useAuction();

  if (tvMode) return null;

  // Captain-specific 4-tab bottom navigation: Auction | My Team | History | Profile
  if (user?.role === 'CAPTAIN') {
    const search = new URLSearchParams(location.search);
    const activeTab = search.get('tab') || 'auction';

    const captainTabs = [
      {
        to: '/captain?tab=auction',
        label: 'Auction',
        icon: Gavel,
        active: location.pathname === '/captain' && activeTab === 'auction',
      },
      {
        to: '/captain?tab=team',
        label: 'My Team',
        icon: Users,
        active: location.pathname === '/captain' && activeTab === 'team',
      },
      {
        to: '/history',
        label: 'History',
        icon: History,
        active: location.pathname === '/history',
      },
      {
        to: '/captain?tab=profile',
        label: 'Profile',
        icon: User,
        active: location.pathname === '/captain' && activeTab === 'profile',
      },
    ];

    return (
      <nav
        aria-label="Captain Mobile Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-slate-800 bg-[#070B14]/95 backdrop-blur-lg pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4 h-16">
          {captainTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <Link
                key={tab.label}
                to={tab.to}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
                  tab.active ? 'text-amber-400' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className={`w-5 h-5 ${tab.active ? 'text-amber-400' : ''}`} />
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    );
  }

  // Public / Admin mobile bottom navigation
  const publicTabs = [
    {
      to: '/',
      label: 'Arena',
      icon: Tv,
      active: location.pathname === '/',
    },
    {
      to: '/history',
      label: 'History',
      icon: BarChart3,
      active: location.pathname === '/history',
    },
    user?.role === 'ADMIN'
      ? {
          to: '/admin',
          label: 'Admin',
          icon: ShieldCheck,
          active: location.pathname === '/admin',
        }
      : {
          to: '/login',
          label: 'Sign In',
          icon: LogIn,
          active: location.pathname === '/login',
        },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-slate-800 bg-[#070B14]/95 backdrop-blur-lg pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-3 h-16">
        {publicTabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <Link
              key={tab.label}
              to={tab.to}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
                tab.active ? 'text-amber-400' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
