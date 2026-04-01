import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth, useRole } from "../lib/auth";
import {
  ShoppingCart,
  Package,
  ClipboardList,
  Settings,
  LogOut,
  Menu,
  X,
  LayoutGrid,
  Database,
  FileText,
  ChevronRight,
  Users,
  ClipboardCheck,
} from "lucide-react";
import { Button } from "./ui/button";

const NAV_ITEMS = [
  { path: "/storefront", label: "New Order", icon: ShoppingCart, roles: ["CLIENT"] },
  { path: "/orders", label: "My Orders", icon: ClipboardList, roles: ["CLIENT"] },
  { path: "/manager/sessions", label: "Player Sessions", icon: Users, roles: ["CLIENT"] },
  { path: "/admin/products", label: "Products", icon: Package, roles: ["ADMIN", "DEVELOPER"] },
  { path: "/admin/orders", label: "All Orders", icon: FileText, roles: ["ADMIN", "DEVELOPER"] },
  { path: "/admin/staff-summary", label: "Staff Summary", icon: ClipboardCheck, roles: ["ADMIN", "DEVELOPER"] },
  { path: "/developer/schema", label: "Schema Manager", icon: Database, roles: ["DEVELOPER"] },
  { path: "/dashboard", label: "Dashboard", icon: LayoutGrid, roles: ["ADMIN", "DEVELOPER"] },
];

export const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const { role } = useRole();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const filteredNav = NAV_ITEMS.filter((item) => item.roles.includes(role));
  const isActive = (path) => {
    if (path === "/storefront") return ["/storefront", "/order/bulk", "/order/team", "/order/player-setup"].includes(location.pathname);
    if (path === "/manager/sessions") return location.pathname.startsWith("/manager/");
    return location.pathname === path;
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-[#09090b] flex" data-testid="app-layout">
      {/* Sidebar - Desktop */}
      <aside
        className="hidden lg:flex lg:flex-col w-64 border-r border-zinc-800/60 bg-[#09090b] fixed h-full z-30"
        data-testid="sidebar"
      >
        {/* Logo */}
        <div className="px-6 py-6 border-b border-zinc-800/60">
          <h1 className="text-2xl font-black tracking-tighter uppercase text-white leading-none">
            KAPPA
          </h1>
          <p className="text-[10px] font-bold tracking-[0.3em] uppercase text-zinc-600 mt-1">
            Australia B2B
          </p>
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 px-3 space-y-1" data-testid="sidebar-nav">
          {filteredNav.map((item) => {
            const active = isActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                data-testid={`nav-${item.label.toLowerCase().replace(/\s+/g, "-")}`}
                className={`flex items-center gap-3 px-4 py-3 text-sm font-medium uppercase tracking-wider rounded-sm transition-colors duration-200 ${
                  active
                    ? "sidebar-item-active text-white"
                    : "text-zinc-500 hover:bg-zinc-900 hover:text-white"
                }`}
              >
                <item.icon className="w-4 h-4" strokeWidth={1.5} />
                {item.label}
                {active && <ChevronRight className="w-3 h-3 ml-auto" />}
              </Link>
            );
          })}
        </nav>

        {/* User Info */}
        <div className="px-4 py-4 border-t border-zinc-800/60">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-sm bg-zinc-800 flex items-center justify-center text-xs font-bold text-white uppercase">
              {user?.name?.[0] || "U"}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{user?.name}</p>
              <p className="text-[10px] font-bold tracking-widest uppercase text-zinc-600">
                {role}
              </p>
            </div>
          </div>
          <Button
            data-testid="logout-button"
            onClick={handleLogout}
            variant="ghost"
            className="w-full justify-start text-zinc-500 hover:text-white hover:bg-transparent uppercase tracking-wider text-xs px-0"
          >
            <LogOut className="w-4 h-4 mr-2" strokeWidth={1.5} />
            Sign Out
          </Button>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-40 bg-[#09090b]/95 backdrop-blur-lg border-b border-zinc-800/60">
        <div className="flex items-center justify-between px-4 py-3">
          <h1 className="text-lg font-black tracking-tighter uppercase text-white">KAPPA</h1>
          <button
            data-testid="mobile-menu-toggle"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-zinc-400 hover:text-white transition-colors"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex" data-testid="mobile-sidebar">
          <div className="absolute inset-0 bg-black/80" onClick={() => setSidebarOpen(false)} />
          <div className="relative w-64 bg-[#09090b] border-r border-zinc-800/60 flex flex-col">
            <div className="px-6 py-6 border-b border-zinc-800/60">
              <h1 className="text-2xl font-black tracking-tighter uppercase text-white">KAPPA</h1>
            </div>
            <nav className="flex-1 py-4 px-3 space-y-1">
              {filteredNav.map((item) => {
                const active = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 text-sm font-medium uppercase tracking-wider rounded-sm transition-colors duration-200 ${
                      active
                        ? "sidebar-item-active text-white"
                        : "text-zinc-500 hover:bg-zinc-900 hover:text-white"
                    }`}
                  >
                    <item.icon className="w-4 h-4" strokeWidth={1.5} />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <div className="px-4 py-4 border-t border-zinc-800/60">
              <Button
                onClick={handleLogout}
                variant="ghost"
                className="w-full justify-start text-zinc-500 hover:text-white uppercase tracking-wider text-xs px-0"
              >
                <LogOut className="w-4 h-4 mr-2" strokeWidth={1.5} />
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 lg:ml-64 min-h-screen">
        <div className="pt-16 lg:pt-0">{children}</div>
      </main>
    </div>
  );
};
