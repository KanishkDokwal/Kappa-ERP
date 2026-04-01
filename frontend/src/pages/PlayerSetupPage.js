import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { productsAPI } from "../lib/api";
import api from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Badge } from "../components/ui/badge";
import { Checkbox } from "../components/ui/checkbox";
import { toast } from "sonner";
import {
  UserCheck, ArrowLeft, Loader2, Link2, Copy, Check, Search
} from "lucide-react";

export default function PlayerSetupPage() {
  const navigate = useNavigate();
  const [teamName, setTeamName] = useState("");
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedProducts, setSelectedProducts] = useState({});
  const [creating, setCreating] = useState(false);
  const [sessionCode, setSessionCode] = useState(null);
  const [copied, setCopied] = useState(false);

  const loadProducts = useCallback(async () => {
    try {
      const res = await productsAPI.getAll();
      setProducts(res.data);
    } catch { toast.error("Failed to load products"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadProducts(); }, [loadProducts]);

  const toggleProduct = (productId, required) => {
    setSelectedProducts((prev) => {
      const current = prev[productId];
      if (current && current.required === required) {
        const { [productId]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [productId]: { product_id: productId, required } };
    });
  };

  const isSelected = (pid) => !!selectedProducts[pid];
  const isRequired = (pid) => selectedProducts[pid]?.required === true;

  const handleCreateSession = async () => {
    if (!teamName.trim()) { toast.error("Enter a team/group name"); return; }
    const prods = Object.values(selectedProducts);
    if (prods.length === 0) { toast.error("Select at least one product"); return; }
    setCreating(true);
    try {
      const res = await api.post("/player-sessions", {
        team_name: teamName.trim(),
        products: prods.map((p) => ({ product_id: p.product_id, required: p.required }))
      });
      setSessionCode(res.data.code);
      toast.success("Player session created!");
    } catch (err) { toast.error(err.response?.data?.detail || "Failed to create session"); }
    finally { setCreating(false); }
  };

  const playerLink = sessionCode
    ? `${window.location.origin}/player/${sessionCode}`
    : "";

  const handleCopy = () => {
    navigator.clipboard.writeText(playerLink);
    setCopied(true);
    toast.success("Link copied!");
    setTimeout(() => setCopied(false), 2000);
  };

  const filtered = products.filter((p) => p.title.toLowerCase().includes(search.toLowerCase()));
  const selectedCount = Object.keys(selectedProducts).length;

  if (loading) {
    return <div className="flex items-center justify-center h-screen"><Loader2 className="w-6 h-6 animate-spin text-zinc-500" /></div>;
  }

  if (sessionCode) {
    return (
      <div className="min-h-screen flex items-center justify-center" data-testid="player-link-generated">
        <div className="w-full max-w-lg px-6 text-center">
          <div className="w-16 h-16 rounded-sm bg-green-600/15 border border-green-600/30 flex items-center justify-center mx-auto mb-6">
            <Link2 className="w-8 h-8 text-green-500" strokeWidth={1.5} />
          </div>
          <h1 className="text-3xl font-bold tracking-tight uppercase text-white mb-2">Session Created</h1>
          <p className="text-sm text-zinc-500 mb-2">Team: <span className="text-white font-bold">{teamName}</span></p>
          <p className="text-sm text-zinc-500 mb-8">Share this link with your players. They can select their sizes for the required items.</p>

          <div className="bg-zinc-950 border border-zinc-800 rounded-sm p-4 mb-6">
            <Label className="text-[10px] font-bold tracking-widest uppercase text-zinc-600 mb-2 block">Player Link</Label>
            <div className="flex items-center gap-2">
              <code className="flex-1 text-sm font-mono text-white bg-zinc-900 px-3 py-2 rounded-sm overflow-x-auto" data-testid="player-link-url">
                {playerLink}
              </code>
              <Button data-testid="copy-player-link" onClick={handleCopy} variant="outline" size="sm"
                className="border-zinc-700 text-zinc-400 hover:text-white rounded-sm h-9 w-9 p-0">
                {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
              </Button>
            </div>
            <p className="text-[10px] font-mono text-zinc-600 mt-2">Code: {sessionCode}</p>
          </div>

          <div className="flex gap-3">
            <Button onClick={() => navigate("/manager/sessions")} className="flex-1 bg-white text-black hover:bg-zinc-200 rounded-sm font-bold uppercase tracking-wider text-xs h-10">
              Go to Manager Dashboard
            </Button>
            <Button onClick={() => { setSessionCode(null); setSelectedProducts({}); setTeamName(""); }}
              variant="outline" className="border-zinc-700 text-zinc-400 hover:text-white rounded-sm uppercase tracking-wider text-xs h-10">
              Create Another
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" data-testid="player-setup-page">
      <div className="px-6 lg:px-8 py-8 border-b border-zinc-800/60">
        <div className="flex items-center gap-4 mb-4">
          <button onClick={() => navigate("/storefront")} className="text-zinc-500 hover:text-white"><ArrowLeft className="w-5 h-5" /></button>
          <div>
            <h3 className="text-xs font-bold tracking-widest uppercase text-zinc-500">Player Mode</h3>
            <h1 className="text-2xl lg:text-3xl font-bold tracking-tight uppercase text-white mt-1">Setup Player Session</h1>
          </div>
        </div>
        <p className="text-sm text-zinc-500 max-w-lg">Select products and mark them as Required or Optional. Then generate a link for players to submit their sizes.</p>
      </div>

      <div className="px-6 lg:px-8 py-6 max-w-4xl">
        {/* Team Name */}
        <div className="mb-8">
          <Label className="text-xs font-bold tracking-widest uppercase text-zinc-500">Team / Group Name</Label>
          <Input data-testid="player-team-name-input" value={teamName} onChange={(e) => setTeamName(e.target.value)}
            placeholder="e.g. NPL U16 Boys" className="mt-2 bg-zinc-950 border-zinc-800 rounded-sm h-11 text-white max-w-sm" />
        </div>

        {/* Product Selection */}
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-sm font-bold tracking-widest uppercase text-zinc-400">
            Select Products ({selectedCount})
          </h2>
          <div className="relative w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search..."
              className="pl-10 bg-zinc-950 border-zinc-800 rounded-sm h-9 text-white text-sm" />
          </div>
        </div>

        <div className="space-y-2 mb-8">
          {filtered.map((product) => (
            <div key={product.id}
              className={`flex items-center justify-between px-5 py-4 border rounded-sm transition-colors duration-200 ${
                isSelected(product.id) ? "border-zinc-600 bg-zinc-900/40" : "border-zinc-800/60 hover:bg-zinc-900/20"
              }`}
              data-testid={`setup-product-${product.id}`}
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-sm overflow-hidden bg-zinc-900">
                  <img src={product.image} alt={product.title} className="w-full h-full object-cover" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white uppercase tracking-wide">{product.title}</p>
                  <p className="text-xs font-mono text-zinc-500">${product.base_price.toFixed(2)} &middot; {product.gary_id}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  data-testid={`toggle-required-${product.id}`}
                  onClick={() => toggleProduct(product.id, true)}
                  className={`px-3 py-1.5 text-[10px] font-bold tracking-widest uppercase border rounded-sm transition-colors duration-200 ${
                    isRequired(product.id)
                      ? "bg-red-600 border-red-600 text-white"
                      : "border-zinc-700 text-zinc-500 hover:border-zinc-500"
                  }`}
                >
                  Required
                </button>
                <button
                  data-testid={`toggle-optional-${product.id}`}
                  onClick={() => toggleProduct(product.id, false)}
                  className={`px-3 py-1.5 text-[10px] font-bold tracking-widest uppercase border rounded-sm transition-colors duration-200 ${
                    isSelected(product.id) && !isRequired(product.id)
                      ? "bg-blue-600 border-blue-600 text-white"
                      : "border-zinc-700 text-zinc-500 hover:border-zinc-500"
                  }`}
                >
                  Optional
                </button>
              </div>
            </div>
          ))}
        </div>

        <Button data-testid="generate-player-link" onClick={handleCreateSession} disabled={creating || selectedCount === 0}
          className="bg-white text-black hover:bg-zinc-200 rounded-sm font-bold uppercase tracking-wider h-11 px-8">
          {creating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <UserCheck className="w-4 h-4 mr-2" />}
          Generate Player Link
        </Button>
      </div>
    </div>
  );
}
