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
          <ProtectedRoute roles={["CLIENT"]}>
            <ClientStorefront />
          </ProtectedRoute>
        }
      />
      <Route
        path="/orders"
        element={
          <ProtectedRoute roles={["CLIENT"]}>
            <ClientOrders />
          </ProtectedRoute>
        }
      />

      {/* Admin Routes */}
      <Route
        path="/admin/products"
        element={
          <ProtectedRoute roles={["ADMIN", "DEVELOPER"]}>
            <AdminProducts />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/orders"
        element={
          <ProtectedRoute roles={["ADMIN", "DEVELOPER"]}>
            <AdminOrders />
          </ProtectedRoute>
        }
      />

      {/* Developer Routes */}
      <Route
        path="/developer/schema"
        element={
          <ProtectedRoute roles={["DEVELOPER"]}>
            <DeveloperSchema />
          </ProtectedRoute>
        }
      />

      {/* Dashboard */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute roles={["ADMIN", "DEVELOPER"]}>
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
