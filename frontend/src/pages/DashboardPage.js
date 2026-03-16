import { useState, useEffect, useCallback } from "react";
import { statsAPI, ordersAPI } from "../lib/api";
import { Badge } from "../components/ui/badge";
import { toast } from "sonner";
import { Package, ClipboardList, TrendingUp, Box, Loader2 } from "lucide-react";

const statusClass = (status) => {
  const map = {
    PENDING: "status-pending",
    CONFIRMED: "status-confirmed",
    PROCESSING: "status-processing",
    SHIPPED: "status-shipped",
    COMPLETED: "status-completed",
  };
  return map[status] || "status-pending";
};

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [statsRes, ordersRes] = await Promise.all([
        statsAPI.get(),
        ordersAPI.getAll(),
      ]);
      setStats(statsRes.data);
      setRecentOrders(ordersRes.data.slice(0, 5));
    } catch {
      toast.error("Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="w-6 h-6 animate-spin text-zinc-500" />
      </div>
    );
  }

  const statCards = [
    {
      label: "Products",
      value: stats?.products || 0,
      icon: Package,
      color: "text-white",
    },
    {
      label: "Total Orders",
      value: stats?.orders || 0,
      icon: ClipboardList,
      color: "text-white",
    },
    {
      label: "Pending",
      value: stats?.pending_orders || 0,
      icon: TrendingUp,
      color: "text-yellow-500",
    },
    {
      label: "Units Ordered",
      value: stats?.total_units || 0,
      icon: Box,
      color: "text-red-500",
    },
  ];

  return (
    <div className="min-h-screen" data-testid="dashboard-page">
      {/* Header */}
      <div className="px-6 lg:px-8 py-8 border-b border-zinc-800/60">
        <h3 className="text-xs font-bold tracking-widest uppercase text-zinc-500">
          Overview
        </h3>
        <h1 className="text-2xl lg:text-3xl font-bold tracking-tight uppercase text-white mt-1">
          Dashboard
        </h1>
      </div>

      <div className="px-6 lg:px-8 py-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10 animate-stagger">
          {statCards.map((card) => (
            <div
              key={card.label}
              className="border border-zinc-800/60 rounded-sm p-5 hover:bg-zinc-900/30 transition-colors duration-200"
              data-testid={`stat-card-${card.label.toLowerCase().replace(/\s+/g, "-")}`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-bold tracking-widest uppercase text-zinc-600">
                  {card.label}
                </span>
                <card.icon className={`w-4 h-4 ${card.color}`} strokeWidth={1.5} />
              </div>
              <p className={`text-3xl font-black tracking-tighter ${card.color} font-mono`}>
                {card.value}
              </p>
            </div>
          ))}
        </div>

        {/* Recent Orders */}
        <div>
          <h2 className="text-sm font-bold tracking-widest uppercase text-zinc-400 mb-4">
            Recent Orders
          </h2>
          {recentOrders.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-zinc-800 rounded-sm">
              <ClipboardList className="w-8 h-8 text-zinc-700 mx-auto mb-3" strokeWidth={1.5} />
              <p className="text-zinc-600 text-sm uppercase tracking-wider">
                No orders yet
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {recentOrders.map((order) => (
                <div
                  key={order.id}
                  className="flex items-center justify-between px-5 py-3 border border-zinc-800/60 rounded-sm hover:bg-zinc-900/30 transition-colors duration-200"
                  data-testid={`recent-order-${order.id}`}
                >
                  <div className="flex items-center gap-4">
                    <p className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                      {order.po_number}
                    </p>
                    <p className="text-xs text-zinc-500">{order.client_name}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xs font-mono text-zinc-400">
                      {order.total_units} units
                    </span>
                    <Badge
                      className={`rounded-none uppercase tracking-widest text-[10px] px-2 py-0.5 font-bold ${statusClass(order.status)}`}
                    >
                      {order.status}
                    </Badge>
                    <span className="text-xs font-mono text-zinc-600">
                      {order.created_at?.slice(0, 10)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
