import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PreferencesProvider } from './lib/preferences';
import { AuthProvider, useAuth } from './lib/auth';
import { LayoutChrome } from './components/LayoutChrome';
import { NirvorMark } from './components/NirvorLogo';
import { LandingSignUpPage } from './pages/LandingSignUpPage';
import { HomePage } from './pages/HomePage';
import { ExplorePage } from './pages/ExplorePage';
import { PostTaskPage } from './pages/PostTaskPage';
import { TaskDetailPage } from './pages/TaskDetailPage';
import { MyTasksPage } from './pages/MyTasksPage';
import { MessagesPage } from './pages/MessagesPage';
import { DeliveryTrackingPage } from './pages/DeliveryTrackingPage';
import { ProfilePage } from './pages/ProfilePage';
import { InfoPages } from './pages/InfoPages';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';

function MarketplaceLayout({ children }: { children: React.ReactNode }) {
  return <LayoutChrome>{children}</LayoutChrome>;
}

function RootRoute() {
  const { firebaseUser, isGuest, authReady } = useAuth();

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAF8] dark:bg-[#0F1A16]">
        <NirvorMark size={40} className="animate-pulse" />
      </div>
    );
  }

  if (firebaseUser || isGuest) {
    return (
      <MarketplaceLayout>
        <HomePage />
      </MarketplaceLayout>
    );
  }

  return <LandingSignUpPage initialMode="signup" />;
}

export function App() {
  return (
    <PreferencesProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Dedicated Admin Panel (strictly gated, independent chrome) */}
            <Route path="/admin/*" element={<AdminDashboardPage />} />

            {/* Dedicated Landing Sign-Up & Introduction Routes */}
            <Route path="/signup" element={<LandingSignUpPage initialMode="signup" />} />
            <Route path="/welcome" element={<LandingSignUpPage initialMode="signup" />} />
            <Route path="/login" element={<LandingSignUpPage initialMode="login" />} />

            {/* Public & Authenticated Marketplace Routes */}
            <Route path="/" element={<RootRoute />} />
            <Route path="/explore" element={<MarketplaceLayout><ExplorePage /></MarketplaceLayout>} />
            <Route path="/post-task" element={<MarketplaceLayout><PostTaskPage /></MarketplaceLayout>} />
            <Route path="/tasks/:taskId" element={<MarketplaceLayout><TaskDetailPage /></MarketplaceLayout>} />
            <Route path="/my-tasks" element={<MarketplaceLayout><MyTasksPage /></MarketplaceLayout>} />
            <Route path="/delivery" element={<MarketplaceLayout><DeliveryTrackingPage /></MarketplaceLayout>} />
            <Route path="/delivery/:taskId" element={<MarketplaceLayout><DeliveryTrackingPage /></MarketplaceLayout>} />
            <Route path="/messages" element={<MarketplaceLayout><MessagesPage /></MarketplaceLayout>} />
            <Route path="/profile" element={<MarketplaceLayout><ProfilePage /></MarketplaceLayout>} />
            <Route path="/users/:userId" element={<MarketplaceLayout><ProfilePage /></MarketplaceLayout>} />

            {/* Redirect legacy wallet route cleanly during free initial launch */}
            <Route path="/wallet" element={<Navigate to="/my-tasks" replace />} />

            {/* Info, Onboarding & Policy Pages */}
            <Route path="/become-a-provider" element={<MarketplaceLayout><InfoPages page="become-a-provider" /></MarketplaceLayout>} />
            <Route path="/about" element={<MarketplaceLayout><InfoPages page="about" /></MarketplaceLayout>} />
            <Route path="/faq" element={<MarketplaceLayout><InfoPages page="faq" /></MarketplaceLayout>} />
            <Route path="/contact" element={<MarketplaceLayout><InfoPages page="contact" /></MarketplaceLayout>} />
            <Route path="/help" element={<MarketplaceLayout><InfoPages page="help" /></MarketplaceLayout>} />
            <Route path="/guidelines" element={<MarketplaceLayout><InfoPages page="guidelines" /></MarketplaceLayout>} />
            <Route path="/terms" element={<MarketplaceLayout><InfoPages page="terms" /></MarketplaceLayout>} />
            <Route path="/privacy" element={<MarketplaceLayout><InfoPages page="privacy" /></MarketplaceLayout>} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </PreferencesProvider>
  );
}

export default App;
