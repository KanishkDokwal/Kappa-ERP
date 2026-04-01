import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { productsAPI, ordersAPI } from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Badge } from "../components/ui/badge";
import { ScrollArea } from "../components/ui/scroll-area";
import { Separator } from "../components/ui/separator";
import { toast } from "sonner";
import {
  ShoppingCart, Search, Package, Loader2, ArrowLeft, Users,
  X, FileCheck, Trash2
} from "lucide-react";

const SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL"];

export default function TeamOrderPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [teamName, setTeamName] = useState("");
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [orderMatrix, setOrderMatrix] = useState({});
  const [reviewOpen, setReviewOpen] = useState(false);
  const [poNumber, setPoNumber] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadProducts = useCallback(async () => {
    try {
      const res = await productsAPI.getAll();
      setProducts(res.data);
    } catch { toast.error("Failed to load products"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadProducts(); }, [loadProducts]);

  const updateQuantity = (productId, size, value) => {
    const qty = value === "" ? "" : Math.max(0, parseInt(value) || 0);
    setOrderMatrix((prev) => ({ ...prev, [productId]: { ...prev[productId], [size]: qty } }));
  };

  const getTotalUnits = () => {
    let total = 0;
    Object.values(orderMatrix).forEach((sizes) => {
      Object.values(sizes).forEach((qty) => { total += parseInt(qty) || 0; });
    });
    return total;
  };

  const getProductTotal = (productId) => {
    if (!orderMatrix[productId]) return 0;
    return Object.values(orderMatrix[productId]).reduce((s, q) => s + (parseInt(q) || 0), 0);
  };

  const filtered = products.filter((p) => p.title.toLowerCase().includes(search.toLowerCase()));
  const totalUnits = getTotalUnits();

  const handleSubmit = async () => {
    if (!poNumber.trim()) { toast.error("Enter a PO Number"); return; }
    const items = [];
    Object.entries(orderMatrix).forEach(([productId, sizes]) => {
      const product = products.find((p) => p.id === productId);
      if (!product) return;
      const filteredSizes = Object.fromEntries(
        Object.entries(sizes).filter(([, q]) => parseInt(q) > 0).map(([s, q]) => [s, parseInt(q)])
      );
      if (Object.keys(filteredSizes).length === 0) return;
      items.push({
        product_id: productId, product_title: product.title,
        gary_id: product.gary_id || "", bin_location: product.bin_location || "",
        sizes: filteredSizes, allocation_details: []
      });
    });
    if (items.length === 0) { toast.error("No items in order"); return; }
    setSubmitting(true);
    try {
      await ordersAPI.create({
        po_number: poNumber.trim(), packing_mode: "TEAM",
        assigned_team: teamName, items
      });
      toast.success("Team order placed!");
      navigate("/orders");
    } catch (err) { toast.error(err.response?.data?.detail || "Order failed"); }
    finally { setSubmitting(false); }
  };

  if (step === 1) {
    return (
      <div className="min-h-screen flex items-center justify-center" data-testid="team-order-step1">
        <div className="w-full max-w-md px-6">
          <button onClick={() => navigate("/storefront")} className="flex items-center gap-2 text-xs font-bold tracking-widest uppercase text-zinc-600 hover:text-white transition-colors mb-8">
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <Users className="w-10 h-10 text-red-500 mb-4" strokeWidth={1.5} />
          <h1 className="text-3xl font-bold tracking-tight uppercase text-white mb-2">Team Order</h1>
          <p className="text-sm text-zinc-500 mb-8">Every item in this order will be tagged to this team for warehouse packing.</p>
          <div className="space-y-4">
            <div>
              <Label className="text-xs font-bold tracking-widest uppercase text-zinc-500">Team Name</Label>
              <Input
                data-testid="team-name-input"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="e.g. NPL U16 Boys"
                className="mt-2 bg-zinc-950 border-zinc-800 focus:ring-1 focus:ring-white focus:border-white rounded-sm h-11 text-white"
                autoFocus
              />
            </div>
            <Button
              data-testid="team-continue-button"
              onClick={() => { if (!teamName.trim()) { toast.error("Enter a team name"); return; } setStep(2); }}
              className="w-full bg-white text-black hover:bg-zinc-200 rounded-sm font-bold uppercase tracking-wider h-11"
            >
              Continue to Products
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return <div className="flex items-center justify-center h-screen"><Loader2 className="w-6 h-6 animate-spin text-zinc-500" /></div>;
  }

  return (
    <div className="min-h-screen" data-testid="team-order-storefront">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-[#09090b]/95 backdrop-blur-lg border-b border-zinc-800/60">
        <div className="px-6 lg:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button onClick={() => setStep(1)} className="text-zinc-500 hover:text-white transition-colors">
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-bold tracking-widest uppercase text-zinc-500">Team Order</h3>
                <Badge className="rounded-none bg-red-600/15 text-red-500 border-red-600/30 text-[10px] font-bold uppercase tracking-widest">{teamName}</Badge>
              </div>
              <h1 className="text-xl lg:text-2xl font-bold tracking-tight uppercase text-white mt-0.5">Select Products</h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative hidden sm:block w-52">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search..."
                className="pl-10 bg-zinc-950 border-zinc-800 rounded-sm h-9 text-white text-sm" />
            </div>
            <Button
              data-testid="team-review-button"
              onClick={() => setReviewOpen(true)}
              className={`rounded-sm font-bold uppercase tracking-wider text-xs h-10 ${totalUnits > 0 ? "bg-red-600 text-white hover:bg-red-700" : "bg-zinc-900 text-zinc-400 border border-zinc-800"}`}
            >
              <ShoppingCart className="w-4 h-4 mr-2" strokeWidth={1.5} />
              Review ({totalUnits})
            </Button>
          </div>
        </div>
        {/* Size Headers */}
        <div className="hidden lg:flex items-center px-8 py-2 border-t border-zinc-800/40 bg-zinc-900/30">
          <div className="w-20" /><div className="flex-1 min-w-0 px-4" />
          <div className="flex items-center gap-1">
            {SIZES.map((s) => (<div key={s} className="w-16 text-center text-[10px] font-bold tracking-widest uppercase text-zinc-600">{s}</div>))}
            <div className="w-16 text-center text-[10px] font-bold tracking-widest uppercase text-red-600">Total</div>
          </div>
        </div>
      </div>

      {/* Products */}
      <div className="animate-stagger">
        {filtered.map((product) => {
          const pt = getProductTotal(product.id);
          return (
            <div key={product.id} className="product-row border-b border-zinc-800/40 px-6 lg:px-8 py-4 lg:py-3" data-testid={`team-product-row-${product.id}`}>
              <div className="hidden lg:flex items-center">
                <div className="w-20 h-16 rounded-sm overflow-hidden bg-zinc-900 flex-shrink-0">
                  <img src={product.image} alt={product.title} className="w-full h-full object-cover" loading="lazy" />
                </div>
                <div className="flex-1 min-w-0 px-4">
                  <p className="text-sm font-semibold text-white uppercase tracking-wide truncate">{product.title}</p>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-xs font-mono text-zinc-500">${product.base_price.toFixed(2)}</span>
                    <span className="text-[10px] font-mono text-zinc-700">{product.gary_id}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {SIZES.map((size) => (
                    <input key={size} type="number" min="0" value={orderMatrix[product.id]?.[size] ?? ""} placeholder="0"
                      onChange={(e) => updateQuantity(product.id, size, e.target.value)} className="matrix-input w-16 h-10 rounded-sm" />
                  ))}
                  <div className={`w-16 h-10 flex items-center justify-center font-mono text-sm font-bold rounded-sm ${pt > 0 ? "bg-red-600/10 text-red-500 border border-red-600/30" : "text-zinc-700"}`}>
                    {pt || "—"}
                  </div>
                </div>
              </div>
              {/* Mobile */}
              <div className="lg:hidden">
                <div className="flex items-start gap-3 mb-3">
                  <div className="w-14 h-14 rounded-sm overflow-hidden bg-zinc-900"><img src={product.image} alt="" className="w-full h-full object-cover" /></div>
                  <div className="flex-1"><p className="text-sm font-semibold text-white uppercase">{product.title}</p><p className="text-xs font-mono text-zinc-500">${product.base_price.toFixed(2)}</p></div>
                  {pt > 0 && <Badge className="rounded-none bg-red-600/10 text-red-500 text-[10px] font-mono">{pt}</Badge>}
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {SIZES.map((size) => (
                    <div key={size} className="flex flex-col items-center gap-1">
                      <span className="text-[10px] font-bold tracking-widest uppercase text-zinc-600">{size}</span>
                      <input type="number" min="0" value={orderMatrix[product.id]?.[size] ?? ""} placeholder="0"
                        onChange={(e) => updateQuantity(product.id, size, e.target.value)} className="matrix-input w-full h-10 rounded-sm" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Review Sidebar */}
      {reviewOpen && (
        <>
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[9998]" onClick={() => setReviewOpen(false)} />
          <div className="fixed right-0 top-0 h-full w-full sm:w-96 bg-[#09090b] border-l border-zinc-800/60 z-[9999] slide-in-right flex flex-col" data-testid="team-review-sidebar">
            <div className="px-6 py-5 border-b border-zinc-800/60 flex items-center justify-between">
              <div>
                <Badge className="rounded-none bg-red-600/15 text-red-500 text-[10px] font-bold uppercase tracking-widest mb-1">{teamName}</Badge>
                <h2 className="text-xl font-bold tracking-tight uppercase text-white">Team Order</h2>
              </div>
              <button onClick={() => setReviewOpen(false)} className="text-zinc-500 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <ScrollArea className="flex-1 px-6 py-4">
              {(() => {
                const items = [];
                Object.entries(orderMatrix).forEach(([pid, sizes]) => {
                  const p = products.find((x) => x.id === pid);
                  if (!p) return;
                  const total = Object.values(sizes).reduce((s, q) => s + (parseInt(q) || 0), 0);
                  if (total === 0) return;
                  items.push({ ...p, sizes, total });
                });
                if (items.length === 0) return <div className="text-center py-16"><ShoppingCart className="w-10 h-10 text-zinc-700 mx-auto mb-4" /><p className="text-sm text-zinc-600 uppercase tracking-wider">No items</p></div>;
                return <div className="space-y-4">{items.map((item) => (
                  <div key={item.id} className="border border-zinc-800/60 rounded-sm p-4">
                    <p className="text-sm font-semibold text-white mb-2 uppercase tracking-wide">{item.title}</p>
                    <div className="flex flex-wrap gap-2 mb-2">
                      {SIZES.map((s) => { const q = parseInt(item.sizes[s]) || 0; if (!q) return null; return <span key={s} className="text-[10px] font-mono font-bold bg-zinc-900 border border-zinc-800 px-2 py-1 text-zinc-300 rounded-sm">{s}: {q}</span>; })}
                    </div>
                    <p className="text-xs font-mono text-zinc-500">{item.total} units &middot; ${(item.total * item.base_price).toFixed(2)}</p>
                  </div>
                ))}</div>;
              })()}
            </ScrollArea>
            <div className="border-t border-zinc-800/60 px-6 py-5 space-y-4">
              <div className="flex justify-between text-sm">
                <span className="text-zinc-500 uppercase tracking-wider text-xs font-bold">Total Units</span>
                <span className="font-mono text-white font-bold">{totalUnits}</span>
              </div>
              <Separator className="bg-zinc-800" />
              <div>
                <Label className="text-xs font-bold tracking-widest uppercase text-zinc-500">PO Number</Label>
                <Input data-testid="team-po-input" value={poNumber} onChange={(e) => setPoNumber(e.target.value)} placeholder="PO Number"
                  className="mt-2 bg-zinc-950 border-zinc-800 rounded-sm h-10 text-white font-mono" />
              </div>
              <div className="flex gap-2">
                <Button onClick={() => setOrderMatrix({})} variant="outline" className="border-zinc-700 text-zinc-400 hover:bg-zinc-900 rounded-sm uppercase tracking-wider text-xs flex-1">
                  <Trash2 className="w-3 h-3 mr-1" /> Clear
                </Button>
                <Button data-testid="team-submit-order" onClick={handleSubmit} disabled={submitting || totalUnits === 0}
                  className="bg-red-600 text-white hover:bg-red-700 rounded-sm font-bold uppercase tracking-wider text-xs flex-[2]">
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <><FileCheck className="w-4 h-4 mr-1" /> Place Order</>}
                </Button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
