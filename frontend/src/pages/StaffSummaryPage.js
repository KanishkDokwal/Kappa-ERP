import { useState, useEffect, useCallback } from "react";
import api from "../lib/api";
import { Badge } from "../components/ui/badge";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "../components/ui/select";
import { toast } from "sonner";
import {
  Loader2, Users, ChevronDown, ChevronUp, Search, Filter, Package
} from "lucide-react";

const SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL"];
const STATUS_OPTIONS = [
  { value: "all", label: "All Statuses" },
  { value: "PENDING,CONFIRMED", label: "Pending & Confirmed" },
  { value: "PENDING", label: "Pending" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "PROCESSING", label: "Processing" },
  { value: "SHIPPED", label: "Shipped" },
  { value: "COMPLETED", label: "Completed" },
];

export default function StaffSummaryPage() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("PENDING,CONFIRMED");
  const [search, setSearch] = useState("");
  const [expandedTeams, setExpandedTeams] = useState({});
  const [expandedProducts, setExpandedProducts] = useState({});

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = statusFilter && statusFilter !== "all" ? `?status_filter=${statusFilter}` : "";
      const res = await api.get(`/staff/summary${params}`);
      setData(res.data);
      const teamMap = {};
      res.data.forEach((t) => { teamMap[t.team_name] = true; });
      setExpandedTeams(teamMap);
    } catch {
      toast.error("Failed to load staff summary");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => { loadData(); }, [loadData]);

  const toggleTeam = (teamName) => {
    setExpandedTeams((prev) => ({ ...prev, [teamName]: !prev[teamName] }));
  };

  const toggleProduct = (key) => {
    setExpandedProducts((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const filtered = data.filter((team) =>
    team.team_name.toLowerCase().includes(search.toLowerCase())
  );

  const totalPlayers = filtered.reduce((s, t) => s + (t.total_players || 0), 0);
  const totalUnits = filtered.reduce((s, t) => {
    return s + t.products.reduce((ps, p) => ps + p.totals.total_count, 0);
  }, 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="w-6 h-6 animate-spin text-zinc-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen" data-testid="staff-summary-page">
      {/* Header */}
      <div className="px-6 lg:px-8 py-8 border-b border-zinc-800/60">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-xs font-bold tracking-widest uppercase text-zinc-500">
              Staff View
            </h3>
            <h1 className="text-2xl lg:text-3xl font-bold tracking-tight uppercase text-white mt-1">
              Approved Orders Summary
            </h1>
            <p className="text-sm text-zinc-500 mt-2">
              Player-specific orders grouped by team and product. Data persists after approval.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-[10px] font-bold tracking-widest uppercase text-zinc-600">
                {filtered.length} Teams &middot; {totalPlayers} Players &middot; {totalUnits} Units
              </p>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3 mt-6">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
            <Input
              data-testid="staff-search-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search teams..."
              className="pl-10 bg-zinc-950 border-zinc-800 rounded-sm h-9 text-white text-sm"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-zinc-600" />
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger
                className="w-48 h-9 bg-zinc-950 border-zinc-800 rounded-sm text-white text-xs uppercase tracking-wider"
                data-testid="staff-status-filter"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-zinc-950 border-zinc-800">
                {STATUS_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value} className="text-xs uppercase tracking-wider">
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="px-6 lg:px-8 py-6">
        {filtered.length === 0 ? (
          <div className="text-center py-20">
            <Users className="w-12 h-12 text-zinc-700 mx-auto mb-4" strokeWidth={1.5} />
            <p className="text-zinc-500 uppercase tracking-wider text-sm">
              No approved player orders found
            </p>
            <p className="text-xs text-zinc-600 mt-1">
              Orders appear here after a manager consolidates player submissions
            </p>
          </div>
        ) : (
          <div className="space-y-6 animate-stagger">
            {filtered.map((team) => {
              const teamExpanded = expandedTeams[team.team_name] !== false;
              return (
                <div
                  key={team.team_name}
                  className="border border-zinc-800/60 rounded-sm overflow-hidden"
                  data-testid={`staff-team-${team.team_name.replace(/\s+/g, "-").toLowerCase()}`}
                >
                  {/* Team Header */}
                  <button
                    onClick={() => toggleTeam(team.team_name)}
                    className="w-full flex items-center justify-between px-6 py-4 bg-zinc-900/40 hover:bg-zinc-900/60 transition-colors duration-200 text-left"
                    data-testid={`toggle-team-${team.team_name.replace(/\s+/g, "-").toLowerCase()}`}
                  >
                    <div className="flex items-center gap-4">
                      <Users className="w-5 h-5 text-red-500" strokeWidth={1.5} />
                      <div>
                        <h2 className="text-lg font-bold tracking-tight uppercase text-white">
                          {team.team_name}
                        </h2>
                        <div className="flex items-center gap-3 mt-0.5">
                          <span className="text-[10px] font-mono text-zinc-500">
                            {team.total_players} players
                          </span>
                          <span className="text-[10px] font-mono text-zinc-500">
                            {team.products.length} products
                          </span>
                          {team.orders.map((o) => (
                            <Badge
                              key={o.id}
                              className="rounded-none text-[9px] font-bold uppercase tracking-widest px-1.5 py-0 bg-zinc-800 text-zinc-400"
                            >
                              PO: {o.po_number}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-sm font-mono font-bold text-red-500">
                        {team.products.reduce((s, p) => s + p.totals.total_count, 0)} units
                      </span>
                      {teamExpanded ? (
                        <ChevronUp className="w-4 h-4 text-zinc-500" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-zinc-500" />
                      )}
                    </div>
                  </button>

                  {/* Team Content */}
                  {teamExpanded && (
                    <div className="divide-y divide-zinc-800/40">
                      {team.products.map((product) => {
                        const prodKey = `${team.team_name}-${product.gary_id || product.product_title}`;
                        const prodExpanded = expandedProducts[prodKey] !== false;

                        return (
                          <div key={prodKey} data-testid={`staff-product-${product.gary_id}`}>
                            {/* Product Sub-Header */}
                            <button
                              onClick={() => toggleProduct(prodKey)}
                              className="w-full flex items-center justify-between px-6 py-3 hover:bg-zinc-900/20 transition-colors duration-200 text-left"
                              data-testid={`toggle-product-${product.gary_id}`}
                            >
                              <div className="flex items-center gap-3">
                                <Package className="w-4 h-4 text-zinc-500" strokeWidth={1.5} />
                                <span className="text-sm font-semibold text-white uppercase tracking-wide">
                                  {product.product_title}
                                </span>
                                <span className="text-[10px] font-mono text-zinc-600">
                                  {product.gary_id}
                                </span>
                                <span className="text-[10px] font-mono text-zinc-700">
                                  BIN: {product.bin_location}
                                </span>
                              </div>
                              <div className="flex items-center gap-4">
                                <span className="text-xs font-mono font-bold text-zinc-300">
                                  {product.totals.total_count} total
                                </span>
                                {prodExpanded ? (
                                  <ChevronUp className="w-3.5 h-3.5 text-zinc-600" />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5 text-zinc-600" />
                                )}
                              </div>
                            </button>

                            {/* Player Grid */}
                            {prodExpanded && (
                              <div className="px-6 pb-4">
                                <div className="overflow-x-auto">
                                  <table className="w-full text-sm" data-testid={`grid-${product.gary_id}`}>
                                    <thead>
                                      <tr className="border-b border-zinc-800/40">
                                        <th className="text-left py-2 text-[10px] font-bold tracking-widest uppercase text-zinc-600 w-36">
                                          Team
                                        </th>
                                        <th className="text-left py-2 text-[10px] font-bold tracking-widest uppercase text-zinc-600 w-40">
                                          Player Name
                                        </th>
                                        <th className="text-left py-2 text-[10px] font-bold tracking-widest uppercase text-zinc-600 w-16">
                                          Squad #
                                        </th>
                                        <th className="text-left py-2 text-[10px] font-bold tracking-widest uppercase text-zinc-600">
                                          Product
                                        </th>
                                        <th className="text-center py-2 text-[10px] font-bold tracking-widest uppercase text-zinc-600 w-16">
                                          Size
                                        </th>
                                        <th className="text-left py-2 text-[10px] font-bold tracking-widest uppercase text-zinc-600 w-44">
                                          Customization
                                        </th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {product.players.map((player, idx) => (
                                        <tr
                                          key={`${player.player_name}-${player.squad_number}-${player.size}-${idx}`}
                                          className="border-b border-zinc-800/20 hover:bg-zinc-900/20 transition-colors duration-150"
                                          data-testid={`player-row-${player.player_name.replace(/\s+/g, "-").toLowerCase()}-${idx}`}
                                        >
                                          <td className="py-2.5 text-xs text-zinc-500 uppercase tracking-wide">
                                            {team.team_name}
                                          </td>
                                          <td className="py-2.5 text-sm font-medium text-white">
                                            {player.player_name}
                                          </td>
                                          <td className="py-2.5 text-sm font-mono text-zinc-400">
                                            {player.squad_number || "—"}
                                          </td>
                                          <td className="py-2.5 text-xs text-zinc-400 uppercase tracking-wide">
                                            {product.product_title}
                                          </td>
                                          <td className="py-2.5 text-center">
                                            <span className="inline-block text-xs font-mono font-bold bg-zinc-900 border border-zinc-800 px-2 py-0.5 text-white rounded-sm min-w-[2.5rem]">
                                              {player.size}
                                            </span>
                                          </td>
                                          <td className="py-2.5 text-xs text-zinc-500 italic">
                                            {player.customization || "—"}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>

                                {/* Aggregate Totals */}
                                <div
                                  className="mt-3 bg-zinc-900/40 border border-zinc-800/40 rounded-sm px-4 py-3"
                                  data-testid={`totals-${product.gary_id}`}
                                >
                                  <div className="flex items-center justify-between">
                                    <div>
                                      <p className="text-[10px] font-bold tracking-widest uppercase text-zinc-500 mb-1.5">
                                        Total {team.team_name} — {product.product_title}
                                      </p>
                                      <div className="flex items-center gap-2 flex-wrap">
                                        {SIZES.map((size) => {
                                          const count = product.totals.by_size[size];
                                          if (!count) return null;
                                          return (
                                            <span
                                              key={size}
                                              className="text-[10px] font-mono font-bold bg-zinc-950 border border-zinc-800 px-2 py-1 text-zinc-300 rounded-sm"
                                            >
                                              {count} {size}
                                            </span>
                                          );
                                        })}
                                      </div>
                                    </div>
                                    <div className="text-right">
                                      <p className="text-2xl font-black tracking-tighter text-red-500 font-mono">
                                        {product.totals.total_count}
                                      </p>
                                      <p className="text-[10px] font-bold tracking-widest uppercase text-zinc-600">
                                        Total Units
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
