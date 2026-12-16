import React, { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  Package,
  Calendar,
  Users2,
  UserCheck,
  ShoppingBag,
  DollarSign,
  Shield,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronRight,
  ExternalLink,
  Search,
  Bell,
  Tag,
  TrendingUp,
  History,
  MessageSquareQuote,
  KeyRound,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  User as UserIcon
} from 'lucide-react';
import { apiFetch, formatDate, hasUserPermission, setAuthSession, getStoredToken, emitToast } from '../../services/api';
import { useLanguage, LanguageSwitcher } from '../../context/LanguageContext';
import useAutoRefresh from '../../hooks/useAutoRefresh';
import { useCurrency } from '../../context/CurrencyContext';
import CurrencySwitcher from '../public/CurrencySwitcher';
import ThemeSwitcher from '../common/ThemeSwitcher';
import logodaloka from '../../assets/logodaloka.png';

export default function DashboardLayout({
  user,
  onUserUpdated,
  activeTab,
  setActiveTab,
  onLogout,
  onViewPublicSite,
  children
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { t, lang } = useLanguage();
  const { formatPrice } = useCurrency();

  // Global Command Search (Ctrl+K)
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [cmdResults, setCmdResults] = useState({ bookings: [], customers: [], packages: [], schedules: [] });
  const [cmdLoading, setCmdLoading] = useState(false);

  // Notification Bell
  const [notifOpen, setNotifOpen] = useState(false);
  const [alerts, setAlerts] = useState(null);

  // Self-service Profile & Password Modal
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileName, setProfileName] = useState(user?.name || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' });
  const [profileSaving, setProfileSaving] = useState(false);

  useEffect(() => {
    setProfileName(user?.name || '');
  }, [user]);

  const fetchAlerts = useCallback(async () => {
    try {
      const res = await apiFetch('/dashboard/stats');
      if (res.success) {
        setAlerts(res.data?.operationalAlerts || null);
      }
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts, activeTab]);

  useAutoRefresh(fetchAlerts, { intervalMs: 30000 });

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setCmdOpen(false);
        setNotifOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!cmdOpen) return;
    if (!cmdQuery.trim()) {
      setCmdResults({ bookings: [], customers: [], packages: [], schedules: [] });
      return;
    }
    const timer = setTimeout(async () => {
      setCmdLoading(true);
      try {
        const res = await apiFetch(`/dashboard/search?q=${encodeURIComponent(cmdQuery.trim())}`);
        if (res.success) setCmdResults(res.data);
      } catch {
        // silent
      } finally {
        setCmdLoading(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [cmdQuery, cmdOpen]);

  const canViewPackages = hasUserPermission(user, 'packages', 'view');
  const canViewSchedules = hasUserPermission(user, 'schedules', 'view');
  const canViewGuides = hasUserPermission(user, 'guides', 'view');
  const canViewCustomers = hasUserPermission(user, 'customers', 'view');
  const canViewBookings = hasUserPermission(user, 'bookings', 'view');
  const canViewCashFlows = hasUserPermission(user, 'cash_flows', 'view');
  const canViewUsersRoles = hasUserPermission(user, 'users_roles', 'view');
  const isMasterAdmin = user?.role?.name === 'MASTER_ADMIN' || user?.role?.name === 'Master Admin';

  const menuGroups = [
    {
      title: lang === 'id' ? 'Utama' : 'Main',
      items: [
        {
          id: 'overview',
          label: t('menuOverview'),
          icon: <LayoutDashboard className="w-4 h-4" />,
          allowed: true
        }
      ]
    },
    {
      title: lang === 'id' ? 'Operasional & Penjualan' : 'Operations & Sales',
      items: [
        {
          id: 'packages',
          label: t('menuPackages'),
          icon: <Package className="w-4 h-4" />,
          allowed: canViewPackages
        },
        {
          id: 'schedules',
          label: t('menuSchedules'),
          icon: <Calendar className="w-4 h-4" />,
          allowed: canViewSchedules
        },
        {
          id: 'bookings',
          label: t('menuBookings'),
          icon: <ShoppingBag className="w-4 h-4" />,
          allowed: canViewBookings
        },
        {
          id: 'customers',
          label: t('menuCustomers'),
          icon: <UserCheck className="w-4 h-4" />,
          allowed: canViewCustomers
        },
        {
          id: 'guides',
          label: t('menuGuides'),
          icon: <Users2 className="w-4 h-4" />,
          allowed: canViewGuides
        },
        {
          id: 'promos',
          label: lang === 'id' ? 'Kode Promo' : 'Promo Codes',
          icon: <Tag className="w-4 h-4" />,
          allowed: canViewPackages
        }
      ]
    },
    {
      title: lang === 'id' ? 'Keuangan' : 'Finance',
      items: [
        {
          id: 'cash_flows',
          label: t('menuCashFlow'),
          icon: <DollarSign className="w-4 h-4" />,
          allowed: canViewCashFlows
        },
        {
          id: 'profitability',
          label: lang === 'id' ? 'Laba Rugi Trip' : 'Trip Profitability',
          icon: <TrendingUp className="w-4 h-4" />,
          allowed: canViewCashFlows
        }
      ]
    },
    {
      title: lang === 'id' ? 'Konten & Sistem' : 'Content & System',
      items: [
        {
          id: 'cms_content',
          label: lang === 'id' ? 'Testimoni & FAQ' : 'Testimonials & FAQ',
          icon: <MessageSquareQuote className="w-4 h-4" />,
          allowed: canViewPackages || isMasterAdmin
        },
        {
          id: 'activity_logs',
          label: lang === 'id' ? 'Activity Log' : 'Activity Logs',
          icon: <History className="w-4 h-4" />,
          allowed: true
        },
        {
          id: 'trash',
          label: 'Trash & Restore',
          icon: <Trash2 className="w-4 h-4" />,
          allowed: true
        },
        {
          id: 'roles_users',
          label: t('menuRolesUsers'),
          icon: <Shield className="w-4 h-4" />,
          allowed: canViewUsersRoles || isMasterAdmin
        },
        {
          id: 'settings',
          label: t('menuSettings'),
          icon: <Settings className="w-4 h-4" />,
          allowed: isMasterAdmin || canViewPackages
        }
      ]
    }
  ];

  const allMenuItems = menuGroups.flatMap((g) => g.items.map((item) => ({ ...item, groupTitle: g.title })));
  const activeMenuItem = allMenuItems.find((m) => m.id === activeTab);

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    setSidebarOpen(false);
  };

  const totalAlertCount =
    (alerts?.unpaidCount || 0) + (alerts?.noGuideCount || 0);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileMsg({ type: '', text: '' });
    try {
      const res = await apiFetch('/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({ name: profileName })
      });
      if (res.success && res.data) {
        const token = getStoredToken();
        if (token) setAuthSession(token, res.data);
        if (onUserUpdated) onUserUpdated(res.data);
      }
      if (currentPassword || newPassword) {
        await apiFetch('/auth/change-password', {
          method: 'POST',
          body: JSON.stringify({ currentPassword, newPassword })
        });
        setCurrentPassword('');
        setNewPassword('');
      }
      const msg = lang === 'id' ? 'Profil & keamanan akun berhasil diperbarui.' : 'Profile & security updated.';
      setProfileMsg({
        type: 'success',
        text: msg
      });
      emitToast('success', msg);
    } catch (err) {
      setProfileMsg({ type: 'error', text: err.message });
    } finally {
      setProfileSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100/80 dark:bg-slate-950 flex flex-col md:flex-row font-sans transition-colors">
      {/* Mobile Top Header */}
      <div className="md:hidden bg-slate-950 text-white px-4 py-3 flex items-center justify-between border-b border-slate-800 shadow-sm">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-1.5 -ml-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800"
            aria-label="Toggle sidebar"
          >
            {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
          <img
            src={logodaloka}
            alt="Daloka Travel"
            className="w-8 h-8 object-contain shrink-0 drop-shadow-sm"
          />
          <div className="flex items-center gap-1.5">
            <span className="font-black text-base tracking-tight text-white">{t('appName')}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800"
            title="Search (Ctrl+K)"
          >
            <Search className="w-5 h-5" />
          </button>
          <ThemeSwitcher darkSurface />
          <LanguageSwitcher dark />
        </div>
      </div>

      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/60 backdrop-blur-xs md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 shrink-0 bg-slate-950 text-slate-300 flex flex-col justify-between border-r border-slate-800/80 transition-transform duration-300 md:sticky md:top-0 md:h-screen md:translate-x-0 ${
          sidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        <div className="flex-1 min-h-0 flex flex-col">
          {/* Brand Logo */}
          <div className="px-5 py-4 border-b border-slate-800/80 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <img
                src={logodaloka}
                alt="Daloka Travel"
                className="w-10 h-10 object-contain shrink-0 drop-shadow-md"
              />
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-lg font-black text-white tracking-tight">{t('appName')}</span>
                </div>
                <span className="block text-[10px] font-medium text-slate-400 tracking-wide">
                  {t('appSubtitle')}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="md:hidden text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Current Logged-in User Profile Pill */}
          <div className="px-3 pt-3 pb-2 shrink-0">
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="w-full p-2.5 bg-slate-900/90 hover:bg-slate-900 rounded-2xl border border-slate-800 hover:border-slate-700 transition text-left"
              title={lang === 'id' ? 'Edit Profil & Password' : 'Edit Profile & Password'}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-sky-600 to-cyan-500 text-white font-bold flex items-center justify-center text-xs shrink-0 shadow-sm">
                  {user?.name ? user.name.slice(0, 2).toUpperCase() : 'DK'}
                </div>
                <div className="overflow-hidden flex-1">
                  <p className="text-xs font-bold text-white truncate">{user?.name || 'Staff'}</p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    <span className="text-[10px] font-semibold text-sky-300 uppercase tracking-wider truncate">
                      {user?.role?.name || 'Staff'}
                    </span>
                  </div>
                </div>
                <KeyRound className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              </div>
            </button>
          </div>

          {/* Grouped Navigation Links */}
          <nav className="flex-1 min-h-0 px-3 py-2 space-y-4 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {menuGroups.map((group) => {
              const visibleItems = group.items.filter((i) => i.allowed);
              if (visibleItems.length === 0) return null;
              return (
                <div key={group.title} className="space-y-0.5">
                  <p className="px-3 pb-1 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                    {group.title}
                  </p>
                  {visibleItems.map((item) => {
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectTab(item.id)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                          isActive
                            ? 'bg-sky-600 text-white shadow-sm shadow-sky-600/30'
                            : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 truncate">
                          <span className={isActive ? 'text-white' : 'text-slate-400'}>{item.icon}</span>
                          <span className="truncate">{item.label}</span>
                        </div>
                        {isActive && <ChevronRight className="w-3.5 h-3.5 text-sky-200 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-slate-800/80 space-y-1.5 shrink-0 bg-slate-950">
          <button
            type="button"
            onClick={onViewPublicSite}
            className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white text-xs font-semibold py-2 px-3 rounded-xl border border-slate-800 transition"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>{t('viewPublicCatalog')}</span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 hover:text-rose-200 text-xs font-semibold py-2 px-3 rounded-xl border border-rose-500/20 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t('logoutSystem')}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-x-hidden min-h-screen">
        {/* Top Navbar */}
        <header className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 h-16 px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 shrink-0 sticky top-0 z-20 transition-colors">
          <div className="flex items-center gap-3 min-w-0">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <span>Daloka</span>
                <span>/</span>
                <span className="text-sky-600 dark:text-sky-400">{activeMenuItem?.groupTitle || 'Workspace'}</span>
              </div>
              <h1 className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight truncate">
                {activeMenuItem?.label || 'Dashboard'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 text-xs shrink-0">
            {/* Global Command Search Trigger */}
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="hidden md:flex items-center gap-2.5 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-300 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 transition w-44 lg:w-56 justify-between"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{lang === 'id' ? 'Cari cepat...' : 'Quick search...'}</span>
              </span>
              <kbd className="text-[10px] font-bold bg-white dark:bg-slate-900 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-slate-400 shrink-0">
                Ctrl+K
              </kbd>
            </button>

            {/* Operational Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                className="relative p-2 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 transition"
                title={lang === 'id' ? 'Notifikasi Operasional' : 'Operational Alerts'}
              >
                <Bell className="w-4 h-4" />
                {totalAlertCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center shadow-sm">
                    {totalAlertCount > 9 ? '9+' : totalAlertCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="fixed inset-x-3 top-28 sm:top-auto sm:inset-x-auto sm:absolute sm:right-0 sm:mt-2 sm:w-80 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 p-4 z-50">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="font-bold text-slate-900 dark:text-white text-xs">
                      {lang === 'id' ? 'Peringatan Operasional' : 'Operational Alerts'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="space-y-2 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        setActiveTab('bookings');
                      }}
                      className="w-full text-left p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100/70 dark:hover:bg-amber-950/60 border border-amber-200/80 dark:border-amber-900/60 flex items-center justify-between transition"
                    >
                      <span className="text-amber-900 dark:text-amber-200 font-semibold flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                        {lang === 'id' ? 'Booking Belum Lunas / DP' : 'Unpaid / DP Bookings'}
                      </span>
                      <span className="font-black text-amber-800 dark:text-amber-300">{alerts?.unpaidCount || 0}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        setActiveTab('bookings');
                      }}
                      className="w-full text-left p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100/70 dark:hover:bg-rose-950/60 border border-rose-200/80 dark:border-rose-900/60 flex items-center justify-between transition"
                    >
                      <span className="text-rose-900 dark:text-rose-200 font-semibold flex items-center gap-2">
                        <Users2 className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                        {lang === 'id' ? 'Booking Tanpa Guide' : 'Bookings Without Guide'}
                      </span>
                      <span className="font-black text-rose-800 dark:text-rose-300">{alerts?.noGuideCount || 0}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            <CurrencySwitcher compact showRate rateClassName="hidden xl:inline-flex" />

            <ThemeSwitcher className="hidden md:inline-flex" />

            <LanguageSwitcher className="hidden md:inline-block" />

            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="flex items-center gap-2.5 pl-2 pr-2 py-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition text-left border border-transparent hover:border-slate-200 dark:hover:border-slate-700"
              title={lang === 'id' ? 'Edit Profil & Password' : 'Edit Profile & Password'}
            >
              <div className="text-right hidden sm:block">
                <p className="font-bold text-slate-800 dark:text-slate-100 leading-tight">{user?.name}</p>
                <p className="text-slate-400 text-[10px] font-semibold uppercase tracking-wide">
                  {user?.role?.name || 'Staff'}
                </p>
              </div>
              <div className="w-9 h-9 rounded-xl bg-sky-600 text-white font-bold flex items-center justify-center text-xs shadow-sm">
                {user?.name ? user.name.slice(0, 2).toUpperCase() : 'DK'}
              </div>
            </button>
          </div>
        </header>

        {/* Dynamic Child Page */}
        <div className="dashboard-theme-scope p-4 sm:p-6 lg:p-8 flex-1 max-w-[1600px] w-full mx-auto">{children}</div>
      </main>

      {/* Global Command Search Modal (Ctrl+K) */}
      {cmdOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-slate-950/75 backdrop-blur-sm flex items-start justify-center pt-20 px-4"
          onClick={() => setCmdOpen(false)}
        >
          <div
            className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3">
              <Search className="w-5 h-5 text-sky-600 dark:text-sky-400 shrink-0" />
              <input
                type="text"
                autoFocus
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                placeholder={
                  lang === 'id'
                    ? 'Cari kode booking, nama customer, paket wisata...'
                    : 'Search booking code, customer name, tour package...'
                }
                className="w-full text-sm bg-transparent text-slate-900 dark:text-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setCmdOpen(false)}
                className="text-xs font-bold text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800"
              >
                ESC
              </button>
            </div>
            <div className="max-h-96 overflow-y-auto p-4 space-y-4 text-xs">
              {cmdLoading && <p className="text-slate-400 text-center py-4">Searching...</p>}
              {!cmdLoading && !cmdQuery.trim() && (
                <div className="text-slate-400 text-center py-6">
                  {lang === 'id'
                    ? 'Ketik kata kunci untuk melompat ke Booking, Customer, Paket, atau Jadwal.'
                    : 'Type a keyword to jump to Bookings, Customers, Packages, or Schedules.'}
                </div>
              )}
              {!cmdLoading && cmdQuery.trim() && (
                <>
                  {cmdResults.bookings?.length > 0 && (
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-400 mb-1.5">Bookings</p>
                      <div className="space-y-1">
                        {cmdResults.bookings.map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => {
                              setCmdOpen(false);
                              setActiveTab('bookings');
                            }}
                            className="w-full text-left p-2.5 rounded-xl hover:bg-sky-50 dark:hover:bg-slate-800 flex items-center justify-between"
                          >
                            <div>
                              <span className="font-bold text-slate-900 dark:text-white">{b.booking_code}</span>
                              <span className="text-slate-500 dark:text-slate-400 ml-2">
                                {b.customer?.customer_name} • {b.package?.package_name}
                              </span>
                            </div>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                              {b.payment_status}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {cmdResults.customers?.length > 0 && (
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-400 mb-1.5">Customers</p>
                      <div className="space-y-1">
                        {cmdResults.customers.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              setCmdOpen(false);
                              setActiveTab('customers');
                            }}
                            className="w-full text-left p-2.5 rounded-xl hover:bg-sky-50 dark:hover:bg-slate-800 flex items-center justify-between"
                          >
                            <span className="font-bold text-slate-900 dark:text-white">{c.customer_name}</span>
                            <span className="text-slate-500 dark:text-slate-400">{c.whatsapp_number}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {cmdResults.packages?.length > 0 && (
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-400 mb-1.5">Tour Packages</p>
                      <div className="space-y-1">
                        {cmdResults.packages.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              setCmdOpen(false);
                              setActiveTab('packages');
                            }}
                            className="w-full text-left p-2.5 rounded-xl hover:bg-sky-50 dark:hover:bg-slate-800 flex items-center justify-between"
                          >
                            <span className="font-bold text-slate-900 dark:text-white">{p.package_name}</span>
                            <span className="text-slate-500 dark:text-slate-400">{formatPrice(p.price, lang)}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {cmdResults.schedules?.length > 0 && (
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-400 mb-1.5">Schedules</p>
                      <div className="space-y-1">
                        {cmdResults.schedules.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => {
                              setCmdOpen(false);
                              setActiveTab('schedules');
                            }}
                            className="w-full text-left p-2.5 rounded-xl hover:bg-sky-50 dark:hover:bg-slate-800 flex items-center justify-between"
                          >
                            <span className="font-bold text-slate-900 dark:text-white">{s.package?.package_name || 'Schedule'}</span>
                            <span className="text-slate-500 dark:text-slate-400">{formatDate(s.schedule_date, lang)}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {!cmdResults.bookings?.length &&
                    !cmdResults.customers?.length &&
                    !cmdResults.packages?.length &&
                    !cmdResults.schedules?.length && (
                      <p className="text-center text-slate-400 py-6">
                        {lang === 'id' ? 'Tidak ada hasil ditemukan.' : 'No matching results found.'}
                      </p>
                    )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Self-Service Profile & Change Password Modal */}
      {profileOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 dark:bg-slate-950/75 backdrop-blur-sm flex items-center justify-center px-4"
          onClick={() => setProfileOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-sky-100 dark:bg-sky-500/20 text-sky-600 dark:text-sky-300 flex items-center justify-center">
                  <UserIcon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 dark:text-white text-base">
                    {lang === 'id' ? 'Profil & Keamanan Akun' : 'Profile & Account Security'}
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">@{user?.username}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {profileMsg.text && (
              <div
                className={`mb-4 p-3 rounded-xl text-xs flex items-center gap-2 ${
                  profileMsg.type === 'success'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900'
                    : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{profileMsg.text}</span>
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {lang === 'id' ? 'Nama Lengkap' : 'Full Name'}
                </label>
                <input
                  type="text"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  required
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                <p className="font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[10px] mb-2">
                  {lang === 'id' ? 'Ganti Password (Opsional)' : 'Change Password (Optional)'}
                </p>
                <div className="space-y-3">
                  <input
                    type="password"
                    placeholder={lang === 'id' ? 'Password saat ini' : 'Current password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                  <input
                    type="password"
                    placeholder={lang === 'id' ? 'Password baru (min. 6 karakter)' : 'New password (min. 6 chars)'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setProfileOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold"
                >
                  {lang === 'id' ? 'Tutup' : 'Close'}
                </button>
                <button
                  type="submit"
                  disabled={profileSaving}
                  className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold disabled:opacity-50"
                >
                  {profileSaving ? '...' : lang === 'id' ? 'Simpan' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
