import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './lib/auth';
import { PreferencesProvider } from './lib/preferences';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppFooter, AppHeader, MobileBottomNav, OnboardingModal } from './components/LayoutChrome';
import { HomePage } from './pages/HomePage';
import { ExplorePage } from './pages/ExplorePage';
import { PostTaskPage } from './pages/PostTaskPage';
import { TaskDetailPage } from './pages/TaskDetailPage';
import { MyTasksPage } from './pages/MyTasksPage';
import { WalletPage } from './pages/WalletPage';
import { MessagesPage } from './pages/MessagesPage';
import { ProfilePage } from './pages/ProfilePage';
import { DeliveryTrackingPage } from './pages/DeliveryTrackingPage';
import { InfoPage } from './pages/InfoPages';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';

function ShellRoutes() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  if (isAdminRoute) {
    return (
      <Routes>
        <Route path="/admin/*" element={<AdminDashboardPage />} />
      </Routes>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAF8] dark:bg-[#111C19] text-[#1F2937] dark:text-[#ECFDF5] transition-colors">
      <AppHeader />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/post-task" element={<PostTaskPage />} />
          <Route path="/tasks/:taskId" element={<TaskDetailPage />} />
          <Route path="/my-tasks" element={<MyTasksPage />} />
          <Route path="/delivery" element={<DeliveryTrackingPage />} />
          <Route path="/delivery/:taskId" element={<DeliveryTrackingPage />} />
          <Route path="/wallet" element={<WalletPage />} />
          <Route path="/messages" element={<MessagesPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/users/:userId" element={<ProfilePage />} />
          <Route path="/help" element={<InfoPage type="help" />} />
          <Route path="/guidelines" element={<InfoPage type="guidelines" />} />
          <Route path="/terms" element={<InfoPage type="terms" />} />
          <Route path="/privacy" element={<InfoPage type="privacy" />} />
          <Route path="*" element={<HomePage />} />
        </Routes>
      </main>
      <AppFooter />
      <MobileBottomNav />
      <OnboardingModal />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PreferencesProvider>
        <AuthProvider>
          <BrowserRouter>
            <ShellRoutes />
          </BrowserRouter>
        </AuthProvider>
      </PreferencesProvider>
    </ErrorBoundary>
  );
}
