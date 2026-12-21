import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AuctionProvider, useAuction } from './context/AuctionContext';
import { MobileBottomNav, Navbar } from './components/Navbar';
import { PublicDashboard } from './pages/PublicDashboard';

const CaptainView = lazy(() =>
  import('./pages/CaptainView').then((m) => ({ default: m.CaptainView })),
);
const AdminPanel = lazy(() =>
  import('./pages/AdminPanel').then((m) => ({ default: m.AdminPanel })),
);
const HistoryPage = lazy(() =>
  import('./pages/HistoryPage').then((m) => ({ default: m.HistoryPage })),
);
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })),
);

function RouteLoader() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="w-9 h-9 border-4 border-[#C8A96B] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

function AppShell() {
  const { tvMode } = useAuction();

  return (
    <div className="min-h-screen arena-grid-bg text-[#F2EFE5] flex flex-col overflow-x-hidden">
      <Navbar />
      <main className={`flex-1 ${tvMode ? '' : 'pb-20 md:pb-6'}`}>
        <Suspense fallback={<RouteLoader />}>
          <Routes>
            <Route path="/" element={<PublicDashboard />} />
            <Route path="/captain" element={<CaptainView />} />
            <Route path="/admin" element={<AdminPanel />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
      <MobileBottomNav />
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AuctionProvider>
          <AppShell />
        </AuctionProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
