import React, { useState, useEffect, useCallback } from 'react';
import { apiFetch, getStoredToken, getStoredUser, clearAuthSession } from './services/api';
import useAutoRefresh from './hooks/useAutoRefresh';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { CurrencyProvider } from './context/CurrencyContext';
import { ThemeProvider } from './context/ThemeContext';

// Public Components
import PublicNavbar from './components/public/PublicNavbar';
import HeroSection from './components/public/HeroSection';
import ReadySchedulesSection from './components/public/ReadySchedulesSection';
import PackagesCatalogSection from './components/public/PackagesCatalogSection';
import PackageDetailModal from './components/public/PackageDetailModal';
import WhyChooseUsSection from './components/public/WhyChooseUsSection';
import TestimonialsSection from './components/public/TestimonialsSection';
import FaqSection from './components/public/FaqSection';
import PublicFooter from './components/public/PublicFooter';

// Hidden Login Component
import HiddenLoginPage from './components/auth/HiddenLoginPage';

// Dashboard Components
import DashboardLayout from './components/dashboard/DashboardLayout';
import DashboardOverview from './components/dashboard/DashboardOverview';
import PackagesModule from './components/dashboard/PackagesModule';
import SchedulesModule from './components/dashboard/SchedulesModule';
import GuidesModule from './components/dashboard/GuidesModule';
import CustomersModule from './components/dashboard/CustomersModule';
import BookingsModule from './components/dashboard/BookingsModule';
import CashFlowModule from './components/dashboard/CashFlowModule';
import RolesUsersModule from './components/dashboard/RolesUsersModule';
import SettingsModule from './components/dashboard/SettingsModule';
import InvoiceModal from './components/dashboard/InvoiceModal';
import PromosModule from './components/dashboard/PromosModule';
import ProfitabilityModule from './components/dashboard/ProfitabilityModule';
import ActivityLogsModule from './components/dashboard/ActivityLogsModule';
import CmsContentModule from './components/dashboard/CmsContentModule';
import TrashModule from './components/dashboard/TrashModule';
import ToastContainer from './components/common/ToastContainer';

function AppContent() {
  // Routing mode: 'public' | 'login' (/gerbang-operasional) | 'dashboard'
  const [currentRoute, setCurrentRoute] = useState('public');
  const [currentUser, setCurrentUser] = useState(null);

  // Public Catalog Data
  const [packages, setPackages] = useState([]);
  const [readySchedules, setReadySchedules] = useState([]);
  const [settings, setSettings] = useState(null);
  const [selectedPackageForDetail, setSelectedPackageForDetail] = useState(null);

  // Public Filter States
  const [searchKeyword, setSearchKeyword] = useState('');

  // Dashboard state (synced with ?tab= query param)
  const [dashboardTab, setDashboardTabState] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('tab') || 'overview';
  });
  const [activeInvoiceBooking, setActiveInvoiceBooking] = useState(null);

  const setDashboardTab = (tab) => {
    setDashboardTabState(tab);
    if (window.location.pathname.toLowerCase() === '/dashboard') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', tab);
      window.history.replaceState({}, '', url.pathname + url.search);
    }
  };

  useLanguage();

  // Sync URL route on mount and popstate
  const syncRouteWithLocation = () => {
    const path = window.location.pathname.toLowerCase();
    const token = getStoredToken();
    const user = getStoredUser();

    if (path === '/gerbang-operasional') {
      if (token && user) {
        setCurrentUser(user);
        setCurrentRoute('dashboard');
        window.history.replaceState({}, '', '/dashboard');
      } else {
        setCurrentRoute('login');
      }
    } else if (path === '/dashboard') {
      if (token && user) {
        setCurrentUser(user);
        setCurrentRoute('dashboard');
      } else {
        setCurrentRoute('login');
        window.history.replaceState({}, '', '/gerbang-operasional');
      }
    } else {
      setCurrentRoute('public');
    }
  };

  useEffect(() => {
    syncRouteWithLocation();
    window.addEventListener('popstate', syncRouteWithLocation);
    return () => window.removeEventListener('popstate', syncRouteWithLocation);
  }, []);

  // Fetch public data on load and periodic auto-refresh
  const fetchPublicData = useCallback(async () => {
    try {
      const [pkgRes, schedRes, setRes] = await Promise.all([
        apiFetch('/public/packages'),
        apiFetch('/public/ready-schedules'),
        apiFetch('/public/settings')
      ]);

      if (pkgRes.success) setPackages(pkgRes.data);
      if (schedRes.success) setReadySchedules(schedRes.data);
      if (setRes.success) setSettings(setRes.data);
    } catch (err) {
      console.error('Error fetching public catalog:', err);
    }
  }, []);

  useEffect(() => {
    fetchPublicData();
  }, [fetchPublicData]);

  useAutoRefresh(fetchPublicData, {
    intervalMs: 30000,
    enabled: currentRoute === 'public',
  });

  // Handle Login Success
  const handleLoginSuccess = (user) => {
    setCurrentUser(user);
    setCurrentRoute('dashboard');
    window.history.pushState({}, '', '/dashboard');
  };

  // Handle Logout
  const handleLogout = () => {
    clearAuthSession();
    setCurrentUser(null);
    setCurrentRoute('public');
    window.history.pushState({}, '', '/');
    fetchPublicData();
  };

  // Navigate to public view (re-fetch so dashboard changes appear immediately)
  const handleViewPublicSite = () => {
    setCurrentRoute('public');
    window.history.pushState({}, '', '/');
    fetchPublicData();
  };

  // Filter public packages by search keyword
  const filteredPackages = packages.filter((pkg) => {
    if (searchKeyword.trim()) {
      const term = searchKeyword.toLowerCase();
      const matchName = pkg.package_name?.toLowerCase().includes(term);
      const matchVisit = pkg.visit_list?.toLowerCase().includes(term);
      const matchDesc = pkg.description?.toLowerCase().includes(term);
      if (!matchName && !matchVisit && !matchDesc) return false;
    }
    return true;
  });

  // ==========================================
  // ROUTE 1: HIDDEN LOGIN (/gerbang-operasional)
  // ==========================================
  if (currentRoute === 'login') {
    return (
      <HiddenLoginPage
        onLoginSuccess={handleLoginSuccess}
        onBackToPublic={handleViewPublicSite}
      />
    );
  }

  // ==========================================
  // ROUTE 2: BACKOFFICE DASHBOARD
  // ==========================================
  if (currentRoute === 'dashboard') {
    return (
      <DashboardLayout
        user={currentUser}
        onUserUpdated={(updated) => setCurrentUser(updated)}
        activeTab={dashboardTab}
        setActiveTab={setDashboardTab}
        onLogout={handleLogout}
        onViewPublicSite={handleViewPublicSite}
      >
        {dashboardTab === 'overview' && (
          <DashboardOverview
            user={currentUser}
            onNavigateToTab={(tab) => setDashboardTab(tab)}
            onViewInvoice={(b) => setActiveInvoiceBooking(b)}
          />
        )}
        {dashboardTab === 'packages' && <PackagesModule user={currentUser} />}
        {dashboardTab === 'schedules' && <SchedulesModule user={currentUser} />}
        {dashboardTab === 'guides' && <GuidesModule user={currentUser} />}
        {dashboardTab === 'customers' && (
          <CustomersModule
            user={currentUser}
            onViewInvoice={(b) => setActiveInvoiceBooking(b)}
          />
        )}
        {dashboardTab === 'bookings' && (
          <BookingsModule
            user={currentUser}
            onViewInvoice={(b) => setActiveInvoiceBooking(b)}
          />
        )}
        {dashboardTab === 'cash_flows' && <CashFlowModule user={currentUser} />}
        {dashboardTab === 'promos' && <PromosModule user={currentUser} />}
        {dashboardTab === 'profitability' && <ProfitabilityModule user={currentUser} />}
        {dashboardTab === 'cms_content' && <CmsContentModule user={currentUser} />}
        {dashboardTab === 'activity_logs' && <ActivityLogsModule user={currentUser} />}
        {dashboardTab === 'trash' && <TrashModule />}
        {dashboardTab === 'roles_users' && <RolesUsersModule user={currentUser} />}
        {dashboardTab === 'settings' && (
          <SettingsModule
            user={currentUser}
            onSettingsUpdated={(newSet) => setSettings(newSet)}
          />
        )}

        {/* Global Invoice Modal */}
        {activeInvoiceBooking && (
          <InvoiceModal
            booking={activeInvoiceBooking}
            settings={settings}
            onClose={() => setActiveInvoiceBooking(null)}
          />
        )}
      </DashboardLayout>
    );
  }

  // ==========================================
  // ROUTE 3: PUBLIC CMS TRAVEL SITE (Ref: open-trip.id)
  // ==========================================
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col font-sans transition-colors">
      {/* Public Navbar (strictly NO login button) */}
      <PublicNavbar
        settings={settings}
        onNavigateToSection={(id) => {
          const el = document.getElementById(id);
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      <main className="flex-1">
        {/* Hero Section */}
        <HeroSection />

        {/* Section: Curated Packages Catalog (shown first right after hero) */}
        <PackagesCatalogSection
          packages={filteredPackages}
          settings={settings}
          searchKeyword={searchKeyword}
          setSearchKeyword={setSearchKeyword}
          onOpenDetailModal={(pkg) => setSelectedPackageForDetail(pkg)}
        />

        {/* Section: Check Availability & Custom Trip Inquiry */}
        <ReadySchedulesSection
          packages={packages}
          schedules={readySchedules}
          settings={settings}
          onSelectPackage={(pkg) => setSelectedPackageForDetail(pkg)}
        />

        {/* Section: About Daloka & Why Choose Us */}
        <WhyChooseUsSection settings={settings} />

        {/* Section: Testimoni Wisatawan */}
        <TestimonialsSection />

        {/* Section: FAQ */}
        <FaqSection />
      </main>

      {/* Public Footer (strictly NO login link) */}
      <PublicFooter settings={settings} />

      {/* Detail Package & Itinerary Modal */}
      {selectedPackageForDetail && (
        <PackageDetailModal
          pkg={selectedPackageForDetail}
          settings={settings}
          onClose={() => setSelectedPackageForDetail(null)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <CurrencyProvider>
          <ToastContainer />
          <AppContent />
        </CurrencyProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
