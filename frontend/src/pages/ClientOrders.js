import { useState, useEffect, useCallback } from "react";
import { ordersAPI } from "../lib/api";
import { Badge } from "../components/ui/badge";
import { toast } from "sonner";
import { ClipboardList, Loader2, ChevronDown, ChevronUp } from "lucide-react";

const SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL"];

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

export default function ClientOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);

  const loadOrders = useCallback(async () => {
    try {
      const res = await ordersAPI.getAll();
      setOrders(res.data);
    } catch {
      toast.error("Failed to load orders");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="w-6 h-6 animate-spin text-zinc-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen" data-testid="client-orders-page">
      {/* Header */}
      <div className="px-6 lg:px-8 py-8 border-b border-zinc-800/60">
        <h3 className="text-xs font-bold tracking-widest uppercase text-zinc-500">Order History</h3>
        <h1 className="text-2xl lg:text-3xl font-bold tracking-tight uppercase text-white mt-1">
          My Orders
        </h1>
      </div>

      {/* Orders List */}
      <div className="px-6 lg:px-8 py-6">
        {orders.length === 0 ? (
          <div className="text-center py-20">
            <ClipboardList className="w-12 h-12 text-zinc-700 mx-auto mb-4" strokeWidth={1.5} />
            <p className="text-zinc-500 uppercase tracking-wider text-sm">No orders yet</p>
          </div>
        ) : (
          <div className="space-y-3 animate-stagger">
            {orders.map((order) => (
              <div
                key={order.id}
                className="border border-zinc-800/60 rounded-sm"
                data-testid={`order-row-${order.id}`}
              >
                {/* Order Header */}
                <button
                  onClick={() => setExpanded(expanded === order.id ? null : order.id)}
                  className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-zinc-900/30 transition-colors duration-200"
                  data-testid={`order-toggle-${order.id}`}
                >
                  <div className="flex items-center gap-4">
                    <div>
                      <p className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                        PO: {order.po_number}
                      </p>
                      <p className="text-xs text-zinc-500 font-mono mt-0.5">
                        {order.created_at?.slice(0, 10)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xs font-mono text-zinc-400">
                      {order.total_units} units
                    </span>
                    {order.packing_mode && order.packing_mode !== "BULK" && (
                      <Badge className={`rounded-none uppercase tracking-widest text-[10px] px-2 py-0.5 font-bold ${
                        order.packing_mode === "PLAYER" ? "bg-blue-600/15 text-blue-400" :
                        order.packing_mode === "TEAM" ? "bg-purple-600/15 text-purple-400" : ""
                      }`}>
                        {order.packing_mode}
                        {order.assigned_team ? ` — ${order.assigned_team}` : ""}
                      </Badge>
                    )}
                    <Badge className={`rounded-none uppercase tracking-widest text-[10px] px-2 py-0.5 font-bold ${statusClass(order.status)}`}>
                      {order.status}
                    </Badge>
                    {expanded === order.id ? (
                      <ChevronUp className="w-4 h-4 text-zinc-500" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-zinc-500" />
                    )}
                  </div>
                </button>

                {/* Expanded Details */}
                {expanded === order.id && (
                  <div className="border-t border-zinc-800/40 px-5 py-4">
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-zinc-800/40">
                            <th className="text-left py-2 text-[10px] font-bold tracking-widest uppercase text-zinc-600">
                              Product
                            </th>
                            {SIZES.map((s) => (
                              <th key={s} className="text-center py-2 text-[10px] font-bold tracking-widest uppercase text-zinc-600 w-12">
                                {s}
                              </th>
                            ))}
                            <th className="text-center py-2 text-[10px] font-bold tracking-widest uppercase text-red-600 w-12">
                              Total
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {order.items?.map((item, i) => (
                            <tr key={i} className="border-b border-zinc-800/20">
                              <td className="py-2 text-white font-medium text-xs uppercase tracking-wide">
                                {item.product_title}
                              </td>
                              {SIZES.map((s) => (
                                <td key={s} className="text-center py-2 font-mono text-xs text-zinc-400">
                                  {item.sizes?.[s] || "—"}
                                </td>
                              ))}
                              <td className="text-center py-2 font-mono text-xs font-bold text-red-500">
                                {item.total_units}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
