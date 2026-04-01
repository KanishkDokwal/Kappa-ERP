import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth, useRole } from "./lib/auth";
import { Toaster } from "./components/ui/sonner";
import { Layout } from "./components/Layout";
import LoginPage from "./pages/LoginPage";
import ClientStorefront from "./pages/ClientStorefront";
import ClientOrders from "./pages/ClientOrders";
import AdminProducts from "./pages/AdminProducts";
import AdminOrders from "./pages/AdminOrders";
import DeveloperSchema from "./pages/DeveloperSchema";
import DashboardPage from "./pages/DashboardPage";
import OrderGateway from "./pages/OrderGateway";
import TeamOrderPage from "./pages/TeamOrderPage";
import PlayerSetupPage from "./pages/PlayerSetupPage";
import PlayerStorefront from "./pages/PlayerStorefront";
import ManagerDashboard from "./pages/ManagerDashboard";
import ManagerSessionDetail from "./pages/ManagerSessionDetail";
import StaffSummaryPage from "./pages/StaffSummaryPage";

// Role constants to avoid inline array allocations
const ROLES_CLIENT = ["CLIENT"];
const ROLES_ADMIN_DEV = ["ADMIN", "DEVELOPER"];
const ROLES_DEV = ["DEVELOPER"];

const ProtectedRoute = ({ children, roles }) => {
  const { user, loading } = useAuth();
  const { role } = useRole();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#09090b] flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-zinc-700 border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(role)) return <Navigate to="/" replace />;

  return <Layout>{children}</Layout>;
};

const HomeRedirect = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#09090b] flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-zinc-700 border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  if (user.role === "CLIENT") return <Navigate to="/storefront" replace />;
  return <Navigate to="/dashboard" replace />;
};

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<HomeRedirect />} />

      {/* Client Routes */}
      <Route
        path="/storefront"
        element={
          <ProtectedRoute roles={ROLES_CLIENT}>
            <OrderGateway />
          </ProtectedRoute>
        }
      />
      <Route
        path="/order/bulk"
        element={
          <ProtectedRoute roles={ROLES_CLIENT}>
            <ClientStorefront />
          </ProtectedRoute>
        }
      />
      <Route
        path="/order/team"
        element={
          <ProtectedRoute roles={ROLES_CLIENT}>
            <TeamOrderPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/order/player-setup"
        element={
          <ProtectedRoute roles={ROLES_CLIENT}>
            <PlayerSetupPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/orders"
        element={
          <ProtectedRoute roles={ROLES_CLIENT}>
            <ClientOrders />
          </ProtectedRoute>
        }
      />
      <Route
        path="/manager/sessions"
        element={
          <ProtectedRoute roles={ROLES_CLIENT}>
            <ManagerDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/manager/sessions/:sessionId"
        element={
          <ProtectedRoute roles={ROLES_CLIENT}>
            <ManagerSessionDetail />
          </ProtectedRoute>
        }
      />

      {/* Player Public Route (no auth) */}
      <Route path="/player/:code" element={<PlayerStorefront />} />

      {/* Admin Routes */}
      <Route
        path="/admin/products"
        element={
          <ProtectedRoute roles={ROLES_ADMIN_DEV}>
            <AdminProducts />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/orders"
        element={
          <ProtectedRoute roles={ROLES_ADMIN_DEV}>
            <AdminOrders />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/staff-summary"
        element={
          <ProtectedRoute roles={ROLES_ADMIN_DEV}>
            <StaffSummaryPage />
          </ProtectedRoute>
        }
      />

      {/* Developer Routes */}
      <Route
        path="/developer/schema"
        element={
          <ProtectedRoute roles={ROLES_DEV}>
            <DeveloperSchema />
          </ProtectedRoute>
        }
      />

      {/* Dashboard */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute roles={ROLES_ADMIN_DEV}>
            <DashboardPage />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: "#18181b",
              border: "1px solid #27272a",
              color: "#fafafa",
              fontFamily: "'Inter', sans-serif",
            },
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
