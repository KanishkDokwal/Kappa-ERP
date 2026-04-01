import { useState, useEffect, useCallback } from "react";
import { ordersAPI } from "../lib/api";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { toast } from "sonner";
import {
  FileText,
  Download,
  Loader2,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  ClipboardList,
  Tag,
} from "lucide-react";

const SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL"];
const STATUSES = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "COMPLETED"];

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

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(null);
  const [downloading, setDownloading] = useState({});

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

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      await ordersAPI.updateStatus(orderId, newStatus);
      toast.success(`Status updated to ${newStatus}`);
      loadOrders();
    } catch {
      toast.error("Status update failed");
    }
  };

  const downloadFile = async (orderId, type, poNumber) => {
    const key = `${orderId}-${type}`;
    setDownloading((prev) => ({ ...prev, [key]: true }));
    try {
      let res;
      let filename;
      if (type === "gary-po") {
        res = await ordersAPI.getGaryPO(orderId);
        filename = `gary_po_${poNumber}.pdf`;
      } else if (type === "pick-sheet") {
        res = await ordersAPI.getPickSheet(orderId);
        filename = `pick_sheet_${poNumber}.pdf`;
      } else if (type === "packing-labels") {
        res = await ordersAPI.getPackingLabels(orderId);
        filename = `labels_${poNumber}.pdf`;
      } else {
        res = await ordersAPI.getGaryCSV(orderId);
        filename = `gary_po_${poNumber}.csv`;
      }
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.click();
      window.URL.revokeObjectURL(url);
      toast.success(`Downloaded ${filename}`);
    } catch {
      toast.error("Download failed");
    } finally {
      setDownloading((prev) => ({ ...prev, [key]: false }));
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="w-6 h-6 animate-spin text-zinc-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen" data-testid="admin-orders-page">
      {/* Header */}
      <div className="px-6 lg:px-8 py-8 border-b border-zinc-800/60">
        <h3 className="text-xs font-bold tracking-widest uppercase text-zinc-500">
          Order Management
        </h3>
        <h1 className="text-2xl lg:text-3xl font-bold tracking-tight uppercase text-white mt-1">
          All Orders
        </h1>
      </div>

      {/* Orders */}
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
                data-testid={`admin-order-row-${order.id}`}
              >
                {/* Order Row */}
                <div className="flex items-center justify-between px-5 py-4">
                  <button
                    onClick={() =>
                      setExpanded(expanded === order.id ? null : order.id)
                    }
                    className="flex items-center gap-4 text-left flex-1"
                    data-testid={`admin-order-toggle-${order.id}`}
                  >
                    <div>
                      <p className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                        PO: {order.po_number}
                      </p>
                      <p className="text-xs text-zinc-500 mt-0.5">
                        {order.client_name} &middot;{" "}
                        {order.created_at?.slice(0, 10)}
                        {order.assigned_team && (
                          <span className="ml-2 text-blue-400">Team: {order.assigned_team}</span>
                        )}
                      </p>
                    </div>
                    <span className="text-xs font-mono text-zinc-400">
                      {order.total_units} units
                    </span>
                    {order.packing_mode && order.packing_mode !== "BULK" && (
                      <Badge className={`rounded-none uppercase tracking-widest text-[10px] px-2 py-0.5 font-bold ${
                        order.packing_mode === "PLAYER" ? "bg-blue-600/15 text-blue-400" : "bg-purple-600/15 text-purple-400"
                      }`}>
                        {order.packing_mode}
                      </Badge>
                    )}
                    {expanded === order.id ? (
                      <ChevronUp className="w-4 h-4 text-zinc-500" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-zinc-500" />
                    )}
                  </button>

                  <div className="flex items-center gap-3">
                    {/* Status Selector */}
                    <Select
                      value={order.status}
                      onValueChange={(val) =>
                        handleStatusChange(order.id, val)
                      }
                    >
                      <SelectTrigger
                        className={`w-36 h-8 rounded-sm border-zinc-800 text-xs font-bold uppercase tracking-wider ${statusClass(order.status)}`}
                        data-testid={`order-status-select-${order.id}`}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-zinc-950 border-zinc-800">
                        {STATUSES.map((s) => (
                          <SelectItem
                            key={s}
                            value={s}
                            className="text-xs uppercase tracking-wider font-bold"
                          >
                            {s}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    {/* Export Buttons */}
                    <div className="flex gap-1">
                      <Button
                        data-testid={`download-gary-po-${order.id}`}
                        onClick={() =>
                          downloadFile(order.id, "gary-po", order.po_number)
                        }
                        disabled={downloading[`${order.id}-gary-po`]}
                        variant="ghost"
                        size="sm"
                        className="text-zinc-500 hover:text-white h-8 w-8 p-0"
                        title="Gary PO PDF"
                      >
                        {downloading[`${order.id}-gary-po`] ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <FileText className="w-3.5 h-3.5" />
                        )}
                      </Button>
                      <Button
                        data-testid={`download-pick-sheet-${order.id}`}
                        onClick={() =>
                          downloadFile(
                            order.id,
                            "pick-sheet",
                            order.po_number
                          )
                        }
                        disabled={downloading[`${order.id}-pick-sheet`]}
                        variant="ghost"
                        size="sm"
                        className="text-zinc-500 hover:text-white h-8 w-8 p-0"
                        title="Warehouse Pick Sheet"
                      >
                        {downloading[`${order.id}-pick-sheet`] ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Download className="w-3.5 h-3.5" />
                        )}
                      </Button>
                      <Button
                        data-testid={`download-gary-csv-${order.id}`}
                        onClick={() =>
                          downloadFile(order.id, "gary-csv", order.po_number)
                        }
                        disabled={downloading[`${order.id}-gary-csv`]}
                        variant="ghost"
                        size="sm"
                        className="text-zinc-500 hover:text-white h-8 w-8 p-0"
                        title="Gary CSV Export"
                      >
                        {downloading[`${order.id}-gary-csv`] ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <FileSpreadsheet className="w-3.5 h-3.5" />
                        )}
                      </Button>
                      {order.packing_mode === "PLAYER" && (
                        <Button
                          data-testid={`download-packing-labels-${order.id}`}
                          onClick={() =>
                            downloadFile(order.id, "packing-labels", order.po_number)
                          }
                          disabled={downloading[`${order.id}-packing-labels`]}
                          variant="ghost"
                          size="sm"
                          className="text-zinc-500 hover:text-blue-400 h-8 w-8 p-0"
                          title="Packing Labels"
                        >
                          {downloading[`${order.id}-packing-labels`] ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Tag className="w-3.5 h-3.5" />
                          )}
                        </Button>
                      )}
                    </div>
                  </div>
                </div>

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
                            <th className="text-left py-2 text-[10px] font-bold tracking-widest uppercase text-zinc-600">
                              Gary ID
                            </th>
                            <th className="text-left py-2 text-[10px] font-bold tracking-widest uppercase text-zinc-600">
                              Bin
                            </th>
                            {SIZES.map((s) => (
                              <th
                                key={s}
                                className="text-center py-2 text-[10px] font-bold tracking-widest uppercase text-zinc-600 w-10"
                              >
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
                            <tr
                              key={i}
                              className="border-b border-zinc-800/20"
                            >
                              <td className="py-2 text-white font-medium text-xs uppercase tracking-wide">
                                {item.product_title}
                              </td>
                              <td className="py-2 font-mono text-xs text-zinc-500">
                                {item.gary_id}
                              </td>
                              <td className="py-2 font-mono text-xs text-zinc-500">
                                {item.bin_location}
                              </td>
                              {SIZES.map((s) => (
                                <td
                                  key={s}
                                  className="text-center py-2 font-mono text-xs text-zinc-400"
                                >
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
