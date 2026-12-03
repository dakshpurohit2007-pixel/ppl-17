import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import LoadingScreen from './components/common/LoadingScreen';

// Public Pages
import HomePage from './pages/public/HomePage';
import RegisterPage from './pages/public/RegisterPage';
import RegistrationConfirmationPage from './pages/public/RegistrationConfirmationPage';
import PaymentStatusPage from './pages/public/PaymentStatusPage';
import RegisteredPlayersPage from './pages/public/RegisteredPlayersPage';
import RegisteredTeamsPage from './pages/public/RegisteredTeamsPage';
import TeamProfilePage from './pages/public/TeamProfilePage';
import AboutPage from './pages/public/AboutPage';
import SchedulePage from './pages/public/SchedulePage';
import LiveAuctionPage from './pages/public/LiveAuctionPage';
import AuctionResultsPage from './pages/public/AuctionResultsPage';
import RulesPage from './pages/public/RulesPage';
import FaqsPage from './pages/public/FaqsPage';
import ContactPage from './pages/public/ContactPage';
import PrivacyPolicyPage from './pages/public/PrivacyPolicyPage';
import TermsPage from './pages/public/TermsPage';
import ProjectorScreenPage from './pages/public/ProjectorScreenPage';

// Admin Pages
import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminRegistrationsPage from './pages/admin/AdminRegistrationsPage';
import AdminPlayerDatabasePage from './pages/admin/AdminPlayerDatabasePage';
import AdminPaymentVerificationPage from './pages/admin/AdminPaymentVerificationPage';
import AdminTeamManagementPage from './pages/admin/AdminTeamManagementPage';
import AdminAuctionManagementPage from './pages/admin/AdminAuctionManagementPage';
import AdminLiveAuctionPage from './pages/admin/AdminLiveAuctionPage';
import AdminAuctionStudioPage from './pages/admin/AdminAuctionStudioPage';
import AdminAuctionResultsPage from './pages/admin/AdminAuctionResultsPage';
import AdminReportsPage from './pages/admin/AdminReportsPage';
import AdminNotificationsPage from './pages/admin/AdminNotificationsPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';

function ProtectedAdminRoute({ children }) {
  const { isAdmin, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-[#080B14] flex items-center justify-center">
        <LoadingScreen label="Verifying administrator session..." />
      </div>
    );
  }
  if (!isAdmin) {
    return <Navigate to="/admin/login" replace />;
  }
  return children;
}

export default function App() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<HomePage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/registration-confirmation" element={<RegistrationConfirmationPage />} />
      <Route path="/payment-status" element={<PaymentStatusPage />} />
      <Route path="/players" element={<RegisteredPlayersPage />} />
      <Route path="/teams" element={<RegisteredTeamsPage />} />
      <Route path="/teams/:id" element={<TeamProfilePage />} />
      <Route path="/about" element={<AboutPage />} />
      <Route path="/schedule" element={<SchedulePage />} />
      <Route path="/live-auction" element={<LiveAuctionPage />} />
      <Route path="/results" element={<AuctionResultsPage />} />
      <Route path="/rules" element={<RulesPage />} />
      <Route path="/faqs" element={<FaqsPage />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
      <Route path="/terms" element={<TermsPage />} />

      {/* Public 16:9 Projector Screen */}
      <Route path="/studio/projector" element={<ProjectorScreenPage />} />

      {/* Admin Auth */}
      <Route path="/admin/login" element={<AdminLoginPage />} />

      {/* Protected Admin Routes */}
      <Route
        path="/admin"
        element={
          <ProtectedAdminRoute>
            <AdminDashboardPage />
          </ProtectedAdminRoute>
        }
      />
      <Route
        path="/admin/registrations"
        element={
          <ProtectedAdminRoute>
            <AdminRegistrationsPage />
          </ProtectedAdminRoute>
        }
      />
      <Route
        path="/admin/players"
        element={
          <ProtectedAdminRoute>
            <AdminPlayerDatabasePage />
          </ProtectedAdminRoute>
        }
      />
      <Route
        path="/admin/payments"
        element={
          <ProtectedAdminRoute>
            <AdminPaymentVerificationPage />
          </ProtectedAdminRoute>
        }
      />
      <Route
        path="/admin/teams"
        element={
          <ProtectedAdminRoute>
            <AdminTeamManagementPage />
          </ProtectedAdminRoute>
        }
      />
      <Route
        path="/admin/auction-setup"
        element={
          <ProtectedAdminRoute>
            <AdminAuctionManagementPage />
          </ProtectedAdminRoute>
        }
      />
      <Route
        path="/admin/live-auction"
        element={
          <ProtectedAdminRoute>
            <AdminLiveAuctionPage />
          </ProtectedAdminRoute>
        }
      />
      <Route
        path="/admin/studio"
        element={
          <ProtectedAdminRoute>
            <AdminAuctionStudioPage />
          </ProtectedAdminRoute>
        }
      />
      <Route
        path="/admin/results"
        element={
          <ProtectedAdminRoute>
            <AdminAuctionResultsPage />
          </ProtectedAdminRoute>
        }
      />
      <Route
        path="/admin/reports"
        element={
          <ProtectedAdminRoute>
            <AdminReportsPage />
          </ProtectedAdminRoute>
        }
      />
      <Route
        path="/admin/notifications"
        element={
          <ProtectedAdminRoute>
            <AdminNotificationsPage />
          </ProtectedAdminRoute>
        }
      />
      <Route
        path="/admin/settings"
        element={
          <ProtectedAdminRoute>
            <AdminSettingsPage />
          </ProtectedAdminRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
