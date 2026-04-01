import { useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { Package, Users, UserCheck, ArrowRight } from "lucide-react";

const ORDER_MODES = [
  {
    key: "bulk",
    title: "Bulk Order",
    subtitle: "Standard matrix ordering",
    description: "Use the classic size matrix grid to place a bulk order for your club. Best for generic stock replenishment.",
    icon: Package,
    path: "/order/bulk",
    color: "border-zinc-700 hover:border-white",
    accent: "text-white",
  },
  {
    key: "team",
    title: "Order by Team",
    subtitle: "Tag items to a specific team",
    description: "Assign a team name (e.g. NPL U16 Boys) and every item in this order will be tagged to that squad for warehouse packing.",
    icon: Users,
    path: "/order/team",
    color: "border-zinc-700 hover:border-red-600",
    accent: "text-red-500",
  },
  {
    key: "player",
    title: "Order by Player",
    subtitle: "Individual player sizing & allocation",
    description: "Set up required products, generate unique links for players to submit their own sizes, then review and consolidate into one master order.",
    icon: UserCheck,
    path: "/order/player-setup",
    color: "border-zinc-700 hover:border-blue-500",
    accent: "text-blue-400",
  },
];

export default function OrderGateway() {
  const navigate = useNavigate();
  const { user } = useAuth();

  return (
    <div className="min-h-screen" data-testid="order-gateway">
      {/* Header */}
      <div className="px-6 lg:px-8 py-10 border-b border-zinc-800/60">
        <h3 className="text-xs font-bold tracking-widest uppercase text-zinc-500">
          Welcome, {user?.name}
        </h3>
        <h1 className="text-3xl lg:text-5xl font-black tracking-tighter uppercase text-white mt-2">
          Start New Order
        </h1>
        <p className="text-sm text-zinc-500 mt-3 max-w-lg">
          Choose how you want to place this order. Each mode determines how items are tracked, packed, and exported.
        </p>
      </div>

      {/* Mode Cards */}
      <div className="px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 max-w-5xl animate-stagger">
          {ORDER_MODES.map((mode) => (
            <button
              key={mode.key}
              data-testid={`order-mode-${mode.key}`}
              onClick={() => navigate(mode.path)}
              className={`text-left border rounded-sm p-8 transition-colors duration-200 group ${mode.color} bg-zinc-950/50 hover:bg-zinc-900/50`}
            >
              <mode.icon
                className={`w-8 h-8 ${mode.accent} mb-5`}
                strokeWidth={1.5}
              />
              <h2 className="text-xl font-bold tracking-tight uppercase text-white mb-1">
                {mode.title}
              </h2>
              <p className="text-xs font-bold tracking-widest uppercase text-zinc-600 mb-4">
                {mode.subtitle}
              </p>
              <p className="text-sm text-zinc-400 leading-relaxed mb-6">
                {mode.description}
              </p>
              <div className="flex items-center gap-2 text-xs font-bold tracking-widest uppercase text-zinc-600 group-hover:text-white transition-colors duration-200">
                Select
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
